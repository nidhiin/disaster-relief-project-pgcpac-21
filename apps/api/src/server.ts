import { createServer } from 'node:http';
import { createDatabaseClient, loadEnvFiles } from '@repo/database';
import { createApp } from './app';
import { bootstrapAdmin } from './bootstrap-admin';
import { EnvValidationError, loadConfig } from './config/env';
import { createLogger } from './config/logger';
import { createContainer } from './container';

const SHUTDOWN_TIMEOUT_MS = 10_000;

async function main(): Promise<void> {
  // Same env loading as Prisma CLI and seed: apps/api/.env, then root .env.
  loadEnvFiles();

  let config;
  try {
    config = loadConfig();
  } catch (error) {
    if (error instanceof EnvValidationError) {
      console.error(`\n${error.message}\n\nRun \`npm run setup\` or fix apps/api/.env.\n`);
      process.exit(1);
    }
    throw error;
  }

  const logger = createLogger(config);
  const prisma = createDatabaseClient({ url: config.databaseUrl });

  try {
    await prisma.$connect();
    logger.info('Database connected');
  } catch (error) {
    logger.fatal(
      { err: error },
      'Could not connect to the database. Is MySQL running? (npm run db:up)',
    );
    process.exit(1);
  }

  const container = createContainer({ config, logger, prisma });
  try {
    await bootstrapAdmin({ prisma, passwords: container.passwords, logger });
  } catch (error) {
    // Never block startup: a missing role row, for example, should not take the API down.
    logger.error({ err: error }, 'Admin bootstrap failed');
  }
  const app = createApp(container);
  const httpServer = createServer(app);

  httpServer.listen(config.port, config.host, () => {
    logger.info(`API listening on http://${config.host}:${config.port}/api/v1`);
    if (config.apiDocsEnabled)
      logger.info(`API docs at http://${config.host}:${config.port}/api/docs`);
  });

  // Graceful shutdown: stop accepting connections, then close the DB pool.
  let shuttingDown = false;
  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, 'Shutting down gracefully');

    const forceExit = setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    forceExit.unref();

    httpServer.close(async (error) => {
      if (error) logger.error({ err: error }, 'Error closing server');
      await prisma.$disconnect();
      logger.info('Shutdown complete');
      process.exit(error ? 1 : 0);
    });
    httpServer.closeIdleConnections();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    logger.error({ err: reason }, 'Unhandled promise rejection');
  });
  process.on('uncaughtException', (error) => {
    logger.fatal({ err: error }, 'Uncaught exception');
    shutdown('uncaughtException');
  });
}

void main();
