# IncidentFlow

**Production-grade incident management and response platform for engineering teams.**

IncidentFlow centralizes incident intake, classification, assignment, tracking, collaboration, and resolution with a full audit trail—built with FastAPI, PostgreSQL, and React.

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                      Frontend (React)                    │
│  - Dashboard │ Incidents │ Detail │ Create │ Users       │
│  Served by nginx • proxies /api/* to backend            │
└──────────────────────┬──────────────────────────────────┘
                       │ HTTP / REST API
┌──────────────────────▼──────────────────────────────────┐
│                 Backend (FastAPI)                        │
│  /api/v1/auth │ /incidents │ /users │ /dashboard        │
│  JWT Auth │ RBAC │ Background Tasks │ Async SQLAlchemy  │
└──────────────────────┬──────────────────────────────────┘
                       │ asyncpg
┌──────────────────────▼──────────────────────────────────┐
│               PostgreSQL 16                              │
│  users │ incidents │ comments │ audit_logs               │
└─────────────────────────────────────────────────────────┘
```

**Directory layout**

```
IncidentFlow/
├── backend/
│   ├── alembic/            # Database migrations
│   ├── api/routes/         # FastAPI route handlers
│   ├── core/               # Config, security, DB session, deps
│   ├── crud/               # DB interaction logic
│   ├── models/             # SQLAlchemy ORM models
│   ├── schemas/            # Pydantic request/response schemas
│   ├── services/           # Background services (notifications)
│   ├── tests/              # pytest test suite
│   ├── main.py             # FastAPI app factory
│   ├── seed.py             # Seed default admin/responder users
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/     # Sidebar, Badges
│   │   ├── context/        # AuthContext
│   │   ├── lib/            # API client
│   │   └── pages/          # Dashboard, Incidents, Detail, Create, Users, Login
│   ├── nginx.conf          # Production nginx config
│   └── Dockerfile
├── .github/workflows/      # CI/CD pipeline
├── docker-compose.yml
└── .env.example
```

---

## Quick Start (Docker)

**Prerequisites:** Docker + Docker Compose

```bash
# 1. Clone the repo
git clone https://github.com/yourorg/incidentflow.git
cd incidentflow

# 2. Copy environment variables
cp .env.example .env
# Edit .env and set a strong SECRET_KEY before production deployment

# 3. Start all services
docker compose up --build -d

# 4. Run database migrations
docker compose exec backend alembic upgrade head

# 5. Seed default users
docker compose exec backend python seed.py

# 6. Open the app
open http://localhost
```

Default credentials after seeding:
| Email | Password | Role |
|---|---|---|
| admin@incidentflow.io | Admin1234! | Admin |
| responder@incidentflow.io | Responder1234! | Responder |

---

## Local Development (Without Docker)

### Backend

```bash
cd backend

# Create virtual environment
python -m venv .venv
.venv\Scripts\activate  # Windows
source .venv/bin/activate  # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Set up .env
copy .env.example .env  # Windows
cp .env.example .env    # macOS/Linux
# Edit DATABASE_URL to point to your local PostgreSQL

# Run migrations
alembic upgrade head

# Seed default users
python seed.py

# Start dev server
uvicorn main:app --reload --port 8000
```

API docs available at: `http://localhost:8000/api/docs`

### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start dev server (proxies /api to localhost:8000)
npm run dev
```

App available at: `http://localhost:3000`

---

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql+asyncpg://...` |
| `SECRET_KEY` | JWT signing secret (change in prod!) | `change-me-in-production` |
| `ALGORITHM` | JWT algorithm | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Token TTL | `1440` (24h) |
| `ENVIRONMENT` | `development` / `production` | `production` |
| `ALLOWED_ORIGINS` | CORS origins (JSON array) | `["http://localhost:3000"]` |

---

## API Reference

Interactive docs: `http://localhost:8000/api/docs` (Swagger UI)

### Key Endpoints

| Method | Path | Description | Auth |
|---|---|---|---|
| POST | `/api/v1/auth/login` | Login, returns JWT | — |
| POST | `/api/v1/auth/register` | Register new user | — |
| GET | `/api/v1/users/me` | Current user | ✓ |
| GET | `/api/v1/incidents` | List / search / filter incidents | ✓ |
| POST | `/api/v1/incidents` | Create incident | ✓ |
| GET | `/api/v1/incidents/{id}` | Incident detail with timeline | ✓ |
| PATCH | `/api/v1/incidents/{id}` | Update status/severity/assignee | Responder/Admin |
| POST | `/api/v1/incidents/{id}/comments` | Add comment | ✓ |
| GET | `/api/v1/dashboard/stats` | Aggregate metrics | ✓ |
| GET | `/api/v1/users` | List all users | Admin |

### Filtering Incidents

```
GET /api/v1/incidents?status=open&severity=critical&search=database&skip=0&limit=50
```

---

## Roles & Permissions

| Permission | Viewer | Responder | Admin |
|---|---|---|---|
| View incidents | ✓ | ✓ | ✓ |
| Create incidents | ✓ | ✓ | ✓ |
| Add comments | ✓ | ✓ | ✓ |
| Update status/severity/assignee | ✗ | ✓ | ✓ |
| View all users | ✗ | ✗ | ✓ |
| Change user roles | ✗ | ✗ | ✓ |

---

## Running Tests

```bash
cd backend
pytest -v
```

Tests use SQLite in-memory (no Postgres needed) via dependency injection override.

Coverage includes: auth (register, login, duplicates, wrong password), incident CRUD, status updates, comments, permission enforcement, dashboard stats.

---

## CI/CD Pipeline

GitHub Actions workflow (`.github/workflows/main.yml`):

```
Push to main / PR
    ↓
Backend Tests (pytest)     Frontend Build (vite build)
    ↓                               ↓
         Both pass
              ↓
    Build & Push Docker Images to GHCR
              ↓
    SSH Deploy to Production Server
    (docker compose pull && up -d)
    (alembic upgrade head)
```

### Required GitHub Secrets (for deployment)

| Secret | Description |
|---|---|
| `DEPLOY_HOST` | Production server IP or hostname |
| `DEPLOY_USER` | SSH username |
| `DEPLOY_SSH_KEY` | Private SSH key for server access |

---

## Database Schema

```sql
users         (id, email, full_name, hashed_password, role, is_active, created_at, updated_at)
incidents     (id, title, description, severity, status, reporter_id, assignee_id, created_at, updated_at, resolved_at)
comments      (id, incident_id, user_id, content, created_at)
audit_logs    (id, incident_id, actor_id, action, details JSON, created_at)
```

Run migrations: `alembic upgrade head`  
Rollback: `alembic downgrade -1`

---

## Feature Overview

- ✅ **JWT Authentication** with role-based access control (Admin / Responder / Viewer)
- ✅ **Incident lifecycle** – create, update status/severity, assign responders, resolve
- ✅ **Comments & timeline** – combined audit log + comment feed per incident
- ✅ **Search & filter** – filter by status, severity, assignee, or free-text search
- ✅ **Dashboard** – open/investigating/resolved counts + severity breakdown
- ✅ **Audit trail** – every status change, severity change, and comment logged
- ✅ **Background notifications** – pluggable service (console → Slack/email/PagerDuty)
- ✅ **Health check** – `GET /health` for load balancer / readiness probes
- ✅ **API docs** – auto-generated Swagger UI at `/api/docs`
- ✅ **Docker Compose** – one-command local setup
- ✅ **CI/CD pipeline** – automated test, build, push, and deploy

---

## Production Notes

1. **Change `SECRET_KEY`** – generate with `python -c "import secrets; print(secrets.token_hex(32))"`
2. **Postgres backups** – set up pg_dump cron on the volume
3. **HTTPS** – put nginx or Caddy in front with a TLS certificate
4. **Notifications** – extend `backend/services/notifications.py` with real channels
5. **Scaling** – increase uvicorn `--workers` or run behind gunicorn for CPU-bound scale
