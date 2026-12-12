import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { ERROR_CODES, type ApiError } from '@repo/shared';
import { Prisma } from '@repo/database';
import type { Logger } from '../config/logger';
import { AppError, BadRequestError, ConflictError, ValidationError } from '../errors';
import { toFieldErrors } from './validate';

/** Maps known library errors onto AppErrors. Returns undefined for unknown errors. */
function normalize(error: unknown): AppError | undefined {
  if (error instanceof AppError) return error;
  if (error instanceof ZodError) return new ValidationError(toFieldErrors(error));
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') return new ConflictError('A record with this value already exists');
    if (error.code === 'P2025')
      return new AppError(404, ERROR_CODES.NOT_FOUND, 'Resource not found');
  }
  // body-parser errors (malformed JSON, payload too large) carry `status` and `type`.
  if (typeof error === 'object' && error !== null && 'type' in error && 'status' in error) {
    const { type, status } = error as { type: string; status: number };
    if (type === 'entity.parse.failed') return new BadRequestError('Malformed JSON body');
    if (type === 'entity.too.large')
      return new AppError(413, ERROR_CODES.BAD_REQUEST, 'Payload too large');
    if (status >= 400 && status < 500) return new BadRequestError();
  }
  return undefined;
}

/** Central error handler: the ONLY place that formats error responses. */
export function errorHandler(logger: Logger): ErrorRequestHandler {
  return (error: unknown, req, res, _next) => {
    const appError = normalize(error);
    const status = appError?.statusCode ?? 500;

    if (!appError) {
      logger.error({ err: error, requestId: req.requestId }, 'Unhandled error');
    }

    const body: ApiError = {
      success: false,
      error: {
        code: appError?.code ?? ERROR_CODES.INTERNAL_ERROR,
        // Never leak internal error messages to clients.
        message: appError?.message ?? 'An unexpected error occurred',
        ...(appError?.details ? { details: appError.details } : {}),
        requestId: req.requestId,
      },
    };
    res.status(status).json(body);
  };
}
