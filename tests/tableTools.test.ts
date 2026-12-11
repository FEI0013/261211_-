import test from 'node:test';
import assert from 'node:assert/strict';
import { columns, seedRows } from '../src/modules/procurement/schema';
import { commitDelete, commitEdits, commitImport, createEditor, diffRows, redo, undo } from '../src/components/table/model';
import { createDemoApi } from '../src/modules/procurement/api';
import { defaultTableState, moveItem, orderRows, readTableState, summarize } from '../src/components/table/tableTools';

test('delete preserves original positions and prior edits across undo/redo; new/deleted drafts cancel out', () => {
  const baseline = seedRows();
  const edited = commitEdits(createEditor(baseline), [{ rowId: 'MAT-0002', field: 'quantity', value: 99 }], columns, 'edit');
  const deleted = commitDelete(edited, new Set(['MAT-0001', 'MAT-0002', 'MAT-0019']));
  assert.deepEqual(diffRows(deleted.rows, baseline, columns).map(patch => [patch.id, patch.kind, patch.changes]), [['MAT-0001', 'delete', {}], ['MAT-0002', 'delete', {}], ['MAT-0019', 'delete', {}]]);
  assert.deepEqual(undo(deleted).rows, edited.rows);
  assert.deepEqual(redo(undo(deleted)).rows, deleted.rows);
  const added = commitImport(createEditor(baseline), [{ ...baseline[0], id: 'NEW' }], columns);
  assert.deepEqual(diffRows(commitDelete(added, new Set(['NEW'])).rows, baseline, columns), []);
});

test('mixed creates, edits and deletes save atomically; empty datasets reload and stale deletes fail', async () => {
  const data = new Map<string, string>(), storage = { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); } };
  const api = createDemoApi(storage, columns, 0), baseline = seedRows();
  const next = commitImport(commitDelete(createEditor(baseline), new Set(['MAT-0001'])), [{ ...baseline[1], quantity: 9 }, { ...baseline[0], id: 'NEW' }], columns);
  const saved = await api.saveChanges(diffRows(next.rows, baseline, columns));
  assert.equal(saved.rows.find(row => row.id === 'MAT-0001'), undefined);
  assert.equal(saved.rows.find(row => row.id === 'NEW')?.version, 1);
  const snapshot = [...data.values()];
  await assert.rejects(api.saveChanges([{ id: 'MAT-0002', version: 1, kind: 'delete', changes: {} }, { id: 'MAT-0003', version: 1, changes: { quantity: 88 } }]), /其他窗口/);
  assert.deepEqual([...data.values()], snapshot);
  await api.saveChanges(diffRows([], saved.rows, columns));
  assert.deepEqual((await api.loadRows()).rows, []);
});

test('view preferences round-trip safely and ignore invalid fields, operators and all-hidden columns', () => {
  const view = { ...defaultTableState(columns), page: 3, pageSize: 5, hiddenFields: ['category'], grouped: true, selectedIds: ['MAT-0001'], widths: { name: 266 } };
  const read = (value: unknown) => readTableState({ getItem: () => JSON.stringify(value) }, 'key', columns);
  assert.deepEqual(read({ schema: 1, view }), view);
  assert.deepEqual(read(null), defaultTableState(columns));
  const invalid = read({ schema: 1, view: { filter: { field: 'name', operator: 'bad', value: 'a' }, sort: { field: 'unknown', direction: 'asc' }, widths: { name: -1, bad: 100 }, order: ['name', 'name', 'bad'], pageSize: 0, hiddenFields: columns.map(column => column.field) } });
  assert.equal(invalid.widths.name, 70); assert.equal(invalid.order[0], 'name');
  assert.equal(invalid.order.length, columns.length); assert.deepEqual(invalid.hiddenFields, []);
  assert.equal(invalid.sort, null); assert.equal(invalid.filter.operator, 'contains'); assert.equal(invalid.pageSize, 10);
});

test('manual order and aggregation use stable IDs, derived values and valid numbers without source mutation', () => {
  const rows = seedRows(), ids = moveItem(rows.map(row => row.id), 0, 3);
  assert.equal(orderRows(rows, ids)[3].id, 'MAT-0001'); assert.equal(rows[0].id, 'MAT-0001');
  const sums = summarize(rows.slice(0, 2), columns);
  assert.equal(sums.find(item => item.field === 'quantity')?.value, 60);
  assert.equal(sums.find(item => item.field === 'subtotal')?.value, 24 * 289 + 36 * 159);
  assert.equal(summarize([{ ...rows[0], quantity: 'bad' }], columns)[0].invalid, true);
});

test('display preferences and 100-row pages restore without changing records or accepting unknown view modes', () => {
  const read = (display: unknown) => readTableState({ getItem: () => JSON.stringify({schema:1,view:{display,pageSize:100,query:'键盘',selectedIds:['MAT-0001']}}) }, 'views', columns);
  for (const display of ['grid','cards','images'] as const) {
    const restored=read(display);
    assert.equal(restored.display,display); assert.equal(restored.pageSize,100);
    assert.equal(restored.query,'键盘'); assert.deepEqual(restored.selectedIds,['MAT-0001']);
  }
  assert.equal(read('untrusted-mode').display,'grid');
  assert.equal(read({view:'images'}).display,'grid');
});
