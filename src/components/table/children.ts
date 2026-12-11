import { diffRows, isEditable, normalizeValue, validateRows, type ChildPatch, type ChildRow, type ColumnSpec, type DataRow, type EditorState } from './model';



function withChildren(state: EditorState, children: ChildRow[], label: string): EditorState {
  return { ...state, children, past: [...state.past, { label, changes: [], childrenBefore: state.children, childrenAfter: children }].slice(-100), future: [] };
}
export function commitChild(state: EditorState, candidate: ChildRow, mode: 'create' | 'update', columns: readonly ColumnSpec[]): EditorState {
  if (!state.rows.some(row => row.id === candidate.parentId)) throw new Error('主记录不存在，子项未应用。');
  const existing = state.children.find(row => row.id === candidate.id);
  if (mode === 'create' ? !!existing : !existing || existing.parentId !== candidate.parentId) throw new Error('子项编号重复、记录不存在或所属主项不匹配。');
  if (!candidate.id.trim() || candidate.id !== candidate.id.trim()) throw new Error('子项编号不能为空或带有首尾空格。');
  const row: ChildRow = { id: candidate.id, parentId: candidate.parentId, version: existing?.version ?? 0 };
  for (const column of columns.filter(isEditable)) row[column.field] = normalizeValue(candidate[column.field] ?? '', column);
  if (validateRows([row], columns).size) throw new Error('子项校验失败，请检查子项必填字段、数值和选项。');
  if (existing && !diffRows([row], [existing], columns).length) return state;
  const children = existing ? state.children.map(item => item.id === row.id ? row : item) : [...state.children, row];
  return withChildren(state, children, mode === 'create' ? '新增子项' : '编辑子项');
}
export function commitChildDelete(state: EditorState, parentId: string, id: string): EditorState {
  if (!state.children.some(row => row.id === id && row.parentId === parentId)) throw new Error('子项不存在或所属主项不匹配。');
  return withChildren(state, state.children.filter(row => row.id !== id), '删除子项');
}
export function diffChildren(children: ChildRow[], baseline: ChildRow[], parents: DataRow[], columns: readonly ColumnSpec[]): ChildPatch[] {
  const byId = new Map([...baseline, ...children].map(row => [row.id, row]));
  const versions = new Map(parents.map(row => [row.id, row.version]));
  return diffRows(children, baseline, columns).map(patch => {
    const parentId = byId.get(patch.id)!.parentId;
    return { ...patch, parentId, parentVersion: versions.get(parentId) ?? 0 };
  });
}
export function validateChildren(children: ChildRow[], parents: DataRow[], columns: readonly ColumnSpec[]): Map<string, string> {
  const errors = validateRows(children, columns), ids = new Set<string>(), parentIds = new Set(parents.map(row => row.id));
  for (const row of children) {
    if (typeof row.id !== 'string' || !row.id.trim() || ids.has(row.id)) errors.set(JSON.stringify([row.id, 'id']), '子项编号为空或重复');
    if (!parentIds.has(row.parentId)) errors.set(JSON.stringify([row.id, 'parentId']), '所属主记录不存在');
    if (!Number.isInteger(row.version) || row.version < 0) errors.set(JSON.stringify([row.id, 'version']), '子项版本号不正确');
    ids.add(row.id);
  }
  return errors;
}
export function nextChildId(parentId: string, children: readonly ChildRow[]): string {
  const prefix = parentId + '-B';
  const indices = children.filter(row => row.id.startsWith(prefix)).map(row => Number(row.id.slice(prefix.length))).filter(Number.isSafeInteger);
  return prefix + String(Math.max(0, ...indices) + 1).padStart(2, '0');
}
