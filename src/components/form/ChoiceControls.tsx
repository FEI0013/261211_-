import { useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, LoaderCircle, Search } from 'lucide-react';
import { Button } from '../primitives';
import type { FieldOption } from './types';
const noOptions: readonly FieldOption[] = [];

export function Autocomplete({ value, onChange, options = noOptions, search, disabled, label, id }: { value: string; onChange: (value: string) => void; options?: readonly FieldOption[]; search?: (query: string, signal: AbortSignal) => Promise<readonly FieldOption[]>; disabled?: boolean; label: string; id?: string }) {
  const fallbackId = useId(), listId = (id ?? fallbackId) + '-list', [open, setOpen] = useState(false), [matches, setMatches] = useState<readonly FieldOption[]>([]), [active, setActive] = useState(-1), [loading, setLoading] = useState(false), [error, setError] = useState('');
  const host = useRef<HTMLDivElement>(null), request = useRef(0);
  useEffect(() => {
    const controller = new AbortController(), key = ++request.current; setError(''); setActive(-1);
    if (!search) { setMatches(options.filter(option => !option.disabled && (option.label + option.value).toLowerCase().includes(value.toLowerCase()))); setLoading(false); return; }
    setLoading(true); const timer = setTimeout(() => { search(value, controller.signal).then(rows => { if (key === request.current && !controller.signal.aborted) setMatches(rows); }).catch(error => { if (!controller.signal.aborted && key === request.current) setError(error.message ?? '查询失败'); }).finally(() => { if (key === request.current) setLoading(false); }); }, 180);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [value, options, search]);
  useEffect(() => { const outside = (event: PointerEvent) => { if (!host.current?.contains(event.target as Node)) setOpen(false); }; document.addEventListener('pointerdown', outside); return () => document.removeEventListener('pointerdown', outside); }, []);
  const select = (index: number) => { const option = matches[index]; if (option && !option.disabled) { onChange(option.value); setOpen(false); } };
  return <div className="ui-autocomplete" ref={host}><input id={id} role="combobox" aria-label={label} aria-autocomplete="list" aria-expanded={open} aria-controls={listId} aria-activedescendant={active >= 0 ? listId + active : undefined} disabled={disabled} value={value} autoComplete="off" onFocus={() => setOpen(true)} onChange={event => { onChange(event.target.value); setOpen(true); }} onKeyDown={event => {
    if (event.key === 'Escape') { event.preventDefault(); setOpen(false); }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); setOpen(true); setActive(index => matches.length ? (index + (event.key === 'ArrowDown' ? 1 : matches.length - 1) + matches.length) % matches.length : -1); }
    if (event.key === 'Enter' && open && active >= 0) { event.preventDefault(); select(active); }
  }} />{loading && <LoaderCircle className="spin ui-autocomplete-spinner" size={14} />}{open && <div className="ui-suggestions" id={listId} role="listbox" aria-label={label + '候选项'}>{error ? <span role="alert">{error}</span> : matches.length ? matches.map((option, index) => <button type="button" key={option.value} role="option" id={listId + index} aria-selected={active === index} disabled={option.disabled} onMouseDown={event => event.preventDefault()} onClick={() => select(index)}>{option.label}<small>{option.value}</small></button>) : !loading && <span>没有匹配结果</span>}</div>}</div>;
}
export function Cascader({ value, onChange, options, disabled, label }: { value: string[]; onChange: (value: string[]) => void; options: readonly FieldOption[]; disabled?: boolean; label: string }) {
  const levels: (readonly FieldOption[])[] = [options];
  for (let index = 0; index < value.length; index++) { const children = levels[index]?.find(option => option.value === value[index])?.children; if (children?.length) levels.push(children); else break; }
  return <div className="ui-cascader">{levels.map((rows, level) => <select key={level} aria-label={`${label}第${level + 1}级`} disabled={disabled} value={value[level] ?? ''} onChange={event => onChange(event.target.value ? [...value.slice(0, level), event.target.value] : value.slice(0, level))}><option value="">请选择</option>{rows.map(option => <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}</select>)}</div>;
}
export function Transfer({ value, onChange, options, disabled, label }: { value: string[]; onChange: (value: string[]) => void; options: readonly FieldOption[]; disabled?: boolean; label: string }) {
  const [leftQuery, setLeftQuery] = useState(''), [rightQuery, setRightQuery] = useState(''), [checked, setChecked] = useState(new Set<string>());
  const move = (right: boolean, all = false) => { const candidates = options.filter(option => value.includes(option.value) !== right && !option.disabled && option.label.includes(right ? leftQuery : rightQuery) && (all || checked.has(option.value))).map(option => option.value); const next = right ? [...new Set([...value, ...candidates])] : value.filter(id => !candidates.includes(id)); onChange(next); setChecked(new Set()); };
  const panel = (right: boolean) => <div className="ui-transfer-panel"><div>{right ? '已选' : '可选'} {options.filter(option => value.includes(option.value) === right).length} 项</div><label className="ui-search"><Search size={13} /><input aria-label={label + (right ? '已选搜索' : '可选搜索')} value={right ? rightQuery : leftQuery} onChange={event => (right ? setRightQuery : setLeftQuery)(event.target.value)} /></label><div className="ui-transfer-options">{options.filter(option => value.includes(option.value) === right && option.label.includes(right ? rightQuery : leftQuery)).map(option => <label key={option.value}><input type="checkbox" disabled={disabled || option.disabled} aria-label={label + ' ' + option.label} checked={checked.has(option.value)} onChange={event => setChecked(previous => { const next = new Set(previous); if (event.target.checked) next.add(option.value); else next.delete(option.value); return next; })} />{option.label}</label>)}</div></div>;
  return <div className="ui-transfer" role="group" aria-label={label}>{panel(false)}<div className="ui-transfer-buttons"><Button size="sm" disabled={disabled} aria-label={label + '添加选中'} onClick={() => move(true)}><ArrowRight size={13} /></Button><Button size="sm" disabled={disabled} aria-label={label + '移除选中'} onClick={() => move(false)}><ArrowLeft size={13} /></Button><Button size="sm" disabled={disabled} onClick={() => move(true, true)}>全部添加</Button><Button size="sm" disabled={disabled} onClick={() => move(false, true)}>全部移除</Button></div>{panel(true)}</div>;
}
