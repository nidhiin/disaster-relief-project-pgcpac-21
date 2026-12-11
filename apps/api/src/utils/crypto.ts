import { createHash, randomBytes } from 'node:crypto';

/** SHA-256 hex digest. Used for high-entropy secrets such as refresh tokens. */
export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

/** URL-safe random token. */
export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}
