import type { FieldErrors, FieldValues, Resolver } from 'react-hook-form';
import type { z } from '@repo/validation';

/** Form inputs give strings; the shared schemas want numbers. These turn "" into undefined. */
export const blank = (value: string): string | undefined => value.trim() || undefined;
export const toNumber = (value: string): number | undefined =>
  value.trim() === '' ? undefined : Number(value);

/**
 * react-hook-form resolver for the shared Zod schemas. `toPayload` converts the
 * form's string values into what the schema expects (the same payload is then sent to the API).
 */
export function schemaResolver<T extends FieldValues>(
  schema: z.ZodType,
  toPayload: (values: T) => unknown,
): Resolver<T> {
  return (values) => {
    const result = schema.safeParse(toPayload(values));
    if (result.success) return { values, errors: {} };

    const errors: Record<string, { type: string; message: string }> = {};
    for (const issue of result.error.issues) {
      const field = String(issue.path[0] ?? '');
      if (!field || errors[field]) continue;
      const message = issue.code === 'invalid_type' ? 'Enter a valid value' : issue.message;
      errors[field] = { type: 'validation', message };
    }
    return { values: {}, errors: errors as FieldErrors<T> };
  };
}
