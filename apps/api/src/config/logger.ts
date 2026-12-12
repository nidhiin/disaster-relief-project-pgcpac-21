import { pino, type Logger } from 'pino';
import type { AppConfig } from './env';

/**
 * Paths that must never appear in logs. pino replaces them with "[Redacted]".
 * Keep this list in sync when adding new secret-bearing fields.
 */
export const REDACT_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'res.headers["set-cookie"]',
  '*.password',
  '*.passwordHash',
  '*.token',
  '*.accessToken',
  '*.refreshToken',
  '*.secret',
];

export function createLogger(config: Pick<AppConfig, 'logLevel' | 'env'>): Logger {
  const pretty = config.env === 'development';
  return pino({
    level: config.logLevel,
    redact: { paths: REDACT_PATHS, censor: '[Redacted]' },
    base: { service: 'api' },
    timestamp: pino.stdTimeFunctions.isoTime,
    ...(pretty
      ? {
          transport: {
            target: 'pino-pretty',
            options: {
              colorize: true,
              translateTime: 'HH:MM:ss',
              ignore: 'pid,hostname,service,req,res,responseTime',
            },
          },
        }
      : {}),
  });
}

export type { Logger };
