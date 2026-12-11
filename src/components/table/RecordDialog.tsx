import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { isEditable, normalizeValue, readValue, validateRows, cellKey, type ColumnSpec, type DataRow } from './model';

export type RecordAction = { mode: 'new' | 'edit' | 'detail'; row: DataRow } | { mode: 'delete'; ids: string[]; scope?: 'all' | 'selected' };
export function RecordDialog({ action, columns, existingIds, onClose, onApply, onDelete, title: customTitle, prefix = '记录', deleteDescription, applyLabel = '应用记录', error }: {
  action: RecordAction; columns: readonly ColumnSpec[]; existingIds: ReadonlySet<string>;
  onClose: () => void; onApply: (row: DataRow, isNew: boolean) => void; onDelete: (ids: string[]) => void;
  title?: string; prefix?: string; deleteDescription?: string; applyLabel?: string;
  error?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [row, setRow] = useState<DataRow>(() => 'row' in action ? { ...action.row } : { id: '', version: 0 });
  useEffect(() => { dialog.current?.showModal(); }, []);
  const errors = validateRows([row], columns);
  const idError = !row.id.trim() ? '编号不能为空' : action.mode === 'new' && existingIds.has(row.id.trim()) ? '编号已存在' : '';
  const clearAll = action.mode === 'delete' && action.scope === 'all';
  const title = customTitle ?? (clearAll ? '清空全部记录' : { new: '新增记录', edit: '编辑记录', detail: '记录详情', delete: '删除勾选记录' }[action.mode]);
  return <dialog ref={dialog} className="record-dialog" aria-label={title} onCancel={event => { event.stopPropagation(); onClose(); }} onClose={event => { event.stopPropagation(); onClose(); }}>
    <div className="record-heading"><h2>{title}</h2><button className="icon-button" aria-label="关闭记录窗口" onClick={onClose}><X size={18} /></button></div>
    {error && <p className="paste-error" role="alert">{error}</p>}
    {action.mode === 'delete' ? <><p className="record-description">{deleteDescription ?? (clearAll ? `将清空全部 ${action.ids.length} 条记录及其子项，包括其他页和被筛选隐藏的记录。保存前可撤销，点击批量保存后生效。` : `将删除 ${action.ids.length} 条勾选记录及其全部子项，包括其他页和筛选外的记录。保存前可撤销，点击批量保存后生效。`)}</p><div className="delete-record-list">{action.ids.join('、')}</div><div className="record-actions"><button className="button" onClick={onClose}>取消</button><button className="button danger" onClick={() => onDelete(action.ids)}>确认{clearAll ? '清空' : '删除'} {action.ids.length} 条</button></div></>
      : <form onSubmit={event => { event.preventDefault(); if (!idError && !errors.size) onApply({ ...row, id: row.id.trim() }, action.mode === 'new'); }}>
        <div className="record-fields">{columns.map(column => {
          const editable = action.mode !== 'detail' && (isEditable(column) || action.mode === 'new' && column.field === 'id');
          const value = readValue(row, column), error = column.field === 'id' ? idError : errors.get(cellKey(row.id, column.field));
          return <label key={column.field}><span>{column.title}</span>{column.options && editable ? <select aria-label={prefix + column.title} value={String(value)} onChange={event => setRow(previous => ({ ...previous, [column.field]: event.target.value }))}>{column.options.map(option => <option key={option}>{option}</option>)}</select>
            : <input aria-label={prefix + column.title} readOnly={!editable} value={String(value)} aria-invalid={!!error} onChange={event => setRow(previous => ({ ...previous, [column.field]: normalizeValue(event.target.value, column) }))} />}{error && <small>{error}</small>}</label>;
        })}</div>
        <div className="record-actions">{action.mode === 'detail' ? <button type="button" className="button" onClick={onClose}>关闭</button> : <><span>应用到草稿后，可撤销并批量保存。</span><button type="button" className="button" onClick={onClose}>取消</button><button className="button primary" disabled={!!idError || errors.size > 0} type="submit">{applyLabel}</button></>}</div>
      </form>}
  </dialog>;
}
