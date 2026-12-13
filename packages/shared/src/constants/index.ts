export * from './roles';

/** Prefix for every versioned REST endpoint. */
export const API_PREFIX = '/api/v1';

/** Pagination defaults shared by the API and the web client. */
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_PAGE_SIZE: 10,
  MAX_PAGE_SIZE: 100,
} as const;

/** Password rules used by validation schemas and UI hints. */
export const PASSWORD_RULES = {
  MIN_LENGTH: 8,
  MAX_LENGTH: 72, // bcrypt only uses the first 72 bytes
} as const;

/**
 * Custom header the web client sends on cookie-authenticated requests.
 * Browsers cannot attach custom headers to cross-site requests without a
 * CORS preflight, so requiring it is a CSRF defence.
 */
export const CSRF_HEADER = 'x-requested-with';
export const CSRF_HEADER_VALUE = 'XMLHttpRequest';

/** Request correlation header returned on every API response. */
export const REQUEST_ID_HEADER = 'x-request-id';
export * from './relief';
