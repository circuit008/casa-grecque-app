# Casa Grecque — Mobile Demo App

A mobile-first web app (PWA) for **Casa Grecque**, the Quebec Greek-restaurant chain. Guests can browse the full menu, order takeout, pay with a demo card, book a table, buy gift cards, request catering, and create an account; staff manage orders and reservations from a locked admin screen.

> **Demo only.** All orders, reservations and sign-ups are demo data written to the owner's own Supabase project — never to the real restaurant's systems. Card payments run in a fake auto-approve demo mode (no real money).

---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Project structure — what every file does](#project-structure--what-every-file-does)
  - [Frontend](#frontend)
  - [Backend](#backend)
- [Run it locally](#run-it-locally)
- [Environment variables](#environment-variables)
- [Database setup](#database-setup)
- [Security](#security)
- [Manual check](#manual-check)
- [Known limitations](#known-limitations)

---

## Features

| Area | What it does |
|------|--------------|
| **Menu** | 11 real categories from casagrecque.ca (Entrées, Grillades, Poissons, Salades, Pâtes, Duos terre et mer, Assiettes à partager, Desserts, Repas pour enfants, Menu midi, Boissons) — 70+ dishes with photos, descriptions and CAD prices. |
| **Cart & checkout** | Choose the restaurant before entering checkout details; only Sherbrooke East currently accepts orders. Quebec taxes (TPS 5% + TVQ 9.975%) are computed server-side, with pay-at-pickup or a demo card flow. Online ordering runs Tuesday–Friday 15:00–20:30 and Saturday–Sunday 12:00–20:30 (closed Monday). |
| **Order history** | Guests see past orders on their phone and can re-order in one tap. Signed-in users see history from their account. |
| **More & favorites** | A More hub links to restaurant locations, support, order history, favorites, food information, and policies. Favorites are saved on the current device; no Supabase table is needed. |
| **Locations** | Find the closest currently available Casa using device location or a Canadian postal code. The active address is 5787 Rue Sherbrooke E, Montréal, QC H1N 3R5; other listed locations are temporarily unavailable. |
| **Reservations** | Choose a restaurant first. Reservations require 48 hours' notice and are limited to Tuesday–Friday 15:00–20:30 and Saturday–Sunday 12:00–20:30 (closed Monday); the server enforces the rules. |
| **Gift cards** | Pick an amount ($25/$50/$75/$100) and "buy" (demo). |
| **Catering (Le Traiteur)** | Full catering menu + a group-event request form. |
| **Accounts** | Google or email/password sign-up and login via Supabase Auth (email confirmation supported). Session kept in a secure httpOnly cookie. |
| **Admin** | Staff screen (locked by an admin key) to list orders/reservations and update statuses (Reçue → Prête, etc.). |
| **PWA** | Installable to the phone home screen with the Greek-key emblem as its app icon; app-shell caching; offline banner. |

## Tech stack

| Layer | Choice | Why |
|-------|--------|-----|
| Frontend | React 19 (Create React App) + Tailwind CSS | Fast mobile UI; public content is read directly from Supabase. |
| Backend | FastAPI (Python) | Async, typed, auto-validated API. |
| Database | Supabase (PostgreSQL) via PostgREST | Free hosted Postgres + Auth + Row-Level Security. |
| Auth | Supabase Auth (email/password) | Secure bcrypt password hashing, email confirmation, httpOnly session cookie set by our backend. |
| State | React Context (`CartContext`, `AuthContext`, `FavoritesContext`) | Shared cart, session, and device-local favorites. |
| Payments | Supabase-backed demo checkout | No real card is charged. |
| Icons/UI | lucide-react, sonner toasts, custom brand CSS | Matches Casa Grecque orange/cream brand. |

## Architecture

```
Phone browser (PWA)
   │  HTTPS, same origin
   ▼
React frontend (frontend/)  ── static build served by CRA / platform
   ├── public reads → Supabase PostgREST (anon key + read-only RLS)
   └── protected operations → {REACT_APP_BACKEND_URL}/api/...
                                  ▼
                              FastAPI backend (backend/server.py)
                                  ├── security.py → request limits, admin access, sessions, headers
                                  ├── database.py → Supabase client (service-role key; server-only)
                                  ├── seed_data.py → menu/promos/locations/catering content
                                  └── demo checkout + payment status
                                      │
                                      ▼
                                  Supabase (PostgreSQL)
   ├── tables: menu_categories, menu_items, promos, locations,
   │           orders, order_items, reservations, club_members, catering_requests
   └── Supabase Auth (email/password users)
```

The browser reads menu and promo data directly from Supabase using the public anon key and read-only RLS policies. The single active restaurant and temporarily unavailable locations are app configuration so checkout, reservations, and the locator stay consistent. Orders, reservations, accounts, admin actions, and demo payment status go through FastAPI and Supabase. The demo payment flow does not charge a card.

---

## Project structure — what every file does

### Frontend (`frontend/src/`)

**App shell & entry**
- `index.js` — React root; mounts `<App/>`; registers the service worker in production.
- `App.js` — top-level router: wraps everything in cart, favorites, auth, and language providers; defines every route and scrolls to the top on navigation.
- `index.css` — brand design tokens (CSS variables for the orange/cream palette), the Fredoka display font, keyframe animations (hero reveal, marquee, scroll-reveal) and smooth-scroll helpers.
- `api.js` — single place for data calls: public menu/promos are read from Supabase, restaurant availability comes from app configuration, and protected operations use the backend. Components never build URLs themselves.

**Context (`context/`)**
- `CartContext.js` — cart state (items, quantities, subtotal) with `addItem`, `updateQty`, `removeItem`, `clearCart`; shows a toast on add.
- `AuthContext.js` — the signed-in user, kept **in memory only** (no token in localStorage); `signIn` / `signOut`. The session itself lives in an httpOnly cookie set by the backend.
- `FavoritesContext.js` — favorite menu-item IDs stored in this browser's localStorage; favorites do not sync across devices.

**Components (`components/`)**
- `AppShell.js` — the mobile frame: sticky `Header`, bottom tab bar (Accueil, Menu, Réserver, Offres, Panier, Plus), offline banner, cart badge. Language selection is in the More page.
- `Media.js` — image helpers: dish photo / logo fallback, looping hero carousel, sliders, promo cards.
- `lib/images.js` — remote artwork (home banners, content logos, kids page) as Supabase Storage paths. The bundled header wordmark and app icons live in `public/icons/`. Change `IMAGES_BASE` to move buckets.

**Pages (`pages/`)** — one screen per file
- `HomePage.js` — hero (rotating banner + Casa Grecque logo), marquee, "Apportez votre vin" card, slidable food-menu carousel, offers, gift-card and catering promotions, Club Casa, and location details.
- `MenuPage.js` — dedicated dish search with typo-tolerant suggestions across categories, quick links to the kids menu, gift cards, and catering, sticky food-category pills, dish cards, and add-to-cart detail sheet.
- `KidsMenuPage.js` — the kids' menu screen (linked from the kids promo card).
- `CartPage.js` — cart line items, choose-location-first checkout, Quebec tax totals, payment-method picker (pay-at-pickup vs demo card), order-hours enforcement, and confirmation.
- `OrdersPage.js` — order history (device-local for guests, account-based when signed in) with one-tap reorder and live "Prête à ramasser!" status.
- `MorePage.js` — the More hub with sign-in/profile, restaurant links, order history, favorites, policies, language selection, and app footer.
- `FavoritesPage.js` — saved menu items with remove and add-to-cart actions.
- `AllergensPage.js` — cautious ingredient highlights plus the official Casa Grecque allergen PDF; the highlights themselves are not a complete allergen declaration.
- `LegalPage.js` — policy sections and cookie information. Official policy copy and social URLs must be supplied before publication.
- `ReservationPage.js` — table-booking form + confirmation; enforces the 48-hour rule and restaurant hours.
- `OffersPage.js` — promos list + Club Casa email signup.
- `GiftCardsPage.js` — gift-card visual + amount picker + demo purchase.
- `CateringPage.js` — Le Traiteur catering menu (collapsible sections) + group-event request form.
- `AccountPage.js` — sign-up / sign-in forms.
- `AdminPage.js` — staff screen: asks for the admin key, then lists orders & reservations with status buttons.
- `PaymentResultPage.js` — success/cancel screens after payment; polls the backend until the order is marked paid.
- `InfoPage.js` — about text, location finder (device location or postal code), available/unavailable locations, tap-to-call, franchise link, and `/admin`.

**Lib (`lib/`)**
- `orderHistory.js` — guest order history in `localStorage` (`getOrderHistory`, `saveOrderToHistory`, `updateOrderStatus`).
- `utils.js` — small shared helpers.

### Backend (`backend/`)

- `server.py` — the whole API. Defines the FastAPI app, every `/api/*` route, request/response models (Pydantic), location and business-hours validation, tax calculation, order/reservation/club/catering creation, Supabase-Auth signup/login (issues the httpOnly session cookie), demo payment status, and admin endpoints.
- `security.py` — all the protection in one module: the `RateLimitMiddleware`, `SecurityHeadersMiddleware`, httpOnly cookie helpers (`set_session_cookies`, `clear_session_cookies`), the `require_admin` dependency (checks `ADMIN_SECRET`, with lockout after repeated wrong keys), and log scrubbing.
- `database.py` — creates the backend Supabase client from `SUPABASE_DB_URL` and the server-only `SUPABASE_SERVICE_ROLE_KEY`. Public menu and promo reads are made directly from the frontend under read-only RLS policies.
- `seed_data.py` — Casa Grecque reference data: `MENU`, `PROMOS`, `LOCATIONS`, `GIFT_CARD_AMOUNTS`, and `CATERING`. The backend does not automatically seed or sync Supabase on startup; existing database rows are preserved.
- `requirements.txt` — pinned Python dependencies.
- `requirements-render.txt` — only the runtime dependencies needed to run the API on Render.

---

## Run it locally

**Prerequisites:** Python 3.11+, Node 18+ (with Yarn), and a free [Supabase](https://supabase.com) project.

### 1. Clone & install

```bash
git clone <your-private-repo-url>.git
cd casa-grecque

# Backend
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt

# Frontend (new terminal)
cd frontend
yarn install
```

### 2. Configure Supabase

Use the Supabase project whose tables, RLS policies, and public `images` Storage bucket are already configured. The local SQL setup and image-upload files were removed after setup. A new Supabase project needs equivalent tables, policies, and Storage assets configured before the app can work.

`backend/migrations/001_sync_auth_profiles.sql` records a schema change applied to the existing project through the Supabase SQL editor (not the CLI migration history). It adds an address column and syncs new users and future profile edits without backfilling existing rows. Do not reapply it to that project; review and obtain explicit database-change approval before applying it elsewhere. Creating accounts or editing profiles writes to `profiles`.

`backend/migrations/002_expire_demo_orders.sql` was applied to the existing project through the Supabase SQL editor (not the CLI migration history). It enables `pg_cron` and schedules a job every minute to cancel pending, unpaid card orders at least 30 minutes old, including existing orders; it retains the records. The backend rejects expired or cancelled demo checkouts. A sleeping backend does not run the job; Supabase does. Do not reapply without reviewing the existing scheduled job and obtaining explicit approval for database changes.

### 3. Configure environment variables

```bash
# Backend
cp backend/.env.example backend/.env
#   → fill SUPABASE_DB_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, ADMIN_SECRET, CORS_ORIGINS

# Frontend
cp frontend/.env.example frontend/.env
#   → set REACT_APP_SUPABASE_URL, REACT_APP_SUPABASE_ANON_KEY, REACT_APP_BACKEND_URL
```

### 4. Start both servers

```bash
# Backend (from backend/, venv active)
uvicorn server:app --reload --port 8001

# Frontend (from frontend/)
yarn start        # → http://localhost:3000
```

Open **http://localhost:3000**. To open the admin screen, go to **Infos → Accès restaurant** and enter your `ADMIN_SECRET`.

## Google sign-in and phone installation

This project is a mobile-first web app with PWA support, not an Expo/React Native app. Use a Google **Web application** OAuth client:

1. In Google Cloud, add `http://localhost:3000` as a development JavaScript origin. After deployment, add the app's HTTPS origin too, without a path.
2. Set the authorized redirect URI to the callback URL shown by Supabase under **Authentication → Providers → Google**. It is usually `https://<project-ref>.supabase.co/auth/v1/callback`.
3. Enter the Google Client ID and Client Secret in Supabase's Google provider settings. In Supabase **URL Configuration**, allow `http://localhost:3000/compte` and, after deployment, `https://<app-domain>/compte`.
4. Configure the backend's Supabase variables and `CORS_ORIGINS` for the frontend origin. Google credentials belong in Supabase; do not put the Google Client Secret in frontend variables or `backend/.env`.

To install the web app, deploy the frontend and backend over HTTPS, set `REACT_APP_BACKEND_URL` to a backend URL reachable by the phone (not `localhost`), and include the deployed frontend origin in `CORS_ORIGINS`. Open the site on the phone and choose **Add to Home Screen** (iPhone/Safari) or **Install app** (Android/Chrome).

### Android debug build (in progress)

The Capacitor Android project bundles the frontend under `com.casagrecque.demo`. Sign-in and navigation have been checked on a device; live checkout has not been tested end-to-end. From PowerShell in `frontend`, configure the public Supabase variables in `.env`, then run:

```powershell
$env:REACT_APP_BACKEND_URL = 'https://your-backend.example'
$env:REACT_APP_WEB_ORIGIN = 'https://your-frontend.example'
corepack yarn build
corepack yarn capacitor sync android
cd android
.\gradlew.bat assembleDebug
```

Set `JAVA_HOME` and `ANDROID_HOME` to the Android Studio JDK and Android SDK if necessary. Android Back closes the current search or item sheet first, then follows parent screens to Home and exits from Home; unsaved account edits require confirmation before they are discarded. The web origin must be allowed by the backend for demo checkout. Google sign-in requires `com.casagrecque.demo://login-callback` in Supabase's allowed redirect URLs; it has been added to the existing project with approval. Obtain approval before modifying any other shared or production project. The Android sign-in uses an external browser and PKCE. If Android terminates the app during sign-in, retry the sign-in flow. The resulting debug APK must not be considered ready until sign-in, sessions, checkout, navigation, permissions, and links have been tested on Android without creating unapproved production records.

---

## Environment variables

See `backend/.env.example` and `frontend/.env.example` — every variable is documented there with where to get it. **Never commit a real `.env`**; both are git-ignored.

The most important ones:

| Variable | Where | Purpose |
|----------|-------|---------|
| `SUPABASE_DB_URL` | backend | Your Supabase project REST URL. |
| `SUPABASE_ANON_KEY` | backend + frontend | Public anon key for Auth and read-only content access. |
| `SUPABASE_SERVICE_ROLE_KEY` | backend | Server-only access for protected database operations. Never put this in frontend config. |
| `ADMIN_SECRET` | backend | Unlocks the admin API + screen. |
| `CORS_ORIGINS` | backend | Exact list of allowed frontend origins. |
| `REACT_APP_SUPABASE_URL` | frontend | Supabase project URL for public content reads. |
| `REACT_APP_SUPABASE_ANON_KEY` | frontend | Public key; access is constrained by Supabase RLS policies. |
| `REACT_APP_BACKEND_URL` | frontend | Backend URL for protected operations. |
| `REACT_APP_FACEBOOK_URL` | frontend (optional) | Override the verified official Facebook profile URL shown on the More page. |
| `REACT_APP_INSTAGRAM_URL` | frontend (optional) | Override the verified official Instagram profile URL shown on the More page. |

## Database setup

- The app expects the Supabase tables and RLS policies to already exist. Public menu, promo, and location reads use the anon key; protected operations use the backend service-role key.
- The backend requires `SUPABASE_SERVICE_ROLE_KEY` for protected operations. Keep it only in `backend/.env`; never add it to frontend variables.
- Demo checkout records its simulated session in the existing `orders.stripe_session_id` column for compatibility. It does not call Stripe, charge a card, or require a separate payment table.

## Security

This app was hardened as part of the project:

- **Admin routes** require a server-checked admin key; repeated wrong keys lock out.
- **Sessions** use an httpOnly cookie — no auth token in localStorage or the URL.
- **Passwords** are hashed by Supabase Auth (bcrypt); the app never stores them.
- **Rate limiting** on logins, orders and general traffic.
- **CORS** locked to explicit origins (no `*` with credentials).
- **Demo checkout** only records a simulated payment in Supabase; it never charges a card and redirects only to the app origin.
- **Input validation** on every form (email, phone, dates, quantities); prices always come from the database, never the client.
- **SQL injection**: all DB access via the parameterized Supabase client.
- **XSS**: React escapes output by default; no `dangerouslySetInnerHTML`.
- **Secrets** stay server-side in `backend/.env`. The frontend includes only the public anon key, constrained by RLS; never expose the service-role key.
- Emails are kept out of server logs; API docs and debug mode are disabled.

## Manual check

Browse the menu → add to cart → demo-pay (card `4242 4242 4242 4242`) → see it in Commandes → open Infos → Accès restaurant → enter the admin key → mark the order "Prête".

## Known limitations

- **Demo payment** auto-approves any card — disable before taking real payments.
- **Order history for guests** is stored only on that device (localStorage); it doesn't follow them across devices unless they sign in.
- **Guest/admin model** is a single shared admin key, not per-user staff roles.
- All pictures are self-hosted in your Supabase Storage (see **Images** below); nothing is loaded from casagrecque.ca any more.

---

*Independent demonstration project. Not affiliated with or endorsed by Casa Grecque / MTY Group.*

## Images (self-hosted in Supabase Storage)

Every food photo, category tile, promo picture, home banner and logo lives in **your** Supabase project, public bucket **`images`**. File names are human-readable:

| Folder in bucket `images` | What it is | Referenced from |
|---|---|---|
| `menu/dishes/<dish-slug>.webp` | photo of each dish (slug = `"slug"` in `seed_data.py`) | `backend/seed_data.py` |
| `menu/categories/<category-slug>.webp` | "Notre menu" tiles | `backend/seed_data.py` |
| `promos/<promo-slug>.webp` / `byow.png` | "Offres du moment" cards | `backend/seed_data.py` |
| `banners/home-<name>-mobile.webp` / `-desktop.webp` | rotating home banners (phone / desktop artwork) | `frontend/src/lib/images.js` |
| `banners/kids-menu-hero.webp`, `kids/link-full-menu.webp` | kids menu page | `frontend/src/lib/images.js` |
| `brand/casa-grecque-logo-white.png` / `-black.png` | real Casa Grecque logo (header / no-photo dishes) | `frontend/src/lib/images.js` |
| `brand/logo-tile-no-photo.png` | logo tile stored in the DB for dishes without a photo | `backend/seed_data.py` (`LOGO_TILE`) |

**Swap a picture (no code change):** Supabase dashboard → Storage → `images` → upload a new file with the *same name* (browsers may cache the old one for about an hour).
**Use a different file name:** update the relevant existing database row in Supabase for dishes/categories/promos, or change the path in `frontend/src/lib/images.js` for banners/logos. Editing `seed_data.py` alone does not modify existing Supabase records.
The app loads images from Supabase Storage; the local upload helper and source-image backups have been removed. Keep the existing Storage assets in place. Favicon and app icons stay in `frontend/public` because browsers need them on the app's own domain.

