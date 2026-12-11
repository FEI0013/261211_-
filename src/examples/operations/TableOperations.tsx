import { useRef, useState } from 'react';
import { FileDown, Info, Pencil, Plus, Trash2 } from 'lucide-react';
import { ActionBar, BusinessTable, downloadExcel, type BusinessTableHandle, type OperationAction, type TableStateSummary } from '../../components';
import { userColumns } from './schema';
import type { createOperationsApi } from './api';
export function TableOperations({ api }: { api: ReturnType<typeof createOperationsApi>['users'] }) {
  const table = useRef<BusinessTableHandle>(null), [state, setState] = useState<TableStateSummary>({ selectedIds: [], rowCount: 0, dirty: false, busy: false, loading: true });
  const actions: OperationAction[] = [
    { id: 'create', label: '新增', icon: <Plus size={13} />, variant: 'primary', run: () => table.current?.openCreate() },
    { id: 'edit', label: '修改', icon: <Pencil size={13} />, selection: 'single', run: context => table.current?.openEdit(context.selectedIds[0]) },
    { id: 'delete', label: '删除', icon: <Trash2 size={13} />, variant: 'danger', selection: 'multiple', run: () => table.current?.openDelete('selected') },
    { id: 'detail', label: '详细', icon: <Info size={13} />, selection: 'single', run: context => table.current?.openDetails(context.selectedIds[0]) },
    { id: 'clean', label: '清空', icon: <Trash2 size={13} />, variant: 'danger', disabled: !state.rowCount, run: () => table.current?.openDelete('all') },
    { id: 'template', label: '下载模板', icon: <FileDown size={13} />, run: () => downloadExcel([], userColumns, '导入模板', '用户操作示例') },
  ];
  return <div className="ui-stack"><ActionBar actions={actions} context={state} disabled={state.busy || state.loading || !!state.error} label="用户业务操作" /><BusinessTable ref={table} title="用户操作表" stateKey="component-system:operations:users:view:v1" columns={userColumns} loadRows={api.loadRows} saveChanges={api.saveChanges} onStateChange={setState} /></div>;
}
