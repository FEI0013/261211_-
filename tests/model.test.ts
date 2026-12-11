import test from 'node:test';
import assert from 'node:assert/strict';
import { columns, sampleTsv, seedRows } from '../src/modules/procurement/schema';
import { createDemoApi, STORAGE_KEY, type StorageLike } from '../src/modules/procurement/api';
import { cellKey, commitEdits, createEditor, diffRows, fillEdits, parseTsv, pasteEdits, redo, undo, validateRows } from '../src/components/table/model';

const memoryStorage = (): StorageLike => {
  const data = new Map<string, string>();
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => { data.set(key, value); } };
};

test('a 3x5 paste is one transaction, with numeric conversion and full undo/redo', () => {
  const baseline = seedRows();
  const initial = createEditor(baseline);
  const pasted = commitEdits(initial, pasteEdits(baseline, columns, [1, 0], parseTsv(sampleTsv)), columns, 'paste');
  assert.equal(pasted.past.length, 1);
  assert.equal(pasted.rows[0].name, '机械键盘');
  assert.equal(pasted.rows[1].quantity, 50);
  assert.equal(pasted.rows[2].price, 1299);
  assert.deepEqual(undo(pasted).rows, baseline);
  assert.deepEqual(redo(undo(pasted)).rows, pasted.rows);
  assert.equal(diffRows(pasted.rows, baseline, columns).length, 3);
});

test('fill repeats the original source pattern and undoes as a whole', () => {
  const initial = createEditor(seedRows());
  const edits = fillEdits(initial.rows, columns, { x: 3, y: 0, width: 1, height: 2 }, { x: 3, y: 0, width: 1, height: 6 });
  const filled = commitEdits(initial, edits, columns, 'fill');
  assert.deepEqual(filled.rows.slice(0, 6).map(row => row.quantity), [24, 36, 24, 36, 24, 36]);
  assert.deepEqual(undo(filled).rows, initial.rows);
});

test('new edits after undo discard the redo branch; changing back removes dirty state', () => {
  const initial = createEditor(seedRows());
  const first = commitEdits(initial, [{ rowId: 'MAT-0001', field: 'quantity', value: 42 }], columns, 'first');
  const second = commitEdits(undo(first), [{ rowId: 'MAT-0001', field: 'quantity', value: 44 }], columns, 'second');
  assert.equal(second.future.length, 0);
  const restored = commitEdits(second, [{ rowId: 'MAT-0001', field: 'quantity', value: 24 }], columns, 'restore');
  assert.equal(diffRows(restored.rows, initial.rows, columns).length, 0);
});

test('writes are keyed by stable row id, including when rows are reordered', () => {
  const rows = seedRows().reverse();
  const edited = commitEdits(createEditor(rows), [{ rowId: 'MAT-0001', field: 'quantity', value: 42 }], columns, 'edit');
  assert.equal(edited.rows.at(-1)!.quantity, 42);
  assert.equal(edited.rows[0].quantity, rows[0].quantity);
});

test('readonly and overflowing pastes are rejected without partial edits', () => {
  const rows = seedRows();
  assert.throws(() => pasteEdits(rows, columns, [0, 0], [['overwrite id']]), /只读/);
  assert.throws(() => pasteEdits(rows, columns, [5, 0], [['已到货', '123']]), /只读/);
  assert.throws(() => pasteEdits(rows, columns, [1, 23], [['x'], ['y']]), /边界/);
  assert.throws(() => commitEdits(createEditor(rows), [{ rowId: rows[0].id, field: 'id', value: 'bad' }], columns, 'bad'), /只读/);
  assert.equal(rows[0].id, 'MAT-0001');
});

test('invalid numbers are retained for correction, including empty and negative quantities', () => {
  let state = createEditor(seedRows());
  for (const value of ['abc', '', -1, 1.5]) {
    state = commitEdits(state, [{ rowId: 'MAT-0001', field: 'quantity', value }], columns, 'invalid');
    assert.equal(state.rows[0].quantity, value);
    assert.ok(validateRows(state.rows, columns).has(cellKey('MAT-0001', 'quantity')));
  }
  state = commitEdits(state, [{ rowId: 'MAT-0001', field: 'quantity', value: '0' }], columns, 'correct');
  assert.equal(validateRows(state.rows, columns).size, 0);
});

test('TSV parser handles Excel quoting, multiline cells, CRLF, and final newlines', () => {
  assert.deepEqual(parseTsv('"hello\tworld"\t"a""b"\r\n"line1\nline2"\t3\r\n'), [['hello\tworld', 'a"b'], ['line1\nline2', '3']]);
  assert.deepEqual(parseTsv('a\t\n'), [['a', '']]);
  assert.throws(() => parseTsv('"not closed'), /引号/);
});

test('batch save persists changed fields and versions and can be loaded by a new client', async () => {
  const storage = memoryStorage();
  const api = createDemoApi(storage, columns, 0);
  const baseline = (await api.loadRows()).rows;
  const edited = commitEdits(createEditor(baseline), [{ rowId: baseline[0].id, field: 'quantity', value: 99 }], columns, 'edit');
  const saved = await api.saveChanges(diffRows(edited.rows, baseline, columns));
  assert.equal(saved.rows[0].quantity, 99);
  assert.equal(saved.rows[0].version, 2);
  assert.ok(saved.savedAt);
  assert.equal((await createDemoApi(storage, columns, 0).loadRows()).rows[0].quantity, 99);
});

test('validation failures and version conflicts never partially persist a batch', async () => {
  const storage = memoryStorage();
  const api = createDemoApi(storage, columns, 0);
  await api.saveChanges([{ id: 'MAT-0001', version: 1, changes: { quantity: 77 } }]);
  const snapshot = storage.getItem(STORAGE_KEY);
  await assert.rejects(api.saveChanges([
    { id: 'MAT-0002', version: 1, changes: { quantity: 88 } },
    { id: 'MAT-0001', version: 1, changes: { quantity: 99 } },
  ]), /其他窗口/);
  assert.equal(storage.getItem(STORAGE_KEY), snapshot);
  await assert.rejects(api.saveChanges([
    { id: 'MAT-0002', version: 1, changes: { quantity: 88 } },
    { id: 'MAT-0003', version: 1, changes: { quantity: -1 } },
  ]), /校验失败/);
  assert.equal(storage.getItem(STORAGE_KEY), snapshot);
  await assert.rejects(api.saveChanges([{ id: 'MAT-0001', version: 2, changes: { id: 'bad' } }]), /不允许/);
  assert.equal(storage.getItem(STORAGE_KEY), snapshot);
});
