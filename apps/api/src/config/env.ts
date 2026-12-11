import { z } from 'zod';

/** Schema for every environment variable the API reads. */
const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    HOST: z.string().min(1).default('localhost'),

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

    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),

    API_DOCS_ENABLED: z.stringbool().optional(),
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
  corsOrigins: string[];
  logLevel: Env['LOG_LEVEL'];
  trustProxy: number;
  apiDocsEnabled: boolean;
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
    corsOrigins: env.CORS_ORIGIN,
    logLevel: env.LOG_LEVEL,
    trustProxy: env.TRUST_PROXY,
    apiDocsEnabled: env.API_DOCS_ENABLED ?? !isProduction,
  };
}
