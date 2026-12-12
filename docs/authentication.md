# Authentication and authorization

## Overview

| Credential    | Format                                             | Lifetime | Stored in the browser                                  | Stored on the server       |
| ------------- | -------------------------------------------------- | -------- | ------------------------------------------------------ | -------------------------- |
| Access token  | JWT (HS256), claims: `sub`, `role`                 | 15 min   | **Memory only** (`tokenStore`)                         | Not stored (stateless)     |
| Refresh token | JWT (separate secret), claims: `sub`, `fam`, `jti` | 7 days   | `HttpOnly` cookie `refresh_token`, path `/api/v1/auth` | SHA-256 hash in `sessions` |

Nothing long-lived is ever written to `localStorage` or `sessionStorage`.

## Flows

### Register / login

1. `POST /auth/register` (always creates a **CITIZEN**; unknown fields such as `role` are rejected) or `POST /auth/login`.
2. The API returns `{ user, accessToken, expiresIn }` and sets the refresh cookie.
3. The web app keeps `accessToken` in memory and sends it as `Authorization: Bearer …`.

### Page reload

Memory is cleared, so `AuthProvider` calls `POST /auth/refresh`. The browser sends the cookie automatically; the API rotates it and returns a new access token. If it fails, the user is signed out.

### Expired access token

A request returns `401`. The Axios interceptor:

1. starts **one** refresh (concurrent 401s wait for the same promise),
2. uses the **Web Locks API** so two tabs never refresh at the same time,
3. retries the original request once with the new token,
4. on failure clears the session and the guards redirect to `/login`.

### Refresh token rotation and reuse detection

Each refresh:

1. verifies the JWT (signature, issuer, audience, expiry),
2. finds the session by `sha256(token)`,
3. **atomically** marks it `rotated` and creates a new session in the same family (a conditional update guarantees only one request can rotate a token),
4. returns a new pair.

If a token that was already rotated is presented again (after a 10-second grace window for benign races), the API assumes it was stolen and **revokes the whole family**, so the attacker's and the victim's tokens both stop working.

### Logout

`POST /auth/logout` revokes the session and clears the cookie (`204`).

### Inactive accounts

`status = INACTIVE` (`isActive = false` in the API) → login returns `403 ACCOUNT_DISABLED` (only after the password is verified, so it does not leak account status), refresh revokes all the user's sessions, and `/users/me` returns `403`. Existing access tokens expire within 15 minutes.

## Cookies and CSRF

The refresh cookie is `HttpOnly` (JavaScript cannot read it), `SameSite=Lax` by default, `Secure` in production (and whenever `SameSite=None`), and limited to `Path=/api/v1/auth`.

Cookie-authenticated endpoints (`/auth/refresh`, `/auth/logout`) also require:

- the header `X-Requested-With: XMLHttpRequest`: HTML forms on other sites cannot set it, and cross-origin `fetch` with a custom header needs a CORS preflight that only allowed origins pass;
- an allowed `Origin` header when the browser sends one.

All other endpoints use the `Authorization` header, which browsers never attach automatically, so they are not exposed to CSRF.

| Deployment                                                           | Settings                                                 |
| -------------------------------------------------------------------- | -------------------------------------------------------- |
| Web and API on the same site (`app.example.com` + `api.example.com`) | `COOKIE_SAMESITE=lax` (default)                          |
| Different sites (`example-web.com` + `example-api.com`)              | `COOKIE_SAMESITE=none` (forces `Secure`; HTTPS required) |
| Local development (`localhost:5173` → `localhost:3000`)              | default; same site, so `lax` works over HTTP             |

## Brute-force protection

- `/auth/login` and `/auth/register`: `RATE_LIMIT_AUTH_MAX` requests per IP per `RATE_LIMIT_AUTH_WINDOW_MINUTES`.
- Failed logins are also limited per **IP + email**.
- Login always runs a bcrypt comparison (against a dummy hash for unknown emails) so response time does not reveal which emails exist.
- Behind a proxy, set `TRUST_PROXY` so the real client IP is used.

## Passwords

bcrypt via `bcryptjs` (pure JavaScript, the same algorithm and hash format as the native `bcrypt` package, with no compiler needed on Windows). Cost factor `BCRYPT_ROUNDS` (default 12). Rules (in `@repo/validation`): 8–72 characters, upper case, lower case and a digit.

## Authorization (roles)

Roles: `ADMIN`, `CAMP_MANAGER`, `VOLUNTEER`, `CITIZEN` (`@repo/shared` `ROLES`). A user can hold several; the access token carries them as `roles`, and `authorize(...)` allows a request when the user holds at least one of the listed roles.

```ts
router.get('/', authenticate(tokens), authorize(ROLES.ADMIN), controller.list);
```

In the web app, `ProtectedRoute roles={[ROLES.ADMIN]}` and navigation `roles` hide what users cannot use, but **only the API enforces access**. Socket.IO events check `socket.data.roles` on the server too.

Roles are read from the database at login and refresh, so a role change takes effect within one access-token lifetime.

## Secrets

Generate strong secrets (the setup script does this for you):

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

- `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` must be at least 32 characters and **different**.
- Use different secrets per environment; store production secrets in your host's secret manager.
- Rotating a secret signs everyone out (old tokens become invalid).

## What is never logged or returned

Passwords, password hashes, refresh tokens (raw or hashed), access tokens, `Authorization` headers, cookies and secrets. DTOs are built with explicit field allow-lists (`toUserDto`).
