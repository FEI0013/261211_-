import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight, X, Plus, Pencil, Trash2, Undo2, Redo2, Save, LoaderCircle } from 'lucide-react';
import { readValue, type ChildRow, type ChildTableConfig, type ColumnSpec, type DataRow } from './model';
import { nextChildId } from './children';
import { RecordDialog, type RecordAction } from './RecordDialog';
import { ImageViewer } from '../modal/ImageViewer';

export type RecordViewMode = 'child' | 'tree' | 'image';
const titles = { child: '父子表示例', tree: '树形表示例', image: '图片预览示例' };
const number = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });

export function RecordViewsDialog({ mode: initialMode, rows, selectedIds, onSelection, onClose, childRows, baselineChildren, dirtyChildIds, parentColumns, childConfig,
  onUpsertChild, onDeleteChild, onUndo, onRedo, onSave, canUndo, canRedo, canSave, saving, changesText, notice, onEditingChange }: {
  mode: RecordViewMode; rows: DataRow[]; selectedIds: ReadonlySet<string>; onSelection: (ids: Set<string>) => void; onClose: () => void;
  childRows: ChildRow[]; baselineChildren: ChildRow[]; dirtyChildIds: ReadonlySet<string>;
  parentColumns: readonly ColumnSpec[]; childConfig: ChildTableConfig;
  onUpsertChild: (row: ChildRow, mode: 'create' | 'update') => void; onDeleteChild: (parentId: string, id: string) => void;
  onUndo: () => void; onRedo: () => void; onSave: () => void; canUndo: boolean; canRedo: boolean; canSave: boolean; saving: boolean;
  changesText: string; notice: { type: string; text: string }; onEditingChange: (editing: boolean) => void;
}) {
  const childColumns = childConfig.columns;
  const previewColumns = (childConfig.previewFields ?? parentColumns.slice(0, 5).map(column => column.field)).flatMap(field => parentColumns.find(column => column.field === field) ?? []);
  const imageLabel = (row: DataRow) => String(row[childConfig.labelField ?? 'id'] ?? row.id);
  const imageUrl = childConfig.imageSrc ?? (() => '');
  const dialog = useRef<HTMLDialogElement>(null), mounted = useRef(true);
  const [mode, setMode] = useState(initialMode), [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [loaded, setLoaded] = useState<Set<string>>(new Set()), [loading, setLoading] = useState<Set<string>>(new Set());
  const [failed, setFailed] = useState<Set<string>>(new Set()), [failNext, setFailNext] = useState(false);
  const [preview, setPreview] = useState<number | null>(null);
  const [childAction, setChildAction] = useState<{ parentId: string; action: RecordAction } | null>(null);
  const [childError, setChildError] = useState('');
  useEffect(() => { mounted.current = true; dialog.current?.showModal(); return () => { mounted.current = false; }; }, []);
  useEffect(() => () => onEditingChange(false), [onEditingChange]);
  const closeChild = () => { onEditingChange(false); setChildAction(null); };
  const startChild = (parent: DataRow, row?: ChildRow, remove = false) => {
    onEditingChange(true);
    setChildError('');
    const next: ChildRow = row ?? childConfig.createRow(parent, nextChildId(parent.id, [...baselineChildren, ...childRows]));
    setChildAction({ parentId: parent.id, action: remove ? { mode: 'delete', ids: [next.id] } : { mode: row ? 'edit' : 'new', row: next } });
  };
  const toggle = async (key: string, row?: DataRow, retry = false) => {
    if (expanded.has(key) && !retry) { setExpanded(previous => { const next = new Set(previous); next.delete(key); return next; }); return; }
    setExpanded(previous => new Set(previous).add(key));
    if (!row || loaded.has(key) || loading.has(key)) return;
    setLoading(previous => new Set(previous).add(key)); setFailed(previous => { const next = new Set(previous); next.delete(key); return next; });
    const reject = failNext; setFailNext(false);
    await new Promise(resolve => setTimeout(resolve, 300));
    if (!mounted.current) return;
    if (reject) setFailed(previous => new Set(previous).add(key)); else setLoaded(previous => new Set(previous).add(key));
    setLoading(previous => { const next = new Set(previous); next.delete(key); return next; });
  };
  const choose = (id: string, checked: boolean) => { const next = new Set(selectedIds); if (checked) next.add(id); else next.delete(id); onSelection(next); };
  const categoryRows = new Map<string, DataRow[]>();
  for (const row of rows) { const category = String(row[childConfig.groupField ?? ''] || '未分类'); categoryRows.set(category, [...(categoryRows.get(category) ?? []), row]); }
  const children = (row: DataRow, tree = false) => {
    if (!expanded.has(row.id)) return null;
    const items = childRows.filter(item => item.parentId === row.id);
    return <tr className="child-detail-row"><td colSpan={previewColumns.length + 1} style={{ paddingLeft: tree ? 70 : 40 }}>
      {loading.has(row.id) ? <span role="status">正在加载 {row.id} 的子记录…</span> : failed.has(row.id) ? <span role="alert">子记录加载失败 <button className="button" onClick={() => void toggle(row.id, row, true)}>重试加载</button></span> : <>
        <div className="child-table-toolbar"><span>采购批次 · {items.length} 个子项</span><button className="button" aria-label={'新增子项 ' + row.id} disabled={saving} onClick={() => startChild(row)}><Plus size={12} />新增子项</button></div>
        <div className="child-table-scroll"><table className="child-table" aria-label={row.id + ' 子项'}><thead><tr>{childColumns.map(column => <th key={column.field}>{column.title}</th>)}<th>操作</th></tr></thead><tbody>{items.map(batch => <tr key={batch.id} className={dirtyChildIds.has(batch.id) ? 'dirty-child-row' : ''}>{childColumns.map(column => <td key={column.field}>{column.type === 'number' ? number.format(Number(readValue(batch, column))) : String(readValue(batch, column))}</td>)}<td className="child-row-actions"><button className="icon-button" aria-label={'编辑子项 ' + batch.id} title="编辑子项" disabled={saving} onClick={() => startChild(row, batch)}><Pencil size={13} /></button><button className="icon-button" aria-label={'删除子项 ' + batch.id} title="删除子项" disabled={saving} onClick={() => startChild(row, batch, true)}><Trash2 size={13} /></button></td></tr>)}{!items.length && <tr><td colSpan={childColumns.length + 1} className="child-empty">还没有子项，点击右上角“新增子项”。</td></tr>}</tbody></table></div>
      </>}
    </td></tr>;
  };
  const recordRow = (row: DataRow, tree = false) => <tr key={row.id} className="example-record-row"><td><input type="checkbox" aria-label={'示例勾选 ' + row.id} checked={selectedIds.has(row.id)} onChange={event => choose(row.id, event.target.checked)} /></td>{previewColumns.map((column, index) => <td key={column.field} style={{ paddingLeft: tree && index === 0 ? 32 : undefined }}>{index === 0 ? <button className="tree-toggle" aria-label={(expanded.has(row.id) ? '折叠 ' : '展开 ') + row.id} aria-expanded={expanded.has(row.id)} onClick={() => void toggle(row.id, row)}>{expanded.has(row.id) ? <ChevronDown size={14} /> : <ChevronRight size={14} />}{String(readValue(row, column))}</button> : String(readValue(row, column))}</td>)}</tr>;
  return <dialog ref={dialog} className="example-dialog record-dialog" aria-label="表格功能示例" onCancel={event => { if (saving) event.preventDefault(); else onClose(); }} onClose={onClose}>
    <div className="record-heading"><h2>{titles[mode]}</h2><div className="child-history-actions"><span className="child-change-status" data-testid="child-dirty-status" title={changesText}>{changesText}</span><button className="icon-button" aria-label="撤销主子表操作" title="撤销 Ctrl / ⌘ + Z" disabled={!canUndo || saving} onClick={onUndo}><Undo2 size={16} /></button><button className="icon-button" aria-label="重做主子表操作" title="重做 Ctrl / ⌘ + Shift + Z" disabled={!canRedo || saving} onClick={onRedo}><Redo2 size={16} /></button><button className="button primary" aria-label="主子表批量保存" disabled={!canSave || saving} onClick={onSave}>{saving ? <LoaderCircle size={14} className="spin" /> : <Save size={14} />}批量保存</button><button className="icon-button" aria-label="关闭功能示例" disabled={saving} onClick={onClose}><X size={18} /></button></div></div>
    <div className="example-toolbar"><div className="example-tabs" role="tablist">{Object.entries(titles).map(([key, title]) => <button role="tab" aria-selected={mode === key} key={key} onClick={() => setMode(key as RecordViewMode)}>{title}</button>)}</div><span>{rows.length} 条筛选记录 · 已选 {selectedIds.size} 条</span>{mode !== 'image' && <><button className="button" onClick={() => setExpanded(new Set())}>全部折叠</button><label><input type="checkbox" checked={failNext} onChange={event => setFailNext(event.target.checked)} />模拟下次加载失败</label></>}</div>
    <p className="example-note">{mode === 'image' ? '图片为内置示例，点击缩略图查看大图。勾选与主表同步，未保存的主子表编辑仍保留。' : '展开物料后可新增、编辑或删除采购批次；与主表共用撤销重做及批量保存。批次数量、价格独立维护，主表采购数据不会自动改写。'}</p>
    {mode === 'image' ? <div className="image-grid">{rows.map((row, index) => <article key={row.id}><button className="image-thumbnail" aria-label={'预览图片 ' + row.id} onClick={() => { onEditingChange(true); setPreview(index); }}><img src={imageUrl(row)} alt={imageLabel(row) + ' 示例图片'} loading="lazy" /></button><label><input type="checkbox" aria-label={'示例勾选 ' + row.id} checked={selectedIds.has(row.id)} onChange={event => choose(row.id, event.target.checked)} /><span>{imageLabel(row)}</span><small>{row.id}</small></label></article>)}</div> : <div className="example-table-wrap"><table className="example-table"><thead><tr><th>选择</th>{previewColumns.map(column => <th key={column.field}>{column.title}</th>)}</tr></thead><tbody>{mode === 'child' ? rows.map(row => <RowPair key={row.id}>{recordRow(row)}{children(row)}</RowPair>) : [...categoryRows].map(([category, records]) => <RowPair key={category}><tr className="category-tree-row"><td /><td colSpan={previewColumns.length}><button className="tree-toggle" aria-expanded={expanded.has('category:' + category)} onClick={() => void toggle('category:' + category)}>{expanded.has('category:' + category) ? <ChevronDown size={14} /> : <ChevronRight size={14} />}{category}<span>{records.length} 条</span></button></td></tr>{expanded.has('category:' + category) && records.map(row => <RowPair key={row.id}>{recordRow(row, true)}{children(row, true)}</RowPair>)}</RowPair>)}</tbody></table></div>}
    {!rows.length && <p className="example-note">没有匹配记录，请关闭窗口后调整主表筛选。</p>}
    <div className={'child-notice ' + notice.type} role={notice.type === 'error' ? 'alert' : 'status'}>{notice.text === '选中单元格，即可开始编辑。' ? '子项修改先应用到草稿，再与主表一起批量保存。' : notice.text}</div>
    {childAction && <RecordDialog action={childAction.action} columns={childColumns} prefix="子项" title={childAction.action.mode === 'new' ? '新增子项' : childAction.action.mode === 'delete' ? '删除子项' : '编辑子项'} applyLabel="应用子项" existingIds={new Set([...baselineChildren, ...childRows].map(row => row.id))} error={childError}
      deleteDescription="删除此采购批次后可撤销，点击批量保存后与主表一起生效。" onClose={closeChild} onApply={(row, isNew) => {
        try { onUpsertChild({ ...row, parentId: childAction.parentId }, isNew ? 'create' : 'update'); closeChild(); }
        catch (error) { setChildError((error as Error).message); }
      }} onDelete={ids => {
        try { onDeleteChild(childAction.parentId, ids[0]); closeChild(); }
        catch (error) { setChildError((error as Error).message); }
      }} />}
    {preview !== null && rows[preview] && <ImageViewer images={rows.map(row => ({ id: row.id, src: imageUrl(row), alt: imageLabel(row) }))} initialIndex={preview} title={childConfig.imageTitle ?? "图片预览"} onClose={() => { onEditingChange(false); setPreview(null); }} />}
  </dialog>;
}
function RowPair({ children }: { children: ReactNode }) { return <Fragment>{children}</Fragment>; }
