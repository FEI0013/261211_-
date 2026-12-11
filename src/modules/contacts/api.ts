import { createLocalTableAdapter } from '../../adapters';
import { columns } from './schema';
export const api = createLocalTableAdapter({ storage: localStorage, storageKey: 'component-system:contacts:data:v1', columns, initialRows: () => [{ id: 'C-001', version: 1, name: '星河科技', email: 'contact@example.com', status: '合作中' }, { id: 'C-002', version: 1, name: '青禾设计', email: 'team@example.com', status: '潜在客户' }] });
