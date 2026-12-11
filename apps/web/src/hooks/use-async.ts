import { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { normalizeError, type NormalizedError } from '@/utils/api-error';

export interface AsyncState<T> {
  /** Latest successful result (kept while a new request is loading). */
  data: T | undefined;
  error: NormalizedError | undefined;
  isLoading: boolean;
  /** Runs the request again. */
  reload: () => void;
}

interface Settled<T> {
  request: string;
  data?: T | undefined;
  error?: NormalizedError | undefined;
}

type Dep = string | number | boolean | null | undefined;

/**
 * Minimal data-fetching hook: loading + error states, request cancellation
 * via AbortSignal and a `reload` function. Swap for TanStack Query if your
 * app needs caching or background refetching.
 *
 * `deps` are primitive values (page, search, ...). The request re-runs when they change.
 */
export function useAsync<T>(
  fn: (signal: AbortSignal) => Promise<T>,
  deps: readonly Dep[],
): AsyncState<T> {
  const [version, setVersion] = useState(0);
  const [settled, setSettled] = useState<Settled<T>>({ request: '' });
  const run = useEffectEvent(fn);

  // Changes whenever deps change or reload() is called.
  const request = JSON.stringify([...deps, version]);

  useEffect(() => {
    const controller = new AbortController();
    run(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setSettled({ request, data });
      },
      (error: unknown) => {
        if (!controller.signal.aborted)
          setSettled((prev) => ({ request, data: prev.data, error: normalizeError(error) }));
      },
    );
    return () => controller.abort();
  }, [request]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const isLoading = settled.request !== request;
  return { data: settled.data, error: isLoading ? undefined : settled.error, isLoading, reload };
}
