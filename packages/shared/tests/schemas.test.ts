import { describe, expect, it } from 'vitest';
import {
  listUsersQuerySchema,
  loginSchema,
  paginationSchema,
  registerFormSchema,
  registerSchema,
  updateProfileSchema,
} from '../src/schemas';

const validUser = { name: 'Sample User', email: 'User@Example.com', password: 'Passw0rdOk' };

describe('registerSchema', () => {
  it('accepts a valid payload and normalises email', () => {
    const result = registerSchema.parse(validUser);
    expect(result.email).toBe('user@example.com');
  });

  it('rejects weak passwords', () => {
    const result = registerSchema.safeParse({ ...validUser, password: 'password' });
    expect(result.success).toBe(false);
  });

  it('rejects unknown keys such as role (privilege escalation)', () => {
    const result = registerSchema.safeParse({ ...validUser, role: 'ADMIN' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid emails', () => {
    expect(registerSchema.safeParse({ ...validUser, email: 'nope' }).success).toBe(false);
  });
});

describe('registerFormSchema', () => {
  it('requires matching passwords', () => {
    const result = registerFormSchema.safeParse({ ...validUser, confirmPassword: 'Different1' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(['confirmPassword']);
  });
});

describe('loginSchema', () => {
  it('requires a password but not strength rules', () => {
    expect(loginSchema.safeParse({ email: 'a@b.co', password: 'x' }).success).toBe(true);
    expect(loginSchema.safeParse({ email: 'a@b.co', password: '' }).success).toBe(false);
  });
});

describe('updateProfileSchema', () => {
  it('requires at least one field', () => {
    expect(updateProfileSchema.safeParse({}).success).toBe(false);
    expect(updateProfileSchema.safeParse({ name: 'New Name' }).success).toBe(true);
  });

  it('does not allow changing role or isActive', () => {
    expect(updateProfileSchema.safeParse({ name: 'Ok Name', role: 'ADMIN' }).success).toBe(false);
  });
});

describe('paginationSchema', () => {
  it('coerces query strings and applies defaults', () => {
    expect(paginationSchema.parse({})).toEqual({ page: 1, pageSize: 10 });
    expect(paginationSchema.parse({ page: '3', pageSize: '25' })).toEqual({
      page: 3,
      pageSize: 25,
    });
  });

  it('caps the page size', () => {
    expect(paginationSchema.safeParse({ pageSize: '1000' }).success).toBe(false);
  });

  it('supports extension with search', () => {
    expect(listUsersQuerySchema.parse({ search: '  ada ' }).search).toBe('ada');
  });
});
