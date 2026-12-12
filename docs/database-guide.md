# Database guide

MySQL 8.4 + Prisma ORM 7 (`packages/database`).

## Files

```text
packages/database/
  prisma/schema.prisma     models (source of truth)
  prisma/migrations/       generated SQL migrations (commit them!)
  prisma/seed.ts           idempotent development seed
  prisma.config.ts         Prisma CLI config (loads env, schema, migrations, seed)
  src/client.ts            createDatabaseClient() with the MariaDB driver adapter
  src/env.ts               shared env loader
  src/generated/prisma/    generated client (git-ignored, `npm run db:generate`)
```

## One env loader for everything

The Prisma CLI, the seed script, the API and the integration tests all call `loadEnvFiles()`, which reads `apps/api/.env` and then the root `.env`, **without overriding variables that are already set**. So `DATABASE_URL` comes from the same place for every tool, and CI can inject real environment variables.

## Models

- **Disaster relief schema**: 14 application tables (`users`, `roles`, `user_roles`, `disasters`, `affected_areas`, `relief_camps`, `resources`, `camp_inventory`, `resource_distributions`, `resource_movements`, `sos_requests`, `sos_status_history`, `volunteer_profiles`, `volunteer_assignments`) plus `sessions` for refresh tokens. See the header of `packages/database/prisma/schema.prisma` for the conventions. Roles are rows in `roles` (inserted by the `seed_roles` migration) linked through `user_roles`; a user can hold several. `users.status` is `ACTIVE` or `INACTIVE`. Extra CHECK constraints (stock never negative, occupancy within capacity, coordinate ranges) are written in the `init` migration SQL because Prisma cannot express them.
- **Session**: one row per refresh token: `tokenHash` (unique SHA-256), `familyId` (rotation chain), `expiresAt`, `revokedAt`, `revokeReason`, `replacedById`, `userAgent`, `ipAddress`, `lastUsedAt`. Cascades when the user is deleted. See [authentication.md](authentication.md).

Tables and columns use `snake_case` in MySQL (`@@map`, `@map`) and `camelCase` in TypeScript.

## Add a model

1. Edit `prisma/schema.prisma`:

   ```prisma
   model Project {
     id        String   @id @default(cuid(2))
     name      String   @db.VarChar(100)
     ownerId   String   @map("owner_id")
     createdAt DateTime @default(now()) @map("created_at")
     updatedAt DateTime @updatedAt @map("updated_at")

     owner User @relation(fields: [ownerId], references: [id], onDelete: Cascade)

     @@index([ownerId])
     @@map("projects")
   }
   ```

   and add `projects Project[]` to `User`.

2. Create and apply a migration:

   ```bash
   npm run db:migrate -- --name add_projects
   ```

   This writes `prisma/migrations/<timestamp>_add_projects/migration.sql`, applies it to your database and regenerates the client. Review the SQL and commit it.

3. Use it in a repository: `prisma.project.findMany(...)`.

## Migration commands

| Command                               | When                                                                                                                     |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `npm run db:migrate -- --name <name>` | Development: create a migration from schema changes and apply it                                                         |
| `npm run db:deploy`                   | Production / CI / teammates: apply committed migrations, never creates                                                   |
| `npm run db:generate`                 | Regenerate the client (also runs automatically before builds/tests)                                                      |
| `npm run db:status -w @repo/database` | Show which migrations are applied                                                                                        |
| `npm run db:reset`                    | ⚠️ **Destructive**: drops the database, re-applies migrations, re-seeds. Development only. Prisma asks for confirmation. |

Pulled new migrations from a teammate? Run `npm run db:deploy` (or `db:migrate`).

Never edit a migration that is already merged; create a new one instead.

## Seed data

`npm run db:seed` creates:

- an **admin** account only if `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` are set,
- 15 fictional `demo.userN@example.com` users if `SEED_DEMO_PASSWORD` is set.

It never updates or deletes existing rows and refuses to run with `NODE_ENV=production`.

## Inspect data

### Prisma Studio

```bash
npm run db:studio
```

### MySQL Workbench

1. **Database → Manage Connections → New**.
2. Hostname `127.0.0.1`, port `3306` (or `MYSQL_PORT`), username `app_user` (`MYSQL_USER`).
3. **Store in Vault** → password = `MYSQL_PASSWORD` from the root `.env`.
4. Default schema `app_db`. **Test Connection → OK**.

The Docker container is bound to `127.0.0.1` only, so it is not reachable from other machines.

## Docker database lifecycle

```bash
npm run db:up      # start (creates the volume on first run)
npm run db:down    # stop; data is KEPT in the volume
npm run db:logs    # follow logs
```

To start over with an empty database (⚠️ deletes all local data):

```bash
docker compose down -v && npm run db:up && npm run db:migrate && npm run db:seed
```

Changing `MYSQL_*` values in `.env` has no effect on an existing volume; recreate it as above.

## Production notes

- Run `npm run db:deploy` (with the production `DATABASE_URL`) before starting a new API version.
- Use a dedicated database user with only the privileges the app needs.
- Back up your database; this template does not include backups.
