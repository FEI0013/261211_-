import test from 'node:test';
import assert from 'node:assert/strict';
import { columns, seedRows } from '../src/modules/procurement/schema';
import { commitEdits, createEditor, diffRows, fillEdits, pasteEdits, redo, undo } from '../src/components/table/model';
import { columnValueOptions, emptyFilter, paginateRows, projectRows, updatePageSelection, valueKey } from '../src/components/table/view';

test('keyword and field filters combine across all fields, including computed values', () => {
  const rows = seedRows();
  const matches = projectRows(rows, columns, '办公', { field: 'status', operator: 'eq', value: '待采购' }, null);
  assert.ok(matches.length > 0);
  assert.ok(matches.every(row => row.status === '待采购' && String(row.category).includes('办公')));
  assert.equal(projectRows(rows, columns, 'impossible', emptyFilter(), null).length, 0);
  assert.deepEqual(projectRows(rows, columns, '', { field: 'subtotal', operator: 'gte', value: '20000' }, null).map(row => row.id), ['MAT-0003']);
});

test('numeric sorting and stable ties do not mutate the original rows; invalid values stay last', () => {
  const rows = seedRows();
  const originalOrder = rows.map(row => row.id);
  const sorted = projectRows(rows, columns, '', emptyFilter(), { field: 'quantity', direction: 'desc' });
  assert.deepEqual(sorted.slice(0, 5).map(row => row.id), ['MAT-0007', 'MAT-0018', 'MAT-0009', 'MAT-0004', 'MAT-0023']);
  assert.deepEqual(rows.map(row => row.id), originalOrder);
  const invalid = rows.map((row, index) => index === 0 ? { ...row, quantity: '' } : row);
  for (const direction of ['asc', 'desc'] as const) {
    assert.equal(projectRows(invalid, columns, '', emptyFilter(), { field: 'quantity', direction }).at(-1)?.id, 'MAT-0001');
  }
});

test('pagination clamps empty/out-of-range pages and preserves records', () => {
  const rows = seedRows();
  const last = paginateRows(rows, 10, 10);
  assert.equal(last.page, 3);
  assert.equal(last.rows.length, 4);
  assert.equal(last.rows[0].id, 'MAT-0021');
  const empty = paginateRows([], 3, 10);
  assert.equal(empty.page, 1);
  assert.equal(empty.pageCount, 1);
  assert.deepEqual(empty.rows, []);
});

test('paste/fill after sorting, filtering, paging and hiding columns still edit stable row IDs and fields', () => {
  const rows = seedRows(), initial = createEditor(rows);
  const filtered = projectRows(rows, columns, '', { field: 'status', operator: 'eq', value: '待采购' }, { field: 'quantity', direction: 'desc' });
  const page = paginateRows(filtered, 2, 3).rows;
  const visible = columns.filter(column => !['id', 'category'].includes(column.field));
  const edits = pasteEdits(page, visible, [1, 0], [['91', '200'], ['92', '201']]);
  const edited = commitEdits(initial, edits, columns, 'paste visible');
  assert.equal(edited.rows.find(row => row.id === page[0].id)?.quantity, 91);
  assert.equal(edited.rows.find(row => row.id === page[1].id)?.price, 201);
  assert.equal(edited.rows.find(row => row.id === page[0].id)?.category, page[0].category);
  assert.deepEqual(undo(edited).rows, rows);
  assert.deepEqual(redo(undo(edited)).rows, edited.rows);
  const filled = commitEdits(initial, fillEdits(page, visible, { x: 1, y: 0, width: 1, height: 1 }, { x: 1, y: 0, width: 1, height: 3 }), columns, 'fill visible');
  assert.equal(filled.rows.find(row => row.id === page[2].id)?.quantity, page[0].quantity);
  assert.throws(() => pasteEdits(page, visible, [1, 2], [['1'], ['2']]), /边界/);
});

test('editing live filter/sort values refreshes the projection; dirty patches still cover hidden rows/pages', () => {
  const rows = seedRows();
  const edited = commitEdits(createEditor(rows), [
    { rowId: 'MAT-0001', field: 'quantity', value: 100 },
    { rowId: 'MAT-0024', field: 'name', value: '隐藏的修改' },
  ], columns, 'edit different pages');
  const projected = projectRows(edited.rows, columns, '', { field: 'quantity', operator: 'gte', value: '90' }, { field: 'quantity', direction: 'desc' });
  assert.deepEqual(projected.map(row => row.id), ['MAT-0001']);
  assert.deepEqual(diffRows(edited.rows, rows, columns).map(patch => patch.id), ['MAT-0001', 'MAT-0024']);
});

test('independent column value sets and conditions intersect, including hidden and computed columns', () => {
  const rows = seedRows();
  const filters = {
    status: { values: [valueKey('待采购'), valueKey('已下单')] },
    category: { values: [valueKey('办公设备')] },
    quantity: { condition: { field: 'quantity', operator: 'gte' as const, value: '20' } },
  };
  assert.deepEqual(projectRows(rows, columns, '', emptyFilter(), null, filters).map(row => row.id), ['MAT-0001', 'MAT-0002']);
  assert.deepEqual(projectRows(rows, columns, '', emptyFilter(), null, { status: { values: [] } }), []);
  const numeric = { quantity: { condition: { field: 'quantity', operator: 'gte' as const, value: '40' } }, subtotal: { condition: { field: 'subtotal', operator: 'gte' as const, value: '8000' } } };
  assert.deepEqual(projectRows(rows, columns, '', emptyFilter(), null, numeric).map(row => row.id), ['MAT-0004']);
});

test('filter options include blanks and retain chosen values excluded by other column filters', () => {
  const column = columns.find(column => column.field === 'category')!;
  const rows = [{ ...seedRows()[0], category: '' }];
  const options = columnValueOptions(rows, column, [valueKey('办公设备')]);
  assert.deepEqual(options.map(option => option.key), [valueKey(''), valueKey('办公设备')]);
  assert.equal(options[0].label, '(空白)');
});

test('row selection is keyed by ID and page deselection preserves selections outside the current view', () => {
  const rows = seedRows();
  let selected = updatePageSelection(new Set(), rows.slice(0, 10), [0, 2]);
  selected = updatePageSelection(selected, rows.slice(10, 20), [0]);
  assert.deepEqual([...selected], ['MAT-0001', 'MAT-0003', 'MAT-0011']);
  const sortedPage = [rows[2], rows[0]];
  selected = updatePageSelection(selected, sortedPage, [1]);
  assert.deepEqual([...selected].sort(), ['MAT-0001', 'MAT-0011']);
  const edited = commitEdits(createEditor(rows), rows.filter(row => selected.has(row.id)).map(row => ({ rowId: row.id, field: 'status', value: '已到货' })), columns, 'bulk status');
  assert.equal(edited.past.length, 1);
  assert.deepEqual(diffRows(edited.rows, rows, columns).map(patch => patch.id), ['MAT-0001', 'MAT-0011']);
  assert.deepEqual(undo(edited).rows, rows);
});

test('additional full text search combines with field filters without adding export columns', () => {
  const cols = [{field:'title', title:'标题', width:200}, {field:'module', title:'模块', width:80}];
  const rows = [{id:'1',version:1,title:'资料一',module:'PIM'},{id:'2',version:1,title:'资料二',module:'PLM'}];
  const text = () => '正文含独有关键词 BOM';
  assert.deepEqual(projectRows(rows,cols,'BOM',{field:'module',operator:'eq',value:'PIM'},null,{},text).map(r=>r.id),['1']);
  assert.equal(projectRows(rows,cols,'BOM',emptyFilter(),null).length,0);
  assert.equal(projectRows(rows,cols,'资料二',emptyFilter(),null,{},text)[0].id,'2');
  assert.deepEqual(cols.map(c=>c.field),['title','module']);
});
