import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changeFormValue, initialFormValues, validateForm } from '../src/components/form/model';
import { formatMask } from '../src/components/form/MaskedInput';
import { formData } from '../src/components/form/data';
import { createHttpTableAdapter } from '../src/adapters/http-table';
import type { FormField } from '../src/components/form/types';

test('form defaults, zero and boolean required values have distinct validation', () => {
  const fields: FormField[] = [{ name: 'amount', label: '金额', kind: 'number', min: 0, required: true }, { name: 'accept', label: '确认', kind: 'checkbox', required: true }, { name: 'files', label: '文件', kind: 'file' }];
  assert.deepEqual(initialFormValues(fields), { amount: '', accept: false, files: [] });
  assert.deepEqual(validateForm(fields, { amount: 0, accept: true, files: [] }), {});
  assert.deepEqual(Object.keys(validateForm(fields, { amount: -1, accept: false })), ['amount', 'accept']);
});
test('hidden, disabled and readonly fields do not block submit; visible equality, email and selection rules do', () => {
  const fields: FormField[] = [{ name: 'hidden', label: '', required: true, visible: false }, { name: 'disabled', label: '', required: true, disabled: () => true }, { name: 'code', label: '', required: true, readonly: true }, { name: 'email', label: '', kind: 'email' }, { name: 'repeat', label: '', rules: [{ equalsField: 'password' }] }, { name: 'choice', label: '', kind: 'select', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B', disabled: true }] }];
  assert.deepEqual(Object.keys(validateForm(fields, { email: 'bad', password: '123', repeat: '456', choice: 'b' })), ['email', 'repeat', 'choice']);
  assert.deepEqual(validateForm(fields, { email: 'hi@example.com', password: '123', repeat: '123', choice: 'a' }), {});
});
test('rich text blank, cascader path and multi-selection are validated', () => {
  const fields: FormField[] = [{ name: 'body', label: '', kind: 'richtext', required: true }, { name: 'path', label: '', kind: 'cascader', options: [{ value: 'a', label: '', children: [{ value: 'b', label: '' }] }] }, { name: 'people', label: '', kind: 'transfer', options: [{ value: 'x', label: '' }] }];
  assert.deepEqual(Object.keys(validateForm(fields, { body: '<p>&nbsp;</p>', path: ['a', 'wrong'], people: ['missing'] })), ['body', 'path', 'people']);
  assert.deepEqual(validateForm(fields, { body: '<p>正文</p>', path: ['a', 'b'], people: ['x'] }), {});
});
test('dependency resets are transitive and cyclic schemas terminate without resetting the edited parent', () => {
  const fields: FormField[] = [{ name: 'city', label: '', dependsOn: ['province'] }, { name: 'street', label: '', dependsOn: ['city'] }, { name: 'province', label: '', dependsOn: ['street'] }, { name: 'memo', label: '' }];
  assert.deepEqual(changeFormValue(fields, { province: 'old', city: 'old', street: 'old', memo: 'retain' }, 'province', 'new'), { province: 'new', city: '', street: '', memo: 'retain' });
});
test('mask formatting and multipart data retain file objects and repeated keys', () => {
  assert.equal(formatMask('01012345678', '999-99999999'), '010-12345678');
  assert.equal(formatMask('ABC2026xy99', 'aaa-9999-****'), 'ABC-2026-xy99');
  const file = new File(['hello'], 'sample.txt', { type: 'text/plain' });
  const data = formData({ name: 'demo', amount: 0, enabled: false, tags: ['a', 'b'], files: [file] });
  assert.deepEqual(data.getAll('tags'), ['a', 'b']);
  assert.equal(data.get('amount'), '0'); assert.equal(data.get('enabled'), 'false');
  assert.equal((data.get('files') as File).name, 'sample.txt');
});
test('HTTP adapter encodes query, forwards AbortSignal and posts main/child patches in one request', async () => {
  const calls: { url: string; init?: RequestInit }[] = [];
  const fetcher: typeof fetch = async (url, init) => { calls.push({ url: String(url), init }); return Response.json({ rows: [{ id: 'a', version: 2 }], children: [], savedAt: '2026-11-27T00:00:00Z' }); };
  const api = createHttpTableAdapter({ url: '/api/rows?tenant=demo', headers: { 'X-Module': 'test' }, fetcher });
  const abort = new AbortController(); await api.loadRows({ name: '中文 空格', page: 2 }, abort.signal);
  assert.equal(new URL(calls[0].url, 'http://demo').searchParams.get('name'), '中文 空格');
  assert.equal(calls[0].init?.signal, abort.signal);
  await api.saveChanges([{ id: 'a', version: 1, changes: { name: 'new' } }], [{ id: 'child', parentId: 'a', parentVersion: 1, version: 0, kind: 'create', changes: { name: 'child' } }]);
  assert.equal(calls.length, 2); assert.equal(calls[1].init?.method, 'POST');
  assert.equal(JSON.parse(String(calls[1].init?.body)).children[0].parentId, 'a');
  assert.equal(new Headers(calls[1].init?.headers).get('X-Module'), 'test');
});
test('HTTP adapter surfaces HTTP/version conflicts and rejects malformed server data', async () => {
  const fail = createHttpTableAdapter({ url: '/api/rows', fetcher: async () => Response.json({ message: '版本冲突' }, { status: 409 }) });
  await assert.rejects(fail.saveChanges([]), /409.*版本冲突/);
  for (const result of [{ rows: [{ id: 'a', version: 1 }, { id: 'a', version: 1 }], savedAt: null }, { rows: [{ id: 'a', version: '1' }], savedAt: null }, { rows: [], children: {}, savedAt: null }]) {
    const api = createHttpTableAdapter({ url: '/', fetcher: async () => Response.json(result) });
    await assert.rejects(api.loadRows(), /接口/);
  }
});
