# Gym SaaS (Multi-Tenant)

Full-stack multi-tenant Gym SaaS:

- **Backend:** NestJS + TypeORM + PostgreSQL
- **Frontend:** React + TypeScript + Vite + Tailwind
- **Portals:** `SUPER_ADMIN` (system) and organization users (`ADMIN`, `COACH`, `STAFF`)

## Project structure

| Path | Description |
|------|-------------|
| `gym-saas-backend` | NestJS API |
| `gym-saas-admin-ui` | React admin dashboard |
| `docker-compose.yml` | PostgreSQL, pgAdmin, backend, frontend |

## Prerequisites

- Node.js 20+
- npm 10+
- Docker + Docker Compose

## Quick start (Docker — recommended)

### 1. Clone and enter the project

```bash
git clone <your-repo-url>
cd Gym-SaaS
```

### 2. Start everything

```bash
docker compose up --build -d
```

Docker Compose creates the Postgres data volume automatically on first run. If you ever need to create it manually:

```bash
docker volume create gym-saas-postgres-data
```

### 3. Open the apps

| Service | URL |
|---------|-----|
| **Frontend (admin UI)** | http://localhost:5173 |
| **Backend API** | http://localhost:3001 |
| **pgAdmin** | http://localhost:5050 |

The backend maps host port **3001** → container **3000** so it does not clash with other apps on `:3000`.

### 4. Log in

On first boot the backend **auto-seeds** test users (`SYSTEM_USERS_SEED_ON_BOOT=true` in `docker-compose.yml`). No manual seed step is required for a fresh setup.

**Development login page:** while running in dev mode (`npm run dev`, including Docker), the login form shows dropdowns with the seeded test accounts so you can sign in quickly.

#### Test accounts (default seed)

| Role | Organization ID | Email | Password |
|------|-----------------|-------|----------|
| **Super Admin** (system portal) | `779e1a88-1027-4ac0-bb29-61ce602ea823` | `superadmin@saas.com` | `Admin1234!` |
| **Org Admin** (default gym) | `779e1a88-1027-4ac0-bb29-61ce602ea823` | `admin@default-gym.local` | `Admin1234!` |

- Super Admin → `/system/dashboard`, organizations, categories, etc.
- Org Admin → organization dashboard, athletes, subscriptions, etc.

#### pgAdmin (optional)

- Email: `admin@admin.com`
- Password: `Admin1234!`
- Server host: `db` (from inside pgAdmin container) or `host.docker.internal` / your machine IP from the host
- Port: `5432` (inside Docker network) or `5433` from your host
- Database: `gym_saas` · User: `postgres` · Password: `postgres`

### 5. Stop services

```bash
docker compose down
```

Remove containers **and** the database volume (full reset):

```bash
docker compose down -v
```

### Docker Hub / IPv6 build errors

If builds fail with `network is unreachable` when pulling from Docker Hub, Docker may be using IPv6 without a working route. On Linux, try:

- Prefer IPv4 in `/etc/gai.conf` (e.g. `precedence ::ffff:0:0/96  100`), then retry.
- Set `"ipv6": false` in `/etc/docker/daemon.json` and restart Docker.
- Pre-pull images: `docker pull node:20-alpine`, `docker pull postgres:16`.
- This repo uses `network: host` on **build** (Linux). On Docker Desktop (Windows/macOS), remove those lines under each `build:` in `docker-compose.yml` if builds misbehave.

## Local development (without Docker)

### 1. Database

Run PostgreSQL locally and create a database named `gym_saas`.

Default connection (see `gym-saas-backend/.env`):

```
postgres://postgres:postgres@localhost:5433/gym_saas
```

### 2. Backend

```bash
cd gym-saas-backend
npm install
npm run start:dev
```

API: http://localhost:3000

Seed users manually if needed:

```bash
npm run seed:super-admin
```

Or set `SYSTEM_USERS_SEED_ON_BOOT=true` in `.env` to seed on startup (same as Docker).

### 3. Frontend

```bash
cd gym-saas-admin-ui
npm install
npm run dev
```

UI: http://localhost:5173

Point the UI at your local API:

```bash
# gym-saas-admin-ui/.env.local (create if missing)
VITE_API_URL=http://localhost:3000
```

## Environment variables

**Backend** — `gym-saas-backend/.env`

| Key | Purpose |
|-----|---------|
| `DATABASE_URL` | PostgreSQL connection string |
| `TYPEORM_SYNCHRONIZE` | Auto-sync schema (`true` in dev only) |
| `PORT` | API port (default `3000`) |
| `CORS_ORIGIN` | Allowed frontend origins |
| `JWT_SECRET` | Signing secret — change in production |
| `JWT_EXPIRES_IN` | Token lifetime (e.g. `7d`) |
| `SYSTEM_USERS_SEED_ON_BOOT` | `true` seeds default org + test users on boot |

Optional mail: `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM`, `MAIL_ENABLED`

Optional seed overrides: `SEED_ORG_ID`, `SEED_SUPER_ADMIN_EMAIL`, `SEED_ORG_ADMIN_EMAIL`, `SEED_*_PASSWORD`

**Frontend**

| Key | Purpose |
|-----|---------|
| `VITE_API_URL` | Backend base URL (`http://localhost:3001` in Docker, `http://localhost:3000` for local backend) |

## Role / portal routing

| Role | Routes |
|------|--------|
| `SUPER_ADMIN` | `/system/*` — e.g. `/system/dashboard`, `/system/organizations`, `/system/categories` |
| Org users (`ADMIN`, `COACH`, `STAFF`) | `/dashboard`, `/org/*` modules |

## Features

- Multi-tenant organizations
- JWT auth + RBAC role guards
- System vs organization portal separation
- Athletes, subscriptions, payments, attendance, badges / performance
- Dashboard stats and charts
- i18n (FR / EN / AR) + RTL
- Toast notifications
- System-level gym categories linked to organizations

## Build

```bash
# Backend
cd gym-saas-backend && npm run build

# Frontend
cd gym-saas-admin-ui && npm run build
```

Production builds hide the dev login dropdowns (they only appear when `import.meta.env.DEV` is true).

## Troubleshooting

| Problem | What to try |
|---------|-------------|
| Login fails on fresh setup | Confirm backend is up; check seeded emails/passwords above; org ID must match |
| Frontend network error | Backend reachable? Docker: `http://localhost:3001` · local: `http://localhost:3000` · `VITE_API_URL` must match |
| Container name conflict | `docker rm gym-saas-postgres gym-saas-pgadmin gym-saas-backend gym-saas-admin-ui` then `docker compose up -d` |
| Missing DB volume | `docker volume create gym-saas-postgres-data` |
| Re-seed users manually | `docker exec -it gym-saas-backend npm run seed:super-admin` |

## Sharing this project

1. Share the repo (or zip) including `docker-compose.yml`.
2. Friend runs `docker compose up --build -d`.
3. Open http://localhost:5173 and pick a test account from the dev login dropdowns.
4. No extra seed step needed unless they wiped the database volume.
