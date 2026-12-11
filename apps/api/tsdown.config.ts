import { defineConfig } from 'tsdown';

/**
 * Production build: bundles src/server.ts into dist/server.mjs.
 * Internal @repo/* packages are TypeScript source ("just-in-time" packages),
 * so they are INLINED into the bundle, together with their own dependencies
 * (the Prisma Client runtime and MariaDB driver). The API's own npm
 * dependencies stay external and are installed with `npm ci --omit=dev`.
 */
export default defineConfig({
  entry: ['src/server.ts'],
  format: 'esm',
  platform: 'node',
  target: 'node24',
  outDir: 'dist',
  clean: true,
  sourcemap: true,
  dts: false,
  deps: {
    alwaysBundle: [/^@repo\//],
    onlyBundle: false,
  },
});
