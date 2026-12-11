import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Absolute path of the repository root (two levels above this package). */
export const repoRoot = resolve(packageRoot, '..', '..');

/**
 * Loads environment files in priority order without overriding variables
 * that are already set (real environment variables always win).
 *
 * Order: apps/api/.env → <repo>/.env
 *
 * The SAME loader is used by the Prisma CLI (prisma.config.ts), the seed
 * script, the API and the integration tests, so every tool sees the same
 * DATABASE_URL.
 */
export function loadEnvFiles(files: string[] = defaultEnvFiles()): void {
  for (const file of files) {
    if (existsSync(file)) process.loadEnvFile(file);
  }
}

export function defaultEnvFiles(): string[] {
  return [resolve(repoRoot, 'apps', 'api', '.env'), resolve(repoRoot, '.env')];
}
