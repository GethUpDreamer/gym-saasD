# Gym SaaS (Multi-Tenant)

Full-stack multi-tenant Gym SaaS:
- Backend: NestJS + TypeORM + PostgreSQL
- Frontend: React + TypeScript + Vite + Tailwind
- Portals: `SUPER_ADMIN` (system) and organization users (`ADMIN`, `COACH`, `STAFF`)

## Project Structure

- `gym-saas-backend` - NestJS API
- `gym-saas-admin-ui` - React admin dashboard
- `docker-compose.yml` - runs DB, pgAdmin, backend, frontend

## Prerequisites

- Node.js 20+
- npm 10+
- Docker + Docker Compose

## Quick Start (Docker - Recommended)

1. From the root folder:

```bash
cd /path/to/SaaS
```

2. Create Docker volume once (required by `docker-compose.yml`):

```bash
docker volume create gym-saas-postgres-data
```

3. Build and run all services:

```bash
docker compose up --build -d
```

### Docker Hub fails with `IPv6` / `network is unreachable`

If builds fail on `Head "https://registry-1.docker.io/...": dial tcp [...]:443: connect: network is unreachable`, Docker is usually trying **IPv6** to reach Docker Hub and your machine has no working IPv6 route.

Try one of these (Linux):

- **Prefer IPv4 for name resolution** — edit `/etc/gai.conf` and uncomment (or add) a line so IPv4 is preferred, e.g. `precedence ::ffff:0:0/96  100`, then retry `docker compose up --build -d`.
- **Docker Engine** — in `/etc/docker/daemon.json` set `"ipv6": false` (and restart Docker). Exact keys depend on your Docker version; see [Docker daemon docs](https://docs.docker.com/config/daemon/).
- **Pre-pull on a working network** — `docker pull node:20-alpine`, `docker pull postgres:16`, etc., then run compose again.
- **Compose** — this repo sets `network: host` on **build** so pulls can use the host network stack (mainly helps on Linux). On Docker Desktop (Windows/macOS), if builds misbehave, remove the `network: host` lines under each `build:` in `docker-compose.yml`.

4. Open apps:
- Frontend: [http://localhost:5173](http://localhost:5173)
- Backend API: [http://localhost:3001](http://localhost:3001) (mapped from container port 3000 to avoid clashes with other apps on host `:3000`)
- pgAdmin: [http://localhost:5050](http://localhost:5050)

5. Seed SUPER_ADMIN user:

```bash
docker exec -it gym-saas-backend npm run seed:super-admin
```

Default seeded credentials:
- organization id: `779e1a88-1027-4ac0-bb29-61ce602ea823`
- email: `superadmin@saas.com`
- password: `Admin1234!`

6. Stop services:

```bash
docker compose down
```

## Local Development (without Docker)

## 1) Database

Run PostgreSQL locally and create a database named `gym_saas`.

Default backend local connection (from `.env`):
- `postgres://postgres:postgres@localhost:5433/gym_saas`

## 2) Backend

```bash
cd gym-saas-backend
npm install
npm run start:dev
```

Backend runs at `http://localhost:3000`.

Optional seed:

```bash
npm run seed:super-admin
```

## 3) Frontend

```bash
cd gym-saas-admin-ui
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.

## Environment Variables

Backend env file: `gym-saas-backend/.env`

Important keys:
- `DATABASE_URL`
- `TYPEORM_SYNCHRONIZE`
- `PORT`
- `CORS_ORIGIN`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`

Mail config (optional):
- `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM`, `MAIL_ENABLED`

Frontend API URL:
- Docker mode uses `VITE_API_URL=http://localhost:3001` (already in compose; matches backend host port)
- Local dev with backend on `3000`: set `VITE_API_URL=http://localhost:3000` (or match your backend port)

## Role/Portal Routing

- System portal (SUPER_ADMIN): `/system/*`
  - Examples: `/system/dashboard`, `/system/organizations`, `/system/categories`
- Organization portal users: org dashboard and org modules

## Features Included

- Multi-tenant organizations
- JWT auth + role guards
- System/organization portal separation
- Athletes, subscriptions, payments, attendance, badges/performance
- Dashboard stats + charts
- i18n (FR/EN/AR) + RTL support
- Toast notifications
- Dynamic system-level gym categories linked to organizations

## Build Commands

Backend:

```bash
cd gym-saas-backend
npm run build
```

Frontend:

```bash
cd gym-saas-admin-ui
npm run build
```

## Troubleshooting

- If Docker DB volume is missing:

```bash
docker volume create gym-saas-postgres-data
```

- If login fails after fresh setup:
  - ensure backend is running
  - run seed command for SUPER_ADMIN
  - use correct organization id/email/password

- If frontend shows network error:
  - confirm backend is reachable (Docker: `http://localhost:3001`; local dev often `http://localhost:3000`)
  - confirm `VITE_API_URL` matches that URL

