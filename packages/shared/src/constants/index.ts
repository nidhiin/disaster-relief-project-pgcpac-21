/** Prefix for every versioned REST endpoint. */
export const API_PREFIX = '/api/v1';

/** Pagination defaults shared by the API and the web client. */
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_PAGE_SIZE: 10,
  MAX_PAGE_SIZE: 100,
} as const;

/** Request correlation header returned on every API response. */
export const REQUEST_ID_HEADER = 'x-request-id';
