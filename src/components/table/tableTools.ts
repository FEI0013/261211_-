import { readValue, type ColumnSpec, type DataRow } from './model';
import { emptyFilter, type ColumnFilters, type FilterSpec, type SortSpec } from './view';

export interface TableState {
  query: string; filter: FilterSpec; columnFilters: ColumnFilters; sort: SortSpec | null;
  page: number; pageSize: number; hiddenFields: string[]; widths: Record<string, number>;
  order: string[]; rowOrder: string[]; selectedIds: string[]; grouped: boolean; freeze: number;
  density: number; summary: boolean; exportFields: string[]; display: 'grid'|'cards'|'images';
}
export const defaultTableState = (columns: readonly ColumnSpec[]): TableState => ({
  query: '', filter: emptyFilter(), columnFilters: {}, sort: null, page: 1, pageSize: 10,
  hiddenFields: [], widths: {}, order: columns.map(column => column.field), rowOrder: [], selectedIds: [],
  grouped: false, freeze: 1, density: 40, summary: true, display: 'grid', exportFields: columns.map(column => column.field),
});
const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
export function readTableState(storage: Pick<Storage, 'getItem'>, key: string, columns: readonly ColumnSpec[]): TableState {
  const defaults = defaultTableState(columns);
  try {
    const saved: unknown = JSON.parse(storage.getItem(key) ?? 'null');
    if (!isObject(saved) || saved.schema !== 1 || !isObject(saved.view)) return defaults;
    const view = saved.view, fields = new Set(defaults.order);
    const strings = (value: unknown, allowed?: Set<string>) => Array.isArray(value) ? [...new Set(value.filter((item): item is string => typeof item === 'string' && (!allowed || allowed.has(item))))] : [];
    const condition = (value: unknown): value is FilterSpec => isObject(value) && typeof value.field === 'string' && fields.has(value.field) && ['contains', 'eq', 'gte', 'lte'].includes(String(value.operator)) && typeof value.value === 'string';
    const filters: ColumnFilters = {};
    if (isObject(view.columnFilters)) for (const [field, filter] of Object.entries(view.columnFilters)) {
      if (!fields.has(field) || !isObject(filter)) continue;
      filters[field] = { ...(condition(filter.condition) ? { condition: { ...filter.condition, field } } : {}), ...(Array.isArray(filter.values) ? { values: strings(filter.values) } : {}) };
    }
    const order = strings(view.order, fields);
    const hidden = strings(view.hiddenFields, fields);
    const widths: Record<string, number> = {};
    if (isObject(view.widths)) for (const [field, width] of Object.entries(view.widths)) if (fields.has(field) && typeof width === 'number' && Number.isFinite(width)) widths[field] = Math.max(70, Math.min(600, width));
    return { ...defaults, display:view.display==='cards'||view.display==='images'?view.display:'grid', query: typeof view.query === 'string' ? view.query : '', filter: condition(view.filter) ? view.filter : defaults.filter,
      columnFilters: filters, sort: isObject(view.sort) && fields.has(String(view.sort.field)) && ['asc', 'desc'].includes(String(view.sort.direction)) ? view.sort as unknown as SortSpec : null,
      page: Number.isInteger(view.page) && Number(view.page) > 0 ? Number(view.page) : 1,
      pageSize: [5, 10, 20, 50, 100].includes(Number(view.pageSize)) ? Number(view.pageSize) : 10,
      hiddenFields: hidden.length < columns.length ? hidden : [], widths, order: [...order, ...defaults.order.filter(field => !order.includes(field))],
      rowOrder: strings(view.rowOrder), selectedIds: strings(view.selectedIds), grouped: view.grouped === true,
      freeze: Number.isInteger(view.freeze) ? Math.max(0, Math.min(Number(view.freeze), columns.length)) : 1,
      density: [32, 40, 48].includes(Number(view.density)) ? Number(view.density) : 40,
      summary: view.summary !== false, exportFields: Array.isArray(view.exportFields) ? strings(view.exportFields, fields) : defaults.exportFields,
    };
  } catch { return defaults; }
}

export function orderRows(rows: DataRow[], ids: readonly string[]) {
  const positions = new Map(ids.map((id, index) => [id, index]));
  return [...rows].sort((a, b) => (positions.get(a.id) ?? Infinity) - (positions.get(b.id) ?? Infinity));
}
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items];
  if (from < 0 || to < 0 || from >= items.length || to >= items.length || from === to) return next;
  const [item] = next.splice(from, 1); next.splice(to, 0, item); return next;
}
export function summarize(rows: DataRow[], columns: readonly ColumnSpec[]) {
  return columns.filter(column => column.aggregate).map(column => {
    const values = rows.map(row => readValue(row, column)).filter((value): value is number => typeof value === 'number' && Number.isFinite(value));
    const sum = values.reduce((total, value) => total + value, 0);
    return { field: column.field, title: column.title, value: column.aggregate === 'average' ? values.length ? sum / values.length : 0 : sum, invalid: values.length !== rows.length };
  });
}
