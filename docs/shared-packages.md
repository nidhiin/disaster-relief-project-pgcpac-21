# Shared packages

All internal packages use the `@repo/*` namespace and export TypeScript source (see [monorepo-guide.md](monorepo-guide.md#internal-package-strategy-just-in-time-packages)).

## `@repo/shared`: contracts, types, constants

Safe in **browsers and Node.js** (no Node APIs, no secrets).

| Export                                                          | Purpose                                         |
| --------------------------------------------------------------- | ----------------------------------------------- |
| `ROLES`, `Role`, `isRole`                                       | Role definitions (match the Prisma `Role` enum) |
| `ApiSuccess`, `ApiError`, `ApiPaginated`, `ERROR_CODES`         | Response envelopes and error codes              |
| `UserDto`, `AuthResponseDto`, `ExampleItemDto`, `HealthDto`     | Public data shapes (DTOs)                       |
| `PaginationMeta`, `buildPaginationMeta`, `toSkipTake`           | Pagination contract + helpers                   |
| `ServerToClientEvents`, `ClientToServerEvents`, `SOCKET_ERRORS` | Typed Socket.IO contracts                       |
| `API_PREFIX`, `PAGINATION`, `PASSWORD_RULES`, `CSRF_HEADER`     | Constants                                       |
| `isApiError`, `getInitials`, `assertNever`                      | Utilities                                       |

**DTOs are the API contract.** They are written by hand and never re-export Prisma models, so database changes cannot silently change the API.

## `@repo/validation`: Zod schemas

One schema validates on both sides: the web form (`zodResolver(schema)`) and the API (`validate({ body: schema })`).

| Schema                                         | Used for                                        |
| ---------------------------------------------- | ----------------------------------------------- |
| `loginSchema`                                  | POST /auth/login                                |
| `registerSchema` / `registerFormSchema`        | POST /auth/register / form with confirmPassword |
| `updateProfileSchema`                          | PATCH /users/me                                 |
| `paginationSchema`, `listUsersQuerySchema`     | Query strings (coerced numbers + defaults)      |
| `listExamplesQuerySchema`, `exampleFormSchema` | Demos                                           |

### Create a shared schema

```ts
// packages/validation/src/projects.ts
import { z } from 'zod';

export const createProjectSchema = z.strictObject({
  name: z.string().trim().min(1, { error: 'Name is required' }).max(100),
  visibility: z.enum(['private', 'team']).default('private'),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
```

Export it from `src/index.ts`, add tests in `tests/`, then use it in the API route and the web form. Tips:

- Use `z.strictObject` for request bodies so unknown fields (like `role`) are rejected.
- Normalise input in the schema (`.trim()`, `.toLowerCase()`), so every consumer gets clean data.
- Never put server secrets or server-only env validation here: this package ships to browsers.

## `@repo/database`: Prisma (server-only)

Schema, migrations, seed, `createDatabaseClient()`, `isDatabaseHealthy()`, `loadEnvFiles()`. Only `apps/api` (and other server apps) may import it. See [database-guide.md](database-guide.md).

## `@repo/ui`: shadcn/ui component library

- `components/*`: all 60 shadcn/ui components (Radix UI + Tailwind v4), e.g. Button, Input, Select, Textarea, Dialog (modal), Card, Alert, Spinner, Table, Pagination, Field (form field), Empty (empty state), Sidebar, Chart, Sonner…
- `composites/*`: small app-agnostic building blocks: `DataPagination`, `LoadingState`, `ErrorState`.
- `lib/utils` (`cn`), `hooks/use-mobile`, `globals.css` (theme tokens, dark mode).

```tsx
import { Button } from '@repo/ui/components/button';
```

Add components: `npm run ui:add -w @repo/ui -- <name>`. Generated components are your code: edit them freely. Note: shadcn's `form` component is deprecated upstream in favour of `field`, so the registry no longer ships it; use `Field` + react-hook-form `Controller` (see `apps/web/src/components/form`).

## `@repo/typescript-config`

| Preset               | For                              |
| -------------------- | -------------------------------- |
| `base.json`          | Strict settings shared by all    |
| `library.json`       | Browser + server safe libraries  |
| `node.json`          | Node.js apps and server packages |
| `react-app.json`     | Vite React apps                  |
| `react-library.json` | React component libraries        |

## `@repo/eslint-config`

`base` (TypeScript strict + stylistic, Turborepo env rule, Prettier-compatible), `node`, `react` (hooks, React Compiler-aware rules, fast refresh). Use in a workspace:

```js
// eslint.config.js
import { reactConfig } from '@repo/eslint-config/react';
export default reactConfig;
```
