import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { columns, seedRows } from '../src/modules/procurement/schema';
import { createDemoApi } from '../src/modules/procurement/api';
import { exportExcel, loadExcel, previewImport } from '../src/components/table/excel';
import { commitImport, createEditor, diffRows, redo, undo } from '../src/components/table/model';

const headers = columns.map(column => column.title);
const validRows = [
  ['MAT-0001', '导入键盘', '办公设备', 30, 399, '已到货', 0],
  ['NEW-0001', '新增测试物料', '数码配件', 6, 129.5, '待采购', 0],
];
function workbook(rows: unknown[][], names = headers) {
  const book = new ExcelJS.Workbook(), sheet = book.addWorksheet('导入表');
  sheet.addRow(names); for (const row of rows) sheet.addRow(row);
  return { book, sheet };
}

test('real XLSX round trip previews updates/inserts, commits atomically, undoes/redoes and persists versions', async () => {
  const { book } = workbook(validRows);
  const parsed = await loadExcel(new Uint8Array(await book.xlsx.writeBuffer()).buffer);
  const baseline = seedRows(), preview = previewImport(parsed.worksheets[0], baseline, columns);
  assert.equal(preview.errorCount, 0);
  assert.equal(preview.creates, 1); assert.equal(preview.updates, 1);
  const edited = commitImport(createEditor(baseline), preview.records.map(record => record.row), columns);
  assert.equal(edited.rows.length, 25); assert.equal(edited.past.length, 1);
  assert.deepEqual(undo(edited).rows, baseline);
  assert.deepEqual(redo(undo(edited)).rows, edited.rows);
  const patches = diffRows(edited.rows, baseline, columns);
  assert.equal(patches[1].kind, 'create'); assert.equal(patches[1].version, 0);
  const data = new Map<string, string>();
  const api = createDemoApi({ getItem: key => data.get(key) ?? null, setItem: (key, value) => { data.set(key, value); } }, columns, 0);
  await api.saveChanges(patches);
  const saved = await api.loadRows();
  assert.equal(saved.rows[0].version, 2);
  assert.equal(saved.rows.at(-1)!.version, 1);
  assert.equal(saved.rows.at(-1)!.price, 129.5);
  await assert.rejects(api.saveChanges(patches), /其他窗口/);
});

test('preview detects duplicate IDs, invalid numbers/status, formulas and non-text identifiers', () => {
  const { sheet } = workbook([
    ['DUP', '物料一', '设备', -1, 10, '未知状态'],
    ['DUP', '物料二', '设备', { formula: '1+1', result: 2 }, 10, '待采购'],
    [123, '', '设备', 'abc', -1, '已到货'],
  ]);
  const preview = previewImport(sheet, seedRows(), columns);
  assert.ok(preview.errorCount >= 8);
  assert.ok(preview.records[0].issues.some(issue => /重复/.test(issue.message)));
  assert.ok(preview.records[1].issues.some(issue => /公式/.test(issue.message)));
  assert.ok(preview.records[2].issues.some(issue => /文本格式/.test(issue.message)));
  assert.throws(() => commitImport(createEditor(seedRows()), preview.records.map(record => record.row), columns), /重复/);
});

test('missing/duplicate headers block import; partial updates preserve omitted existing fields', () => {
  assert.ok(previewImport(workbook([['name']], ['物料名称']).sheet, seedRows(), columns).errors.some(message => /编号/.test(message)));
  assert.ok(previewImport(workbook([], ['id', '物料编号']).sheet, seedRows(), columns).errors.some(message => /重复/.test(message)));
  const preview = previewImport(workbook([['MAT-0001', 55]], ['id', 'quantity']).sheet, seedRows(), columns);
  assert.equal(preview.errorCount, 0);
  assert.equal(preview.records[0].row.name, seedRows()[0].name);
  assert.equal(preview.records[0].row.quantity, 55);
  assert.ok(previewImport(workbook([['NEW', 55]], ['id', 'quantity']).sheet, seedRows(), columns).errorCount > 0);
});

test('export contains complete typed columns, calculated values, filters and plain text starting with equals', async () => {
  const rows = seedRows().slice(0, 2); rows[0] = { ...rows[0], name: '=1+1' };
  const parsed = await loadExcel(await exportExcel(rows, columns));
  const sheet = parsed.worksheets[0];
  assert.equal(sheet.rowCount, 3); assert.equal(sheet.columnCount, 7);
  assert.equal(sheet.getCell('B2').value, '=1+1');
  assert.equal(sheet.getCell('B2').type, ExcelJS.ValueType.String);
  assert.equal(sheet.getCell('D2').value, 24);
  assert.equal(sheet.getCell('G2').value, 24 * 289);
  assert.equal(sheet.getCell('E2').numFmt, '#,##0.00');
  assert.ok(sheet.autoFilter); assert.equal(sheet.views[0].state, 'frozen');
});

test('failed new-record batch is atomic, including updates before an invalid insertion', async () => {
  const data = new Map<string, string>();
  const api = createDemoApi({ getItem: key => data.get(key) ?? null, setItem: (key, value) => { data.set(key, value); } }, columns, 0);
  await assert.rejects(api.saveChanges([
    { id: 'MAT-0001', version: 1, changes: { quantity: 99 } },
    { id: 'NEW', kind: 'create', version: 0, changes: { name: '', quantity: 1, price: 1, status: '待采购' } },
  ]), /校验失败/);
  assert.equal(data.size, 0);
  assert.equal((await api.loadRows()).rows[0].quantity, 24);
});
