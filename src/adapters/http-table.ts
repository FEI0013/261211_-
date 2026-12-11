import type { ChildPatch, ChildRow, DataRow, LoadResult, RowPatch, SaveResult } from '../components/table/model';
export interface HttpTableOptions { url: string; fetcher?: typeof fetch; headers?: HeadersInit; credentials?: RequestCredentials }
function decode(value: unknown, saved = false): LoadResult {
  if (!value || typeof value !== 'object') throw new Error('接口没有返回标准数据对象');
  const result = value as LoadResult;
  if (!Array.isArray(result.rows) || result.rows.some(row => !row || typeof row.id !== 'string' || !Number.isInteger(row.version)) || new Set(result.rows.map(row => row.id)).size !== result.rows.length) throw new Error('接口 rows 缺失、编号重复或版本号不正确');
  if (result.children !== undefined && (!Array.isArray(result.children) || result.children.some(row => !row || typeof row.id !== 'string' || typeof row.parentId !== 'string' || !Number.isInteger(row.version)))) throw new Error('接口 children 格式不正确');
  if (result.savedAt !== null && typeof result.savedAt !== 'string' || saved && !result.savedAt) throw new Error('接口 savedAt 格式不正确');
  return result;
}
export function createHttpTableAdapter({ url, fetcher = fetch, headers, credentials = 'same-origin' }: HttpTableOptions) {
  const request = async (input: string, init: RequestInit, saved = false) => {
    const response = await fetcher(input, { credentials, ...init, headers: { ...Object.fromEntries(new Headers(headers)), ...Object.fromEntries(new Headers(init.headers)) } });
    if (!response.ok) { let message = `请求失败（${response.status}）`; try { const body = await response.json(); if (typeof body.message === 'string') message += '：' + body.message; } catch { /* HTTP status remains the reliable error. */ } throw new Error(message); }
    return decode(await response.json(), saved);
  };
  return {
    loadRows: (query?: Record<string, string | number | boolean>, signal?: AbortSignal) => { const params = new URLSearchParams(Object.entries(query ?? {}).map(([key, value]) => [key, String(value)])); return request(url + (params.size ? (url.includes('?') ? '&' : '?') + params : ''), { signal }); },
    saveChanges: async (rows: RowPatch[], children: ChildPatch[] = []): Promise<SaveResult> => await request(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rows, children }) }, true) as SaveResult,
  };
}
