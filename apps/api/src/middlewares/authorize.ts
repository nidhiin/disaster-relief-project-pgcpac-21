import type { RequestHandler } from 'express';
import type { Role } from '@repo/shared';
import { ForbiddenError, UnauthorizedError } from '../errors';

/** Allows the request only if `req.auth.role` is one of `roles`. Use after `authenticate`. */
export function authorize(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.auth) {
      next(new UnauthorizedError());
      return;
    }
    if (!roles.includes(req.auth.role)) {
      next(new ForbiddenError());
      return;
    }
    next();
  };
}
