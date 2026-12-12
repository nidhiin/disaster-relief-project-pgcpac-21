# Free deployment (Vercel + Render + TiDB Cloud)

A zero-cost setup for demos. Free tiers change, so check each plan's current limits.

```
Browser ──► Vercel (static web app)
              └─ /api/*  ──proxy──►  Render (API in Docker, free web service)
                                        └──►  TiDB Cloud Serverless (MySQL, free)
```

The browser only talks to the Vercel domain. Vercel forwards `/api/*` to Render, so the
HttpOnly refresh cookie is first-party and `COOKIE_SAMESITE=lax` works everywhere.

| Part     | Service                          | Config file                 |
| -------- | -------------------------------- | --------------------------- |
| Web app  | Vercel (Hobby)                   | `vercel.json`               |
| API      | Render (free Docker web service) | `render.yaml`               |
| Database | TiDB Cloud Serverless (or Aiven) | `DATABASE_URL` env variable |

## 1. Database

1. Create a free **TiDB Cloud Serverless** cluster (any MySQL-compatible host works; Aiven free MySQL is the alternative).
2. Create a database (for example `relief`) and a user. Copy the host, port, user and password.
3. Build the connection string. TLS is required, so end it with `?sslaccept=strict`:

   ```
   mysql://USER:PASSWORD@HOST:4000/relief?sslaccept=strict
   ```

   URL-encode special characters in the password (`@` → `%40`, `/` → `%2F`).

4. You do not create tables yourself. **The API container applies all migrations every time it starts**
   (including the `seed_roles` migration that inserts the four roles), so a push to `main` that adds a
   migration updates the hosted schema on its own. It only applies migrations that have not run yet and never
   resets data. If a migration fails, the container exits and the previous release keeps serving.

## 2. API on Render

1. Push this repo to GitHub, then in Render: **New + → Blueprint** and pick the repo. It reads `render.yaml`.
2. When asked, fill in the values marked `sync: false`:
   - `DATABASE_URL`: the string from step 1.
   - `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` (at least 12 characters): the first administrator (see step 4).
   - `CORS_ORIGIN`: your Vercel URL, for example `https://disaster-relief.vercel.app` (no trailing slash). You can set a placeholder first and edit it after step 3.
3. Wait for the first build (it can take 5–10 minutes on the free plan). Check
   `https://disaster-relief-api.onrender.com/api/v1/health`.

If the service name `disaster-relief-api` is taken, Render adds a suffix. Then update the
destination in `vercel.json` to match your real `*.onrender.com` address.

## 3. Web app on Vercel

1. **Add New → Project**, import the repo, and keep the **root directory at the repository root**. `vercel.json` supplies the build command and output folder.
2. Add these environment variables (they are baked into the bundle at build time):

   | Name                | Value                                      |
   | ------------------- | ------------------------------------------ |
   | `VITE_API_BASE_URL` | `https://<your-project>.vercel.app/api/v1` |

   The web app has no live socket connection; pages refresh through normal API requests.

3. Deploy, then go back to Render and make sure `CORS_ORIGIN` equals the final Vercel URL exactly.

## 4. First admin account

The dev seed refuses to run in production and the free Render service has no shell, so the API creates the
first administrator itself on startup when `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` are set.

- It only **creates** the account when that email does not exist. It never changes an existing user's password or roles.
- After your first successful login, delete both variables in the Render dashboard.
- Promote other people (camp managers, volunteers) later by adding rows to `user_roles`.

## Things to expect on the free plans

- **Cold starts:** the Render service sleeps after about 15 minutes without traffic. The first request afterwards takes 30–60 seconds. Open the site once before a demo.
- **Pausing:** free databases may pause or limit connections. If the API logs connection errors, open the database dashboard.
- **Secrets:** never commit real database URLs. They live only in the Render dashboard and your shell.
- **Rollback:** both Vercel and Render keep earlier deploys and can roll back with one click.
