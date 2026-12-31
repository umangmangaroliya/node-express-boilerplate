# Node.js + Express + TypeScript Boilerplate

A production-ready Node.js and Express boilerplate built with TypeScript (ESM), Zod validation, Helmet, CORS, compression, rate limiting, Arcjet protection, Pino logging, Biome, Husky + lint-staged, Docker, and GitHub Actions CI.

## Features

- **TypeScript (`NodeNext` ESM)** with strict type checking
- **Express** with `helmet`, `cors`, `compression`, `express-rate-limit`, `trust proxy`, and `100kb` payload limits
- **Arcjet Security** (`@arcjet/node` + `@arcjet/inspect`) with Shield WAF, bot detection, and token bucket rate limiting (auto-enabled when `ARCJET_KEY` is set)
- **Zod Validation** for fail-fast environment config (`src/config/env.ts`) and request validation (`validate` middleware)
- **Pino Logging** with `pino-pretty` in development, structured JSON in production, and `pino-http` request logging
- **Centralized Error Handling** via `AppError`, `asyncHandler`, `notFoundHandler`, and `errorHandler`
- **Code Quality & Git Hooks** via Biome (`lint` / `format`) and Husky + `lint-staged`
- **Testing** with Node's built-in test runner (`node:test` + `tsx`)
- **Containers & CI** with multi-stage `Dockerfile`, `docker-compose.yml`, and GitHub Actions

---

## Project Structure

```text
├── .github/workflows/
│   └── ci.yml                  # CI pipeline (typecheck, lint, build, test)
├── .husky/
│   └── pre-commit              # Runs lint-staged, typecheck, and tests
├── src/
│   ├── config/
│   │   └── env.ts              # Zod-validated environment configuration
│   ├── middleware/
│   │   ├── arcjet.ts           # Arcjet Shield, bot detection & token bucket
│   │   ├── errorHandler.ts     # Centralized JSON error handler
│   │   ├── notFound.ts         # 404 route handler
│   │   ├── rateLimiter.ts      # express-rate-limit middleware
│   │   └── validate.ts         # Zod request body/query/params validator
│   ├── routes/
│   │   └── index.ts            # Modular API router (/api/v1)
│   ├── utils/
│   │   ├── appError.ts         # Operational HTTP error class
│   │   ├── asyncHandler.ts     # Async route error wrapper
│   │   ├── greet.ts            # Sample utility
│   │   └── logger.ts           # Pino logger instance
│   ├── app.ts                  # Express app setup
│   └── index.ts                # HTTP server & graceful shutdown
├── tests/
│   ├── app.test.ts             # Express integration tests
│   └── greet.test.ts           # Unit tests
├── .dockerignore
├── .env.example
├── .gitignore
├── .nvmrc
├── biome.json
├── docker-compose.yml
├── Dockerfile
├── package.json
└── tsconfig.json
```

---

## Prerequisites

- **Node.js** `>= 22.21.0` (pinned in `.nvmrc`)
- **npm** `>= 10`
- **Docker & Docker Compose** (optional, for containerized runs)

---

## Getting Started (Local)

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   *(Edit `.env` to add your `ARCJET_KEY` or adjust `PORT` / `CORS_ORIGIN` as needed.)*

3. **Initialize Git & Husky hooks** *(if not already a Git repo)*:
   ```bash
   git init
   npm run prepare
   ```

4. **Start in development mode:**
   ```bash
   npm run dev
   ```
   Server runs at `http://localhost:3000` with watch mode and pretty-printed logs.

---

## Getting Started (Docker Compose)

1. Ensure `.env` exists (`cp .env.example .env`).
2. Build and start the container:
   ```bash
   docker compose up --build
   ```
3. Verify the health endpoint:
   ```bash
   curl http://localhost:3000/health
   ```
4. Stop the container:
   ```bash
   docker compose down
   ```

---

## Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `NODE_ENV` | `development` | Runtime environment (`development`, `production`, `test`) |
| `APP_NAME` | `node-initial` | Service name attached to logs |
| `PORT` | `3000` | HTTP server listening port |
| `LOG_LEVEL` | `info` | Pino log level (`fatal`, `error`, `warn`, `info`, `debug`, `trace`, `silent`) |
| `CORS_ORIGIN` | `*` | Allowed CORS origins (`*` or comma-separated list of URLs) |
| `RATE_LIMIT_WINDOW_MS` | `900000` | Rate limit window in milliseconds (default: 15 minutes) |
| `RATE_LIMIT_MAX` | `100` | Max requests per IP per window |
| `ARCJET_KEY` | *(empty)* | Arcjet site key (`ajkey_...`). If unset, Arcjet middleware is skipped |
| `ARCJET_MODE` | `DRY_RUN` | Arcjet rule mode (`DRY_RUN` logs only; `LIVE` blocks requests) |
| `SQLITE_DB_PATH` | `./data/app.db` | Path to the built-in `node:sqlite` database file (or `:memory:`) |

---

## Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start dev server with `tsx watch` and `.env` loaded |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run compiled production build (`dist/index.js`) |
| `npm run typecheck` | Run TypeScript compiler check without emitting files |
| `npm test` | Run all tests in `tests/` using `tsx --test` |
| `npm run lint` | Run Biome lint and format checks |
| `npm run format` | Auto-format all supported files with Biome |
| `npm run reset-project` | Remove example CRUD/demo code and reset to minimal boilerplate |
| `npm run prepare` | Install Husky Git hooks |

---

## Husky Pre-Commit Hook

Every `git commit` triggers [`.husky/pre-commit`](.husky/pre-commit), which runs:
1. **`npx lint-staged`** — runs `biome check --write` on staged `*.{ts,js,json}` files
2. **`npm run typecheck`** — ensures zero TypeScript errors
3. **`npm test`** — runs the test suite before allowing the commit

---

## Built-in Endpoints

- `GET /health` — Health check returning `{ "status": "ok" }`
- `GET /api/v1` — Base v1 API route returning `{ "message": "API v1 ready" }`
- `GET /api/v1/tasks` — List all tasks (`node:sqlite`)
- `GET /api/v1/tasks/:id` — Get a task by ID
- `POST /api/v1/tasks` — Create a task (`{ title, description?, completed? }`)
- `PATCH /api/v1/tasks/:id` — Update a task
- `DELETE /api/v1/tasks/:id` — Delete a task

---

## Reset to Minimal Boilerplate

Like Expo's `reset-project`, you can strip out the example `tasks` CRUD, `greet` utility, and demo tests in one command:

```bash
npm run reset-project
```

To preview what will be removed without modifying files:

```bash
npm run reset-project -- --dry-run
```

---

## License

This project is licensed under the [MIT License](LICENSE).
