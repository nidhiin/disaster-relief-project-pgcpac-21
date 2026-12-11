# Troubleshooting

Start with:

```bash
npm run doctor
```

## Setup

**`Invalid environment configuration` when starting the API**
The message lists every bad variable. Run `npm run setup` (creates missing files) or fix `apps/api/.env`. Secrets must be ≥ 32 characters and different.

**The web app shows "Configuration error"**
`apps/web/.env` is missing or a `VITE_*` URL is invalid. Run `npm run setup` and restart `npm run dev`.

**`npm install` warns about install scripts**
npm 11 asks you to approve packages that run install scripts. The required ones are pre-approved in the root `package.json` (`allowScripts`). Review new ones with `npm install-scripts ls`.

## Database

**`Could not connect to the database` / `ECONNREFUSED 127.0.0.1:3306`**
MySQL is not running. `npm run db:up` (Docker) or start your local MySQL service. Check `DATABASE_URL` in `apps/api/.env`.

**Port 3306 is already in use**
Another MySQL is running. Either stop it or set `MYSQL_PORT=3307` in the root `.env`, update the port in the three URLs in `apps/api/.env`, then `npm run db:down && npm run db:up`.

**`Access denied for user`**
The password in `apps/api/.env` does not match the container. The container keeps the credentials from its **first** start. Fix the URLs, or recreate the volume (⚠️ deletes data): `docker compose down -v && npm run db:up`.

**`prisma migrate dev` fails creating the shadow database**
Set `SHADOW_DATABASE_URL` to an existing, empty database the user can fully manage (Docker creates `<db>_shadow` for you).

**`Cannot find module './generated/prisma/client'`**
Run `npm run db:generate`.

**Integration tests: `Refusing to run integration tests`**
`DATABASE_URL_TEST` must point at a database whose name ends with `_test` and is not your development database. Create it (`CREATE DATABASE app_db_test;`) if needed.

## Authentication

**I am logged out after every reload**
The refresh cookie is not being stored or sent:

- `CORS_ORIGIN` must exactly match the web origin (scheme + host + port).
- `VITE_API_BASE_URL` must use the same host style as the page (`localhost` vs `127.0.0.1` are different sites).
- On plain HTTP, do not use `COOKIE_SAMESITE=none` (it requires `Secure`/HTTPS).

**`403 CSRF_FAILED`**
`/auth/refresh` and `/auth/logout` need the header `X-Requested-With: XMLHttpRequest` and, from a browser, an allowed `Origin`.

**`429 Too many requests` while developing**
Raise `RATE_LIMIT_AUTH_MAX` in `apps/api/.env` or restart the API (limits are in memory).

**I lost the admin password**
It is `SEED_ADMIN_PASSWORD` in `apps/api/.env`. The seed does not overwrite existing users; to reset, delete the admin user in Prisma Studio and run `npm run db:seed`.

**A `401` on `/auth/refresh` in the browser console when signed out**
Expected. On every page load the app tries to restore a session from the refresh cookie; with no session the API answers 401 and the app shows the public pages.

## Development

**Changes to a shared package are not picked up**
They should be instant (packages export source). Restart `npm run dev` if you added a new **file export path** or new dependency.

**Port 5173 or 3000 in use**
Stop the other process, or change `server.port` in `apps/web/vite.config.ts` / `PORT` in `apps/api/.env` (and update `CORS_ORIGIN`/`VITE_*`).

**Strange cached results**
`npx turbo run <task> --force`, or `npm run clean`.

**Map tiles do not load**
You need internet access to reach `tile.openstreetmap.org`. Ad blockers sometimes block tile requests.

**Real-time shows "Offline"**
Check `VITE_SOCKET_URL` and that the API is running; the client reconnects automatically and refreshes expired tokens.

## Windows notes

- Use PowerShell or Git Bash; all scripts are cross-platform Node.js scripts.
- If Docker Desktop is slow, keep the repository inside the WSL 2 filesystem.
- Line endings are normalised to LF (`.editorconfig`, `.gitattributes`).
