import { z } from 'zod';
import { parseDuration } from '../utils/duration';

const duration = z
  .string()
  .regex(/^\d+[smhd]$/, { error: 'Use a duration such as 30s, 15m, 12h or 7d' });

/** Schema for every environment variable the API reads. */
const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    HOST: z.string().min(1).default('localhost'),

    DATABASE_URL: z
      .string()
      .regex(/^mysql:\/\//, { error: 'DATABASE_URL must start with mysql://' }),

    JWT_ACCESS_SECRET: z
      .string()
      .min(32, { error: 'JWT_ACCESS_SECRET must be at least 32 characters' }),
    JWT_REFRESH_SECRET: z
      .string()
      .min(32, { error: 'JWT_REFRESH_SECRET must be at least 32 characters' }),
    JWT_ACCESS_EXPIRY: duration.default('15m'),
    JWT_REFRESH_EXPIRY: duration.default('7d'),
    JWT_ISSUER: z.string().min(1).default('fullstack-template-api'),
    JWT_AUDIENCE: z.string().min(1).default('fullstack-template-web'),

    CORS_ORIGIN: z
      .string()
      .min(1)
      .default('http://localhost:5173')
      .transform((value) =>
        value
          .split(',')
          .map((origin) => origin.trim())
          .filter(Boolean),
      ),

    COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
    COOKIE_DOMAIN: z
      .string()
      .optional()
      .transform((value) => (value ? value : undefined)),

    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),

    RATE_LIMIT_AUTH_WINDOW_MINUTES: z.coerce.number().int().positive().default(15),
    RATE_LIMIT_AUTH_MAX: z.coerce.number().int().positive().default(20),

    BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(12),
    API_DOCS_ENABLED: z.stringbool().optional(),
  })
  .refine((env) => env.JWT_ACCESS_SECRET !== env.JWT_REFRESH_SECRET, {
    error: 'JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different',
    path: ['JWT_REFRESH_SECRET'],
  })
  .refine((env) => env.NODE_ENV !== 'production' || !env.CORS_ORIGIN.includes('*'), {
    error: 'CORS_ORIGIN cannot be * in production',
    path: ['CORS_ORIGIN'],
  });

export type Env = z.output<typeof envSchema>;

/** Structured, validated application configuration. */
export interface AppConfig {
  env: Env['NODE_ENV'];
  isProduction: boolean;
  isTest: boolean;
  port: number;
  host: string;
  databaseUrl: string;
  corsOrigins: string[];
  logLevel: Env['LOG_LEVEL'];
  trustProxy: number;
  bcryptRounds: number;
  apiDocsEnabled: boolean;
  jwt: {
    accessSecret: string;
    refreshSecret: string;
    /** Seconds */
    accessTtl: number;
    /** Seconds */
    refreshTtl: number;
    issuer: string;
    audience: string;
  };
  cookies: {
    sameSite: Env['COOKIE_SAMESITE'];
    secure: boolean;
    domain: string | undefined;
  };
  rateLimit: {
    authWindowMs: number;
    authMax: number;
  };
}

export class EnvValidationError extends Error {
  constructor(public readonly issues: string[]) {
    super(`Invalid environment configuration:\n  - ${issues.join('\n  - ')}`);
    this.name = 'EnvValidationError';
  }
}

/** Validates raw environment variables and returns a typed config object. */
export function loadConfig(source: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    throw new EnvValidationError(
      parsed.error.issues.map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`),
    );
  }
  const env = parsed.data;
  const isProduction = env.NODE_ENV === 'production';

  return {
    env: env.NODE_ENV,
    isProduction,
    isTest: env.NODE_ENV === 'test',
    port: env.PORT,
    host: env.HOST,
    databaseUrl: env.DATABASE_URL,
    corsOrigins: env.CORS_ORIGIN,
    logLevel: env.LOG_LEVEL,
    trustProxy: env.TRUST_PROXY,
    bcryptRounds: env.BCRYPT_ROUNDS,
    apiDocsEnabled: env.API_DOCS_ENABLED ?? !isProduction,
    jwt: {
      accessSecret: env.JWT_ACCESS_SECRET,
      refreshSecret: env.JWT_REFRESH_SECRET,
      accessTtl: parseDuration(env.JWT_ACCESS_EXPIRY),
      refreshTtl: parseDuration(env.JWT_REFRESH_EXPIRY),
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
    },
    cookies: {
      sameSite: env.COOKIE_SAMESITE,
      // Browsers reject SameSite=None cookies that are not Secure.
      secure: isProduction || env.COOKIE_SAMESITE === 'none',
      domain: env.COOKIE_DOMAIN,
    },
    rateLimit: {
      authWindowMs: env.RATE_LIMIT_AUTH_WINDOW_MINUTES * 60_000,
      authMax: env.RATE_LIMIT_AUTH_MAX,
    },
  };
}
