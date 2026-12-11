export type CellValue = string | number;

export interface DataRow {
  id: string;
  version: number;
  [field: string]: CellValue;
}
export interface ChildRow extends DataRow { parentId: string }

export interface ColumnSpec {
  field: string;
  title: string;
  width: number;
  type?: 'text' | 'number';
  editable?: boolean;
  options?: readonly string[];
  value?: (row: DataRow) => CellValue;
  validate?: (value: CellValue, row: DataRow) => string | undefined;
  group?: string;
  aggregate?: 'sum' | 'average';
  headerEmphasis?: boolean;
}
export interface ChildTableConfig {
  columns: readonly ColumnSpec[];
  createRow: (parent: DataRow, nextId: string) => ChildRow;
  previewFields?: readonly string[];
  groupField?: string;
  labelField?: string;
  imageSrc?: (row: DataRow) => string;
  imageTitle?: string;
}

export interface Edit { rowId: string; field: string; value: CellValue }
export interface CellChange { rowId: string; field: string; before: CellValue; after: CellValue }
export interface Transaction { label: string; changes: CellChange[]; addedRows?: DataRow[]; removedRows?: { row: DataRow; index: number }[]; childrenBefore?: ChildRow[]; childrenAfter?: ChildRow[] }
export interface EditorState { rows: DataRow[]; children: ChildRow[]; past: Transaction[]; future: Transaction[] }
export interface RowPatch { id: string; version: number; changes: Record<string, CellValue>; kind?: 'create' | 'delete' }
export interface ChildPatch extends RowPatch { parentId: string; parentVersion: number }
export interface Rect { x: number; y: number; width: number; height: number }
export interface LoadResult { rows: DataRow[]; children?: ChildRow[]; savedAt: string | null }
export interface SaveResult extends LoadResult { savedAt: string }

export const cellKey = (id: string, field: string) => JSON.stringify([id, field]);
export const readValue = (row: DataRow, column: ColumnSpec): CellValue =>
  column.value ? column.value(row) : (row[column.field] ?? '');
export const isEditable = (column: ColumnSpec) =>
  !!column.editable && !column.value && column.field !== 'id' && column.field !== 'version';

export function normalizeValue(value: CellValue, column: ColumnSpec): CellValue {
  if (column.type !== 'number') return String(value);
  if (typeof value === 'number') return value;
  const trimmed = value.trim();
  // Empty and invalid numbers stay visible so users can fix them before saving.
  if (trimmed === '') return '';
  const number = Number(trimmed);
  return Number.isFinite(number) ? number : value;
}

export function createEditor(rows: DataRow[], children: ChildRow[] = []): EditorState {
  return { rows, children, past: [], future: [] };
}

function applyTransaction(rows: DataRow[], changes: CellChange[], direction: 'before' | 'after') {
  const byRow = new Map<string, CellChange[]>();
  for (const change of changes) {
    const group = byRow.get(change.rowId) ?? [];
    group.push(change);
    byRow.set(change.rowId, group);
  }
  return rows.map(row => {
    const changesForRow = byRow.get(row.id);
    if (!changesForRow) return row;
    const next = { ...row };
    for (const change of changesForRow) next[change.field] = change[direction];
    return next;
  });
}

export function commitEdits(
  state: EditorState, edits: readonly Edit[], columns: readonly ColumnSpec[], label: string,
): EditorState {
  const byId = new Map(state.rows.map(row => [row.id, row]));
  const byField = new Map(columns.map(column => [column.field, column]));
  const pending = new Map<string, CellChange>();
  for (const edit of edits) {
    const row = byId.get(edit.rowId);
    const column = byField.get(edit.field);
    if (!row || !column || !isEditable(column)) throw new Error('包含不存在或只读的单元格，整批操作未应用。');
    pending.set(cellKey(row.id, column.field), {
      rowId: row.id, field: column.field, before: row[column.field] ?? '',
      after: normalizeValue(edit.value, column),
    });
  }
  const changes = [...pending.values()].filter(change => !Object.is(change.before, change.after));
  if (changes.length === 0) return state;
  return {
    ...state,
    rows: applyTransaction(state.rows, changes, 'after'),
    past: [...state.past, { label, changes }].slice(-100),
    future: [],
  };
}

export function undo(state: EditorState): EditorState {
  const transaction = state.past.at(-1);
  if (!transaction) return state;
  const addedIds = new Set(transaction.addedRows?.map(row => row.id));
  const restored = applyTransaction(state.rows.filter(row => !addedIds.has(row.id)), transaction.changes, 'before');
  for (const { row, index } of transaction.removedRows ?? []) restored.splice(index, 0, row);
  return { ...state, rows: restored, children: transaction.childrenBefore ?? state.children,
    past: state.past.slice(0, -1), future: [...state.future, transaction] };
}

export function redo(state: EditorState): EditorState {
  const transaction = state.future.at(-1);
  if (!transaction) return state;
  const removedIds = new Set(transaction.removedRows?.map(item => item.row.id));
  return { ...state, rows: [...applyTransaction(state.rows.filter(row => !removedIds.has(row.id)), transaction.changes, 'after'), ...(transaction.addedRows ?? [])], children: transaction.childrenAfter ?? state.children,
    past: [...state.past, transaction], future: state.future.slice(0, -1) };
}

export function diffRows(rows: DataRow[], baseline: DataRow[], columns: readonly ColumnSpec[]): RowPatch[] {
  const baselineById = new Map(baseline.map(row => [row.id, row]));
  const updates: RowPatch[] = rows.flatMap(row => {
    const original = baselineById.get(row.id);
    const changes: Record<string, CellValue> = {};
    for (const column of columns) {
      if (isEditable(column) && (!original || !Object.is(row[column.field], original[column.field]))) {
        changes[column.field] = row[column.field];
      }
    }
    return Object.keys(changes).length ? [{ id: row.id, version: original?.version ?? 0, changes, ...(!original ? { kind: 'create' as const } : {}) }] : [];
  });
  const ids = new Set(rows.map(row => row.id));
  return [...updates, ...baseline.filter(row => !ids.has(row.id)).map(row => ({ id: row.id, version: row.version, changes: {}, kind: 'delete' as const }))];
}

export function commitDelete(state: EditorState, ids: ReadonlySet<string>): EditorState {
  const removedRows = state.rows.flatMap((row, index) => ids.has(row.id) ? [{ row, index }] : []);
  if (!removedRows.length) return state;
  const children = state.children.filter(row => !ids.has(row.parentId));
  return { ...state, rows: state.rows.filter(row => !ids.has(row.id)), children, past: [...state.past, { label: '删除记录', changes: [], removedRows, childrenBefore: state.children, childrenAfter: children }].slice(-100), future: [] };
}

/** Validated import is one transaction, including insertions, without changing existing IDs. */
export function commitImport(state: EditorState, rows: DataRow[], columns: readonly ColumnSpec[]): EditorState {
  if (rows.some(row => !row.id.trim()) || new Set(rows.map(row => row.id)).size !== rows.length) throw new Error('导入编号为空或重复。');
  if (validateRows(rows, columns).size) throw new Error('导入数据未通过校验。');
  const existing = new Set(state.rows.map(row => row.id));
  const edits = rows.filter(row => existing.has(row.id)).flatMap(row => columns.filter(isEditable).map(column => ({ rowId: row.id, field: column.field, value: row[column.field] ?? '' })));
  const updated = commitEdits(state, edits, columns, 'Excel 导入');
  const changes = updated === state ? [] : updated.past.at(-1)!.changes;
  const addedRows = rows.filter(row => !existing.has(row.id)).map(row => ({ ...row, version: 0 }));
  if (!changes.length && !addedRows.length) return state;
  return { ...state, rows: [...updated.rows, ...addedRows], past: [...state.past, { label: 'Excel 导入', changes, addedRows }].slice(-100), future: [] };
}

export function validateRows(rows: DataRow[], columns: readonly ColumnSpec[]): Map<string, string> {
  const errors = new Map<string, string>();
  for (const row of rows) for (const column of columns) {
    if (!isEditable(column)) continue;
    const value = readValue(row, column);
    let error: string | undefined;
    if (column.type === 'number' && (typeof value !== 'number' || !Number.isFinite(value))) {
      error = '请输入有效数字';
    } else if (column.options && !column.options.includes(String(value))) {
      error = `请选择：${column.options.join('、')}`;
    } else error = column.validate?.(value, row);
    if (error) errors.set(cellKey(row.id, column.field), error);
  }
  return errors;
}

export function pasteEdits(
  rows: DataRow[], columns: readonly ColumnSpec[], start: readonly [number, number], matrix: readonly (readonly string[])[],
): Edit[] {
  const [x, y] = start;
  if (!matrix.length) return [];
  if (x < 0 || y < 0 || y + matrix.length > rows.length || matrix.some(line => x + line.length > columns.length)) {
    throw new Error('粘贴范围超出表格边界，整批操作未应用。');
  }
  return matrix.flatMap((line, dy) => line.map((value, dx) => {
    const column = columns[x + dx];
    if (!isEditable(column)) throw new Error(`「${column.title}」是只读列，请从可编辑列开始粘贴。`);
    return { rowId: rows[y + dy].id, field: column.field, value };
  }));
}

export function fillEdits(rows: DataRow[], columns: readonly ColumnSpec[], source: Rect, destination: Rect): Edit[] {
  const edits: Edit[] = [];
  const mod = (n: number, m: number) => ((n % m) + m) % m;
  if (source.width <= 0 || source.height <= 0) return edits;
  for (let y = destination.y; y < destination.y + destination.height; y++) {
    for (let x = destination.x; x < destination.x + destination.width; x++) {
      const column = columns[x];
      if (!rows[y] || !column || !isEditable(column)) continue;
      const sourceRow = rows[source.y + mod(y - source.y, source.height)];
      const sourceColumn = columns[source.x + mod(x - source.x, source.width)];
      if (!sourceRow || !sourceColumn) continue;
      edits.push({ rowId: rows[y].id, field: column.field, value: readValue(sourceRow, sourceColumn) });
    }
  }
  return edits;
}

/** TSV with Excel-compatible quoted tabs, newlines and doubled quotes. */
export function parseTsv(text: string): string[][] {
  if (text === '') return [];
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rows: string[][] = [];
  let row: string[] = [], field = '', quoted = false;
  for (let index = 0; index < normalized.length; index++) {
    const char = normalized[index];
    if (char === '"') {
      if (quoted && normalized[index + 1] === '"') { field += '"'; index++; }
      else if (quoted || field === '') quoted = !quoted;
      else field += char;
    } else if (!quoted && (char === '\t' || char === '\n')) {
      row.push(field); field = '';
      if (char === '\n') { rows.push(row); row = []; }
    } else field += char;
  }
  if (quoted) throw new Error('粘贴文本中有未闭合的引号。');
  if (row.length || field !== '' || !normalized.endsWith('\n')) { row.push(field); rows.push(row); }
  return rows;
}
