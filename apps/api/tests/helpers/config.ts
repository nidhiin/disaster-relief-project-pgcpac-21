import { loadConfig, type AppConfig } from '../../src/config/env';

/** Deterministic configuration for tests (never reads real .env files). */
export function createTestConfig(overrides: Record<string, string> = {}): AppConfig {
  return loadConfig({
    NODE_ENV: 'test',
    DATABASE_URL: 'mysql://test:test@localhost:3306/app_db_test',
    JWT_ACCESS_SECRET: 'test-access-secret-that-is-at-least-32-chars',
    JWT_REFRESH_SECRET: 'test-refresh-secret-that-is-at-least-32-chars',
    CORS_ORIGIN: 'http://localhost:5173',
    LOG_LEVEL: 'silent',
    BCRYPT_ROUNDS: '4',
    RATE_LIMIT_AUTH_MAX: '1000',
    ...overrides,
  });
}
