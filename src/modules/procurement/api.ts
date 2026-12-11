import { createLocalTableAdapter, type StorageLike, type ColumnSpec } from '../../adapters';
import { childColumns, seedChildren, seedRows } from './schema';
export type { StorageLike };
export const STORAGE_KEY = 'table-lab-demo:v1';
export function createDemoApi(storage: StorageLike, columns: readonly ColumnSpec[], latency = 550) {
  return createLocalTableAdapter({ storage, storageKey: STORAGE_KEY, columns, childColumns, initialRows: seedRows, initialChildren: seedChildren, latency });
}
