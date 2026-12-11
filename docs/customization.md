# Customization

## Create a project from the template

GitHub UI: **Use this template → Create a new repository**. Or with the GitHub CLI:

```bash
gh repo create my-app --template <owner>/fullstack-turborepo-template --private --clone
cd my-app && npm install && npm run setup
```

## Rename the template

| What                     | Where                                                                                         |
| ------------------------ | --------------------------------------------------------------------------------------------- |
| Repository/package name  | root `package.json` → `name`, `description`                                                   |
| App name shown in the UI | `apps/web/src/config/app.ts` (`APP_NAME`, `APP_DESCRIPTION`), `apps/web/index.html` `<title>` |
| API docs title           | `apps/api/src/docs/openapi.ts` → `info.title`                                                 |
| JWT issuer/audience      | `apps/api/.env(.example)` → `JWT_ISSUER`, `JWT_AUDIENCE`                                      |
| Database names           | root `.env(.example)` → `MYSQL_DATABASE`, `MYSQL_USER`; `apps/api/.env` URLs                  |
| Docker project name      | root `.env` → `COMPOSE_PROJECT_NAME`                                                          |
| Postman names            | `postman/*.json`                                                                              |
| License holder           | `LICENSE`                                                                                     |
| Theme colours/radius     | `packages/ui/src/styles/globals.css` (or re-theme with the shadcn CLI)                        |
| Favicon                  | `apps/web/public/favicon.svg`                                                                 |

Search for leftovers: `git grep -n "Full-Stack Template\|fullstack-template"`.

Keeping the `@repo/*` namespace is fine (it is private). To change it, replace `@repo/` everywhere (including `components.json` and tsconfig `paths`), then run `npm install`.

## Remove the examples

Everything demo-related is isolated:

**Web**

1. Delete `apps/web/src/features/examples/`.
2. In `apps/web/src/routes/router.tsx` remove the `exampleRoutes` import and `...exampleRoutes`.
3. In `apps/web/src/config/navigation.ts` remove `exampleNavGroup`.
4. Optional: `npm uninstall leaflet react-leaflet @types/leaflet -w web` (and `recharts` if you do not use charts).

**API**

1. Delete `apps/api/src/modules/examples/`.
2. Remove the `/examples` line in `apps/api/src/routes/index.ts` and `exampleService` in `src/container.ts`.
3. Remove `/examples` from `src/docs/openapi.ts`, the example tests in `tests/unit/app.test.ts`, and the "Examples" folder in Postman.
4. Optional: delete `sockets/handlers/demo.handlers.ts` (and its registration) once you have real handlers.

**Shared**

- Remove `ExampleItemDto` (`packages/shared/src/types/example.ts`, keep the health DTOs) and the example schemas in `packages/validation/src/examples.ts`.

Run `npm run check` afterwards: TypeScript will point at anything you missed.

## Add a new app or package

### A package (e.g. `@repo/utils`)

```bash
mkdir -p packages/utils/src
```

`packages/utils/package.json`:

```json
{
  "name": "@repo/utils",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "exports": { ".": "./src/index.ts" },
  "scripts": {
    "lint": "eslint .",
    "typecheck": "tsc --noEmit",
    "test": "vitest run"
  },
  "devDependencies": { "@repo/eslint-config": "*", "@repo/typescript-config": "*" }
}
```

Add `tsconfig.json` (`{ "extends": "@repo/typescript-config/library.json", "include": ["src"] }`) and `eslint.config.js` (`export { baseConfig as default } from '@repo/eslint-config/base';`), then:

```bash
npm install                                   # links the workspace
npm pkg set "dependencies.@repo/utils=*" -w api
npm install
```

Turborepo picks up the new workspace automatically.

### An app (e.g. an admin panel)

```bash
npm create vite@latest apps/admin -- --template react-ts
```

Then: rename it in `package.json`, extend `@repo/typescript-config/react-app.json`, use `@repo/eslint-config/react`, add `@repo/ui` and other packages as `*` dependencies, add `dev`/`build`/`lint`/`typecheck`/`test` scripts, add its origin to `CORS_ORIGIN`, and optionally a root script `"dev:admin": "turbo run dev --filter=admin"`.

A second backend works the same way with `@repo/typescript-config/node.json`; only server apps may depend on `@repo/database`.

## Add a role

1. Add it to `enum Role` in `schema.prisma` and run `npm run db:migrate -- --name add_role_x`.
2. Add it to `ROLES` in `packages/shared/src/constants/roles.ts`.
3. Use it in `authorize(...)`, `ProtectedRoute roles`, and navigation items.
