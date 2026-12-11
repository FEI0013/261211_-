import { useCallback } from 'react';
import { useAsyncResource } from '../primitives/AsyncPanel';
export function useReportData<Query, Result>(load: (query: Query, signal: AbortSignal) => Promise<Result>, query: Query) {
  const request = useCallback((signal: AbortSignal) => load(query, signal), [load, query]);
  return useAsyncResource(request);
}
