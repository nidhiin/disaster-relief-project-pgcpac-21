import { loadConfig, type AppConfig } from '../../src/config/env';

/** Deterministic configuration for tests (never reads real .env files). */
export function createTestConfig(overrides: Record<string, string> = {}): AppConfig {
  return loadConfig({
    NODE_ENV: 'test',
    CORS_ORIGIN: 'http://localhost:5173',
    LOG_LEVEL: 'silent',
    ...overrides,
  });
}
