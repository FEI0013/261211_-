import { useEffect, useMemo, useState } from 'react';
import { LoaderCircle, Search } from 'lucide-react';
import { Button, EmptyState, Notice } from '../primitives';
import { readValue, type ColumnSpec, type DataRow } from '../table/model';
import { Modal } from './Modal';

export interface RecordPickerProps { open: boolean; title: string; columns: readonly ColumnSpec[]; rows?: DataRow[]; loadRows?: (signal: AbortSignal) => Promise<DataRow[]>; multiple?: boolean; initialIds?: string[]; onConfirm: (rows: DataRow[]) => void; onClose: () => void }
export function RecordPicker({ open, title, columns, rows: suppliedRows, loadRows, multiple = true, initialIds = [], onConfirm, onClose }: RecordPickerProps) {
  const [rows, setRows] = useState(suppliedRows ?? []), [selected, setSelected] = useState(() => new Set(multiple ? initialIds : initialIds.slice(0, 1))), [query, setQuery] = useState(''), [page, setPage] = useState(1), [busy, setBusy] = useState(false), [error, setError] = useState(''), [attempt, setAttempt] = useState(0);
  useEffect(() => { if (!open) return; setSelected(new Set(multiple ? initialIds : initialIds.slice(0, 1))); setQuery(''); setPage(1); }, [open, multiple]);
  useEffect(() => {
    if (!open) return;
    if (!loadRows) { setRows(suppliedRows ?? []); return; }
    const abort = new AbortController(); setBusy(true); setError('');
    loadRows(abort.signal).then(result => { if (!abort.signal.aborted) setRows(result); }).catch(error => { if (!abort.signal.aborted) setError(error.message ?? '加载失败'); }).finally(() => { if (!abort.signal.aborted) setBusy(false); });
    return () => abort.abort();
  }, [open, suppliedRows, loadRows, attempt]);
  const matching = useMemo(() => rows.filter(row => columns.some(column => String(readValue(row, column)).toLowerCase().includes(query.trim().toLowerCase()))), [rows, columns, query]);
  const pageCount = Math.max(1, Math.ceil(matching.length / 5)), currentPage = Math.min(page, pageCount), visible = matching.slice((currentPage - 1) * 5, currentPage * 5);
  const choose = (id: string) => setSelected(previous => { if (!multiple) return new Set([id]); const next = new Set(previous); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  return <Modal open={open} title={title} size="lg" onClose={onClose} footer={<><span className="ui-muted">已选择 {selected.size} 条记录，跨页保留</span><Button onClick={onClose}>取消</Button><Button variant="primary" disabled={busy || !!error || !selected.size} onClick={() => { onConfirm(rows.filter(row => selected.has(row.id))); onClose(); }}>确认选择</Button></>}>
    <div className="ui-picker-toolbar"><label className="ui-search"><Search size={14} /><input aria-label={title + '搜索'} placeholder="搜索记录…" value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} /></label>{multiple && <Button size="sm" disabled={busy} onClick={() => setSelected(new Set(matching.map(row => row.id)))}>选择全部筛选结果</Button>}<Button size="sm" onClick={() => setSelected(new Set())}>清空选择</Button></div>
    {busy ? <div className="ui-loading"><LoaderCircle className="spin" />正在加载…</div> : error ? <Notice tone="error">{error}<Button size="sm" onClick={() => setAttempt(value => value + 1)}>重试</Button></Notice> : !matching.length ? <EmptyState title="没有匹配记录" /> : <div className="ui-simple-table-wrap"><table className="ui-simple-table"><thead><tr><th>选择</th>{columns.map(column => <th key={column.field}>{column.title}</th>)}</tr></thead><tbody>{visible.map(row => <tr key={row.id} className={selected.has(row.id) ? 'selected' : ''}><td><input type={multiple ? 'checkbox' : 'radio'} name={title} aria-label={'选择记录 ' + row.id} checked={selected.has(row.id)} onChange={() => choose(row.id)} /></td>{columns.map(column => <td key={column.field}>{String(readValue(row, column))}</td>)}</tr>)}</tbody></table></div>}
    <div className="ui-picker-pagination"><span>{matching.length} 条记录</span><Button size="sm" aria-label="选择器上一页" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>上一页</Button><span>{currentPage} / {pageCount}</span><Button size="sm" aria-label="选择器下一页" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>下一页</Button></div>
  </Modal>;
}
