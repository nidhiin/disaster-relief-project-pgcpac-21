# Deployment guide

The template does not deploy anywhere automatically. It gives you production builds and optional Docker images you can run on any container host or VM.

## Production builds

```bash
npm ci
npm run build
```

- `apps/web/dist`: static files (HTML/JS/CSS). Serve with any static host or CDN; route unknown paths to `index.html`.
- `apps/api/dist/server.mjs`: one bundled file containing the API **and** the internal `@repo/*` packages. Run with `node apps/api/dist/server.mjs`. It still needs the API's npm dependencies (`npm ci --omit=dev`) unless you use the Docker image.

## Docker images

Both Dockerfiles use `turbo prune` so each image contains only what that app needs. Build from the **repository root**:

```bash
# API (~300 MB, runs as non-root, includes a HEALTHCHECK)
docker build -f apps/api/Dockerfile -t my-app-api .

# Web (nginx); VITE_* values are baked in at build time
docker build -f apps/web/Dockerfile \
  --build-arg VITE_API_BASE_URL=https://api.example.com/api/v1 \
  --build-arg VITE_SOCKET_URL=https://api.example.com \
  -t my-app-web .
```

Run the API:

```bash
docker run -p 3000:3000 \
  -e NODE_ENV=production \
  -e DATABASE_URL='mysql://user:pass@db-host:3306/app_db' \
  -e JWT_ACCESS_SECRET='…' -e JWT_REFRESH_SECRET='…' \
  -e CORS_ORIGIN='https://app.example.com' \
  -e TRUST_PROXY=1 \
  my-app-api
```

## Database migrations

Apply migrations **before** starting a new API version, from CI or a one-off job that has the repository and dev dependencies:

```bash
DATABASE_URL='mysql://…' npm run db:deploy
```

`db:deploy` only applies committed migrations; it never resets data. Never run `db:migrate`, `db:reset` or the seed against production.

## Production checklist

- [ ] `NODE_ENV=production` (forces `Secure` cookies, disables Swagger UI unless `API_DOCS_ENABLED=true`).
- [ ] Unique, random `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` (≥ 32 chars) from a secret manager.
- [ ] `CORS_ORIGIN` lists only your real web origin(s).
- [ ] HTTPS everywhere (terminate TLS at a load balancer or reverse proxy) and `TRUST_PROXY` set to the number of proxies.
- [ ] `COOKIE_SAMESITE=none` only if web and API are on different sites.
- [ ] A least-privilege MySQL user; backups enabled.
- [ ] `LOG_LEVEL=info` and logs shipped to your log platform (they are JSON).
- [ ] Health checks: liveness `GET /api/v1/health`, readiness `GET /api/v1/ready`.
- [ ] OpenStreetMap's public tile servers are not for production traffic: use a tile provider or your own server (keep the attribution).

## Reverse proxy notes

Socket.IO needs WebSocket upgrades. Example nginx location for the API:

```nginx
location / {
  proxy_pass http://api:3000;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header X-Forwarded-Proto $scheme;
}
```

## Scaling beyond one API instance

The template intentionally runs as a **single instance** (no Redis). To run several instances you will need:

1. a shared rate-limit store for `express-rate-limit`,
2. a Socket.IO adapter (e.g. `@socket.io/redis-adapter`) and sticky sessions,
3. nothing else: sessions are already in MySQL and access tokens are stateless.
