import { describe, expect, it } from 'vitest';
import { EnvValidationError, loadConfig } from '../../src/config/env';
import { parseDuration } from '../../src/utils/duration';

const base = {
  DATABASE_URL: 'mysql://u:p@localhost:3306/db',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
};

describe('loadConfig', () => {
  it('applies defaults', () => {
    const config = loadConfig(base);
    expect(config.port).toBe(3000);
    expect(config.jwt.accessTtl).toBe(900);
    expect(config.jwt.refreshTtl).toBe(7 * 86_400);
    expect(config.cookies.secure).toBe(false);
    expect(config.apiDocsEnabled).toBe(true);
  });

  it('reports every invalid variable', () => {
    try {
      loadConfig({ JWT_ACCESS_SECRET: 'short' });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(EnvValidationError);
      const message = (error as Error).message;
      expect(message).toContain('DATABASE_URL');
      expect(message).toContain('JWT_ACCESS_SECRET');
    }
  });

  it('requires different access and refresh secrets', () => {
    expect(() => loadConfig({ ...base, JWT_REFRESH_SECRET: base.JWT_ACCESS_SECRET })).toThrow(
      /different/,
    );
  });

  it('forces Secure cookies in production and disables docs by default', () => {
    const config = loadConfig({ ...base, NODE_ENV: 'production' });
    expect(config.cookies.secure).toBe(true);
    expect(config.apiDocsEnabled).toBe(false);
  });

  it('parses comma-separated CORS origins', () => {
    expect(
      loadConfig({ ...base, CORS_ORIGIN: 'http://a.test, http://b.test' }).corsOrigins,
    ).toEqual(['http://a.test', 'http://b.test']);
  });
});

describe('parseDuration', () => {
  it.each([
    ['30s', 30],
    ['15m', 900],
    ['12h', 43_200],
    ['7d', 604_800],
  ])('%s → %i seconds', (input, expected) => {
    expect(parseDuration(input)).toBe(expected);
  });

  it('rejects invalid durations', () => {
    expect(() => parseDuration('15 minutes')).toThrow();
  });
});
