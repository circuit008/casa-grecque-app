import asyncio
import json
import logging
import os
import re
import urllib.error
import urllib.request
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional
from urllib.parse import urlparse

import stripe
from dotenv import load_dotenv
from fastapi import FastAPI, APIRouter, Depends, HTTPException, Path as PathParam, Request, Response
from fastapi.responses import RedirectResponse
import urllib.parse
from pydantic import BaseModel, EmailStr, Field, field_validator
from starlette.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from database import sb  # noqa: E402
from seed_data import MENU, PROMOS, LOCATIONS, UNAVAILABLE_LOCATIONS, GIFT_CARD_AMOUNTS, CATERING  # noqa: E402
from business_hours import validate_online_order, validate_reservation_time  # noqa: E402
from security import (  # noqa: E402
    ACCESS_COOKIE, REFRESH_COOKIE, RateLimitMiddleware, SecurityHeadersMiddleware,
    clear_session_cookies, configure_logging, require_admin, set_session_cookies,
)

stripe.api_key = os.environ.get("STRIPE_SECRET_KEY") or "sk_test_placeholder"
STRIPE_WEBHOOK_SECRET = os.environ.get("STRIPE_WEBHOOK_SECRET", "")

TPS_RATE = 0.05
TVQ_RATE = 0.09975

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
configure_logging()
logger = logging.getLogger("server")


def sync_menu_images() -> None:
    """Keep dish / category / promo images in the DB aligned with seed_data (matched by slug).
    Only the image column is touched; no rows are created or deleted."""
    try:
        want_items = {it["slug"]: it.get("image") for cat in MENU for it in cat["items"]}
        want_cats = {cat["slug"]: cat["image"] for cat in MENU}
        want_promos = {p["slug"]: p["image"] for p in PROMOS}
        changed = 0
        for table, want in (("menu_items", want_items), ("menu_categories", want_cats), ("promos", want_promos)):
            for row in sb.table(table).select("id, slug, image").execute().data:
                img = want.get(row["slug"], row["image"])
                if img != row["image"]:
                    sb.table(table).update({"image": img}).eq("id", row["id"]).execute()
                    changed += 1
        if changed:
            logger.info("Synced %d menu/promo images", changed)
    except Exception as exc:
        logger.error("Image sync failed: %s", type(exc).__name__)


def seed_if_empty() -> None:
    try:
        count = sb.table("menu_categories").select("id", count="exact").limit(1).execute().count
    except Exception as exc:
        logger.error("Supabase seed check failed (schema applied?): %s", type(exc).__name__)
        return
    if count:
        try:
            sb.table("menu_categories").delete().eq("slug", "test-rls").execute()
        except Exception:
            pass
        sync_menu_images()
        return
    for ci, cat in enumerate(MENU):
        row = sb.table("menu_categories").insert({
            "id": str(uuid.uuid4()), "slug": cat["slug"], "name": cat["name"],
            "description": cat["description"], "image": cat["image"], "sort_order": ci,
        }).execute().data[0]
        sb.table("menu_items").insert([
            {
                "id": str(uuid.uuid4()), "category_id": row["id"], "slug": it["slug"], "name": it["name"],
                "description": it["description"], "price": it["price"], "image": it.get("image"),
                "popular": it.get("popular", False), "sort_order": ii,
            }
            for ii, it in enumerate(cat["items"])
        ]).execute()
    sb.table("promos").insert([{**p, "id": str(uuid.uuid4())} for p in PROMOS]).execute()
    sb.table("locations").insert([{**l, "id": str(uuid.uuid4())} for l in LOCATIONS]).execute()
    logger.info("Seeded Supabase: %d categories", len(MENU))


@asynccontextmanager
async def lifespan(_app: FastAPI):
    _app.state.seed_task = asyncio.create_task(asyncio.to_thread(seed_if_empty))
    yield


# Production debugging off: no interactive docs / schema, no debug tracebacks.
app = FastAPI(debug=False, docs_url=None, redoc_url=None, openapi_url=None, lifespan=lifespan)
api_router = APIRouter(prefix="/api")


# ---------------------------------------------------------------- serializers
def cat_dict(c: dict) -> dict:
    items = sorted(c.get("menu_items") or [], key=lambda i: i["sort_order"])
    return {
        "id": c["slug"], "name": c["name"], "description": c["description"], "image": c["image"],
        "items": [
            {"id": i["slug"], "name": i["name"], "description": i["description"], "price": i["price"], "image": i["image"], "popular": i["popular"]}
            for i in items
        ],
    }


def order_dict(o: dict) -> dict:
    return {
        "order_number": o["order_number"], "name": o["name"], "phone": o["phone"], "email": o.get("email"),
        "location": o["location"], "pickup_time": o.get("pickup_time"), "notes": o.get("notes"),
        "subtotal": o["subtotal"], "tps": o["tps"], "tvq": o["tvq"], "total": o["total"],
        "payment_method": o["payment_method"], "payment_status": o["payment_status"],
        "status": o["status"], "created_at": o["created_at"],
        "items": [
            {"id": i["item_slug"], "name": i["name"], "price": i["price"], "qty": i["qty"], "line_total": i["line_total"]}
            for i in (o.get("order_items") or [])
        ],
    }


def public_order_dict(o: dict) -> dict:
    """Order lookup by number is unauthenticated: never return the customer's phone / e-mail there."""
    d = order_dict(o)
    d.pop("phone", None)
    d.pop("email", None)
    return d


# ---------------------------------------------------------------- input validation
LOCATION_NAMES = {l["slug"] for l in LOCATIONS} | {l["city"] for l in LOCATIONS}
_CTRL_RX = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
DATE_RX = r"^\d{4}-\d{2}-\d{2}$"
TIME_RX = r"^([01]\d|2[0-3]):[0-5]\d$"
PHONE_RX = r"^[0-9+().\-\s]{7,20}$"
ORDER_NO_RX = r"^CG-[0-9A-F]{6}$"
RESA_NO_RX = r"^RS-[0-9A-F]{6}$"
SESSION_RX = r"^(cs_(test|live)_[A-Za-z0-9]{10,200}|demo_[0-9a-f]{24})$"


def _clean_text(v):
    if v is None:
        return v
    v = v.strip()
    if _CTRL_RX.search(v):
        raise ValueError("caractères non autorisés")
    return v


def _clean_text_before_validation(v):
    return _clean_text(v) if isinstance(v, str) else v


def _empty_to_none(v):
    if isinstance(v, str) and not v.strip():
        return None
    return v.strip() if isinstance(v, str) else v


class CartLine(BaseModel):
    id: str = Field(min_length=1, max_length=60, pattern=r"^[a-z0-9-]+$")
    qty: int = Field(ge=1, le=50)


class OrderCreate(BaseModel):
    items: List[CartLine] = Field(min_length=1, max_length=50)
    name: str = Field(min_length=2, max_length=80)
    phone: str = Field(min_length=7, max_length=20, pattern=PHONE_RX)
    email: Optional[EmailStr] = None
    location: str = Field(max_length=80)
    pickup_time: Optional[str] = Field(default=None, pattern=TIME_RX)
    notes: Optional[str] = Field(default=None, max_length=500)
    payment_method: str = Field(default="pickup", pattern="^(pickup|card)$")

    clean_txt = field_validator("name", "notes", mode="after")(_clean_text)
    blank_none = field_validator("email", "pickup_time", "notes", mode="before")(_empty_to_none)

    @field_validator("location")
    @classmethod
    def _loc(cls, v):
        if v not in LOCATION_NAMES:
            raise ValueError("restaurant inconnu")
        return v


class CheckoutCreate(BaseModel):
    order_number: str = Field(pattern=ORDER_NO_RX)
    origin_url: str = Field(max_length=200)


class DemoPayCreate(CheckoutCreate):
    card_number: str = Field(max_length=25, pattern=r"^[0-9\s-]+$")


class ReservationCreate(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    phone: str = Field(min_length=7, max_length=20, pattern=PHONE_RX)
    email: Optional[EmailStr] = None
    location: str = Field(max_length=80)
    date: str = Field(pattern=DATE_RX)
    time: str = Field(pattern=TIME_RX)
    guests: int = Field(ge=1, le=30)
    notes: Optional[str] = Field(default=None, max_length=500)

    clean_txt = field_validator("name", "notes", mode="after")(_clean_text)
    blank_none = field_validator("email", "notes", mode="before")(_empty_to_none)

    @field_validator("location")
    @classmethod
    def _loc(cls, v):
        if v not in LOCATION_NAMES:
            raise ValueError("restaurant inconnu")
        return v


class ClubSignup(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr

    clean_txt = field_validator("name", mode="after")(_clean_text)


class CateringRequest(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    phone: str = Field(min_length=7, max_length=20, pattern=PHONE_RX)
    email: Optional[EmailStr] = None
    event_date: str = Field(pattern=DATE_RX)
    guests: int = Field(ge=1, le=500)
    event_type: Optional[str] = Field(default=None, max_length=60)
    notes: Optional[str] = Field(default=None, max_length=500)

    clean_txt = field_validator("name", "event_type", "notes", mode="after")(_clean_text)
    blank_none = field_validator("email", "event_type", "notes", mode="before")(_empty_to_none)


class AuthSignup(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)
    phone: str = Field(min_length=7, max_length=20, pattern=PHONE_RX)
    address: Optional[str] = Field(default=None, max_length=180)

    clean_name = field_validator("name", mode="before")(_clean_text_before_validation)
    clean_phone = field_validator("phone", mode="before")(_clean_text_before_validation)
    clean_address = field_validator("address", mode="after")(_clean_text)
    blank_address = field_validator("address", mode="before")(_empty_to_none)


class AuthLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=72)


class AccountProfileUpdate(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    phone: Optional[str] = Field(default=None, max_length=20, pattern=PHONE_RX)
    address: Optional[str] = Field(default=None, max_length=180)

    clean_name = field_validator("name", mode="before")(_clean_text_before_validation)
    clean_txt = field_validator("phone", "address", mode="after")(_clean_text)
    blank_none = field_validator("phone", "address", mode="before")(_empty_to_none)


class StatusUpdate(BaseModel):
    status: str = Field(pattern="^(pending|confirmed|preparing|ready|completed|cancelled)$")


def safe_origin(request: Request, origin_url: str) -> str:
    """Stripe redirect target must be this app's own origin (blocks open redirects)."""
    p = urlparse(origin_url)
    host = (request.headers.get("x-forwarded-host") or request.headers.get("host") or "").split(",")[0].strip()
    allowed_hosts = {host} | {urlparse(o).netloc for o in CORS_ORIGINS}
    if p.scheme not in ("https", "http") or not p.netloc or p.netloc not in allowed_hosts or p.path not in ("", "/"):
        raise HTTPException(status_code=400, detail="Origine invalide.")
    if p.scheme == "http" and p.hostname not in ("localhost", "127.0.0.1"):
        raise HTTPException(status_code=400, detail="Origine invalide.")
    return f"{p.scheme}://{p.netloc}"


# ---------------------------------------------------------------- Supabase Auth (server-side only)
def _auth_base() -> str:
    return os.environ['SUPABASE_DB_URL'].rstrip('/').split('/rest/v1')[0] + "/auth/v1/"


def sb_auth(path: str, payload: Optional[dict] = None, token: Optional[str] = None, method: str = "POST"):
    key = os.environ['SUPABASE_ANON_KEY']
    req = urllib.request.Request(
        _auth_base() + path,
        data=json.dumps(payload).encode() if payload is not None else None,
        headers={"apikey": key, "Authorization": "Bearer " + (token or key), "Content-Type": "application/json"},
        method=method,
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            body = r.read()
            return (json.loads(body) if body else {}), None
    except urllib.error.HTTPError as e:
        try:
            err = json.loads(e.read().decode())
        except Exception:
            err = {}
        return None, err.get("msg") or err.get("error_description") or err.get("message") or "Erreur d'authentification"
    except Exception:
        return None, "Service d'authentification indisponible"


def _user_payload(u: dict) -> dict:
    email = u.get("email") or ""
    meta = u.get("user_metadata") or {}
    name = meta.get("name") or meta.get("full_name") or ""
    return {
        "email": email,
        "name": name,
        "picture": meta.get("avatar_url"),
        "phone": meta.get("phone") or "",
        "address": meta.get("address") or "",
    }


def current_user_session(request: Request, response: Response):
    """Validates the httpOnly session cookie and returns its current access token."""
    access = request.cookies.get(ACCESS_COOKIE)
    if access:
        u, err = sb_auth("user", token=access, method="GET")
        if u and u.get("email"):
            return u, access
    refresh = request.cookies.get(REFRESH_COOKIE)
    if refresh:
        data, err = sb_auth("token?grant_type=refresh_token", {"refresh_token": refresh})
        if data and data.get("access_token") and data.get("user"):
            set_session_cookies(response, request, data["access_token"], data.get("refresh_token"), data.get("expires_in", 3600))
            return data["user"], data["access_token"]
    raise HTTPException(status_code=401, detail="Session expirée. Veuillez vous reconnecter.")


def current_user(request: Request, response: Response) -> dict:
    """Validates the httpOnly session cookie with Supabase; refreshes it transparently when expired."""
    user, _ = current_user_session(request, response)
    return user


# ---------------------------------------------------------------- public routes
@api_router.get("/")
async def root():
    return {"message": "Casa Grecque API"}


@api_router.get("/menu")
async def get_menu():
    res = sb.table("menu_categories").select("*, menu_items(*)").order("sort_order").execute()
    return {"categories": [cat_dict(c) for c in res.data]}


@api_router.get("/promos")
async def get_promos():
    res = sb.table("promos").select("*").execute()
    return {"promos": [{"id": p["slug"], "title": p["title"], "description": p["description"], "image": p["image"], "tag": p["tag"]} for p in res.data]}


@api_router.post("/auth/signup")
def auth_signup(payload: AuthSignup, request: Request, response: Response):
    metadata = {"name": payload.name, "phone": payload.phone, "address": payload.address}
    data, err = sb_auth("signup", {"email": payload.email, "password": payload.password, "data": metadata})
    if err:
        raise HTTPException(status_code=400, detail=err)
    session = data.get("session") if "session" in data else (data if data.get("access_token") else None)
    if not session:
        # e-mail confirmation is required: no session until the address is verified
        return {"user": None, "confirmation_required": True,
                "message": "Vérifiez votre courriel pour confirmer votre compte, puis connectez-vous."}
    set_session_cookies(response, request, session["access_token"], session.get("refresh_token"), session.get("expires_in", 3600))
    user = data.get("user") or {"email": payload.email, "user_metadata": metadata}
    return {"user": _user_payload(user)}


@api_router.post("/auth/login")
def auth_login(payload: AuthLogin, request: Request, response: Response):
    data, err = sb_auth("token?grant_type=password", {"email": payload.email, "password": payload.password})
    if err:
        if "confirm" in err.lower():
            raise HTTPException(status_code=400, detail="Confirmez d'abord votre courriel (lien envoyé à l'inscription).")
        raise HTTPException(status_code=400, detail="Courriel ou mot de passe incorrect.")
    set_session_cookies(response, request, data["access_token"], data.get("refresh_token"), data.get("expires_in", 3600))
    return {"user": _user_payload(data.get("user") or {"email": payload.email})}


@api_router.get("/auth/me")
def auth_me(request: Request, response: Response):
    # One unified session (Supabase access cookie) covers email/password AND Google sign-in.
    if not (request.cookies.get(ACCESS_COOKIE) or request.cookies.get(REFRESH_COOKIE)):
        return {"user": None}
    try:
        return {"user": _user_payload(current_user(request, response))}
    except HTTPException:
        clear_session_cookies(response, request)
        return {"user": None}


@api_router.patch("/auth/profile")
def auth_update_profile(payload: AccountProfileUpdate, request: Request, response: Response):
    user, access = current_user_session(request, response)
    metadata = {
        **(user.get("user_metadata") or {}),
        "name": payload.name,
        "phone": payload.phone,
        "address": payload.address,
    }
    updated_user, err = sb_auth("user", {"data": metadata}, token=access, method="PUT")
    if err:
        raise HTTPException(status_code=502, detail=err)
    return {"user": _user_payload(updated_user or {**user, "user_metadata": metadata})}


@api_router.delete("/auth/account")
def auth_delete_account(request: Request, response: Response):
    user, _ = current_user_session(request, response)
    user_id = user.get("id")
    if not user_id:
        raise HTTPException(status_code=502, detail="Impossible de confirmer le compte à supprimer.")
    try:
        sb.auth.admin.delete_user(user_id)
    except Exception as exc:
        logger.error("Supabase account deletion failed (%s)", type(exc).__name__)
        raise HTTPException(status_code=502, detail="Le compte n’a pas pu être supprimé. Réessayez plus tard.")
    clear_session_cookies(response, request)
    return {"ok": True}


@api_router.post("/auth/logout")
def auth_logout(request: Request, response: Response):
    access = request.cookies.get(ACCESS_COOKIE)
    if access:
        sb_auth("logout", {}, token=access)  # revokes the refresh token server-side (best effort)
    clear_session_cookies(response, request)
    return {"ok": True}


@api_router.get("/auth/orders")
def auth_orders(user: dict = Depends(current_user)):
    # the e-mail comes from the verified session, never from the client
    res = sb.table("orders").select("*, order_items(*)").eq("email", user["email"]).order("created_at", desc=True).limit(50).execute()
    return {"orders": [order_dict(o) for o in res.data]}


@api_router.post("/auth/orders/{order_number}/cancel")
def auth_cancel_order(order_number: str, user: dict = Depends(current_user)):
    # Guests can cancel only their own pending/confirmed orders.
    res = sb.table("orders").select("*").eq("order_number", order_number).eq("email", user["email"]).limit(1).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Commande introuvable")
    order = res.data[0]
    if order["status"] not in ("pending", "confirmed"):
        raise HTTPException(status_code=400, detail="Cette commande ne peut plus être annulée.")
    sb.table("orders").update({"status": "cancelled"}).eq("id", order["id"]).execute()
    return {"order_number": order_number, "status": "cancelled"}


# --- Supabase Google OAuth --------------------------------------------------
# The "Continuer avec Google" button redirects to this endpoint, which starts the
# Supabase OAuth flow with Google. Configure the Google provider + Client ID/Secret
# in Supabase (Authentication → Providers → Google). Google's authorized redirect URI
# is Supabase's /auth/v1/callback; allow the frontend's /compte URL in Supabase's URL config.
@api_router.get("/auth/google")
def auth_google_start(request: Request):
    base = os.environ['SUPABASE_DB_URL'].rstrip('/').replace('/rest/v1', '')
    origin = request.headers.get("origin", "").rstrip("/")
    if not origin:
        referer = urlparse(request.headers.get("referer", ""))
        if referer.scheme and referer.netloc:
            origin = f"{referer.scheme}://{referer.netloc}"
    if origin not in CORS_ORIGINS:
        raise HTTPException(status_code=400, detail="Origine de connexion Google non autorisée.")
    redirect_to = f"{origin}/compte"
    params = urllib.parse.urlencode({
        "provider": "google",
        "redirect_to": redirect_to,
    })
    return RedirectResponse(f"{base}/auth/v1/authorize?{params}")


# Supabase redirects back to /compte with tokens in the URL fragment; the frontend
# (AuthCallback) reads them and calls this to establish the httpOnly session.
@api_router.post("/auth/google/session")
def auth_google_session(request: Request, response: Response, payload: dict = None):
    body = payload or {}
    access = body.get("access_token")
    refresh = body.get("refresh_token")
    if not access:
        raise HTTPException(status_code=400, detail="Missing access token")
    set_session_cookies(response, request, access, refresh, int(body.get("expires_in", 3600)))
    return {"user": _user_from_access_token(access)}


def _user_from_access_token(access: str):
    import urllib.request
    base = os.environ['SUPABASE_DB_URL'].rstrip('/').replace('/rest/v1', '')
    key = os.environ['SUPABASE_ANON_KEY']
    req = urllib.request.Request(base + "/auth/v1/user", headers={"apikey": key, "Authorization": "Bearer " + access})
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            data = json.loads(r.read().decode())
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid session")
    return _user_payload(data)


@api_router.get("/giftcards")
async def get_giftcards():
    return {"amounts": GIFT_CARD_AMOUNTS}


@api_router.get("/catering")
async def get_catering():
    return {"categories": CATERING}


@api_router.post("/catering-requests")
async def catering_request(req: CateringRequest):
    doc = {
        "id": str(uuid.uuid4()),
        "reference": f"EV-{uuid.uuid4().hex[:6].upper()}",
        **req.model_dump(),
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    sb.table("catering_requests").insert(doc).execute()
    return {"request": doc}


@api_router.get("/locations")
async def get_locations():
    available = [{"id": l["slug"], **l, "available": True} for l in LOCATIONS]
    unavailable = [
        {"id": l["slug"], **l, "address": None, "phone": None, "hours": None, "available": False}
        for l in UNAVAILABLE_LOCATIONS
    ]
    return {"locations": available + unavailable}


@api_router.post("/orders")
async def create_order(payload: OrderCreate):
    try:
        validate_online_order(payload.pickup_time)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    slugs = [line.id for line in payload.items]
    rows = sb.table("menu_items").select("id,slug,name,price").in_("slug", slugs).execute().data
    by_slug = {r["slug"]: r for r in rows}
    lines = []
    subtotal = 0.0
    for line in payload.items:
        item = by_slug.get(line.id)
        if not item:
            raise HTTPException(status_code=400, detail="Article inconnu.")
        line_total = round(item["price"] * line.qty, 2)  # prices always come from the DB, never the client
        subtotal += line_total
        lines.append({
            "id": str(uuid.uuid4()), "menu_item_id": item["id"], "item_slug": item["slug"], "name": item["name"],
            "price": item["price"], "qty": line.qty, "line_total": line_total,
        })
    subtotal = round(subtotal, 2)
    tps = round(subtotal * TPS_RATE, 2)
    tvq = round(subtotal * TVQ_RATE, 2)
    total = round(subtotal + tps + tvq, 2)
    order = sb.table("orders").insert({
        "id": str(uuid.uuid4()),
        "order_number": f"CG-{uuid.uuid4().hex[:6].upper()}",
        "name": payload.name, "phone": payload.phone, "email": payload.email,
        "location": payload.location, "pickup_time": payload.pickup_time, "notes": payload.notes,
        "subtotal": subtotal, "tps": tps, "tvq": tvq, "total": total,
        "payment_method": payload.payment_method,
        "payment_status": "pay_at_pickup" if payload.payment_method == "pickup" else "pending",
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }).execute().data[0]
    for line in lines:
        line["order_id"] = order["id"]
    sb.table("order_items").insert(lines).execute()
    order["order_items"] = lines
    return {"order": order_dict(order)}


@api_router.get("/orders/{order_number}")
async def get_order(order_number: str = PathParam(pattern=ORDER_NO_RX)):
    res = sb.table("orders").select("*, order_items(*)").eq("order_number", order_number).limit(1).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Commande introuvable")
    return {"order": public_order_dict(res.data[0])}


@api_router.post("/payments/checkout")
async def create_checkout(payload: CheckoutCreate, request: Request):
    origin = safe_origin(request, payload.origin_url)
    res = sb.table("orders").select("*").eq("order_number", payload.order_number).limit(1).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Commande introuvable")
    order = res.data[0]
    if order["payment_status"] == "paid":
        raise HTTPException(status_code=400, detail="Cette commande est déjà payée.")
    session = stripe.checkout.Session.create(
        line_items=[{
            "price_data": {
                "currency": "cad",
                "unit_amount": int(round(order["total"] * 100)),
                "product_data": {"name": f"Commande Casa Grecque {order['order_number']}"},
            },
            "quantity": 1,
        }],
        mode="payment",
        success_url=f"{origin}/payment/success?session_id={{CHECKOUT_SESSION_ID}}",
        cancel_url=f"{origin}/payment/cancel",
        metadata={"order_number": order["order_number"]},
    )
    sb.table("orders").update({"stripe_session_id": session.id}).eq("id", order["id"]).execute()
    return {"checkout_url": session.url, "session_id": session.id}


@api_router.get("/payments/status/{session_id}")
async def payment_status(session_id: str = PathParam(pattern=SESSION_RX)):
    res = sb.table("orders").select("*").eq("stripe_session_id", session_id).limit(1).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Transaction introuvable")
    order = res.data[0]
    if order["payment_status"] != "paid" and session_id.startswith("demo_"):
        sb.table("orders").update({"payment_status": "paid", "status": "confirmed"}).eq("id", order["id"]).execute()
        order["payment_status"] = "paid"
        order["status"] = "confirmed"
    if order["payment_status"] != "paid" and session_id.startswith("cs_"):
        try:
            s = stripe.checkout.Session.retrieve(session_id)
            if s.payment_status == "paid":
                sb.table("orders").update({"payment_status": "paid", "status": "confirmed"}).eq("id", order["id"]).execute()
                order["payment_status"] = "paid"
                order["status"] = "confirmed"
        except stripe.error.StripeError:
            pass
    return {
        "session_id": session_id,
        "status": order["status"],
        "payment_status": order["payment_status"],
        "order_number": order["order_number"],
    }


@api_router.post("/payments/demo-checkout")
async def demo_checkout(payload: DemoPayCreate, request: Request):
    origin = safe_origin(request, payload.origin_url)
    res = sb.table("orders").select("*").eq("order_number", payload.order_number).limit(1).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Commande introuvable")
    order = res.data[0]
    if order["payment_status"] == "paid":
        raise HTTPException(status_code=400, detail="Cette commande est déjà payée.")
    digits = "".join(c for c in payload.card_number if c.isdigit())
    if len(digits) < 12:
        raise HTTPException(status_code=400, detail="Numéro de carte invalide.")
    session_id = f"demo_{uuid.uuid4().hex[:24]}"
    sb.table("orders").update({"stripe_session_id": session_id}).eq("id", order["id"]).execute()
    return {"checkout_url": f"{origin}/payment/success?session_id={session_id}", "session_id": session_id}


@api_router.post("/stripe/webhook")
async def stripe_webhook(request: Request):
    if not STRIPE_WEBHOOK_SECRET:
        raise HTTPException(status_code=503, detail="Webhook non configuré")
    payload = await request.body()
    if len(payload) > 512 * 1024:
        raise HTTPException(status_code=413, detail="Payload trop volumineux")
    sig = request.headers.get("stripe-signature", "")
    try:
        event = stripe.Webhook.construct_event(payload, sig, STRIPE_WEBHOOK_SECRET)
    except (stripe.error.SignatureVerificationError, ValueError):
        logger.warning("Rejected Stripe webhook: invalid signature or payload")
        raise HTTPException(status_code=400, detail="Invalid signature")
    obj, t = event["data"]["object"], event["type"]
    if t in ("checkout.session.completed", "checkout.session.async_payment_succeeded"):
        sb.table("orders").update({"payment_status": "paid", "status": "confirmed"}).eq("stripe_session_id", obj["id"]).neq("payment_status", "paid").execute()
    elif t in ("checkout.session.async_payment_failed", "checkout.session.expired"):
        sb.table("orders").update({"payment_status": "failed"}).eq("stripe_session_id", obj["id"]).execute()
    return {"status": "ok"}


@api_router.post("/reservations")
async def create_reservation(res: ReservationCreate):
    try:
        validate_reservation_time(res.date, res.time)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    doc = {
        "id": str(uuid.uuid4()),
        "confirmation": f"RS-{uuid.uuid4().hex[:6].upper()}",
        "name": res.name, "phone": res.phone, "email": res.email, "location": res.location,
        "date": res.date, "time": res.time, "guests": res.guests, "notes": res.notes,
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    sb.table("reservations").insert(doc).execute()
    return {"reservation": doc}


@api_router.post("/club")
async def club_signup(signup: ClubSignup):
    existing = sb.table("club_members").select("id").eq("email", signup.email).limit(1).execute()
    if existing.data:
        return {"message": "Vous êtes déjà membre du Club Casa!"}
    sb.table("club_members").insert({
        "id": str(uuid.uuid4()), "name": signup.name, "email": signup.email,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }).execute()
    return {"message": "Bienvenue au Club Casa! Vous recevrez nos offres exclusives."}


# ---------------------------------------------------------------- admin routes (server-side permission check on every route)
admin_router = APIRouter(prefix="/api/admin", dependencies=[Depends(require_admin)])


@admin_router.get("/verify")
async def admin_verify():
    return {"ok": True}


@admin_router.get("/orders")
async def admin_orders():
    res = sb.table("orders").select("*, order_items(*)").order("created_at", desc=True).limit(100).execute()
    return {"orders": [order_dict(o) for o in res.data]}


@admin_router.get("/reservations")
async def admin_reservations():
    res = sb.table("reservations").select("*").order("created_at", desc=True).limit(100).execute()
    return {"reservations": res.data}


@admin_router.get("/catering")
async def admin_catering():
    res = sb.table("catering_requests").select("*").order("created_at", desc=True).limit(100).execute()
    return {"requests": res.data}


@admin_router.post("/orders/{order_number}/status")
async def admin_update_order(payload: StatusUpdate, order_number: str = PathParam(pattern=ORDER_NO_RX)):
    res = sb.table("orders").update({"status": payload.status}).eq("order_number", order_number).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Commande introuvable")
    return {"order_number": order_number, "status": payload.status}


@admin_router.post("/reservations/{confirmation}/status")
async def admin_update_reservation(payload: StatusUpdate, confirmation: str = PathParam(pattern=RESA_NO_RX)):
    res = sb.table("reservations").update({"status": payload.status}).eq("confirmation", confirmation).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Réservation introuvable")
    return {"confirmation": confirmation, "status": payload.status}


app.include_router(api_router)
app.include_router(admin_router)

# ---------------------------------------------------------------- middleware
# The web app calls the API on its own origin, so CORS only needs to allow explicitly listed origins.
CORS_ORIGINS = [o.strip().rstrip('/') for o in os.environ.get('CORS_ORIGINS', '').split(',') if o.strip() and o.strip() != '*']
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=bool(CORS_ORIGINS),
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "X-Admin-Key"],
    max_age=600,
)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RateLimitMiddleware)
