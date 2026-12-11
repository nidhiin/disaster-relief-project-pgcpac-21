# Full-Stack Turborepo Template

A reusable, production-oriented **full-stack TypeScript monorepo**. It is a starting point, not an application: it contains no business logic, only the foundations every app needs, plus small demos you can delete.

| Layer     | Technology                                                                                           |
| --------- | ---------------------------------------------------------------------------------------------------- |
| Monorepo  | Turborepo, npm workspaces, strict TypeScript, ESLint, Prettier                                       |
| Web       | React 19, Vite, React Router, Tailwind CSS v4, **shadcn/ui** (60 components), Axios, react-hook-form |
| Demos     | Leaflet + OpenStreetMap, Recharts, Socket.IO client                                                  |
| API       | Node.js 24, Express 5, Zod, Helmet, CORS, rate limiting, pino logging, OpenAPI + Swagger UI          |
| Auth      | JWT access tokens (memory) + rotating refresh tokens (HttpOnly cookie), bcrypt, RBAC                 |
| Database  | MySQL 8.4, Prisma ORM 7 (migrations + seed)                                                          |
| Real-time | Socket.IO with JWT auth and shared typed events                                                      |
| Quality   | Vitest, React Testing Library, Supertest, GitHub Actions, Dependabot                                 |

## Quick start

Requirements: **Node.js 24 LTS** (`nvm use`), and **Docker** _or_ a local MySQL 8 server.

```bash
npm install          # install everything (no global tools needed)
npm run setup        # create .env files with random secrets (never overwrites)
npm run db:up        # start MySQL in Docker (skip if you use a local MySQL)
npm run db:migrate   # create the tables
npm run db:seed      # create an admin + demo users (credentials printed by setup)
npm run dev          # web → http://localhost:5173 · API → http://localhost:3000
```

For native Windows or Linux with MySQL 8 installed as a system service, run the local setup after `npm install`:

```bash
npm run setup:local
npm run dev
```

The setup creates databases for this checkout, updates the three database URLs in `apps/api/.env`, generates Prisma Client, and applies the checked-in migrations. Run `npm run db:seed` if you want demo data.

- **Windows:** Run from PowerShell. The script detects the installed MySQL service and prompts for the MySQL root password. If the service is stopped, start it from an administrator PowerShell or run setup there. If more than one MySQL service is installed, set `$env:MYSQL_SERVICE_NAME` to select one. If PowerShell blocks `npm.ps1`, use `npm.cmd`.
- **Linux:** The script uses `sudo` to start the `mysql` systemd service and connect as MySQL root through the local socket.

Both flows use MySQL's default TCP port, `3306`.

- API docs (Swagger UI): http://localhost:3000/api/docs
- Something wrong? Run `npm run doctor`, then see [docs/troubleshooting.md](docs/troubleshooting.md).

## Repository layout

```text
apps/
  web/                 React + Vite single-page app
  api/                 Express REST API + Socket.IO server
packages/
  shared/              Browser/server-safe types, API contracts, constants, socket events
  validation/          Zod schemas used by BOTH web and API
  database/            Prisma schema, migrations, seed, client (server-only)
  ui/                  shadcn/ui component library (Tailwind v4 + Radix)
  eslint-config/       Shared ESLint flat configs (base, react, node)
  typescript-config/   Shared tsconfig presets
docs/                  Guides (start with getting-started.md)
postman/               Postman collection + local environment
scripts/               Cross-platform setup / doctor / clean scripts
docker/                MySQL init script for Docker Compose
.github/               CI, Dependabot, issue and PR templates
```

## Commands

| Command                                 | What it does                                                     |
| --------------------------------------- | ---------------------------------------------------------------- |
| `npm run setup`                         | Create missing `.env` files with random secrets                  |
| `npm run doctor`                        | Check Node, env files, Prisma Client and MySQL connectivity      |
| `npm run dev` / `dev:web` / `dev:api`   | Start both apps / only the web app / only the API (with watch)   |
| `npm run build`                         | Production builds (cached by Turborepo)                          |
| `npm run lint` / `lint:fix`             | ESLint everywhere / auto-fix                                     |
| `npm run format` / `format:check`       | Prettier write / check                                           |
| `npm run typecheck`                     | `tsc --noEmit` in every workspace                                |
| `npm run test` / `test:coverage`        | Unit + component tests (no database needed) / with coverage      |
| `npm run test:integration`              | API integration tests against the isolated `*_test` database     |
| `npm run check`                         | format:check + lint + typecheck + test (run before pushing)      |
| `npm run clean`                         | Remove build outputs and caches                                  |
| `npm run db:up` / `db:down` / `db:logs` | Start / stop / tail the MySQL container (data is kept)           |
| `npm run db:generate`                   | Generate the Prisma Client                                       |
| `npm run db:migrate`                    | Create + apply a migration in development (`prisma migrate dev`) |
| `npm run db:deploy`                     | Apply existing migrations (production/CI)                        |
| `npm run db:seed`                       | Idempotent development seed                                      |
| `npm run db:studio`                     | Open Prisma Studio                                               |
| `npm run db:reset`                      | ⚠️ **Destructive**: drops all data and re-applies migrations     |

## Documentation

| Guide                                        | Topics                                                   |
| -------------------------------------------- | -------------------------------------------------------- |
| [Getting started](docs/getting-started.md)   | Install, configure the database, first run               |
| [Architecture](docs/architecture.md)         | How the pieces fit together, request flow, decisions     |
| [Monorepo guide](docs/monorepo-guide.md)     | Turborepo, npm workspaces, caching, package strategy     |
| [Frontend guide](docs/frontend-guide.md)     | Pages, routing, forms, shadcn/ui, API calls              |
| [Backend guide](docs/backend-guide.md)       | Modules, middleware, errors, real-time                   |
| [Shared packages](docs/shared-packages.md)   | `@repo/shared`, `@repo/validation`, `@repo/ui`, configs  |
| [Database guide](docs/database-guide.md)     | Models, migrations, seed, MySQL Workbench, Prisma Studio |
| [Authentication](docs/authentication.md)     | Tokens, cookies, rotation, CSRF, roles                   |
| [API guide](docs/api-guide.md)               | Endpoints, responses, Swagger, Postman                   |
| [Testing guide](docs/testing-guide.md)       | Unit, component and integration tests                    |
| [Git workflow](docs/git-workflow.md)         | Branches, commits, reviews, collaboration                |
| [Deployment guide](docs/deployment-guide.md) | Docker images, production configuration                  |
| [Customization](docs/customization.md)       | Rename the template, remove examples, add apps/packages  |
| [Troubleshooting](docs/troubleshooting.md)   | Common problems and fixes                                |

## Using this template

1. On GitHub click **Use this template → Create a new repository** (or run
   `gh repo create my-app --template <owner>/fullstack-turborepo-template --clone`).
2. Follow [Quick start](#quick-start).
3. Rename and trim it with [docs/customization.md](docs/customization.md).

## License

[MIT](LICENSE)
