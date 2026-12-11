import { useEffect, useMemo, useRef, useState } from 'react';
import { Filter, Search, X } from 'lucide-react';
import type { ColumnSpec } from './model';
import { type ColumnFilter, type FilterSpec } from './view';

interface Props {
  column: ColumnSpec;
  options: { key: string; label: string }[];
  current?: ColumnFilter;
  anchor: { x: number; y: number; width: number; height: number };
  onApply: (filter: ColumnFilter) => void;
  onClear: () => void;
  onSort: (direction: 'asc' | 'desc') => void;
  onClose: () => void;
}

export function HeaderFilter({ column, options, current, anchor, onApply, onClear, onSort, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [search, setSearch] = useState('');
  const [included, setIncluded] = useState(() => new Set(current?.values ?? options.map(option => option.key)));
  const [valuesTouched, setValuesTouched] = useState(false);
  const [operator, setOperator] = useState<FilterSpec['operator']>(current?.condition?.operator ?? (column.type === 'number' ? 'gte' : 'contains'));
  const [value, setValue] = useState(current?.condition?.value ?? '');
  const matches = useMemo(() => options.filter(option => option.label.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())), [options, search]);
  const allMatched = matches.length > 0 && matches.every(option => included.has(option.key));
  const someMatched = matches.some(option => included.has(option.key));
  useEffect(() => { dialog.current?.showModal(); }, []);
  const width = Math.min(320, window.innerWidth - 24);
  const left = Math.max(12, Math.min(anchor.x + anchor.width - width, window.innerWidth - width - 12));
  const top = Math.max(12, Math.min(anchor.y + anchor.height + 4, window.innerHeight - 530));

  return <dialog ref={dialog} className="header-filter-dialog" style={{ left, top, width }} aria-label={`${column.title}表头筛选`} onCancel={onClose} onClose={onClose}>
    <div className="header-filter-title"><Filter size={16} /><h2>{column.title}</h2><button className="icon-button" aria-label="关闭表头筛选" onClick={onClose}><X size={17} /></button></div>
    <div className="header-sort-actions"><button className="button" onClick={() => { onSort('asc'); onClose(); }}>↑ 升序排列</button><button className="button" onClick={() => { onSort('desc'); onClose(); }}>↓ 降序排列</button></div>
    <div className="header-condition"><label>条件<select aria-label="列筛选条件" value={operator} onChange={event => setOperator(event.target.value as FilterSpec['operator'])}>
      {column.type !== 'number' && <option value="contains">包含</option>}<option value="eq">等于</option>
      {column.type === 'number' && <><option value="gte">大于或等于</option><option value="lte">小于或等于</option></>}
    </select></label><label>筛选值<input aria-label="列筛选条件值" type={column.type === 'number' ? 'number' : 'text'} value={value} placeholder="不限制" onChange={event => setValue(event.target.value)} /></label></div>
    <label className="header-value-search"><Search size={14} /><input aria-label="搜索筛选项" value={search} onChange={event => setSearch(event.target.value)} placeholder="搜索本列的值…" /></label>
    <div className="header-value-controls"><label><input type="checkbox" aria-label="全选匹配筛选项" checked={allMatched} ref={element => { if (element) element.indeterminate = someMatched && !allMatched; }} disabled={!matches.length} onChange={event => {
      const checked = event.target.checked;
      setValuesTouched(true);
      setIncluded(previous => { const next = new Set(previous); for (const option of matches) { if (checked) next.add(option.key); else next.delete(option.key); } return next; });
    }} />{search ? '全选搜索结果' : '全选'}</label><button onClick={() => { setValuesTouched(true); setIncluded(new Set()); }}>清空选项</button><span>{included.size} 项已选</span></div>
    <div className="header-value-list">{matches.length ? matches.map(option => <label key={option.key}><input type="checkbox" aria-label={`筛选项 ${option.label}`} checked={included.has(option.key)} onChange={event => {
      const checked = event.target.checked;
      setValuesTouched(true);
      setIncluded(previous => { const next = new Set(previous); if (checked) next.add(option.key); else next.delete(option.key); return next; });
    }} /><span>{option.label}</span></label>) : <p>没有匹配的值</p>}</div>
    <div className="header-filter-actions"><button className="button subtle" onClick={onClear}>清除此列筛选</button><button className="button primary" onClick={() => {
      const allIncluded = options.every(option => included.has(option.key));
      onApply({ condition: value.trim() ? { field: column.field, operator, value } : undefined,
        values: !valuesTouched ? current?.values : allIncluded && options.length > 0 ? undefined : [...included] });
    }}>应用筛选</button></div>
  </dialog>;
}
