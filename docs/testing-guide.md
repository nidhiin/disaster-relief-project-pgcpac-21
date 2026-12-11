# Testing guide

| Tool                  | Used for                                                    |
| --------------------- | ----------------------------------------------------------- |
| Vitest                | Test runner for every workspace                             |
| React Testing Library | Components, forms and route guards (`jsdom`)                |
| Supertest             | HTTP tests against the Express app (no network port needed) |
| socket.io-client      | Real Socket.IO connections in tests                         |

## Commands

```bash
npm run test               # all unit/component tests (no database), cached by Turborepo
npm run test:coverage      # same, with coverage reports in <workspace>/coverage
npm run test:integration   # API + real MySQL (isolated *_test database)
npm run test -w web        # one workspace
npx vitest -w @repo/ui     # watch mode in one workspace (or `cd packages/ui && npx vitest`)
```

## What is tested where

| Workspace           | Tests                                                                                                                                                                                                                                                       |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@repo/shared`      | Pagination helpers, type guards                                                                                                                                                                                                                             |
| `@repo/validation`  | Every schema, including "cannot register as ADMIN"                                                                                                                                                                                                          |
| `@repo/ui`          | Button, Field accessibility, DataPagination, Loading/Error states                                                                                                                                                                                           |
| `api` (unit)        | Auth service (rotation, reuse detection, inactive users), token service, middlewares (authenticate, authorize, CSRF), HTTP layer with in-memory repositories (errors, cookies, RBAC, validation), env config, Socket.IO auth + authorization, test-DB guard |
| `api` (integration) | Register, login, profile, admin listing, refresh rotation + reuse, logout, disabled accounts against MySQL                                                                                                                                                  |
| `web`               | Route guards, login/register forms (shared schemas, API errors), Axios refresh coordination, error normalisation, env validation                                                                                                                            |

## Unit tests without a database

The API's services receive repositories as arguments, so tests use in-memory fakes:

```ts
const users = createInMemoryUserRepository();
const sessions = createInMemorySessionRepository();
const service = createAuthService({
  users: users.repo,
  sessions: sessions.repo,
  tokens,
  passwords,
});
```

`tests/helpers/test-container.ts` builds a full app container this way, so Supertest can exercise routes, middleware and error handling without MySQL.

## Integration tests (isolated database)

- Use `DATABASE_URL_TEST` from `apps/api/.env` (or the environment in CI).
- **Safety guard**: tests refuse to run unless the database name ends with `_test` and differs from `DATABASE_URL`. Your development data cannot be wiped by accident.
- A global setup applies migrations with `prisma migrate deploy` (non-destructive), and each test empties the tables of the test database only.
- Files run one at a time (`fileParallelism: false`) because they share one database.

The Docker MySQL container creates `<db>_test` automatically. With a local MySQL server, create it yourself (see [getting-started.md](getting-started.md#option-b-local-mysql-eg-with-mysql-workbench)).

## Writing good tests

- Test behaviour through public interfaces (HTTP, rendered UI), not implementation details.
- Keep tests independent: each test creates the data it needs.
- Make them deterministic: inject time (`now` option in `createAuthService`), avoid real timers and network calls.
- In React tests, query by role and label (`getByRole('button', { name: 'Save' })`): this also checks accessibility.
- Name tests by the rule they protect: "rejects reuse of a rotated token".
