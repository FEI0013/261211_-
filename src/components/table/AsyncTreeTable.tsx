import { Fragment, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, LoaderCircle } from 'lucide-react';
import { Button, EmptyState } from '../primitives';
import { readValue, type ColumnSpec, type DataRow } from './model';

export interface AsyncTreeTableProps { rows: DataRow[]; columns: readonly ColumnSpec[]; hasChildren: (row: DataRow) => boolean; loadChildren: (row: DataRow, signal: AbortSignal) => Promise<DataRow[]>; selectedIds?: ReadonlySet<string>; onSelectionChange?: (ids: Set<string>) => void; onRowClick?: (row: DataRow) => void }
export function AsyncTreeTable({ rows, columns, hasChildren, loadChildren, selectedIds, onSelectionChange, onRowClick }: AsyncTreeTableProps) {
  const [expanded, setExpanded] = useState(new Set<string>()), [cache, setCache] = useState<Record<string, DataRow[]>>({}), [errors, setErrors] = useState<Record<string, string>>({}), [loading, setLoading] = useState(new Set<string>()), [localSelection, setLocalSelection] = useState(new Set<string>()), requests = useRef(new Map<string, AbortController>());
  useEffect(() => () => { for (const abort of requests.current.values()) abort.abort(); }, []);
  const selection = selectedIds ?? localSelection;
  const choose = (id: string) => { const next = new Set(selection); if (next.has(id)) next.delete(id); else next.add(id); if (!selectedIds) setLocalSelection(next); onSelectionChange?.(next); };
  const expand = async (row: DataRow, ancestors: string[], retry = false) => {
    if (expanded.has(row.id) && !retry) { setExpanded(previous => { const next = new Set(previous); next.delete(row.id); return next; }); return; }
    setExpanded(previous => new Set(previous).add(row.id));
    if (cache[row.id] && !retry || requests.current.has(row.id)) return;
    const abort = new AbortController(); requests.current.set(row.id, abort); setLoading(previous => new Set(previous).add(row.id)); setErrors(previous => ({ ...previous, [row.id]: '' }));
    try {
      const children = await loadChildren(row, abort.signal); if (abort.signal.aborted) return;
      const ids = new Set<string>(); for (const child of children) { if (!child.id || ids.has(child.id) || [...ancestors, row.id].includes(child.id)) throw new Error('子节点编号为空、重复或形成循环'); ids.add(child.id); }
      setCache(previous => ({ ...previous, [row.id]: children }));
    } catch (error) { if (!abort.signal.aborted) setErrors(previous => ({ ...previous, [row.id]: (error as Error).message || '加载失败' })); }
    finally { if (!abort.signal.aborted) { requests.current.delete(row.id); setLoading(previous => { const next = new Set(previous); next.delete(row.id); return next; }); } }
  };
  const render = (nodes: DataRow[], depth: number, ancestors: string[]): React.ReactNode => nodes.map(row => <Fragment key={row.id}><tr className={selection.has(row.id) ? 'selected' : ''}><td><input type="checkbox" aria-label={'选择节点 ' + row.id} checked={selection.has(row.id)} onChange={() => choose(row.id)} /></td>{columns.map((column, index) => <td key={column.field} style={index === 0 ? { paddingLeft: 12 + depth * 24 } : undefined}>{index === 0 ? <div className="ui-tree-cell">{hasChildren(row) ? <button className="icon-button" aria-label={(expanded.has(row.id) ? '折叠节点 ' : '展开节点 ') + row.id} aria-expanded={expanded.has(row.id)} onClick={() => void expand(row, ancestors)}>{expanded.has(row.id) ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</button> : <span className="ui-tree-spacer" />}<button className="ui-link-button" onClick={() => onRowClick?.(row)}>{String(readValue(row, column))}</button></div> : String(readValue(row, column))}</td>)}</tr>{expanded.has(row.id) && (loading.has(row.id) ? <tr><td colSpan={columns.length + 1}><div className="ui-tree-loading"><LoaderCircle size={13} className="spin" />正在加载子节点…</div></td></tr> : errors[row.id] ? <tr><td colSpan={columns.length + 1}><span className="ui-field-error" role="alert">{errors[row.id]}</span> <Button size="sm" onClick={() => void expand(row, ancestors, true)}>重试节点</Button></td></tr> : render(cache[row.id] ?? [], depth + 1, [...ancestors, row.id]))}</Fragment>);
  return <div className="ui-stack"><div className="ui-actions"><Button size="sm" onClick={() => setExpanded(new Set())}>全部折叠</Button><Button size="sm" onClick={() => { for (const abort of requests.current.values()) abort.abort(); requests.current.clear(); setCache({}); setExpanded(new Set()); setLoading(new Set()); setErrors({}); }}>刷新树数据</Button><span className="ui-muted">已选 {selection.size} 个节点</span></div>{rows.length ? <div className="ui-simple-table-wrap"><table className="ui-simple-table" role="treegrid"><thead><tr><th>选择</th>{columns.map(column => <th key={column.field}>{column.title}</th>)}</tr></thead><tbody>{render(rows, 0, [])}</tbody></table></div> : <EmptyState title="暂无树节点" />}</div>;
}
