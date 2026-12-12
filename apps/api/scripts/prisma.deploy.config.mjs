// Prisma config used INSIDE the production image to apply migrations (`prisma migrate deploy`).
// The development config (packages/database/prisma.config.ts) is TypeScript and loads .env files;
// here the host supplies DATABASE_URL directly.
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: process.env.DATABASE_URL },
});
