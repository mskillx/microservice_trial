# SaaS Dashboard

Production-ready full-stack SaaS starter with Google OAuth, token-based feature usage, drag-and-drop dashboard widgets, background jobs, and Stripe payments.

## Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router), TailwindCSS, Zustand, React Query |
| Backend | FastAPI, SQLAlchemy (async), Alembic |
| Background Jobs | Celery + Redis |
| Database | PostgreSQL 16 |
| Payments | Stripe Checkout |
| Proxy | Nginx |
| Container | Docker + Docker Compose |

---

## Project Structure

```
.
├── docker-compose.yml
├── .env.example
├── nginx/
│   ├── Dockerfile
│   └── nginx.conf              # reverse proxy: /api → backend, / → frontend
├── frontend/
│   ├── Dockerfile              # multi-stage: deps → builder → runner
│   └── src/
│       ├── app/
│       │   ├── login/          # Google OAuth login page
│       │   ├── dashboard/      # main dashboard + settings + billing
│       │   └── providers.tsx   # React Query provider
│       ├── components/
│       │   ├── layout/         # Sidebar, DashboardLayout
│       │   └── widgets/        # WidgetGrid, AnalyticsWidget, TextGeneratorWidget, ChartWidget
│       ├── store/              # Zustand global state
│       ├── lib/                # axios client with auto token refresh
│       └── types/              # shared TypeScript interfaces
└── backend/
    ├── Dockerfile              # multi-stage: base → production
    ├── requirements.txt
    ├── alembic/
    │   └── versions/001_initial.py
    └── app/
        ├── main.py             # FastAPI app, CORS, router registration
        ├── config.py           # pydantic-settings, all env vars
        ├── database.py         # async SQLAlchemy engine + session
        ├── deps.py             # JWT bearer dependency
        ├── models/             # SQLAlchemy ORM models
        ├── schemas/            # Pydantic request/response schemas
        ├── routers/            # auth, users, widgets, tokens, payments
        ├── services/           # auth JWT, Google OAuth, Stripe
        └── worker/             # Celery app + tasks
```

---

## Quick Start

### 1. Configure environment

```bash
cp .env.example .env
# Edit .env — required values:
#   GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET
#   STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET / price IDs
#   JWT_SECRET_KEY  →  openssl rand -hex 32
#   NEXTAUTH_SECRET →  openssl rand -hex 32
```

### 2. Start all services

```bash
docker compose up --build
```

Open **http://localhost** — Nginx routes `/api/*` → FastAPI and `/*` → Next.js.

### 3. Migrations (auto-run on backend start, but can be run manually)

```bash
docker compose exec backend alembic upgrade head
```

---

## Services

| Service | Port | Purpose |
|---|---|---|
| nginx | 80, 443 | Public entry point, reverse proxy |
| frontend | 3000 (internal) | Next.js SSR |
| backend | 8000 (internal) | FastAPI REST API |
| worker | — | Celery background jobs |
| beat | — | Celery periodic scheduler |
| db | 5432 (internal) | PostgreSQL |
| redis | 6379 (internal) | Broker + result backend |

---

## API Reference

### Auth
| Method | Path | Description |
|---|---|---|
| GET | `/auth/google/url` | Get Google OAuth redirect URL |
| POST | `/auth/google/callback` | Exchange code for JWT tokens |
| POST | `/auth/refresh` | Rotate refresh token |
| POST | `/auth/logout` | Revoke refresh token |
| GET | `/auth/me` | Current user |

### Widgets
| Method | Path | Description |
|---|---|---|
| GET | `/widgets/` | List widgets |
| POST | `/widgets/` | Create widget |
| PATCH | `/widgets/{id}` | Update widget |
| DELETE | `/widgets/{id}` | Soft-delete |
| GET | `/widgets/layout` | Get saved layout |
| PUT | `/widgets/layout` | Persist layout |
| POST | `/widgets/action` | Trigger action (deducts tokens) |

### Tokens & Payments
| Method | Path | Description |
|---|---|---|
| GET | `/tokens/balance` | Current balance |
| GET | `/tokens/transactions` | History |
| POST | `/payments/checkout` | Create Stripe session |
| POST | `/payments/webhook` | Stripe webhook |
| GET | `/payments/history` | Payment history |

---

## Auth Flow

```
Login click → GET /auth/google/url → redirect to Google
Google callback → /login?code=... → POST /auth/google/callback
  → access_token (15 min JWT) + refresh_token (30 day, rotated on use)
  → stored in secure cookies
  → axios auto-refreshes on 401
```

---

## Token System

- New users receive **100 free tokens** on first login
- Widget actions deduct tokens synchronously before the job is queued
- Purchase more via Stripe; webhook credits balance on `checkout.session.completed`

---

## Widget Types

| Type | Default Cost | Description |
|---|---|---|
| `analytics` | 2T | KPI cards — visits, conversion rate, revenue |
| `text_generator` | 5T | Prompt → generated text via background job |
| `chart` | 1T | Area chart with mock time-series data |

All widgets are draggable and resizable via `react-grid-layout`. Layout is persisted per-user.

---

## Background Jobs

`worker` runs Celery backed by Redis. Jobs dispatch from `POST /widgets/action`.

- `run_widget_action` — routes to widget handler, returns structured result
- `cleanup_expired_refresh_tokens` — daily via `beat`

---

## Production Checklist

- [ ] Rotate all secrets (`JWT_SECRET_KEY`, `POSTGRES_PASSWORD`, etc.)
- [ ] Set real Stripe price IDs in `.env`
- [ ] Set `DEBUG=false` in backend config
- [ ] Add SSL certs to `nginx/certs/` and enable HTTPS server block
- [ ] Remove dev bind-mounts (`./backend:/app`) from `docker-compose.yml`
- [ ] Lock `ALLOWED_ORIGINS` to your domain
- [ ] Use external secrets management in production
