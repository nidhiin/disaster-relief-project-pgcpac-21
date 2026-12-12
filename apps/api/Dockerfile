# syntax=docker/dockerfile:1
# Production image for the API. Build from the REPOSITORY ROOT:
#   docker build -f apps/api/Dockerfile -t app-api .
# `turbo prune` copies only the workspaces the API depends on, so unrelated
# changes (e.g. in apps/web) do not invalidate Docker layer caches.

ARG NODE_VERSION=24-alpine

FROM node:${NODE_VERSION} AS base
WORKDIR /app

# 1. Prune the monorepo to the API and its internal dependencies.
FROM base AS pruner
COPY . .
RUN npx --yes turbo@^2 prune api --docker

# 2. Install all dependencies and build (generates the Prisma Client first),
#    then create a standalone deploy folder with only runtime dependencies.
FROM base AS builder
COPY --from=pruner /app/out/json/ .
RUN npm ci
COPY --from=pruner /app/out/full/ .
RUN npx turbo run build --filter=api \
 && node apps/api/scripts/create-deploy-package.mjs /deploy \
 && cd /deploy \
 && npm install --omit=dev --omit=peer --ignore-scripts --no-audit --no-fund \
 && cp -r /app/apps/api/dist ./dist
# Prisma CLI + schema + migrations, so the container can apply migrations on start.
# Installed WITH scripts (once, at build time) so the schema engine binary is downloaded
# now instead of at first boot. `--no-save` keeps it out of the runtime package.json.
RUN cd /deploy \
 && PRISMA_VERSION=$(node -p "require('/app/node_modules/prisma/package.json').version") \
 && npm install --no-save --omit=dev --no-audit --no-fund "prisma@${PRISMA_VERSION}" \
 && mkdir -p prisma \
 && cp /app/packages/database/prisma/schema.prisma prisma/ \
 && cp -r /app/packages/database/prisma/migrations prisma/migrations \
 && cp /app/apps/api/scripts/prisma.deploy.config.mjs prisma.config.mjs \
 && cp /app/apps/api/scripts/docker-entrypoint.sh ./docker-entrypoint.sh

# 3. Minimal runtime: the bundled server + its external npm dependencies.
FROM base AS runner
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000
COPY --from=builder --chown=node:node /deploy ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s \
  CMD wget -qO- http://127.0.0.1:${PORT:-3000}/api/v1/health > /dev/null || exit 1
CMD ["./docker-entrypoint.sh"]
