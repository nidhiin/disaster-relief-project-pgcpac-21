# API guide

Base URL: `http://localhost:3000/api/v1` · Interactive docs: **http://localhost:3000/api/docs** · Raw OpenAPI: `/api/docs.json`

## Endpoints

| Method | Endpoint               | Auth                                      | Description                                                                     |
| ------ | ---------------------- | ----------------------------------------- | ------------------------------------------------------------------------------- |
| GET    | `/health`              | none                                      | Liveness (process is up)                                                        |
| GET    | `/ready`               | none                                      | Readiness (database reachable) · 200 / 503                                      |
| POST   | `/auth/register`       | none (rate limited)                       | Create a CITIZEN account and start a session                                    |
| POST   | `/auth/login`          | none (rate limited)                       | Log in                                                                          |
| POST   | `/auth/refresh`        | refresh cookie + CSRF header              | Rotate refresh token, new access token                                          |
| POST   | `/auth/logout`         | refresh cookie + CSRF header              | Revoke session, clear cookie (204)                                              |
| GET    | `/users/me`            | Bearer                                    | Current user                                                                    |
| PATCH  | `/users/me`            | Bearer                                    | Update name / email                                                             |
| GET    | `/users`               | Bearer + **ADMIN**                        | Paginated list (`page`, `pageSize`, `search`, `role`)                           |
| PUT    | `/users/:id/roles`     | Bearer + **ADMIN**                        | Replace a user's roles (takes effect at their next token refresh)               |
| GET    | `/disasters`           | Bearer                                    | Paginated list (`page`, `pageSize`, `search`, `type`, `severity`, `status`)     |
| POST   | `/disasters`           | Bearer + **ADMIN**                        | Register a disaster (`createdById` comes from the token)                        |
| GET    | `/disasters/:id`       | Bearer                                    | One disaster with its affected areas                                            |
| PATCH  | `/disasters/:id`       | Bearer + **ADMIN**                        | Update details or status. Closing without an end date sets it to now            |
| GET    | `/disasters/:id/areas` | Bearer                                    | Affected areas of a disaster                                                    |
| POST   | `/disasters/:id/areas` | Bearer + **ADMIN**                        | Add an affected area (optional `radiusKm`, up to 1000)                          |
| PATCH  | `/affected-areas/:id`  | Bearer + **ADMIN**                        | Update an affected area                                                         |
| GET    | `/camps`               | Bearer                                    | Paginated list (`page`, `pageSize`, `search`, `status`, `areaId`, `disasterId`) |
| POST   | `/camps`               | Bearer + **ADMIN**                        | Register a camp and assign its manager (must have the CAMP_MANAGER role)        |
| GET    | `/camps/:id`           | Bearer                                    | One camp, with `availablePlaces`                                                |
| PATCH  | `/camps/:id`           | Bearer + **ADMIN**                        | Edit details, change manager, or set `status` to INACTIVE                       |
| PATCH  | `/camps/:id/occupancy` | Bearer + **ADMIN** or that camp's manager | Set current occupancy (0 to capacity)                                           |
| GET    | `/examples`            | Bearer                                    | Demo items (`page`, `pageSize`, `category`)                                     |

## Response format

Success:

```json
{ "success": true, "data": { "id": "…", "name": "…" } }
```

Paginated:

```json
{
  "success": true,
  "data": [ … ],
  "meta": { "pagination": { "page": 1, "pageSize": 10, "totalItems": 42, "totalPages": 5, "hasNextPage": true, "hasPreviousPage": false } }
}
```

Error:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [{ "path": "email", "message": "Enter a valid email address" }],
    "requestId": "3f0c…"
  }
}
```

| Status | Codes                                                  |
| ------ | ------------------------------------------------------ |
| 400    | `VALIDATION_ERROR`, `BAD_REQUEST`                      |
| 401    | `UNAUTHORIZED`, `INVALID_CREDENTIALS`, `TOKEN_EXPIRED` |
| 403    | `FORBIDDEN`, `ACCOUNT_DISABLED`, `CSRF_FAILED`         |
| 404    | `NOT_FOUND`                                            |
| 409    | `CONFLICT`                                             |
| 429    | `RATE_LIMITED`                                         |
| 500    | `INTERNAL_ERROR` (details only in server logs)         |
| 503    | `SERVICE_UNAVAILABLE`                                  |

Every response has an `X-Request-Id` header. Quote it when reporting a problem; it appears in every server log line for that request.

## Try it with curl

```bash
# Log in and keep cookies in a file
curl -c cookies.txt -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"<SEED_ADMIN_PASSWORD>"}' \
  http://localhost:3000/api/v1/auth/login

# Use the accessToken from the response
curl -H "Authorization: Bearer <accessToken>" http://localhost:3000/api/v1/users/me

# Refresh (cookie + CSRF header)
curl -b cookies.txt -c cookies.txt -X POST -H 'X-Requested-With: XMLHttpRequest' \
  http://localhost:3000/api/v1/auth/refresh
```

## Test the API with Postman

1. Open Postman → **Import** → select both files in `postman/`:
   - `fullstack-template.postman_collection.json`
   - `local.postman_environment.json`
2. Select the **Local development** environment (top right) and set `password` to your `SEED_ADMIN_PASSWORD` (from `apps/api/.env`).
3. Run **Auth → Login**. A test script saves `accessToken` into a collection variable; every other request uses it automatically (collection-level Bearer auth).
4. Postman's cookie jar stores the `refresh_token` cookie, so **Auth → Refresh** and **Auth → Logout** work. They already send the `X-Requested-With` header.
5. Run the whole collection with **Run collection** to smoke-test the API.

Each request has a status-code test, so the collection runner gives you a quick pass/fail overview.

## Swagger UI

Open http://localhost:3000/api/docs, call **POST /auth/login**, copy the `accessToken`, click **Authorize** and paste it. The request body schemas are generated from the same Zod schemas the API validates with. Swagger UI is enabled outside production by default (`API_DOCS_ENABLED`).

## Versioning

All routes live under `/api/v1` (`API_PREFIX` in `@repo/shared`). For breaking changes, add a `/api/v2` router next to v1 and migrate clients gradually.
