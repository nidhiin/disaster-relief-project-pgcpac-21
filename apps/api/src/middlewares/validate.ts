import type { RequestHandler } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import type { ParsedQs } from 'qs';
import type { z } from 'zod';
import { ValidationError } from '../errors';

interface Schemas<B extends z.ZodType, Q extends z.ZodType, P extends z.ZodType> {
  body?: B;
  query?: Q;
  params?: P;
}

/** Converts Zod issues into the API's `details` format. */
export function toFieldErrors(error: z.ZodError) {
  return error.issues.map((issue) => ({
    path: issue.path.join('.') || '(root)',
    message: issue.message,
  }));
}

/**
 * Validates and REPLACES req.body / req.query / req.params with the parsed
 * (typed, coerced, defaulted) values. Invalid input → 400 VALIDATION_ERROR.
 *
 * Express 5 exposes `req.query` as a getter, so it is redefined here.
 */
export function validate<
  B extends z.ZodType = z.ZodType<unknown>,
  Q extends z.ZodType = z.ZodType<ParsedQs>,
  P extends z.ZodType = z.ZodType<ParamsDictionary>,
>(schemas: Schemas<B, Q, P>): RequestHandler<z.output<P>, unknown, z.output<B>, z.output<Q>> {
  return (req, _res, next) => {
    for (const key of ['body', 'query', 'params'] as const) {
      const schema: z.ZodType | undefined = schemas[key];
      if (!schema) continue;
      const result = schema.safeParse(req[key] ?? {});
      if (!result.success) {
        next(new ValidationError(toFieldErrors(result.error)));
        return;
      }
      Object.defineProperty(req, key, {
        value: result.data,
        writable: true,
        enumerable: true,
        configurable: true,
      });
    }
    next();
  };
}
