# Architecture

## Overview

```text
┌──────────────────────────── Browser ────────────────────────────┐
│  apps/web (React + Vite)                                          │
│  pages → features → services (Axios, Socket.IO client)            │
│        uses @repo/ui · @repo/validation · @repo/shared            │
└───────────────┬───────────────────────────────┬───────────────────┘
                │ REST /api/v1 (JSON)           │ WebSocket (Socket.IO)
┌───────────────▼───────────────────────────────▼───────────────────┐
│  apps/api (Express 5 + Socket.IO)                                  │
│  middleware → routes → controllers → services → repositories      │
│        uses @repo/validation · @repo/shared · @repo/database      │
└───────────────────────────────┬───────────────────────────────────┘
                                │ Prisma Client (MariaDB driver adapter)
                        ┌───────▼───────┐
                        │   MySQL 8.4   │
                        └───────────────┘
```

## Package dependency graph

```text
web  ──► @repo/ui ──► (react, radix-ui, tailwind)
 │  └──► @repo/validation ──► @repo/shared
 └─────► @repo/shared
api ───► @repo/validation ──► @repo/shared
 │  └──► @repo/database ──► (prisma client)
 └─────► @repo/shared
all ───► @repo/typescript-config, @repo/eslint-config (dev only)
```

Rules that keep this graph clean (no cycles):

- `@repo/shared` depends on nothing internal and is safe in browsers and Node.js.
- `@repo/validation` depends only on `@repo/shared` and `zod`.
- `@repo/database` is **server-only** and is never imported by `web`, `shared`, `validation` or `ui`.
- `@repo/ui` knows nothing about the API.

## Backend request flow

```text
request
  → requestId        (X-Request-Id for log correlation)
  → requestLogger    (pino-http, secrets redacted)
  → helmet, cors, json body (100 kB limit), cookieParser
  → /api/v1 router
      → [rate limit] → [csrf] → [authenticate] → [authorize] → [validate]
      → controller   (thin: read request, call service, send response)
      → service      (business rules, throws AppError subclasses)
      → repository   (Prisma queries only)
  → notFound
  → errorHandler     (the ONLY place that formats errors)
```

Feature modules (`apps/api/src/modules/<feature>`) keep routes, controller, service, repository, validators and types together. `src/container.ts` is the composition root that wires repositories into services; tests build the same container with in-memory fakes.

## Frontend structure

```text
src/
  config/      env validation, app constants, navigation
  contexts/    AuthProvider (session state), SocketProvider (one connection), ThemeProvider
  services/    Axios client with token refresh, API modules, socket factory
  routes/      router, guards (ProtectedRoute / GuestRoute), paths
  layouts/     PublicLayout (navbar) and AppLayout (sidebar + header)
  pages/       generic pages (landing, dashboard, profile, admin users, 404)
  features/    self-contained features: auth, examples (removable)
  components/  app-specific components (sidebar, header, form fields…)
  hooks/       useAsync (loading/error/reload), useQueryParams (URL state), useDocumentTitle
```

Reusable, app-agnostic UI lives in `@repo/ui` (shadcn/ui components and small composites).

## Key decisions

| Decision                                  | Why                                                                                            |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Turborepo + npm workspaces                | Simple, no extra package manager; Turborepo adds task graph + caching.                         |
| "Just-in-time" internal packages          | Packages export TypeScript source; apps compile them. Instant changes, no package build step.  |
| Zod schemas shared by web and API         | One source of truth for validation and inferred types.                                         |
| Access token in memory, refresh in cookie | XSS cannot steal a persisted credential; sessions survive reloads through the HttpOnly cookie. |
| Opaque session table with rotation        | Enables logout, revocation, reuse detection and auditing.                                      |
| Factory functions instead of classes/DI   | Explicit wiring, easy test doubles, no framework.                                              |
| Prisma 7 with MariaDB driver adapter      | Prisma 7's Rust-free client; pure JS driver works on every OS.                                 |
| shadcn/ui in `@repo/ui`                   | Components are source code you own, accessible (Radix) and themeable (CSS variables).          |
| Single API instance, no Redis             | Simplicity. Rate limits and Socket.IO are in-memory; see deployment guide to scale out.        |
