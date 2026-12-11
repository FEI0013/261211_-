import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { readValue, type ColumnSpec, type DataRow } from './model';

function PrintTable({ rows, columns, title }: { rows: DataRow[]; columns: readonly ColumnSpec[]; title: string }) {
  return <><h2>{title}</h2><p>{rows.length} 条记录 · {new Date().toLocaleString('zh-CN')}</p><table><thead><tr>{columns.map(column => <th key={column.field}>{column.title}</th>)}</tr></thead><tbody>{rows.map(row => <tr key={row.id}>{columns.map(column => <td key={column.field}>{String(readValue(row, column))}</td>)}</tr>)}</tbody></table></>;
}
export function PrintDialog({ rows, columns, onClose, title = '业务数据表' }: { rows: DataRow[]; columns: readonly ColumnSpec[]; onClose: () => void; title?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <>{createPortal(<div className="print-document"><PrintTable rows={rows} columns={columns} title={title} /></div>, document.body)}
    <dialog className="print-preview record-dialog" aria-label="打印预览" ref={dialog} onCancel={onClose} onClose={onClose}>
      <div className="record-heading"><h2>打印预览</h2><button className="button" onClick={onClose}>关闭</button></div><p className="popup-note">使用导出菜单中勾选的列；包含所有页与未保存编辑。</p>
      <div className="print-table"><PrintTable rows={rows} columns={columns} title={title} /></div><div className="record-actions"><button className="button primary" onClick={() => window.print()}>打印 / 保存 PDF</button></div>
    </dialog></>;
}
