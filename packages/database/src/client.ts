import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from './generated/prisma/client';

export interface DatabaseClientOptions {
  /** A `mysql://user:password@host:port/database` connection string. */
  url: string;
  /** Maximum pooled connections. Defaults to 10. */
  connectionLimit?: number;
  /** Prisma log levels, e.g. ['warn', 'error']. */
  log?: ('query' | 'info' | 'warn' | 'error')[];
}

/** Converts a mysql:// URL into MariaDB driver pool settings. */
export function parseDatabaseUrl(url: string) {
  const parsed = new URL(url);
  if (parsed.protocol !== 'mysql:' && parsed.protocol !== 'mariadb:') {
    throw new Error('DATABASE_URL must start with mysql://');
  }
  return {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 3306,
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: parsed.pathname.replace(/^\//, ''),
    ...sslOptions(parsed),
  };
}

/**
 * Hosted databases (TiDB Cloud, Aiven, PlanetScale...) require TLS. Add
 * `?sslaccept=strict` to DATABASE_URL to verify the server certificate
 * (also understood by the Prisma CLI), or `?sslaccept=accept_invalid_certs`
 * to encrypt without verifying. Without either, the connection is plain.
 */
function sslOptions(url: URL): { ssl?: true | { rejectUnauthorized: false } } {
  const mode = url.searchParams.get('sslaccept');
  if (mode === 'accept_invalid_certs') return { ssl: { rejectUnauthorized: false } };
  if (mode === 'strict' || url.searchParams.get('ssl') === 'true') return { ssl: true };
  return {};
}

/**
 * Creates a new Prisma Client that talks to MySQL through the MariaDB driver
 * adapter (Prisma 7 requires a driver adapter).
 */
export function createDatabaseClient(options: DatabaseClientOptions): PrismaClient {
  const adapter = new PrismaMariaDb({
    ...parseDatabaseUrl(options.url),
    connectionLimit: options.connectionLimit ?? 10,
    // MySQL 8 uses caching_sha2_password; allow RSA key exchange on non-TLS local connections.
    allowPublicKeyRetrieval: true,
  });
  return new PrismaClient({ adapter, log: options.log ?? ['warn', 'error'] });
}

/** Returns true when the database answers a trivial query. */
export async function isDatabaseHealthy(client: PrismaClient): Promise<boolean> {
  try {
    await client.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}
