import { defineConfig } from 'prisma/config';
import { loadEnvFiles } from './src/env';

// Load apps/api/.env and the root .env (see src/env.ts). Never overrides real env vars.
loadEnvFiles();

// `prisma generate` does not need a database, so fall back to a placeholder URL.
const url =
  process.env['DATABASE_URL'] ?? 'mysql://placeholder:placeholder@localhost:3306/placeholder';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url,
    // Used by `prisma migrate dev` to detect schema drift.
    ...(process.env['SHADOW_DATABASE_URL']
      ? { shadowDatabaseUrl: process.env['SHADOW_DATABASE_URL'] }
      : {}),
  },
});
