import { execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { repoRoot } from '@repo/database';
import { getTestDatabaseUrl } from './database';

/** Applies migrations to the (guarded) test database once before all files. */
export default function setup(): void {
  const url = getTestDatabaseUrl();
  execSync('npx prisma migrate deploy', {
    cwd: resolve(repoRoot, 'packages', 'database'),
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'pipe',
  });
}
