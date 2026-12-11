import { ERROR_CODES, type ErrorCode, type FieldError } from '@repo/shared';

/**
 * Base class for expected (operational) errors. The central error handler
 * turns these into the standard error response. Anything that is not an
 * AppError is treated as an unexpected 500 and its message is hidden.
 */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: ErrorCode,
    message: string,
    public readonly details?: FieldError[],
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class BadRequestError extends AppError {
  constructor(message = 'Bad request', details?: FieldError[]) {
    super(400, ERROR_CODES.BAD_REQUEST, message, details);
  }
}

export class ValidationError extends AppError {
  constructor(details: FieldError[], message = 'Request validation failed') {
    super(400, ERROR_CODES.VALIDATION_ERROR, message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required', code: ErrorCode = ERROR_CODES.UNAUTHORIZED) {
    super(401, code, message);
  }
}

export class ForbiddenError extends AppError {
  constructor(
    message = 'You do not have permission to perform this action',
    code: ErrorCode = ERROR_CODES.FORBIDDEN,
  ) {
    super(403, code, message);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(404, ERROR_CODES.NOT_FOUND, message);
  }
}

export class ConflictError extends AppError {
  /** Pass `details` to point at the conflicting field(s), e.g. `[{ path: 'email', message }]`. */
  constructor(message = 'Resource already exists', details?: FieldError[]) {
    super(409, ERROR_CODES.CONFLICT, message, details);
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(message = 'Service temporarily unavailable') {
    super(503, ERROR_CODES.SERVICE_UNAVAILABLE, message);
  }
}
