import type { Role } from '@repo/shared';

declare global {
  namespace Express {
    interface Request {
      /** Correlation id (from X-Request-Id or generated). */
      requestId: string;
      /** Set by the `authenticate` middleware. */
      auth?: { userId: string; role: Role };
    }
  }
}

export {};
