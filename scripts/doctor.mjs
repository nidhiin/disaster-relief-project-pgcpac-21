#!/usr/bin/env node
/**
 * Checks the local environment and prints actionable hints.
 *
 *   npm run doctor
 */
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createConnection } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let problems = 0;
const ok = (msg) => console.log(`  ✓ ${msg}`);
const warn = (msg, hint) => {
  problems++;
  console.log(`  ✗ ${msg}${hint ? `\n      → ${hint}` : ''}`);
};

console.log('\nEnvironment check\n');

const required = readFileSync(join(root, '.nvmrc'), 'utf8').trim();
const major = Number(process.versions.node.split('.')[0]);
if (major >= Number(required)) ok(`Node.js ${process.versions.node}`);
else
  warn(
    `Node.js ${process.versions.node} (need >= ${required})`,
    'Install Node.js LTS or run `nvm use`',
  );

for (const file of ['.env', 'apps/api/.env', 'apps/web/.env']) {
  if (existsSync(join(root, file))) ok(`${file} exists`);
  else warn(`${file} is missing`, 'Run `npm run setup`');
}

if (existsSync(join(root, 'packages/database/src/generated/prisma'))) ok('Prisma Client generated');
else warn('Prisma Client not generated', 'Run `npm run db:generate`');

try {
  execSync('docker compose version', { stdio: 'ignore' });
  ok('Docker Compose available');
} catch {
  console.log('  • Docker Compose not found (fine if you use a local MySQL server)');
}

const apiEnv = join(root, 'apps/api/.env');
if (existsSync(apiEnv)) {
  const match = /^DATABASE_URL=(.*)$/m.exec(readFileSync(apiEnv, 'utf8'));
  if (match?.[1]) {
    try {
      const url = new URL(match[1]);
      const port = Number(url.port || 3306);
      await new Promise((resolve) => {
        const socket = createConnection({ host: url.hostname, port, timeout: 1500 });
        socket.on('connect', () => {
          ok(`MySQL reachable at ${url.hostname}:${port}`);
          socket.destroy();
          resolve();
        });
        const fail = () => {
          warn(
            `MySQL not reachable at ${url.hostname}:${port}`,
            'Run `npm run db:up` or start your local MySQL',
          );
          socket.destroy();
          resolve();
        };
        socket.on('error', fail);
        socket.on('timeout', fail);
      });
    } catch {
      warn('DATABASE_URL in apps/api/.env is not a valid URL');
    }
  }
}

console.log(problems ? `\n${problems} problem(s) found.\n` : '\nAll good!\n');
process.exitCode = problems ? 1 : 0;
