import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';

type Params = Record<string, string>;

/**
 * Keeps simple UI state (page, filters, search) in the URL query string, so
 * it survives reloads, can be shared as a link and works with Back/Forward.
 *
 * Values equal to their default are removed from the URL to keep it short.
 *
 * @example
 * const [query, setQuery] = useQueryParams({ page: '1', search: '' });
 * setQuery({ search: 'ada', page: '1' }, { replace: true });
 */
export function useQueryParams<T extends Params>(defaults: T) {
  const [searchParams, setSearchParams] = useSearchParams();
  // Callers usually pass an object literal; keep the first one so the setter is stable.
  const [initialDefaults] = useState(defaults);

  const values = useMemo(() => {
    const result: Params = {};
    for (const [key, fallback] of Object.entries(initialDefaults)) {
      result[key] = searchParams.get(key) ?? fallback;
    }
    return result as T;
  }, [searchParams, initialDefaults]);

  const update = useCallback(
    (patch: Partial<T>, options?: { replace?: boolean }) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          for (const [key, value] of Object.entries(patch)) {
            if (value === undefined || value === '' || value === initialDefaults[key]) {
              next.delete(key);
            } else {
              next.set(key, value);
            }
          }
          return next;
        },
        { replace: options?.replace ?? false },
      );
    },
    [setSearchParams, initialDefaults],
  );

  return [values, update] as const;
}

/** Parses a positive page number from the URL, falling back to 1. */
export function parsePage(value: string): number {
  const page = Number.parseInt(value, 10);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}
