import { useEffect, useMemo, useRef, useState } from 'react';
import type { Workbook } from 'exceljs';
import { AlertCircle, Check, FileSpreadsheet, LoaderCircle, Upload, X } from 'lucide-react';
import { loadExcel, previewImport } from './excel';
import type { ColumnSpec, DataRow } from './model';

export function ImportDialog({ rows, columns, onApply, onClose }: {
  rows: DataRow[]; columns: readonly ColumnSpec[]; onApply: (rows: DataRow[]) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef(0);
  const [workbook, setWorkbook] = useState<Workbook | null>(null);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [fileName, setFileName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [onlyErrors, setOnlyErrors] = useState(false);
  const [page, setPage] = useState(1);
  useEffect(() => { dialog.current?.showModal(); return () => { request.current++; }; }, []);
  const preview = useMemo(() => workbook ? previewImport(workbook.worksheets[sheetIndex], rows, columns) : null, [workbook, sheetIndex, rows, columns]);
  const records = preview?.records.filter(record => !onlyErrors || record.issues.length) ?? [];
  const pageCount = Math.max(1, Math.ceil(records.length / 15));
  const currentPage = Math.min(page, pageCount);
  const display = records.slice((currentPage - 1) * 15, currentPage * 15);
  const identityTitle = columns.find(column => column.field === 'id')?.title ?? '记录编号';
  const readFile = async (file?: File) => {
    if (!file) return;
    const id = ++request.current;
    setError(''); setWorkbook(null); setFileName(file.name); setPage(1); setOnlyErrors(false); setLoading(false);
    if (!/\.xlsx$/i.test(file.name)) { setError('请选择 .xlsx 文件。'); return; }
    if (file.size > 10 * 1024 * 1024) { setError('文件不能超过 10 MB。'); return; }
    setLoading(true);
    try {
      const parsed = await loadExcel(await file.arrayBuffer());
      if (request.current === id) { setWorkbook(parsed); setSheetIndex(0); }
    } catch { if (request.current === id) setError('无法读取此 Excel 文件，请确认文件未损坏、未加密，且为 .xlsx 格式。'); }
    finally { if (request.current === id) setLoading(false); }
  };
  return <dialog ref={dialog} className="import-dialog" aria-labelledby="import-title" onCancel={onClose} onClose={onClose}>
    <div className="import-heading"><FileSpreadsheet size={22} /><div><h2 id="import-title">导入 Excel</h2><p>预览与校验通过后，才会修改表格。</p></div><button className="icon-button" aria-label="关闭导入" onClick={onClose}><X size={19} /></button></div>
    <div className="import-file-row"><label className="button"><Upload size={15} />选择文件<input type="file" accept=".xlsx" aria-label="选择 Excel 文件" onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; void readFile(file); }} /></label><span>{fileName || `首行为列名，${identityTitle}必填；支持列名或字段名。`}</span>{workbook && <select aria-label="导入工作表" value={sheetIndex} onChange={event => { setSheetIndex(Number(event.target.value)); setPage(1); }}>
      {workbook.worksheets.map((sheet, index) => <option key={sheet.id} value={index}>{sheet.name}</option>)}
    </select>}</div>
    {loading && <div className="import-placeholder"><LoaderCircle className="spin" />正在解析并校验…</div>}
    {error && <div className="import-message error" role="alert"><AlertCircle size={16} />{error}</div>}
    {preview && !loading && <>
      <div className={`import-summary ${preview.errorCount ? 'has-errors' : ''}`} aria-live="polite"><span>共 {preview.records.length} 条</span><span>新增 {preview.creates}</span><span>更新 {preview.updates}</span><strong>{preview.errorCount ? `${preview.errorCount} 处错误` : <><Check size={14} />校验通过</>}</strong><label><input type="checkbox" checked={onlyErrors} onChange={event => { setOnlyErrors(event.target.checked); setPage(1); }} />仅看错误</label></div>
      {preview.errors.map(message => <p key={message} className="import-message error" role="alert">{message}</p>)}
      {preview.warnings.map(message => <p key={message} className="import-message muted">{message}</p>)}
      <div className="import-table-wrap"><table className="import-table"><thead><tr><th>Excel 行</th><th>操作</th>{columns.filter(column => !column.value).map(column => <th key={column.field}>{column.title}</th>)}<th>校验结果</th></tr></thead><tbody>
        {display.map(record => <tr key={record.line} className={record.issues.length ? 'invalid-import-row' : ''}><td>{record.line}</td><td>{record.mode}</td>{columns.filter(column => !column.value).map(column => <td key={column.field} className={record.issues.some(issue => issue.field === column.field) ? 'invalid-import-cell' : ''}>{record.row[column.field]}</td>)}<td>{record.issues.length ? record.issues.map(issue => `${columns.find(column => column.field === issue.field)?.title ?? issue.field}：${issue.message}`).join('；') : '通过'}</td></tr>)}
        {!display.length && <tr><td colSpan={columns.length + 3}>没有可预览的记录</td></tr>}
      </tbody></table></div>
      <div className="import-pagination"><span>每页 15 条，全部记录均已校验</span><button className="icon-button" aria-label="导入预览上一页" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>‹</button><span>{currentPage} / {pageCount}</span><button className="icon-button" aria-label="导入预览下一页" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>›</button></div>
    </>}
    {!preview && !loading && !error && <div className="import-placeholder"><FileSpreadsheet size={35} /><strong>选择 Excel 文件，先查看导入结果</strong><p>同编号更新，新编号新增；{columns.some(column => column.value) ? '计算列自动重算。' : ''}最多 5,000 条。</p></div>}
    <div className="import-bottom"><p>{preview?.errorCount ? '请修正文件中的错误，再重新选择文件。' : '导入应用为一次操作，可整批撤销；最后仍需点击“批量保存”。'}</p><button className="button" onClick={onClose}>取消</button><button className="button primary" disabled={!preview || !!preview.errorCount || !preview.records.length || loading} onClick={() => { if (preview && !preview.errorCount) onApply(preview.records.map(record => record.row)); }}>确认导入</button></div>
  </dialog>;
}
