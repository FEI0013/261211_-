import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { LoaderCircle } from 'lucide-react';
import { Button, Notice } from './index';

export function useAsyncResource<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [data, setData] = useState<T>(), [error, setError] = useState(''), [loading, setLoading] = useState(true), [attempt, setAttempt] = useState(0), generation = useRef(0);
  useEffect(() => { const key = ++generation.current, abort = new AbortController(); setLoading(true); setError(''); load(abort.signal).then(result => { if (!abort.signal.aborted && key === generation.current) setData(result); }).catch(error => { if (!abort.signal.aborted && key === generation.current) setError(error.message ?? '加载失败'); }).finally(() => { if (!abort.signal.aborted && key === generation.current) setLoading(false); }); return () => abort.abort(); }, [load, attempt]);
  const refresh = useCallback(() => setAttempt(value => value + 1), []);
  return { data, error, loading, refresh };
}
export function AsyncPanel<T>({ load, children, label = '数据区域' }: { load: (signal: AbortSignal) => Promise<T>; children: (data: T) => ReactNode; label?: string }) {
  const { data, error, loading, refresh } = useAsyncResource(load);
  return <section aria-label={label} className="ui-async-panel"><div className="ui-inline-between"><span className="ui-muted">{label}</span><Button size="sm" loading={loading} onClick={refresh}>刷新此区域</Button></div>{error && <Notice tone="error">{error}<Button size="sm" onClick={refresh}>重试</Button></Notice>}{loading && data === undefined ? <div className="ui-loading"><LoaderCircle className="spin" />正在加载…</div> : data !== undefined && <div className="ui-async-content" aria-busy={loading}>{children(data)}</div>}</section>;
}
