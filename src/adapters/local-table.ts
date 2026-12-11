import { isEditable, validateRows, type ChildPatch, type ChildRow, type ColumnSpec, type DataRow, type LoadResult, type RowPatch, type SaveResult } from '../components/table/model';
import { validateChildren } from '../components/table/children';


export interface StorageLike { getItem(key: string): string | null; setItem(key: string, value: string): void }
interface Document { schema: 1; rows: DataRow[]; children: ChildRow[]; savedAt: string | null }
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export interface LocalTableOptions { storage: StorageLike; storageKey: string; columns: readonly ColumnSpec[]; childColumns?: readonly ColumnSpec[]; initialRows?: () => DataRow[]; initialChildren?: (rows: DataRow[]) => ChildRow[]; latency?: number }
export function createLocalTableAdapter({ storage, storageKey: STORAGE_KEY, columns, childColumns = [], initialRows = () => [], initialChildren = () => [], latency = 550 }: LocalTableOptions) {
  const read = (): Document => {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) { const rows = initialRows(); return { schema: 1, rows, children: initialChildren(rows), savedAt: null }; }
    const document = JSON.parse(raw) as Document;
    if (document.schema !== 1 || !Array.isArray(document.rows) ||
      document.rows.some(row => !row || typeof row.id !== 'string' || !Number.isInteger(row.version)) ||
      new Set(document.rows.map(row => row.id)).size !== document.rows.length ||
      validateRows(document.rows, columns).size > 0) {
      throw new Error('本地保存的数据格式不正确，请检查浏览器存储。');
    }
    const children = document.children === undefined ? initialChildren(document.rows) : document.children;
    if (!Array.isArray(children) || children.some(row => !row || typeof row.id !== 'string' || typeof row.parentId !== 'string') || validateChildren(children, document.rows, childColumns).size) throw new Error('本地保存的子项数据格式不正确，请检查浏览器存储。');
    return { ...document, children };
  };

  return {
    async loadRows(): Promise<LoadResult> { return read(); },
    async saveChanges(patches: RowPatch[], childPatches: ChildPatch[] = []): Promise<SaveResult> {
      await wait(latency);
      const persist = (): SaveResult => {
        const current = read();
        if (new Set(patches.map(patch => patch.id)).size !== patches.length) throw new Error('提交中包含重复记录。');
        const pending = new Map(patches.map(patch => [patch.id, patch]));
        if (new Set(childPatches.map(patch => patch.id)).size !== childPatches.length) throw new Error('提交中包含重复子项。');
        const checkFields = (patch: RowPatch, specs: readonly ColumnSpec[]) => {
          if (patch.kind !== undefined && patch.kind !== 'create' && patch.kind !== 'delete') throw new Error('未知的提交操作。');
          if (typeof patch.id !== 'string' || !patch.id.trim() || patch.id !== patch.id.trim()) throw new Error('记录编号不能为空或带有首尾空格。');
          if (patch.kind === 'delete' && Object.keys(patch.changes).length) throw new Error('删除操作不能同时修改字段。');
          for (const field of Object.keys(patch.changes)) {
            const column = specs.find(column => column.field === field);
            if (!column || !isEditable(column)) throw new Error(`字段 ${field} 不允许修改。`);
            const value = patch.changes[field];
            if (typeof value !== 'string' && typeof value !== 'number') throw new Error('提交的值类型不正确。');
          }
        };
        for (const patch of patches) {
          checkFields(patch, columns);
          const row = current.rows.find(row => row.id === patch.id);
          if (patch.kind === 'create' ? !!row || patch.version !== 0 : !row || row.version !== patch.version) {
            throw new Error(`记录 ${patch.id} 已在其他窗口更新。本次整批保存已取消，编辑仍保留；请先复制修改内容，再重新加载。`);
          }
        }
        for (const patch of childPatches) {
          checkFields(patch, childColumns);
          const row = current.children.find(row => row.id === patch.id);
          if (patch.kind === 'create' ? !!row || patch.version !== 0 : !row || row.version !== patch.version || row.parentId !== patch.parentId) {
            throw new Error(`子项 ${patch.id} 已在其他窗口更新。本次主子表保存已取消，草稿仍保留。`);
          }
          const parent = current.rows.find(row => row.id === patch.parentId), parentPatch = pending.get(patch.parentId);
          if (parent ? parent.version !== patch.parentVersion : !parentPatch || parentPatch.kind !== 'create' || patch.parentVersion !== 0) throw new Error(`主记录 ${patch.parentId} 已在其他窗口更新。本次主子表保存已取消，草稿仍保留。`);
          if (parentPatch?.kind === 'delete' && patch.kind !== 'delete') throw new Error('不能向已删除的主记录新增或修改子项。');
        }
        const touchedParents = new Set(childPatches.map(patch => patch.parentId));
        const next = current.rows.filter(row => pending.get(row.id)?.kind !== 'delete').map(row => {
          const patch = pending.get(row.id);
          return patch || touchedParents.has(row.id) ? { ...row, ...patch?.changes, version: row.version + 1 } : row;
        });
        next.push(...patches.filter(patch => patch.kind === 'create').map(patch => ({ ...patch.changes, id: patch.id, version: 1 })));
        if (validateRows(next, columns).size) throw new Error('数据校验失败，本次整批保存已取消。');
        const childPending = new Map(childPatches.map(patch => [patch.id, patch]));
        const parentIds = new Set(next.map(row => row.id));
        const children = current.children.filter(row => parentIds.has(row.parentId) && childPending.get(row.id)?.kind !== 'delete').map(row => {
          const patch = childPending.get(row.id);
          return patch ? { ...row, ...patch.changes, version: row.version + 1 } : row;
        });
        children.push(...childPatches.filter(patch => patch.kind === 'create').map(patch => ({ ...patch.changes, id: patch.id, parentId: patch.parentId, version: 1 })));
        if (validateChildren(children, next, childColumns).size) throw new Error('子项校验失败，本次主子表保存已取消。');
        const savedAt = new Date().toISOString();
        // Only persist once every record has passed validation (all-or-nothing).
        storage.setItem(STORAGE_KEY, JSON.stringify({ schema: 1, rows: next, children, savedAt }));
        return { rows: next, children, savedAt };
      };
      // Web Locks serializes mock saves across same-origin browser tabs where available.
      if (typeof window !== 'undefined' && window.navigator?.locks) return window.navigator.locks.request(STORAGE_KEY, persist);
      return persist();
    },
  };
}
