import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { normalizeError, type NormalizedError } from './api-error';

/**
 * Copies field errors returned by the API (`error.details`) onto a
 * react-hook-form instance, so they appear under the matching inputs.
 *
 * Returns the normalized error and whether any field was matched, so the
 * caller can decide whether a general message is still needed.
 */
export function applyServerFieldErrors<T extends FieldValues>(
  form: UseFormReturn<T>,
  error: unknown,
): { error: NormalizedError; matched: boolean } {
  const normalized = normalizeError(error);
  const fields = Object.keys(form.getValues());
  let matched = false;
  for (const detail of normalized.details ?? []) {
    if (fields.includes(detail.path)) {
      form.setError(detail.path as Path<T>, { type: 'server', message: detail.message });
      matched = true;
    }
  }
  return { error: normalized, matched };
}
