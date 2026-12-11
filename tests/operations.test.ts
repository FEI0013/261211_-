import assert from 'node:assert/strict';
import { test } from 'node:test';
import { actionEnabled, actionVisible, createOperationRunner, type OperationState } from '../src/components/operations/model';
import { validateRows } from '../src/components/table/model';
import { createOperationsApi } from '../src/examples/operations/api';
import { seedUsers, userColumns } from '../src/examples/operations/schema';
test('action rules distinguish single/multiple selection, busy, disabled and permission visibility', () => {
  const none = { selectedIds: [], rowCount: 12 }, one = { selectedIds: ['a'], rowCount: 12 }, two = { selectedIds: ['a', 'b'], rowCount: 12 };
  assert.equal(actionEnabled({ selection: 'single' }, none), false); assert.equal(actionEnabled({ selection: 'single' }, one), true); assert.equal(actionEnabled({ selection: 'single' }, two), false);
  assert.equal(actionEnabled({ selection: 'multiple' }, two), true); assert.equal(actionEnabled({}, one, true), false); assert.equal(actionEnabled({ disabled: true }, one), false);
  assert.equal(actionVisible({ permission: 'edit' }), false); assert.equal(actionVisible({ permission: 'edit' }, new Set(['edit'])), true); assert.equal(actionVisible({ hidden: true }), false);
});
test('operation runner synchronously blocks duplicate requests and releases the lock after success', async () => {
  const states: OperationState[] = [], runner = createOperationRunner(state => states.push(state));
  let resolve!: (value: number) => void, calls = 0;
  const first = runner.run(() => { calls++; return new Promise<number>(done => { resolve = done; }); }, { successMessage: '已保存' });
  await assert.rejects(runner.run(() => { calls++; }), /重复提交/); assert.equal(calls, 1);
  resolve(42); assert.equal(await first, 42); assert.equal(runner.busy, false); assert.equal(states.at(-1)?.message, '已保存');
});
test('failed operations expose the error, preserve caller input and allow retry', async () => {
  const values = { name: '保留输入' }, states: OperationState[] = [], runner = createOperationRunner(state => states.push(state));
  await assert.rejects(runner.run(() => { throw new Error('服务失败'); }), /服务失败/);
  assert.equal(states.at(-1)?.status, 'error'); assert.equal(values.name, '保留输入');
  assert.equal(await runner.run(() => values.name), '保留输入'); assert.equal(states.at(-1)?.status, 'success');
});
test('refresh failure reports a successful write and retrying only refresh never repeats the write', async () => {
  const states: OperationState[] = [], runner = createOperationRunner(state => states.push(state)); let writes = 0, reads = 0;
  const result = await runner.run(() => { writes++; return { version: 2 }; }, { refresh: () => { reads++; throw new Error('读取失败'); } });
  assert.equal(result.version, 2); assert.equal(states.at(-1)?.status, 'warning'); assert.match(states.at(-1)!.message, /已成功.*仅重试刷新/);
  await runner.run(() => { reads++; }); assert.equal(writes, 1); assert.equal(reads, 2);
});
test('abort stops follow-up refresh and frees the operation lock', async () => {
  const states: OperationState[] = [], runner = createOperationRunner(state => states.push(state)); let finish!: () => void, refreshed = false;
  const work = runner.run(() => new Promise<void>(resolve => { finish = resolve; }), { refresh: () => { refreshed = true; } });
  runner.abort(); finish(); await assert.rejects(work, { name: 'AbortError' }); assert.equal(refreshed, false); assert.equal(runner.busy, false); assert.equal(states.at(-1)?.status, 'cancelled');
});
test('operation example fields validate phone/email/balance and accept the seed dataset', () => {
  assert.equal(validateRows(seedUsers(), userColumns).size, 0);
  assert.equal(validateRows([{ ...seedUsers()[0], userPhone: 'bad', userEmail: 'bad', userBalance: -1 }], userColumns).size, 3);
});
test('profile save persists normalized input and protects versions and validation atomically', async () => {
  const store = new Map<string, string>(), api = createOperationsApi({ getItem: key => store.get(key) ?? null, setItem: (key, value) => { store.set(key, value); } });
  const signal = new AbortController().signal, initial = await api.loadProfile('profile-a', signal);
  const saved = await api.saveProfile(initial, { userName: '  新姓名  ', userPhone: '13800138000' }, signal);
  assert.equal(saved.version, 2); assert.equal(saved.userName, '新姓名');
  const persisted = store.get('component-system:operations:forms:v1');
  await assert.rejects(api.saveProfile(initial, { userName: '过期', userPhone: '13800138000' }, signal), /其他窗口/);
  await assert.rejects(api.saveProfile(saved, { userName: '无效', userPhone: 'bad' }, signal), /校验/);
  assert.equal(store.get('component-system:operations:forms:v1'), persisted);
});
