import { createServer } from 'node:http';
import { createApp } from './app';
import { EnvValidationError, loadConfig } from './config/env';
import { createLogger } from './config/logger';
import { createContainer } from './container';

const SHUTDOWN_TIMEOUT_MS = 10_000;

async function main(): Promise<void> {
  try {
    process.loadEnvFile(); // apps/api/.env
  } catch {
    // No file: the environment provides the values.
  }

  let config;
  try {
    config = loadConfig();
  } catch (error) {
    if (error instanceof EnvValidationError) {
      console.error(`\n${error.message}\n\nFix apps/api/.env (see .env.example).\n`);
      process.exit(1);
    }
    throw error;
  }

  const logger = createLogger(config);
  const container = createContainer({ config, logger });
  const app = createApp(container);
  const httpServer = createServer(app);

  httpServer.listen(config.port, config.host, () => {
    logger.info(`API listening on http://${config.host}:${config.port}/api/v1`);
    if (config.apiDocsEnabled)
      logger.info(`API docs at http://${config.host}:${config.port}/api/docs`);
  });

  // Graceful shutdown: stop accepting connections, then exit.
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

    httpServer.close((error) => {
      if (error) logger.error({ err: error }, 'Error closing server');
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
