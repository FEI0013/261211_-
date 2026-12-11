import { useEffect, useState, type ReactNode } from 'react';
import { Button } from '../primitives';
import { readValue, type ColumnSpec, type DataRow } from './model';
function RecordPhoto({ src, label, onPreview, emptyText = '暂无图片' }: { src: string; label: string; emptyText?: string; onPreview: () => void }) {
  const [failed, setFailed] = useState(false), [retry, setRetry] = useState(0);
  useEffect(() => { setFailed(false); }, [src]);
  return <div className="record-photo"><button type="button" aria-label={'预览图片 '+label} disabled={!src || failed} onClick={onPreview}>{src && !failed ? <img key={src+retry} src={src} alt={label} loading="lazy" onError={() => setFailed(true)} /> : <span>{failed ? '图片加载失败' : emptyText}</span>}</button>{failed && <button className="button record-photo-retry" onClick={() => { setFailed(false); setRetry(value => value+1); }}>重试图片</button>}</div>;
}
export function RecordCards({ rows, columns, selectedIds, onSelect, onDetails, onEdit, renderActions, imageMode=false, showImages=false, imageSrc, imageEmptyText, onPreview, isSelectable }: { rows: DataRow[]; columns: readonly ColumnSpec[]; selectedIds: ReadonlySet<string>; onSelect: (id: string, selected: boolean) => void; onDetails?: (row: DataRow) => void; onEdit?: (row: DataRow) => void; renderActions?: (row: DataRow) => ReactNode; imageMode?: boolean; showImages?: boolean; imageEmptyText?: string; imageSrc?: (row: DataRow) => string; onPreview?: (row: DataRow) => void; isSelectable?: (row: DataRow) => boolean }) {
  const label = columns.find(column => column.field !== 'id' && column.type !== 'number') ?? columns[0];
  const fields = columns.filter(column => column!==label);
  const renderFields = (row:DataRow, items:readonly ColumnSpec[]) => <dl>{items.map(column => <div key={column.field}><dt>{column.title}</dt><dd title={String(readValue(row,column))}>{String(readValue(row,column))}</dd></div>)}</dl>;
  return <div className={'ui-record-cards record-compact-cards'+(imageMode?' record-image-cards':'')}>{rows.map(row => <article key={row.id} data-record-id={row.id}>
    <div className="record-card-toolbar"><input type="checkbox" aria-label={'卡片勾选 '+row.id} disabled={isSelectable?.(row)===false} checked={selectedIds.has(row.id)} onChange={event => onSelect(row.id,event.target.checked)} /><div className="record-card-actions">{renderActions ? renderActions(row) : <><Button size="sm" onClick={() => onDetails?.(row)}>详情</Button>{onEdit && <Button size="sm" onClick={() => onEdit(row)}>编辑</Button>}</>}</div></div>
    {(imageMode || showImages) && <RecordPhoto emptyText={imageEmptyText} src={imageSrc?.(row)||''} label={label ? String(readValue(row,label)) : row.id} onPreview={() => onPreview?.(row)} />}
    <div className="record-card-heading"><div className="record-card-title">{onDetails ? <button type="button" className="record-card-open" title={(label ? String(readValue(row,label)) : row.id)+' · '+row.id} onClick={()=>onDetails(row)}>{label ? String(readValue(row,label)) : row.id}</button> : <strong title={row.id}>{label ? String(readValue(row,label)) : row.id}</strong>}</div></div>
    {!imageMode && <>{renderFields(row,fields.slice(0,2))}{fields.length>2 && <details className="record-card-fields"><summary>更多信息 <span>{fields.length-2}</span></summary>{renderFields(row,fields.slice(2))}</details>}</>}
  </article>)}</div>;
}
