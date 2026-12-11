# 操作组件接入规范

业务模块与 AGENT 统一从 `@/components` 导入 `ActionBar`、`useOperation` 和公开类型。实际端点、权限、持久化键留在模块 api.ts。应用根节点需要 ModalProvider，页面保留 DraftBoundary。

## 可运行示例

| 入口 | 行为 |
| --- | --- |
| /#/operations、/#/operations/table | 用户记录新增、单条修改/详情、多选删除、清空全部、Excel 导入预览、导出和模板 |
| /#/operations/other | 保存保持输入、保存后刷新当前资料、失败重试、防重复提交 |

通过表格左侧复选框勾选记录，表头复选框只选择当前页；翻页保留已选 ID。修改/详情要求恰好一条，删除要求至少一条。导入导出复用表格工具栏，避免重复按钮；导出菜单可明确选择勾选记录或当前筛选结果的全部页，也可指定导出列。模板包含全部可导入字段。

新增、修改、删除、清空和导入均修改草稿，可整步撤销/重做，最后通过表格保存按钮统一持久化。删除只影响勾选 ID；清空确认明确包含所有页和筛选隐藏的记录。沿用主子表级联删除、共同历史和原子保存规则。

## 配置操作条

```tsx
import { useRef, useState } from 'react';
import { ActionBar, BusinessTable, type BusinessTableHandle,
  type OperationAction, type TableStateSummary } from '@/components';

// 在业务页面函数中使用；columns、api、permissions 由模块提供。
const table = useRef<BusinessTableHandle>(null);
const [state, setState] = useState<TableStateSummary>({
  selectedIds: [], rowCount: 0, dirty: false, busy: false, loading: true,
});
const actions: OperationAction[] = [
  { id: 'create', label: '新增', permission: 'inventory:create',
    run: () => table.current?.openCreate() },
  { id: 'edit', label: '修改', selection: 'single', permission: 'inventory:edit',
    run: context => table.current?.openEdit(context.selectedIds[0]) },
  { id: 'delete', label: '删除', selection: 'multiple', variant: 'danger',
    permission: 'inventory:delete', run: () => table.current?.openDelete('selected') },
];
<ActionBar actions={actions} context={state} permissions={permissions}
  disabled={state.busy || state.loading || !!state.error} />
<BusinessTable ref={table} title="库存记录" columns={columns}
  stateKey="inventory:records:view:v1" loadRows={api.loadRows}
  saveChanges={api.saveChanges} onStateChange={setState} />
```

动作 id 必须稳定唯一。selection 支持 single（恰好一条）、multiple（至少一条）、none/省略（不限制）。permission 未授予时隐藏，未指定则显示；hidden 隐藏、disabled 禁用。variant 沿用 Button，icon 为 ReactNode。confirm 为文本或接收 ActionContext 的函数。表格删除已有专用范围确认，不必额外叠加通用确认。

run(context, signal) 返回 void 或 Promise；ActionContext 包含 selectedIds 快照与全部草稿 rowCount。工具条同步加锁防连点，确认后重新核对最新动作、权限、禁用状态和勾选 ID，过期条件会阻止执行。失败显示错误并保留选择；成功反馈由业务按实际结果显示。通过公开表格句柄调用行为，禁止模拟 DOM 内部点击或按可见行号删除。

## 异步保存与刷新

```tsx
const operation = useOperation();
async function submit(values: FormValues) {
  return operation.run(signal => api.save(values, signal), {
    successMessage: '保存完成',
    refresh: async (saved, signal) => {
      const record = await api.load(saved.id, signal);
      setRecord(record);
      setFormKey(key => key + 1); // 重挂载所属表单，加载新的 initialValues
    },
  });
}
// BusinessForm 的 onSubmit=submit，失败会显示错误并保留输入。
// status==='warning' 时，只调用读取，不重复 api.save：
async function retryRefresh() {
  await operation.run(async signal => {
    const record = await api.load(recordId, signal);
    setRecord(record);
    setFormKey(key => key + 1);
  }, { successMessage: '已重新加载' });
}
```

状态为 idle / running / refreshing / success / error / warning / cancelled。busy 覆盖执行和刷新阶段；run 返回执行结果。执行失败 reject，调用方保留输入并提供重试。写入成功、刷新失败时返回已保存结果且标为 warning，提示仅重试刷新，避免重复写入。保存基线及版本应在写入成功后立即更新。

abort() 发出取消信号，卸载时自动取消；reset() 仅在空闲时清除提示。业务网络调用与副作用须主动遵守 AbortSignal；取消不能回滚已提交的后端数据。正式后端应提供权限、版本检查、事务与业务幂等；UI 隐藏和前端锁不替代这些校验。

示例提供模拟保存失败、模拟刷新失败开关。保存不刷新保持原始输入（包含空格），演示存储会标准化姓名；保存后刷新只重载所属资料并显示标准化结果，不刷新整个浏览器，也不丢弃其他表单草稿。

## 目录与边界

- src/components/operations：通用 ActionBar、useOperation、纯状态模型。
- src/examples/operations：字段 schema、本地 API 与两类示例；独立 storageKey，不修改采购和客户数据。
- references/ruoyi/templates/operate、controllers/DemoOperateController.java：固定版本原始源码，仅文本展示。

对应若依 operate/table 和 operate/other。React 版通过勾选+操作条完成记录动作，保留原有编辑和主题。“保存后刷新”重新加载当前资料，没有使用 location.reload、jQuery/iframe 全局或 Java 运行时。数据保存在 localStorage，正式服务器由模块适配器接入。

接入后运行 pnpm check 和 pnpm test:e2e；至少验证勾选条件、确认范围、失败保留输入、刷新失败不重复写入及窄屏不换行。同步更新公开类型、示例目录与 COMPONENT_CONTRACT.md。
