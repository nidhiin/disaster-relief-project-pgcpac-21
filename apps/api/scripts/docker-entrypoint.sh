#!/bin/sh
# Production entrypoint: apply pending database migrations, then start the API.
# `migrate deploy` only applies migrations that have not run yet. It never resets data.
# If a migration fails the container exits, so a bad release never serves traffic.
set -e
echo "Applying database migrations..."
./node_modules/.bin/prisma migrate deploy
exec node --enable-source-maps dist/server.mjs
