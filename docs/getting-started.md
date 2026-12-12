# Getting started

This guide takes you from a fresh clone to a running app. No global tools are needed except Node.js (and optionally Docker).

## 1. Install the requirements

| Tool           | Version  | Notes                                                                                                                             |
| -------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Node.js        | 24 LTS   | Use [nvm](https://github.com/nvm-sh/nvm) / [nvm-windows](https://github.com/coreybutler/nvm-windows): `nvm install 24 && nvm use` |
| npm            | 10+      | Comes with Node.js                                                                                                                |
| Docker Desktop | optional | Easiest way to run MySQL                                                                                                          |
| MySQL 8        | optional | Only if you do not use Docker                                                                                                     |
| VS Code        | optional | Open the folder and accept the recommended extensions                                                                             |

## 2. Install dependencies

```bash
git clone <your-repo-url> my-app
cd my-app
npm install
```

`npm install` installs every app and package at once (npm workspaces).

## 3. Create your environment files

```bash
npm run setup
```

This creates three files from their `.env.example` templates **only if they do not exist yet**:

| File            | Used by                                                      |
| --------------- | ------------------------------------------------------------ |
| `.env`          | Docker Compose (MySQL container name, user, passwords, port) |
| `apps/api/.env` | API, Prisma CLI, seed script, integration tests              |
| `apps/web/.env` | Web app (only public `VITE_*` values)                        |

It fills in random passwords and JWT secrets and prints the development login. Keep these files private: they are git-ignored.

## 4. Start a database

Choose **one** option.

### Option A: Docker (recommended)

```bash
npm run db:up      # starts MySQL 8.4 and waits until it is healthy
```

The container listens on `127.0.0.1:3306` only, stores data in a named volume (data survives restarts) and also creates two extra databases: `app_db_test` (integration tests) and `app_db_shadow` (used by Prisma to compare migrations).

### Option B: Local MySQL (e.g. with MySQL Workbench)

1. Install MySQL 8 and open MySQL Workbench.
2. Connect as `root` and run (choose your own password):

   ```sql
   CREATE DATABASE app_db;
   CREATE DATABASE app_db_test;
   CREATE DATABASE app_db_shadow;
   CREATE USER 'app_user'@'localhost' IDENTIFIED BY 'choose-a-password';
   GRANT ALL PRIVILEGES ON app_db.* TO 'app_user'@'localhost';
   GRANT ALL PRIVILEGES ON app_db_test.* TO 'app_user'@'localhost';
   GRANT ALL PRIVILEGES ON app_db_shadow.* TO 'app_user'@'localhost';
   ```

3. Edit `apps/api/.env` so the three URLs use that user and password:

   ```env
   DATABASE_URL=mysql://app_user:choose-a-password@localhost:3306/app_db
   SHADOW_DATABASE_URL=mysql://app_user:choose-a-password@localhost:3306/app_db_shadow
   DATABASE_URL_TEST=mysql://app_user:choose-a-password@localhost:3306/app_db_test
   ```

   If your password contains special characters (`@ : / ? #`), URL-encode them.

## 5. Create the tables and sample data

```bash
npm run db:migrate   # applies migrations (creates users and sessions tables)
npm run db:seed      # creates the admin account and 15 demo users
```

The seed never deletes data and can be run again safely.

## 6. Start the apps

```bash
npm run dev
```

| URL                                 | What                  |
| ----------------------------------- | --------------------- |
| http://localhost:5173               | Web app               |
| http://localhost:3000/api/v1/health | API health check      |
| http://localhost:3000/api/docs      | Swagger UI (API docs) |

Log in with the admin credentials printed by `npm run setup` (also in `apps/api/.env` as `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`).

Run only one side with `npm run dev:web` or `npm run dev:api`.

## 7. Check everything works

```bash
npm run doctor          # environment check
npm run check           # format, lint, typecheck, unit tests
npm run test:integration
```

## Next steps

- Understand the structure: [architecture.md](architecture.md)
- Build a page: [frontend-guide.md](frontend-guide.md)
- Build an API module: [backend-guide.md](backend-guide.md)
- Make it yours: [customization.md](customization.md)
