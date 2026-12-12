import type { RequestHandler } from 'express';
import type { Role } from '@repo/shared';
import { ForbiddenError, UnauthorizedError } from '../errors';

/** Allows the request if the user holds at least one of `roles`. Use after `authenticate`. */
export function authorize(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.auth) {
      next(new UnauthorizedError());
      return;
    }
    if (!req.auth.roles.some((held) => roles.includes(held))) {
      next(new ForbiddenError());
      return;
    }
    next();
  };
}
