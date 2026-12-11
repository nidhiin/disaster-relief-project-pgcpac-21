#!/usr/bin/env node
/**
 * Cross-platform first-time setup.
 *
 * Creates missing .env files from their .env.example templates and fills in
 * strong random secrets. Existing files are NEVER overwritten.
 *
 *   npm run setup
 */
import { randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const secret = (bytes = 48) => randomBytes(bytes).toString('base64url');
// Database passwords avoid URL-special characters so they can go into DATABASE_URL as-is.
const dbPassword = () => randomBytes(18).toString('hex');
// Human-friendly password that satisfies the registration rules.
const loginPassword = () =>
  `Dev-${randomBytes(6).toString('hex')}-${randomBytes(2).toString('hex').toUpperCase()}1a`;

const color = (code) => (text) => (process.stdout.isTTY ? `\x1b[${code}m${text}\x1b[0m` : text);
const green = color(32);
const yellow = color(33);
const bold = color(1);

/** Parses KEY=VALUE lines (ignores comments). */
function parseEnv(content) {
  const env = {};
  for (const line of content.split(/\r?\n/)) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (match) env[match[1]] = match[2];
  }
  return env;
}

/** Replaces the value of KEY in .env content. */
function setValue(content, key, value) {
  return content.replace(new RegExp(`^(${key}=).*$`, 'm'), `$1${value}`);
}

function createEnvFile(target, transform) {
  const file = join(root, target);
  const example = `${file}.example`;
  const rel = relative(root, file);
  if (existsSync(file)) {
    console.log(`${yellow('•')} ${rel} already exists, left unchanged`);
    return { created: false, env: parseEnv(readFileSync(file, 'utf8')) };
  }
  if (!existsSync(example)) throw new Error(`Missing template ${relative(root, example)}`);
  if (transform) {
    writeFileSync(file, transform(readFileSync(example, 'utf8')));
  } else {
    copyFileSync(example, file);
  }
  console.log(`${green('✓')} Created ${rel}`);
  return { created: true, env: parseEnv(readFileSync(file, 'utf8')) };
}

console.log(bold('\nSetting up local environment files\n'));

// 1. Root .env (Docker Compose MySQL settings)
const rootEnv = createEnvFile('.env', (content) => {
  let out = setValue(content, 'MYSQL_PASSWORD', dbPassword());
  out = setValue(out, 'MYSQL_ROOT_PASSWORD', dbPassword());
  return out;
}).env;

// 2. API .env: database URLs derived from the root .env, fresh JWT secrets.
let adminPassword;
let demoPassword;
const api = createEnvFile('apps/api/.env', (content) => {
  const user = rootEnv.MYSQL_USER ?? 'app_user';
  const password = rootEnv.MYSQL_PASSWORD ?? 'change-me';
  const port = rootEnv.MYSQL_PORT ?? '3306';
  const db = rootEnv.MYSQL_DATABASE ?? 'app_db';
  const base = `mysql://${user}:${password}@localhost:${port}`;
  adminPassword = loginPassword();
  demoPassword = loginPassword();
  let out = setValue(content, 'DATABASE_URL', `${base}/${db}`);
  out = setValue(out, 'SHADOW_DATABASE_URL', `${base}/${db}_shadow`);
  out = setValue(out, 'DATABASE_URL_TEST', `${base}/${db}_test`);
  out = setValue(out, 'JWT_ACCESS_SECRET', secret());
  out = setValue(out, 'JWT_REFRESH_SECRET', secret());
  out = setValue(out, 'SEED_ADMIN_PASSWORD', adminPassword);
  out = setValue(out, 'SEED_DEMO_PASSWORD', demoPassword);
  return out;
});

// 3. Web .env
createEnvFile('apps/web/.env');

if (api.created) {
  console.log(`\n${bold('Development login (after `npm run db:seed`):')}`);
  console.log(`  admin  ${api.env.SEED_ADMIN_EMAIL}  /  ${adminPassword}`);
  console.log(`  demo   demo.user1@example.com  /  ${demoPassword}`);
  console.log('  (stored in apps/api/.env as SEED_ADMIN_PASSWORD / SEED_DEMO_PASSWORD)');
}

if (!process.argv.includes('--env-only'))
  console.log(`
${bold('Next steps')}
  1. npm run db:up        ${yellow('# start MySQL in Docker (or use your own MySQL, see docs/database-guide.md)')}
  2. npm run db:migrate   ${yellow('# create tables')}
  3. npm run db:seed      ${yellow('# create the admin + demo users')}
  4. npm run dev          ${yellow('# web → http://localhost:5173, api → http://localhost:3000')}
`);
