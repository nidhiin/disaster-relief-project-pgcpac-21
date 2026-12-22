# Extending the project

## Remove the examples

The remaining examples are in the API and shared packages.

**API**

1. Delete `apps/api/src/modules/examples/`.
2. Remove the `/examples` line in `apps/api/src/routes/index.ts` and `exampleService` in `src/container.ts`.
3. Remove `/examples` from `src/docs/openapi.ts`, the example tests in `tests/unit/app.test.ts`, and the "Examples" folder in Postman.

**Shared**

- Remove `ExampleItemDto` (`packages/shared/src/types/example.ts`, keep the health DTOs) and the example schemas in `packages/shared/src/schemas/examples.ts`.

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
