import test from 'node:test';
import assert from 'node:assert/strict';
import { childColumns, columns, seedChildren, seedRows } from '../src/modules/procurement/schema';
import { createDemoApi, STORAGE_KEY } from '../src/modules/procurement/api';
import { commitDelete, commitEdits, commitImport, createEditor, diffRows, redo, undo, type ChildRow } from '../src/components/table/model';
import { commitChild, commitChildDelete, diffChildren, nextChildId, validateChildren } from '../src/components/table/children';

const storage = () => { const data = new Map<string, string>(); return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); } }; };
const initial = () => { const rows = seedRows(); return createEditor(rows, seedChildren(rows)); };
const newChild = (parentId = 'MAT-0001', id = parentId + '-B03'): ChildRow => ({ id, parentId, version: 0, warehouse: '新增仓库', quantity: 3, price: 20, status: '待采购' });

test('parent and child edits share one ordered undo/redo history without losing either dataset', () => {
  const base = initial();
  const edited = commitEdits(base, [{ rowId: 'MAT-0001', field: 'name', value: '主表修改' }], columns, '主表');
  const added = commitChild(edited, newChild(), 'create', childColumns);
  const updated = commitChild(added, { ...added.children[0], quantity: 7 }, 'update', childColumns);
  const deleted = commitChildDelete(updated, 'MAT-0001', 'MAT-0001-B02');
  assert.equal(deleted.past.length, 4); assert.equal(diffChildren(deleted.children, base.children, base.rows, childColumns).length, 3);
  assert.deepEqual(undo(deleted).children, updated.children);
  assert.deepEqual(undo(undo(deleted)).children, added.children);
  const onlyMain = undo(undo(undo(deleted)));
  assert.deepEqual(onlyMain.children, base.children); assert.equal(onlyMain.rows[0].name, '主表修改');
  assert.deepEqual(undo(onlyMain).rows, base.rows);
  assert.deepEqual(redo(redo(redo(redo(undo(onlyMain))))).children, deleted.children);
  assert.deepEqual(commitEdits(deleted, [{ rowId: 'MAT-0002', field: 'quantity', value: 3 }], columns, 'main').children, deleted.children);
  const imported = commitImport(deleted, [{ ...deleted.rows[2], name: '导入更新' }], columns);
  assert.deepEqual(imported.children, deleted.children);
  assert.deepEqual(undo(imported).children, deleted.children);
});

test('child validation, identity and parent linkage are checked before creating a transaction', () => {
  const base = initial();
  assert.throws(() => commitChild(base, newChild('missing'), 'create', childColumns), /主记录不存在/);
  assert.throws(() => commitChild(base, { ...base.children[0] }, 'create', childColumns), /编号重复/);
  assert.throws(() => commitChild(base, { ...base.children[0], parentId: 'MAT-0002' }, 'update', childColumns), /不匹配/);
  const invalidFields: Record<string, string | number>[] = [{ warehouse: '' }, { quantity: -1 }, { quantity: 1.5 }, { price: 'abc' }, { status: 'bad' }];
  for (const fields of invalidFields) assert.throws(() => commitChild(base, { ...newChild(), ...fields }, 'create', childColumns), /校验失败/);
  assert.equal(commitChild(base, base.children[0], 'update', childColumns), base);
  const next = commitChild(base, { ...newChild(), quantity: '4', price: '19.5' }, 'create', childColumns);
  assert.equal(next.children.at(-1)!.quantity, 4); assert.equal(next.children.at(-1)!.price, 19.5);
  assert.equal(validateChildren(next.children, next.rows, childColumns).size, 0);
  assert.equal(nextChildId('MAT-0001', next.children), 'MAT-0001-B04');
  assert.equal(base.past.length, 0); assert.equal(base.children.length, 48);
  assert.equal(childColumns.find(column => column.field === 'subtotal')!.value!(next.children.at(-1)!), 78);
});

test('parent deletion cascades in one undoable transaction; unsaved child creation then deletion cancels out', () => {
  const base = initial(), child = commitChild(base, newChild(), 'create', childColumns);
  const deleted = commitDelete(child, new Set(['MAT-0001', 'MAT-0003']));
  assert.equal(deleted.children.filter(row => ['MAT-0001', 'MAT-0003'].includes(row.parentId)).length, 0);
  assert.deepEqual(undo(deleted).children, child.children); assert.deepEqual(undo(deleted).rows, child.rows);
  assert.deepEqual(redo(undo(deleted)).children, deleted.children);
  assert.deepEqual(diffChildren(commitChildDelete(child, 'MAT-0001', newChild().id).children, base.children, base.rows, childColumns), []);
});

test('one save atomically persists mixed parent and child changes and increments parent version only once', async () => {
  const store = storage(), api = createDemoApi(store, columns, 0), base = initial();
  let edited = commitEdits(base, [{ rowId: 'MAT-0001', field: 'name', value: '联合保存' }], columns, 'main');
  edited = commitChild(edited, newChild(), 'create', childColumns);
  edited = commitChild(edited, { ...edited.children[0], quantity: 7 }, 'update', childColumns);
  edited = commitChildDelete(edited, 'MAT-0001', 'MAT-0001-B02');
  const saved = await api.saveChanges(diffRows(edited.rows, base.rows, columns), diffChildren(edited.children, base.children, base.rows, childColumns));
  assert.equal(saved.rows[0].name, '联合保存'); assert.equal(saved.rows[0].version, 2);
  assert.equal(saved.rows[1].version, 1);
  assert.equal(saved.children!.find(row => row.id === 'MAT-0001-B01')!.version, 2);
  assert.equal(saved.children!.find(row => row.id === newChild().id)!.version, 1);
  assert.equal(saved.children!.find(row => row.id === 'MAT-0001-B02'), undefined);
  assert.deepEqual((await createDemoApi(store, columns, 0).loadRows()).children, saved.children);
});

test('invalid children and forbidden fields roll back valid parent changes without partially persisting', async () => {
  const store = storage(), api = createDemoApi(store, columns, 0);
  const valid = { id: newChild().id, parentId: 'MAT-0001', parentVersion: 1, version: 0, kind: 'create' as const, changes: { warehouse: '仓库', quantity: 2, price: 5, status: '待采购' } };
  const main = [{ id: 'MAT-0002', version: 1, changes: { quantity: 9 } }];
  await assert.rejects(api.saveChanges(main, [{ ...valid, changes: { ...valid.changes, quantity: -1 } }]), /子项校验失败/);
  assert.equal(store.getItem(STORAGE_KEY), null);
  await assert.rejects(api.saveChanges(main, [{ ...valid, changes: { ...valid.changes, parentId: 'MAT-0002' } }]), /不允许修改/);
  assert.equal(store.getItem(STORAGE_KEY), null);
  await assert.rejects(api.saveChanges(main, [{ ...valid, parentId: 'missing' }]), /主记录/);
  assert.equal(store.getItem(STORAGE_KEY), null);
  await assert.rejects(api.saveChanges([{ id: 'MAT-0001', version: 1, kind: 'delete', changes: {} }], [valid]), /已删除/);
  assert.equal(store.getItem(STORAGE_KEY), null);
});

test('child-only saves protect parent and child concurrency, including stale parent deletes', async () => {
  const store = storage(), api = createDemoApi(store, columns, 0), base = initial();
  const edited = commitChild(base, { ...base.children[0], quantity: 8 }, 'update', childColumns);
  const patches = diffChildren(edited.children, base.children, base.rows, childColumns);
  const saved = await api.saveChanges([], patches), snapshot = store.getItem(STORAGE_KEY);
  assert.equal(saved.rows[0].version, 2);
  await assert.rejects(api.saveChanges([{ id: 'MAT-0002', version: 1, changes: { name: '不能部分保存' } }], patches), /子项.*其他窗口/);
  assert.equal(store.getItem(STORAGE_KEY), snapshot);
  await assert.rejects(api.saveChanges([{ id: 'MAT-0001', version: 1, kind: 'delete', changes: {} }]), /其他窗口/);
  assert.equal(store.getItem(STORAGE_KEY), snapshot);
  const otherChild = { ...base.children[1], quantity: 9 };
  await assert.rejects(api.saveChanges([], diffChildren([otherChild, ...base.children.filter(row => row.id !== otherChild.id)], base.children, base.rows, childColumns)), /主记录.*其他窗口/);
  assert.equal(store.getItem(STORAGE_KEY), snapshot);
});

test('legacy data migrates in memory, preserves parent edits and never regenerates deleted children', async () => {
  const store = storage(), rows = seedRows(); rows[0].name = '已有数据';
  store.setItem(STORAGE_KEY, JSON.stringify({ schema: 1, rows, savedAt: '2026-11-26T12:00:00Z' }));
  const original = store.getItem(STORAGE_KEY), api = createDemoApi(store, columns, 0), loaded = await api.loadRows();
  assert.equal(loaded.rows[0].name, '已有数据'); assert.equal(loaded.children!.length, 48);
  assert.equal(store.getItem(STORAGE_KEY), original);
  const saved = await api.saveChanges([], diffChildren([], loaded.children!, loaded.rows, childColumns));
  assert.deepEqual(saved.children, []); assert.deepEqual((await api.loadRows()).children, []);
});

test('new parent and children can be submitted together; persisted parent deletion removes all children', async () => {
  const store = storage(), api = createDemoApi(store, columns, 0), base = initial();
  const added = commitImport(base, [{ ...base.rows[0], id: 'NEW', version: 0 }], columns);
  const withChild = commitChild(added, newChild('NEW', 'NEW-B01'), 'create', childColumns);
  const saved = await api.saveChanges(diffRows(withChild.rows, base.rows, columns), diffChildren(withChild.children, base.children, base.rows, childColumns));
  assert.equal(saved.rows.at(-1)!.version, 1); assert.equal(saved.children!.at(-1)!.parentId, 'NEW');
  const deleted = await api.saveChanges([{ id: 'NEW', version: 1, kind: 'delete', changes: {} }]);
  assert.equal(deleted.children!.some(row => row.parentId === 'NEW'), false);
});
