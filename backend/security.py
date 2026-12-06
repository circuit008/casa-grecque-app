"""Security helpers: rate limiting, admin guard, session cookies, client IP, log hygiene."""
import hmac
import logging
import os
import re
import threading
import time
from collections import defaultdict, deque
from typing import Deque, Dict, Optional, Tuple

from fastapi import HTTPException, Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse

log = logging.getLogger("security")


# ---------------------------------------------------------------- client IP
TRUSTED_PROXY_HOPS = int(os.environ.get("TRUSTED_PROXY_HOPS", "2"))


def client_ip(request: Request) -> str:
    """Client IP behind the platform proxies.

    The platform appends to X-Forwarded-For (client-supplied values stay on the left), so the real
    client is the entry just before the last TRUSTED_PROXY_HOPS proxies; the leftmost one is spoofable.
    """
    parts = [p.strip() for p in request.headers.get("x-forwarded-for", "").split(",") if p.strip()]
    if parts:
        ip = parts[-(TRUSTED_PROXY_HOPS + 1)] if len(parts) > TRUSTED_PROXY_HOPS else parts[0]
        return ip[:64]
    return request.client.host if request.client else "unknown"


# ---------------------------------------------------------------- rate limiting
class SlidingWindowLimiter:
    """Thread-safe in-memory sliding-window limiter (single uvicorn worker)."""

    def __init__(self) -> None:
        self._hits: Dict[str, Deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()
        self._last_sweep = time.monotonic()

    def hit(self, key: str, limit: int, window: float) -> Tuple[bool, int]:
        now = time.monotonic()
        with self._lock:
            q = self._hits[key]
            while q and q[0] <= now - window:
                q.popleft()
            if len(q) >= limit:
                return False, max(1, int(q[0] + window - now) + 1)
            q.append(now)
            if now - self._last_sweep > 300:
                self._sweep(now)
            return True, 0

    def count(self, key: str, window: float) -> int:
        now = time.monotonic()
        with self._lock:
            q = self._hits.get(key)
            if not q:
                return 0
            while q and q[0] <= now - window:
                q.popleft()
            return len(q)

    def _sweep(self, now: float) -> None:
        self._last_sweep = now
        for k in [k for k, q in self._hits.items() if not q or q[-1] < now - 3600]:
            del self._hits[k]


limiter = SlidingWindowLimiter()

# (method, path regex, bucket name, limit, window seconds) — first match wins, the global rule always applies too.
RATE_RULES = [
    ("POST", re.compile(r"^/api/auth/(login|signup)$"), "auth", 10, 300),
    ("POST", re.compile(r"^/api/(orders|reservations|club|catering-requests)$"), "forms", 20, 300),
    ("POST", re.compile(r"^/api/payments/"), "payments", 20, 300),
    ("POST", re.compile(r"^/api/stripe/webhook$"), "webhook", 120, 60),
    ("*", re.compile(r"^/api/admin/"), "admin", 120, 60),
    ("GET", re.compile(r"^/api/orders/"), "order-lookup", 60, 60),
]
GLOBAL_LIMIT = (300, 60)  # every /api request, per IP


class RateLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        path = request.url.path
        if not path.startswith("/api") or request.method == "OPTIONS":
            return await call_next(request)
        ip = client_ip(request)
        ok, retry = limiter.hit(f"global:{ip}", *GLOBAL_LIMIT)
        if ok:
            for method, rx, bucket, limit, window in RATE_RULES:
                if (method == "*" or method == request.method) and rx.match(path):
                    ok, retry = limiter.hit(f"{bucket}:{ip}", limit, window)
                    break
        if not ok:
            log.warning("Rate limit exceeded on %s %s", request.method, path)
            return JSONResponse(
                {"detail": "Trop de requêtes. Réessayez dans quelques instants."},
                status_code=429,
                headers={"Retry-After": str(retry)},
            )
        return await call_next(request)


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        if request.url.path.startswith("/api"):
            response.headers.setdefault("X-Content-Type-Options", "nosniff")
            response.headers.setdefault("X-Frame-Options", "DENY")
            response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
            response.headers.setdefault("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")
            if request.url.path.startswith(("/api/auth", "/api/admin")):
                response.headers["Cache-Control"] = "no-store"
        return response


# ---------------------------------------------------------------- admin guard
ADMIN_FAIL_LIMIT = (10, 900)  # 10 wrong keys per 15 min per IP, then locked out


def require_admin(request: Request) -> None:
    """FastAPI dependency: every /api/admin route must present the server-side ADMIN_SECRET."""
    secret = os.environ.get("ADMIN_SECRET", "")
    if len(secret) < 16:
        # fail closed: no admin access at all until a strong secret is configured
        raise HTTPException(status_code=503, detail="Administration non configurée.")
    ip = client_ip(request)
    if limiter.count(f"admin-fail:{ip}", ADMIN_FAIL_LIMIT[1]) >= ADMIN_FAIL_LIMIT[0]:
        raise HTTPException(status_code=429, detail="Trop de tentatives. Réessayez plus tard.")
    supplied = request.headers.get("x-admin-key", "")
    if not supplied or not hmac.compare_digest(supplied.encode(), secret.encode()):
        limiter.hit(f"admin-fail:{ip}", 10**6, ADMIN_FAIL_LIMIT[1])
        log.warning("Rejected admin request (bad or missing key) on %s", request.url.path)
        raise HTTPException(status_code=401, detail="Clé administrateur invalide.")


# ---------------------------------------------------------------- session cookies
ACCESS_COOKIE = "cg_at"
REFRESH_COOKIE = "cg_rt"
COOKIE_PATH = "/api"


def _cookie_secure(request: Request) -> bool:
    proto = request.headers.get("x-forwarded-proto", request.url.scheme)
    return proto == "https" or request.url.hostname not in ("localhost", "127.0.0.1")


def set_session_cookies(response, request: Request, access: str, refresh: Optional[str], expires_in: int) -> None:
    secure = _cookie_secure(request)
    response.set_cookie(ACCESS_COOKIE, access, max_age=max(60, int(expires_in)), httponly=True,
                        secure=secure, samesite="lax", path=COOKIE_PATH)
    if refresh:
        response.set_cookie(REFRESH_COOKIE, refresh, max_age=60 * 60 * 24 * 30, httponly=True,
                            secure=secure, samesite="lax", path=COOKIE_PATH)


def clear_session_cookies(response, request: Request) -> None:
    secure = _cookie_secure(request)
    for name in (ACCESS_COOKIE, REFRESH_COOKIE):
        response.delete_cookie(name, path=COOKIE_PATH, secure=secure, httponly=True, samesite="lax")


# ---------------------------------------------------------------- log hygiene
_EMAIL_RX = re.compile(r"[A-Za-z0-9._%+-]+(@|%40)[A-Za-z0-9.-]+\.[A-Za-z]{2,}")


class RedactFilter(logging.Filter):
    """Masks e-mail addresses in any log line that still contains one."""

    def filter(self, record: logging.LogRecord) -> bool:
        try:
            msg = record.getMessage()
        except Exception:
            return True
        if _EMAIL_RX.search(msg):
            record.msg = _EMAIL_RX.sub("[email]", msg)
            record.args = ()
        return True


def configure_logging() -> None:
    # supabase/httpx log every request URL at INFO — URLs contain filters such as email=eq.<address>
    for name in ("httpx", "httpcore", "hpack", "postgrest", "supabase", "stripe"):
        logging.getLogger(name).setLevel(logging.WARNING)
    f = RedactFilter()
    for name in ("", "uvicorn", "uvicorn.access", "uvicorn.error", "server", "security"):
        lg = logging.getLogger(name)
        if not any(isinstance(x, RedactFilter) for x in lg.filters):
            lg.addFilter(f)
    for h in logging.getLogger().handlers + logging.getLogger("uvicorn.access").handlers:
        if not any(isinstance(x, RedactFilter) for x in h.filters):
            h.addFilter(f)
