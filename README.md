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
├── .github/
│   ├── dependabot.yml          # Automated weekly dependency updates
│   └── workflows/
│       └── ci.yml              # CI pipeline (audit, typecheck, lint, build, test)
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
│   │   ├── requestId.ts        # X-Request-Id correlation middleware
│   │   └── validate.ts         # Zod request body/query/params validator
│   ├── routes/
│   │   └── index.ts            # Modular API router (/api/v1)
│   ├── utils/
│   │   ├── appError.ts         # Operational HTTP error class
│   │   ├── asyncHandler.ts     # Async route error wrapper
│   │   ├── greet.ts            # Sample utility
│   │   └── logger.ts           # Pino logger with sensitive header redaction
│   ├── app.ts                  # Express app setup
│   └── index.ts                # HTTP server & graceful shutdown
├── tests/
│   ├── unit/
│   │   └── validate.test.ts    # Unit tests for validate, errorHandler & logger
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
├── tsconfig.build.json
└── tsconfig.json
```

---

## Prerequisites

- **Node.js** `26.x` (pinned in `.nvmrc`, matching `Dockerfile`)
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
| `TRUST_PROXY` | `false` | Express `trust proxy` setting (`false`, `true`, or proxy hop count e.g. `1`) |
| `CORS_ORIGIN` | `*` | Allowed CORS origins (`*` disables credentials; comma-separated URLs enable credentials) |
| `RATE_LIMIT_WINDOW_MS` | `900000` | Rate limit window in milliseconds (default: 15 minutes) |
| `RATE_LIMIT_MAX` | `100` | Max requests per IP per window |
| `ARCJET_KEY` | *(empty)* | Arcjet site key (`ajkey_...`). If unset, Arcjet middleware is skipped |
| `ARCJET_MODE` | `DRY_RUN` | Arcjet rule mode (`DRY_RUN` logs only; `LIVE` blocks requests) |

### How to Get Keys & Configure Important `.env` Variables

#### 1. `ARCJET_KEY` (WAF, Bot Detection & Token-Bucket Rate Limiting)
1. Sign up or log in at [Arcjet Dashboard](https://app.arcjet.com).
2. Click **Create a new site** (or select an existing site).
3. Choose **Express / Node.js** as your framework.
4. Copy the generated site key (starts with `ajkey_...`).
5. Paste it into your `.env` file:
   ```env
   ARCJET_KEY=ajkey_your_actual_key_here
   ARCJET_MODE=DRY_RUN
   ```
- Use `ARCJET_MODE=DRY_RUN` while testing so Arcjet logs rule decisions without blocking requests; switch to `ARCJET_MODE=LIVE` in production.
- If `ARCJET_KEY` is left empty, Arcjet middleware is automatically skipped so local development and CI tests still run without a key.

#### 2. `CORS_ORIGIN` (Cross-Origin Access)
- Keep `CORS_ORIGIN=*` only for public APIs that do not use cookies/credentials (`credentials` is automatically disabled when `*` is set).
- In production with a frontend app, set an explicit comma-separated allowlist (enables `Access-Control-Allow-Credentials: true`):
  ```env
  CORS_ORIGIN=https://app.example.com,https://admin.example.com
  ```

#### 3. `TRUST_PROXY` (Behind Reverse Proxies / Load Balancers)
- Keep `TRUST_PROXY=false` when the server is exposed directly (such as local dev or standalone Docker Compose) so clients cannot spoof `X-Forwarded-For` to bypass rate limits.
- Set `TRUST_PROXY=1` (or your reverse-proxy hop count) when deploying behind Nginx, Cloudflare, AWS ALB, Render, Fly.io, etc.

#### 4. `RATE_LIMIT_WINDOW_MS` & `RATE_LIMIT_MAX`
- Controls `express-rate-limit` per IP. The default (`900000` ms / `100`) allows 100 requests per 15 minutes (`GET /health` bypasses rate limiting).

#### 5. `NODE_ENV` & `LOG_LEVEL`
- `NODE_ENV=development` enables human-readable `pino-pretty` logs; `NODE_ENV=production` outputs structured JSON logs with `Authorization`, `Cookie`, and `Set-Cookie` headers automatically redacted.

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

---

## License

This project is licensed under the [MIT License](LICENSE).
