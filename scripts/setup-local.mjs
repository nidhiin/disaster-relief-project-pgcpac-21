#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

const root = realpathSync(fileURLToPath(new URL('..', import.meta.url)));
const apiEnv = join(root, 'apps/api/.env');
const suffix = createHash('sha256').update(root).digest('hex').slice(0, 12);
const database = `app_${suffix}`;
const user = `app_${suffix}`;
const host = '127.0.0.1';
const account = `'${user}'@'${host}'`;

function run(command, args, { input, env = process.env, label = command } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: root,
      env,
      stdio: [input === undefined ? 'inherit' : 'pipe', 'inherit', 'inherit'],
    });
    child.on('error', (error) => reject(new Error(`${label}: ${error.message}`)));
    child.on('close', (status, signal) => {
      if (status === 0) resolve();
      else reject(new Error(`${label} failed (${signal ?? status}).`));
    });
    if (child.stdin) {
      child.stdin.on('error', (error) => reject(new Error(`${label}: ${error.message}`)));
      child.stdin.end(input);
    }
  });
}

try {
  await run('sudo', ['systemctl', 'start', 'mysql'], { label: 'Starting the local MySQL service' });
  await run(process.execPath, ['scripts/setup.mjs', '--env-only']);

  let content = readFileSync(apiEnv, 'utf8');
  const currentUrl = parseEnv(content).DATABASE_URL;
  const localUrl = new RegExp(
    `^mysql://${user}:([a-f0-9]{36})@${host.replaceAll('.', '\\.')}:` + `3306/${database}$`,
  );
  const password = localUrl.exec(currentUrl)?.[1] ?? randomBytes(18).toString('hex');
  const baseUrl = `mysql://${user}:${password}@${host}:3306`;
  const databases = {
    DATABASE_URL: database,
    SHADOW_DATABASE_URL: `${database}_shadow`,
    DATABASE_URL_TEST: `${database}_test`,
  };
  const urls = {};

  // Save credentials before provisioning so a retry can reuse them after a partial failure.
  for (const [key, name] of Object.entries(databases)) {
    urls[key] = `${baseUrl}/${name}`;
    const line = `${key}=${urls[key]}`;
    const setting = new RegExp(`^[ \\t]*(?:export[ \\t]+)?${key}[ \\t]*=[^\\r\\n]*`, 'gm');
    content = setting.test(content)
      ? content.replace(setting, line)
      : `${content.trimEnd()}\n${line}\n`;
  }
  writeFileSync(apiEnv, content);

  const names = Object.values(databases);
  const sql = [
    ...names.map((name) => `CREATE DATABASE IF NOT EXISTS \`${name}\`;`),
    `CREATE USER IF NOT EXISTS ${account} IDENTIFIED BY '${password}';`,
    ...names.map((name) => {
      // Escape underscores so database-level grants match literal names.
      const grantName = name.replaceAll('_', '\\_');
      return `GRANT ALL PRIVILEGES ON \`${grantName}\`.* TO ${account};`;
    }),
  ].join('\n');
  await run('sudo', ['mysql', '--no-defaults', '--protocol=socket', '--user=root'], {
    input: sql,
    label: 'Provisioning the local MySQL databases',
  });

  const env = { ...process.env, ...urls };
  await run('npm', ['run', 'db:generate'], { env, label: 'Generating Prisma Client' });
  await run('npm', ['run', 'db:deploy'], { env, label: 'Applying Prisma migrations' });
  console.log(`\nLocal MySQL is ready. Run npm run dev to start the app.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
