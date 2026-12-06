# CBU HR — Backend

REST API for an HR system that keeps **personal employee cards**: registration of an employee with 30+ fields, education, work history, relatives and languages, format and business-rule validation, search by any card field, viewing and editing. Values chosen from lists live in dictionary tables, and access is role-based.

The web client lives in the separate `frontend` repository.

## Features

- **Employee cards**: create, view, edit (optimistic locking by `version`, `409` on concurrent edits) and delete, together with 4 child lists saved in one transaction.
- **Validation in three layers**: DTO formats (class-validator), business rules in pure functions (`employee.rules.ts`: PINFL ↔ birth date and gender, age, document by citizenship, work-period overlaps, relatives), database constraints (FK, UNIQUE, CHECK).
- **Search by any field**: a query parameter per card field, prefix match for names, substring match for addresses, exact match for identifiers, date ranges, pagination and whitelisted sorting. Name search is backed by trigram GIN indexes (`pg_trgm`).
- **Dictionaries**: 11 reference tables with CRUD for admins, cached in Redis. System values that the rules depend on cannot be deleted.
- **Auth and roles**: JWT; `SUPERADMIN` / `ADMIN` / `VIEWER`; free self-registration that waits for admin approval.
- **Operational**: rate limiting backed by Redis, structured logs with a trace id (`X-Request-Id`), health check with the running commit, Swagger docs.

## Tech stack

NestJS 12 · TypeScript · Prisma 7 · PostgreSQL 18 · Redis 8 · Vitest · oxlint

## Prerequisites

- Node.js **26.14** (see `.nvmrc`, e.g. `nvm use`)
- Docker with Compose v2 (for PostgreSQL and Redis)

## Quick start

```bash
# 1. Environment
cp .env.example .env
# fill in POSTGRES_PASSWORD, DATABASE_URL, JWT_SECRET, SEED_SUPERADMIN_LOGIN, SEED_SUPERADMIN_PASSWORD

# 2. PostgreSQL and Redis
docker compose up -d --wait

# 3. Dependencies and Prisma client
npm ci
npx prisma generate

# 4. Database schema and initial data (dictionaries + the superadmin account)
npx prisma migrate deploy
npx prisma db seed

# 5. Run
npm run start:dev
```

The API is served at `http://localhost:6767/api` (port from `PORT`).

- Swagger: `http://localhost:6767/api/docs`
- Health: `http://localhost:6767/api/health`

Sign in with `SEED_SUPERADMIN_LOGIN` / `SEED_SUPERADMIN_PASSWORD`. Other users register themselves and are approved by an admin.

If ports `5432` or `6379` are already taken on your machine, set `POSTGRES_PORT` / `REDIS_PORT` in `.env` and use the same ports in `DATABASE_URL` / `REDIS_URL`.

## Environment variables

One `.env` file is read by the application, by Prisma and by `docker-compose.yml`.

| Name | Description | Required |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string, e.g. `postgresql://cbu_hr:<password>@localhost:5432/cbu_hr` | Yes |
| `REDIS_URL` | Redis connection string, e.g. `redis://localhost:6379` | Yes |
| `JWT_SECRET` | Secret for signing access tokens, at least 32 characters | Yes |
| `CORS_ORIGIN` | Origin of the web client allowed by CORS, e.g. `http://localhost:5173` | Yes |
| `POSTGRES_DB` | Database name created by the Postgres container | Yes, for Docker Compose |
| `POSTGRES_USER` | Database user created by the Postgres container | Yes, for Docker Compose |
| `POSTGRES_PASSWORD` | Password of that user | Yes, for Docker Compose |
| `SEED_SUPERADMIN_LOGIN` | Login of the superadmin created by `prisma db seed` | Yes, for the seed |
| `SEED_SUPERADMIN_PASSWORD` | Password of that superadmin, at least 8 characters | Yes, for the seed |
| `PORT` | HTTP port of the API | No, default `4545` (`.env.example` uses `6767`) |
| `NODE_ENV` | `development` (pretty logs) or `production` (JSON logs) | No, default `development` |
| `APP_COMMIT` | Commit the build was made from, shown in `/api/health` | No, default `dev` |
| `POSTGRES_PORT` | Host port published for PostgreSQL | No, default `5432` |
| `REDIS_PORT` | Host port published for Redis | No, default `6379` |

The application validates its variables on startup and refuses to start if a required one is missing or malformed.

## Scripts

| Command | What it does |
|---|---|
| `npm run start:dev` | Run with watch mode |
| `npm run build` | Compile to `dist/` |
| `npm run start:prod` | Run the compiled build (`node dist/main`) |
| `npm run lint` | Lint with oxlint (type-aware) |
| `npm test` | Unit and integration tests (Vitest), no database needed |
| `npm run test:cov` | Tests with a coverage report |
| `npm run format` | Format with Prettier |
| `npm run docs:openapi` | Build and regenerate `openapi.json` from the code (needs `.env`, no database) |
| `npx prisma migrate deploy` | Apply database migrations |
| `npx prisma db seed` | Fill dictionaries and create the superadmin if missing |

## Tests

- **Unit** (`src/**/*.spec.ts`): business rules, search query building, Prisma error mapping, validation error format, rate-limit storage, services with mocked repositories.
- **Integration** (`test/*.integration.spec.ts`): real controllers, services, global guards, exception filter and response envelope over HTTP (supertest), with repositories mocked. They check status codes, error messages and field paths.

## API overview

All responses use one envelope: `{ "data": ... }`, `{ "data": [...], "meta": { "total", "page", "limit" } }` or `{ "error": { "message", "fields"? } }`. Error messages are in Russian, because they are shown to users as is.

| Method and path | Access |
|---|---|
| `POST /api/auth/register`, `POST /api/auth/login` | Public |
| `GET /api/auth/me` | Any signed-in user |
| `GET /api/employees`, `GET /api/employees/:id` | Any signed-in user |
| `POST /api/employees`, `PUT /api/employees/:id`, `DELETE /api/employees/:id` | `ADMIN`, `SUPERADMIN` |
| `GET /api/dictionaries`, `GET /api/dictionaries/:name` | Any signed-in user |
| `POST`, `PATCH`, `DELETE /api/dictionaries/:name[/:id]` | `ADMIN`, `SUPERADMIN` |
| `GET /api/users`, `PATCH /api/users/:id/status` | `ADMIN`, `SUPERADMIN` |
| `PATCH /api/users/:id/role` | `SUPERADMIN` |
| `GET /api/health` | Public |

Full contract with request and response schemas:

- **Swagger UI** at `/api/docs` on a running server (the raw document is at `/api/docs-json`).
- **[`openapi.json`](openapi.json)** in this repository: the same OpenAPI 3 document, readable without running anything and importable into Postman or Insomnia. It is generated from the code by `npm run docs:openapi`, which boots the application in Nest preview mode (no database or Redis connection), so it never drifts from the controllers and DTOs. Regenerate it after changing the API.

## Project structure

```
prisma/          schema, migrations, seed (dictionaries, SOATO regions and districts in data/)
openapi.json     generated API documentation
src/
  auth/          login, registration, JWT and role guards
  users/         user management and approval
  dictionaries/  dictionaries CRUD with Redis cache
  employees/     employee cards
  common/        response envelope, error filter, validation, pagination
  config/        environment validation, app and OpenAPI configuration
  health/        health check
  scripts/       command-line tools (OpenAPI generation)
test/            integration tests
```

Every feature module keeps only `*.module.ts`, `*.controller.ts`, `*.service.ts` and `*.repository.ts` at its top level. Everything else lives in subfolders: `dto/`, `constants/`, `types/`, `rules/` (pure business rules with their tests), `mappers/`, `errors/`, `search/`, `pipes/`, `utils/`, `tests/` (service tests).

## CI

The same pipeline is defined for both hosts: GitHub Actions (`.github/workflows/ci.yml`) and GitLab CI (`.gitlab-ci.yml`, image `node:26.14.0-trixie-slim`, the version from `.nvmrc`). It runs on every push to `main` and on pull/merge requests: install, Prisma client generation, type check, lint, tests and build. `DATABASE_URL` is set to a placeholder there: Prisma needs it to load its config, but no database is used.
