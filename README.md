# ProductOS

A full-stack SaaS app — a **product & project management tool for software teams**
(Linear + Notion + Jira + Vercel vibe).

This is a **pnpm-workspaces monorepo**:

| Package | Stack | What lives here |
|---|---|---|
| [`client/`](client) | React + Vite + TypeScript + Tailwind + shadcn/ui | All UI |
| [`server/`](server) | NestJS + TypeScript + Prisma | API / business logic / DB access |
| [`packages/shared/`](packages/shared) | TypeScript | Types & enums imported by **both** apps |

The canonical design system is [`DESIGN.md`](DESIGN.md) — read it before any visual decision.

## Prerequisites

- **Node** ≥ 20
- **pnpm** ≥ 10 (`corepack enable` or `npm i -g pnpm`)
- **Docker** (for the local Postgres database)

## Getting started

```bash
# 1. Install all workspace dependencies
pnpm install

# 2. Start the database (Postgres 16)
docker compose up -d

# 3. Run both apps (client + server) in parallel
pnpm dev
```

- Client dev server: http://localhost:5173
- Server API: http://localhost:3000
- Swagger docs: http://localhost:3000/docs
- Health check: http://localhost:3000/health

Run them individually with `pnpm dev:client` / `pnpm dev:server`.

## Database

`docker compose up -d` starts a **Postgres 16** container (database `productos`) with a
named volume so data survives restarts. Credentials default to `productos` / `productos`
and can be overridden via a root `.env` (`POSTGRES_USER`, `POSTGRES_PASSWORD`,
`POSTGRES_DB`, `POSTGRES_PORT`).

> The container publishes on host port **5434** by default (not 5432) so it won't clash
> with a Postgres you may already run locally. `server/.env`'s `DATABASE_URL` already
> points at 5434; change `POSTGRES_PORT` if you prefer another.

The server reads its connection string from `server/.env` → `DATABASE_URL`.

> **Using a remote / server database?** Just change `DATABASE_URL` in `server/.env` to
> point at it — nothing else needs to change. The Docker Postgres is only for local dev.

## Scripts (root)

| Command | Description |
|---|---|
| `pnpm dev` | Run client + server together |
| `pnpm dev:client` | Run the Vite dev server only |
| `pnpm dev:server` | Run the Nest dev server only |
| `pnpm build` | Build shared, then client + server |
| `pnpm build:shared` | Build the shared types package |
