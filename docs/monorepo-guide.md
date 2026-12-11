# Monorepo guide

## Why a monorepo?

The web app, the API and the code they share live in one repository. One `npm install`, one pull request for a change that touches both sides, and shared types that can never drift apart.

## npm workspaces

The root `package.json` declares:

```json
"workspaces": ["apps/*", "packages/*"]
```

Every folder in `apps/` and `packages/` with a `package.json` is a **workspace**. `npm install` at the root:

1. installs all dependencies into one root `node_modules` (shared where possible), and
2. links each workspace into `node_modules/@repo/<name>`, so `import { ROLES } from '@repo/shared'` resolves to `packages/shared`.

A workspace depends on another by listing it with version `*`:

```json
"dependencies": { "@repo/shared": "*" }
```

Useful commands:

```bash
npm install zod -w @repo/validation        # add a dependency to one workspace
npm install -D vitest -w web               # add a dev dependency
npm run test -w api                        # run a script in one workspace
npm ls @repo/shared                        # see who uses a package
```

Always commit `package-lock.json`.

## Why Turborepo?

npm can run scripts, but it does not know that `api#build` must wait for the Prisma Client, nor that nothing changed since the last build. Turborepo adds:

- **Task graph**: `turbo.json` describes dependencies between tasks (`"dependsOn": ["^db:generate"]` means "first run `db:generate` in my dependencies").
- **Parallelism**: independent tasks run at the same time.
- **Caching**: if a task's inputs did not change, Turborepo replays its logs and outputs instead of running it (`>>> FULL TURBO`).
- **Filtering**: `turbo run dev --filter=web` runs only the web app (and what it needs).

### Tasks

| Task               | Cached | Notes                                                      |
| ------------------ | ------ | ---------------------------------------------------------- |
| `build`            | yes    | Outputs `dist/**`. Depends on `^build` and `^db:generate`. |
| `lint`             | yes    |                                                            |
| `typecheck`        | yes    | Needs the generated Prisma Client.                         |
| `test`             | yes    | Unit/component tests only (no database).                   |
| `test:coverage`    | yes    | Outputs `coverage/**`.                                     |
| `test:integration` | **no** | Talks to a database (side effects).                        |
| `db:generate`      | yes    | Inputs: `prisma/**`. Outputs: `src/generated/**`.          |
| `dev`              | **no** | `persistent: true`: long-running watch processes.          |
| `clean`            | **no** |                                                            |

Migrations, seeding and Prisma Studio are **not** Turborepo tasks: they change your database and must never be cached. They are plain npm scripts (`npm run db:migrate`).

### How caching works

For each task Turborepo computes a hash from: the task's input files (by default all git-tracked files in the workspace), its dependencies' hashes, the listed environment variables (`env`, `globalEnv`), and `globalDependencies` (root `.env`, `tsconfig.json`). Same hash → cache hit. The cache is stored locally in `.turbo/cache`; CI saves it between runs. No remote cache account is needed.

Environment variables that only matter at **runtime** (database URLs, secrets) are listed in `globalPassThroughEnv`: tasks can read them, but they do not change cache hashes. Build-time variables (`VITE_*`) are in `env` of the `build` task, because they are baked into the bundle.

Try it:

```bash
npm run build   # first run: executes
npm run build   # second run: FULL TURBO (cached)
```

Force a re-run with `npx turbo run build --force`.

## Internal package strategy: "just-in-time" packages

Internal packages (`@repo/shared`, `@repo/validation`, `@repo/ui`, `@repo/database`) are **not compiled on their own**. Their `package.json` `exports` point straight at TypeScript source:

```json
"exports": { ".": "./src/index.ts" }
```

The **consumer** compiles them:

| Consumer      | Dev                                       | Production                                        |
| ------------- | ----------------------------------------- | ------------------------------------------------- |
| `apps/web`    | Vite transforms the TS on the fly (HMR)   | Vite/Rolldown bundles it                          |
| `apps/api`    | `tsx watch` runs TS directly              | `tsdown` bundles `@repo/*` into `dist/server.mjs` |
| tests         | Vitest transforms TS                      | n/a                                               |
| type checking | `tsc` follows the imports into the source | n/a                                               |

Benefits: edit a shared schema and both apps pick it up instantly, with no rebuild step, no `dist` folders to forget, and "go to definition" opens the real source.

Trade-offs: packages cannot be published to npm as-is, and each consumer must be able to compile them (all consumers here are TypeScript-aware bundlers). If you later need to publish a package, add a `build` script (e.g. with `tsdown`) and point `exports` at `dist`.

## Shared configuration

- `@repo/typescript-config`: `base.json` (strict), `library.json`, `node.json`, `react-app.json`, `react-library.json`. Each workspace's `tsconfig.json` extends one.
- `@repo/eslint-config`: `base`, `node`, `react` flat configs. Each workspace has a 2–3 line `eslint.config.js`. Formatting rules are disabled (`eslint-config-prettier`) so Prettier and ESLint never fight.

## Adding a new app or package

See [customization.md](customization.md#add-a-new-app-or-package).
