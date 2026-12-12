import { describe, expect, it, vi } from 'vitest';
import type { PrismaClient } from '@repo/database';
import { bootstrapAdmin } from '../../src/bootstrap-admin';

const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() } as never;
const passwords = { hash: vi.fn(async (p: string) => `hashed:${p}`), verify: vi.fn() };

function fakePrisma(existing: unknown = null) {
  const create = vi.fn(async () => ({}));
  const prisma = {
    user: { findUnique: vi.fn(async () => existing), create },
  } as unknown as PrismaClient;
  return { prisma, create };
}

describe('bootstrapAdmin', () => {
  it('does nothing when no variables are set', async () => {
    const { prisma, create } = fakePrisma();
    await bootstrapAdmin({ prisma, passwords, logger }, {});
    expect(create).not.toHaveBeenCalled();
  });

  it('creates an ADMIN with a hashed password and a lower-cased email', async () => {
    const { prisma, create } = fakePrisma();
    await bootstrapAdmin(
      { prisma, passwords, logger },
      { BOOTSTRAP_ADMIN_EMAIL: ' Boss@Example.com ', BOOTSTRAP_ADMIN_PASSWORD: 'long-enough-pass' },
    );
    expect(create).toHaveBeenCalledOnce();
    const data = (create.mock.calls[0] as unknown as [{ data: Record<string, unknown> }])[0].data;
    expect(data['email']).toBe('boss@example.com');
    expect(data['passwordHash']).toBe('hashed:long-enough-pass');
    expect(JSON.stringify(data['userRoles'])).toContain('ADMIN');
  });

  it('never touches an existing account', async () => {
    const { prisma, create } = fakePrisma({ id: 'u1' });
    await bootstrapAdmin(
      { prisma, passwords, logger },
      { BOOTSTRAP_ADMIN_EMAIL: 'boss@example.com', BOOTSTRAP_ADMIN_PASSWORD: 'long-enough-pass' },
    );
    expect(create).not.toHaveBeenCalled();
  });

  it('refuses a short password or a missing half of the pair', async () => {
    const { prisma, create } = fakePrisma();
    await bootstrapAdmin(
      { prisma, passwords, logger },
      { BOOTSTRAP_ADMIN_EMAIL: 'a@b.co', BOOTSTRAP_ADMIN_PASSWORD: 'short' },
    );
    await bootstrapAdmin({ prisma, passwords, logger }, { BOOTSTRAP_ADMIN_EMAIL: 'a@b.co' });
    expect(create).not.toHaveBeenCalled();
  });
});
