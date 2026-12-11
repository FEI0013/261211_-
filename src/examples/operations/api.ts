import { createLocalTableAdapter, type StorageLike } from '../../adapters';
import type { DataRow, FormValues } from '../../components';
import { profileColumns, seedUsers, userColumns } from './schema';
export function createOperationsApi(storage: StorageLike) {
  const users = createLocalTableAdapter({ storage, storageKey: 'component-system:operations:users:v1', columns: userColumns, initialRows: seedUsers, latency: 250 });
  const profiles = createLocalTableAdapter({ storage, storageKey: 'component-system:operations:forms:v1', columns: profileColumns, initialRows: () => [{ id: 'profile-a', version: 1, userName: '林安', userPhone: '13800138000' }, { id: 'profile-b', version: 1, userName: '陈雨', userPhone: '13900139000' }], latency: 0 });
  return { users,
    async loadProfile(id: string, signal: AbortSignal): Promise<DataRow> { signal.throwIfAborted(); const result = await profiles.loadRows(); signal.throwIfAborted(); const row = result.rows.find(row => row.id === id); if (!row) throw new Error('未找到用户资料'); return row; },
    async saveProfile(row: DataRow, values: FormValues, signal: AbortSignal): Promise<DataRow> { signal.throwIfAborted(); const result = await profiles.saveChanges([{ id: row.id, version: row.version, changes: { userName: String(values.userName).trim(), userPhone: String(values.userPhone).trim() } }]); const saved = result.rows.find(item => item.id === row.id); if (!saved) throw new Error('接口未返回已保存资料'); return saved; },
  };
}
