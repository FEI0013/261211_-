import { readValue, type ColumnSpec, type DataRow } from './model';

export interface SortSpec { field: string; direction: 'asc' | 'desc' }
export interface FilterSpec { field: string; operator: 'contains' | 'eq' | 'gte' | 'lte'; value: string }
export interface ColumnFilter { condition?: FilterSpec; values?: string[] }
export type ColumnFilters = Record<string, ColumnFilter>;
export const valueKey = (value: string | number) => JSON.stringify(value);
export const hasColumnFilter = (filter?: ColumnFilter) => !!filter && (!!filter.condition?.value.trim() || filter.values !== undefined);
export const emptyFilter = (): FilterSpec => ({ field: 'name', operator: 'contains', value: '' });
const collator = new Intl.Collator('zh-CN', { numeric: true, sensitivity: 'base' });

function matchesCondition(row: DataRow, column: ColumnSpec, filter?: FilterSpec) {
  const expectedText = filter?.value.trim();
  if (!filter || !expectedText) return true;
  const value = readValue(row, column);
  if (filter.operator === 'contains') return String(value).toLocaleLowerCase().includes(expectedText.toLocaleLowerCase());
  if (column.type === 'number') {
    const expected = Number(expectedText);
    if (typeof value !== 'number' || !Number.isFinite(value) || !Number.isFinite(expected)) return false;
    if (filter.operator === 'gte') return value >= expected;
    if (filter.operator === 'lte') return value <= expected;
    return value === expected;
  }
  return String(value).toLocaleLowerCase() === expectedText.toLocaleLowerCase();
}

export function projectRows(rows: DataRow[], columns: readonly ColumnSpec[], query: string, filter: FilterSpec, sort: SortSpec | null, columnFilters: ColumnFilters = {}, searchText?: (row: DataRow) => string): DataRow[] {
  const keyword = query.trim().toLocaleLowerCase();
  const filterColumn = columns.find(column => column.field === filter.field);
  const columnConditions = columns.flatMap(column => hasColumnFilter(columnFilters[column.field]) ? [{ column, filter: columnFilters[column.field], values: columnFilters[column.field].values === undefined ? undefined : new Set(columnFilters[column.field].values) }] : []);
  const result = rows.filter(row => {
    if (keyword && !columns.some(column => String(readValue(row, column)).toLocaleLowerCase().includes(keyword)) && !searchText?.(row).toLocaleLowerCase().includes(keyword)) return false;
    if (filterColumn && !matchesCondition(row, filterColumn, filter)) return false;
    return columnConditions.every(({ column, filter, values }) =>
      matchesCondition(row, column, filter.condition) && (!values || values.has(valueKey(readValue(row, column)))));
  });
  const sortColumn = columns.find(column => column.field === sort?.field);
  if (sort && sortColumn) result.sort((left, right) => {
    const a = readValue(left, sortColumn), b = readValue(right, sortColumn);
    if (sortColumn.type === 'number') {
      const validA = typeof a === 'number' && Number.isFinite(a), validB = typeof b === 'number' && Number.isFinite(b);
      if (validA !== validB) return validA ? -1 : 1; // Invalid values stay last in either direction.
      if (!validA || !validB) return 0;
      return (a - b) * (sort.direction === 'asc' ? 1 : -1);
    }
    return collator.compare(String(a), String(b)) * (sort.direction === 'asc' ? 1 : -1);
  });
  return result;
}

export function columnValueOptions(rows: DataRow[], column: ColumnSpec, selectedValues: readonly string[] = []) {
  const values = new Map<string, string | number>();
  for (const row of rows) { const value = readValue(row, column); values.set(valueKey(value), value); }
  // Previously selected values remain removable, even if other filters exclude them.
  for (const key of selectedValues) if (!values.has(key)) {
    try { const value: unknown = JSON.parse(key); if (typeof value === 'string' || typeof value === 'number') values.set(key, value); } catch { /* Ignore malformed values. */ }
  }
  return [...values].sort(([, a], [, b]) => column.type === 'number' && typeof a === 'number' && typeof b === 'number'
    ? a - b : collator.compare(String(a), String(b))).map(([key, value]) => ({ key, label: value === '' ? '(空白)' : String(value) }));
}

/** Update only this page's membership; keep selected record IDs on other pages. */
export function updatePageSelection(previous: ReadonlySet<string>, pageRows: DataRow[], selectedIndices: Iterable<number>): Set<string> {
  const next = new Set(previous);
  for (const row of pageRows) next.delete(row.id);
  for (const index of selectedIndices) if (pageRows[index]) next.add(pageRows[index].id);
  return next;
}

export function paginateRows(rows: DataRow[], requestedPage: number, pageSize: number) {
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.max(1, Math.min(requestedPage, pageCount));
  const offset = (page - 1) * pageSize;
  return { rows: rows.slice(offset, offset + pageSize), page, pageCount, offset };
}
