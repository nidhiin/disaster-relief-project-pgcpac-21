#!/usr/bin/env node
/**
 * Creates a minimal, standalone package.json for the production image.
 *
 * The tsdown bundle (dist/) already INLINES the internal @repo/* packages and
 * their dependencies (Prisma Client runtime, MariaDB driver). At runtime only
 * the API's own external dependencies are needed, pinned here to the exact
 * versions that were used for the build.
 *
 *   node apps/api/scripts/create-deploy-package.mjs <outDir>
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const apiDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = resolve(apiDir, '..', '..');
const outDir = resolve(process.argv[2] ?? join(apiDir, 'deploy'));

const pkg = JSON.parse(readFileSync(join(apiDir, 'package.json'), 'utf8'));

function installedVersion(name) {
  for (const base of [join(apiDir, 'node_modules'), join(repoRoot, 'node_modules')]) {
    const file = join(base, name, 'package.json');
    if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8')).version;
  }
  throw new Error(`Dependency ${name} is not installed. Run npm ci first.`);
}

const dependencies = Object.fromEntries(
  Object.keys(pkg.dependencies ?? {})
    .filter((name) => !name.startsWith('@repo/'))
    .sort()
    .map((name) => [name, installedVersion(name)]),
);

mkdirSync(outDir, { recursive: true });
writeFileSync(
  join(outDir, 'package.json'),
  `${JSON.stringify({ name: 'api', version: pkg.version, private: true, type: 'module', dependencies }, null, 2)}\n`,
);
console.info(
  `✓ Wrote ${join(outDir, 'package.json')} (${Object.keys(dependencies).length} dependencies)`,
);
