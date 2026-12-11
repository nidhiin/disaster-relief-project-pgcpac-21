import { z } from '@repo/validation';

/**
 * Browser environment (only VITE_* variables are exposed by Vite).
 * NEVER put secrets here: everything in the bundle is public.
 */
const envSchema = z.object({
  VITE_API_BASE_URL: z.url({
    error: 'VITE_API_BASE_URL must be a URL, e.g. http://localhost:3000/api/v1',
  }),
  VITE_SOCKET_URL: z.url({ error: 'VITE_SOCKET_URL must be a URL, e.g. http://localhost:3000' }),
});

export type WebEnv = z.infer<typeof envSchema>;

export type EnvResult = { ok: true; env: WebEnv } | { ok: false; issues: string[] };

export function parseEnv(source: Record<string, unknown>): EnvResult {
  const result = envSchema.safeParse(source);
  if (result.success) return { ok: true, env: result.data };
  return {
    ok: false,
    issues: result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
  };
}

export const envResult = parseEnv(import.meta.env);

/** Validated env. Accessing it when invalid throws (main.tsx shows a setup screen first). */
export const env: WebEnv = envResult.ok
  ? envResult.env
  : new Proxy({} as WebEnv, {
      get() {
        throw new Error('Invalid environment configuration (see apps/web/.env).');
      },
    });
