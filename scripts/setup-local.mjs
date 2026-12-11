#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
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
const windows = process.platform === 'win32';

function run(
  command,
  args,
  { input, env = process.env, label = command, cwd = root, capture = false } = {},
) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      env,
      stdio: [input === undefined ? 'inherit' : 'pipe', capture ? 'pipe' : 'inherit', 'inherit'],
    });
    let output = '';
    child.stdout?.setEncoding('utf8').on('data', (chunk) => (output += chunk));
    child.on('error', (error) => reject(new Error(`${label}: ${error.message}`)));
    child.on('close', (status, signal) => {
      if (status === 0) resolve(output.trim());
      else reject(new Error(`${label} failed (${signal ?? status}).`));
    });
    if (child.stdin) {
      child.stdin.on('error', (error) => reject(new Error(`${label}: ${error.message}`)));
      child.stdin.end(input);
    }
  });
}

async function startWindowsMysql() {
  const script = String.raw`
    $ErrorActionPreference = 'Stop'
    [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
    $services = @(Get-CimInstance Win32_Service | Where-Object {
      $_.PathName -match '^"?(.+?\\mysqld\.exe)(?:"|\s|$)' -and
      (!$env:MYSQL_SERVICE_NAME -or $_.Name -eq $env:MYSQL_SERVICE_NAME)
    })
    if ($services.Count -ne 1) {
      throw 'Expected one MySQL Server service. Install MySQL Server or set MYSQL_SERVICE_NAME to select a service.'
    }
    $service = $services[0]
    $null = $service.PathName -match '^"?(.+?\\mysqld\.exe)(?:"|\s|$)'
    $client = Join-Path (Split-Path $Matches[1]) 'mysql.exe'
    if (!(Test-Path -LiteralPath $client -PathType Leaf)) {
      throw "MySQL command-line client was not found at $client."
    }
    if ($service.State -ne 'Running') {
      try { Start-Service -Name $service.Name }
      catch { throw "Could not start $($service.Name). Run PowerShell as Administrator or start the service first. $_" }
    }
    Write-Output $client
  `;
  const encodedScript = Buffer.from(script, 'utf16le').toString('base64');
  return run(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-EncodedCommand', encodedScript],
    {
      capture: true,
      label: 'Starting the Windows MySQL service',
    },
  );
}

async function provisionWindowsMysql(client, sql) {
  // Keep the console available for MySQL's password prompt and pass SQL via a file.
  const cwd = mkdtempSync(join(tmpdir(), 'project-mysql-'));
  try {
    writeFileSync(join(cwd, 'setup.sql'), sql, { mode: 0o600 });
    console.log('Enter the MySQL root password when prompted.');
    await run(
      client,
      [
        '--no-defaults',
        '--no-login-paths',
        '--protocol=tcp',
        `--host=${host}`,
        '--port=3306',
        '--user=root',
        '--password',
        '--execute=source setup.sql',
      ],
      { cwd, label: 'Provisioning the local MySQL databases' },
    );
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

try {
  if (!windows && process.platform !== 'linux') {
    throw new Error('Local setup supports native Windows and Linux with the mysql system service.');
  }
  const npmCli = process.env.npm_execpath;
  if (windows && !npmCli) throw new Error('Run this script with npm run setup:local.');

  let windowsClient;
  if (windows) {
    windowsClient = await startWindowsMysql();
  } else {
    await run('sudo', ['systemctl', 'start', 'mysql'], {
      label: 'Starting the local MySQL service',
    });
  }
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
  const sql =
    [
      ...names.map((name) => `CREATE DATABASE IF NOT EXISTS \`${name}\`;`),
      `CREATE USER IF NOT EXISTS ${account} IDENTIFIED BY '${password}';`,
      ...names.map((name) => {
        // Escape underscores so database-level grants match literal names.
        const grantName = name.replaceAll('_', '\\_');
        return `GRANT ALL PRIVILEGES ON \`${grantName}\`.* TO ${account};`;
      }),
    ].join('\n') + '\n';
  if (windows) {
    await provisionWindowsMysql(windowsClient, sql);
  } else {
    await run('sudo', ['mysql', '--no-defaults', '--protocol=socket', '--user=root'], {
      input: sql,
      label: 'Provisioning the local MySQL databases',
    });
  }

  const env = { ...process.env, ...urls };
  // Invoke npm's JS entry point on Windows because npm.cmd needs a command shell.
  const npm = windows ? process.execPath : 'npm';
  const npmArgs = windows ? [npmCli, 'run'] : ['run'];
  await run(npm, [...npmArgs, 'db:generate'], { env, label: 'Generating Prisma Client' });
  await run(npm, [...npmArgs, 'db:deploy'], { env, label: 'Applying Prisma migrations' });
  console.log(`\nLocal MySQL is ready. Run npm run dev to start the app.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
