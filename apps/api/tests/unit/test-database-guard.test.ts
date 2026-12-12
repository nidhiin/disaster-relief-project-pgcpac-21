import { afterEach, describe, expect, it, vi } from 'vitest';
import { getTestDatabaseUrl } from '../integration/database';

describe('integration test database guard', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('refuses databases whose name does not end with _test', () => {
    vi.stubEnv('DATABASE_URL_TEST', 'mysql://u:p@localhost:3306/app_db');
    expect(() => getTestDatabaseUrl()).toThrow(/must end with "_test"/);
  });

  it('refuses to reuse the development database URL', () => {
    vi.stubEnv('DATABASE_URL_TEST', 'mysql://u:p@localhost:3306/app_db_test');
    vi.stubEnv('DATABASE_URL', 'mysql://u:p@localhost:3306/app_db_test');
    expect(() => getTestDatabaseUrl()).toThrow(/different/);
  });

  it('accepts a dedicated _test database', () => {
    vi.stubEnv('DATABASE_URL_TEST', 'mysql://u:p@localhost:3306/app_db_test');
    vi.stubEnv('DATABASE_URL', 'mysql://u:p@localhost:3306/app_db');
    expect(getTestDatabaseUrl()).toContain('app_db_test');
  });
});
