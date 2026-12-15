import { useMemo } from 'react';
import { getFunctionName } from 'convex/server';
import { useQueries } from 'convex/react';

export interface OptionalConvexQueryResult<T> {
  data: T | undefined;
  error: Error | null;
  isLoading: boolean;
  isMissingFunction: boolean;
}

export function isMissingConvexFunctionError(error: unknown): boolean {
  return error instanceof Error && /Could not find public function/i.test(error.message);
}

export function stableConvexQueryKey(query: any): string {
  if (!query) return '';
  if (typeof query === 'string') return query;
  try {
    return getFunctionName(query);
  } catch {
    return String(query);
  }
}

export function resolveOptionalQueryResult<T>(
  raw: unknown,
  skipped: boolean,
): OptionalConvexQueryResult<T> {
  if (skipped) {
    return {
      data: undefined,
      error: null,
      isLoading: false,
      isMissingFunction: false,
    };
  }
  const error = raw instanceof Error ? raw : null;
  return {
    data: error ? undefined : (raw as T | undefined),
    error,
    isLoading: raw === undefined,
    isMissingFunction: isMissingConvexFunctionError(error),
  };
}

/**
 * Subscribes to a Convex query via `useQueries` so backend errors (such as a
 * newly added function not yet deployed to an existing Convex cloud backend, or
 * role-gated queries like landlord readiness) return cleanly in `error` instead
 * of crashing React rendering.
 */
export function useOptionalConvexQuery<T = unknown>(
  query: any,
  args: Record<string, any> | 'skip',
): OptionalConvexQueryResult<T> {
  const skipped = !query || args === 'skip';
  const queryKey = skipped ? '' : stableConvexQueryKey(query);
  const serializedArgs = skipped ? '' : JSON.stringify(args ?? {});
  const request = useMemo<Record<string, { query: any; args: Record<string, any> }>>(() => {
    if (skipped) {
      const empty: Record<string, { query: any; args: Record<string, any> }> = {};
      return empty;
    }
    return { q: { query, args } };
    // `api` from Convex (`anyApi`) returns a fresh Proxy reference on every property
    // access, so keying `useMemo` on `query` directly recreates `request` every render
    // and triggers an infinite `setState` loop inside Convex `useQueries`/`useSubscription`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skipped, queryKey, serializedArgs]);

  const results = useQueries(request);
  return resolveOptionalQueryResult<T>(skipped ? undefined : results.q, skipped);
}
