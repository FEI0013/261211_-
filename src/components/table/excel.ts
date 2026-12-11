import type { Workbook, Worksheet, CellValue as ExcelValue } from 'exceljs';
import { isEditable, normalizeValue, readValue, validateRows, type CellValue, type ColumnSpec, type DataRow } from './model';

export interface ImportIssue { field: string; message: string }
export interface ImportRecord { line: number; id: string; mode: '新增' | '更新'; row: DataRow; issues: ImportIssue[] }
export interface ImportPreview { records: ImportRecord[]; errors: string[]; warnings: string[]; creates: number; updates: number; errorCount: number }

export async function loadExcel(data: ArrayBuffer): Promise<Workbook> {
  const { default: ExcelJS } = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(data);
  if (!workbook.worksheets.length) throw new Error('文件中没有工作表。');
  return workbook;
}

function scalar(value: ExcelValue): CellValue {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number') return value;
  if (typeof value === 'object' && 'richText' in value) return value.richText.map(part => part.text).join('');
  if (typeof value === 'object' && 'hyperlink' in value) return value.text;
  if (typeof value === 'object' && ('formula' in value || 'sharedFormula' in value)) throw new Error('公式请先转换为值');
  if (value instanceof Date) throw new Error('此字段不接受日期');
  throw new Error('不支持此单元格类型');
}

export function previewImport(sheet: Worksheet, existing: DataRow[], columns: readonly ColumnSpec[]): ImportPreview {
  const result: ImportPreview = { records: [], errors: [], warnings: [], creates: 0, updates: 0, errorCount: 0 };
  if (sheet.rowCount > 5001 || sheet.columnCount > 100) {
    result.errors.push('单次最多导入 5,000 条记录、100 列。'); result.errorCount = 1; return result;
  }
  const aliases = new Map(columns.flatMap(column => [column.field, column.title].map(alias => [alias.trim().toLocaleLowerCase(), column] as const)));
  const mapping = new Map<string, number>();
  const ignored: string[] = [];
  sheet.getRow(1).eachCell((cell, index) => {
    let title: string;
    try { title = String(scalar(cell.value)).replace(/^\uFEFF/, '').trim(); } catch { result.errors.push(`第 ${index} 列的表头无效。`); return; }
    if (!title) return;
    const column = aliases.get(title.toLocaleLowerCase());
    if (!column || (column.field !== 'id' && !isEditable(column))) { ignored.push(title); return; }
    if (mapping.has(column.field)) result.errors.push(`表头「${column.title}」重复。`);
    else mapping.set(column.field, index);
  });
  if (!mapping.has('id')) result.errors.push('首行必须包含「物料编号」或 id 列。');
  if (ignored.length) result.warnings.push(`已忽略：${ignored.join('、')}。小计由系统重算。`);
  if (result.errors.length) { result.errorCount = result.errors.length; return result; }
  const byId = new Map(existing.map(row => [row.id, row]));
  const ids = new Map<string, ImportRecord[]>();
  for (let line = 2; line <= sheet.rowCount; line++) {
    const source = sheet.getRow(line);
    if (!source.hasValues || [...mapping.values()].every(index => source.getCell(index).value == null || source.getCell(index).value === '')) continue;
    const issues: ImportIssue[] = [];
    let id = '';
    try {
      const raw = scalar(source.getCell(mapping.get('id')!).value);
      if (typeof raw === 'number') issues.push({ field: 'id', message: '编号须使用文本格式' });
      id = String(raw).trim();
    } catch (error) { issues.push({ field: 'id', message: (error as Error).message }); }
    if (!id) issues.push({ field: 'id', message: '物料编号不能为空' });
    const original = byId.get(id);
    const row: DataRow = original ? { ...original } : { id, version: 0 };
    for (const column of columns.filter(isEditable)) {
      const index = mapping.get(column.field);
      if (index === undefined) {
        if (!original) row[column.field] = '';
        continue;
      }
      try {
        const value = scalar(source.getCell(index).value);
        row[column.field] = normalizeValue(typeof value === 'string' ? value.trim() : value, column);
      } catch (error) { row[column.field] = ''; issues.push({ field: column.field, message: (error as Error).message }); }
    }
    for (const [key, message] of validateRows([row], columns)) {
      const field = (JSON.parse(key) as [string, string])[1];
      if (!issues.some(issue => issue.field === field)) issues.push({ field, message });
    }
    const record: ImportRecord = { line, id, mode: original ? '更新' : '新增', row, issues };
    result.records.push(record);
    ids.set(id, [...(ids.get(id) ?? []), record]);
  }
  for (const [id, records] of ids) if (id && records.length > 1) for (const record of records) record.issues.push({ field: 'id', message: '文件内物料编号重复' });
  if (!result.records.length) result.errors.push('工作表没有可导入的数据。');
  result.creates = result.records.filter(record => record.mode === '新增').length;
  result.updates = result.records.length - result.creates;
  result.errorCount = result.errors.length + result.records.reduce((sum, record) => sum + record.issues.length, 0);
  return result;
}

export async function exportExcel(rows: DataRow[], columns: readonly ColumnSpec[], title = '业务数据'): Promise<ArrayBuffer> {
  const { default: ExcelJS } = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'HOREY';
  const sheet = workbook.addWorksheet(title.replace(/[\\/*?:\[\]]/g, '_').slice(0, 31) || '业务数据', { views: [{ state: 'frozen', ySplit: 1, xSplit: 1 }] });
  sheet.columns = columns.map(column => ({ header: column.title, key: column.field, width: column.field === 'name' ? 28 : Math.max(16, column.width / 8) }));
  for (const row of rows) sheet.addRow(Object.fromEntries(columns.map(column => [column.field, readValue(row, column)])));
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: rows.length + 1, column: columns.length } };
  sheet.getRow(1).height = 28;
  sheet.getRow(1).eachCell(cell => {
    cell.font = { name: 'Microsoft YaHei', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF233B60' } };
    cell.alignment = { vertical: 'middle' };
  });
  sheet.eachRow((row, index) => {
    if (index === 1) return;
    row.height = 23;
    row.eachCell((cell, columnIndex) => {
      const column = columns[columnIndex - 1];
      cell.font = { name: 'Microsoft YaHei', size: 10, color: { argb: 'FF344964' } };
      cell.alignment = { vertical: 'middle', horizontal: column.type === 'number' ? 'right' : 'left', wrapText: false };
      cell.numFmt = column.type === 'number' ? (column.field === 'quantity' ? '0' : '#,##0.00') : '@';
      if (index % 2 === 0) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F6FB' } };
    });
  });
  return new Uint8Array(await workbook.xlsx.writeBuffer()).buffer;
}

export async function downloadExcel(rows: DataRow[], columns: readonly ColumnSpec[], scope: string, title = '业务数据') {
  const buffer = await exportExcel(rows, columns, title);
  const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const link = document.createElement('a');
  link.href = url; link.download = `${title.replace(/[\\/:*?"<>|]/g, '_')}_${scope}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
