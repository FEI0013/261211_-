import type { Feature, ComponentCategory } from './features';
const wrap = (imports: string, declarations: string, body: string) => `${imports}\n\nexport default function Example() {\n${declarations}\n  return (${body});\n}\n`;
const hooks = "import { useCallback, useState } from 'react';";
export function usageFor(feature: Feature, category: ComponentCategory): string {
  if(category==='icons') return wrap(hooks+"\nimport { AppIcon, Button, IconPicker } from '@/components';",'  const [icon,setIcon]=useState("fa:home");','<><Button icon={<AppIcon name={icon} size={16}/>}>业务操作</Button><IconPicker label="菜单图标" value={icon} onChange={setIcon}/></>');
  if (category === 'reports') {
    if (feature.id === 'peity' || feature.id === 'sparkline') return wrap("import { MiniChart } from '@/components';", '', '<MiniChart values={[5, 3, 9, 6, 2]} type="line" label="订单趋势" width={140} height={48} />');
    if (feature.id === 'metrics') return wrap("import { ReportDashboard } from '@/components';", '', '<ReportDashboard metrics={[{ id: "orders", label: "订单总量", value: 120, previous: 100, unit: "单", trend: [10, 15, 20] }]} />');
    return wrap("import { ReportChart, type ReportChartOption } from '@/components';", '  const option: ReportChartOption = { xAxis: { type: "category", data: ["周一", "周二"] }, yAxis: { type: "value" }, series: [{ name: "订单", type: "bar", data: [20, 35] }] };', '<ReportChart title="订单统计" option={option} data={{ columns: ["日期", "订单"], rows: [["周一", 20], ["周二", 35]] }} />');
  }
  if (category === 'operations') return feature.id === 'table'
    ? wrap("import { ActionBar, type OperationAction } from '@/components';", "  const actions: OperationAction[] = [{ id: 'detail', label: '查看详情', selection: 'single', run: async context => { console.info(context.selectedIds); } }];", '<ActionBar actions={actions} context={{ selectedIds: ["R-001"], rowCount: 1 }} />')
    : wrap("import { BusinessForm, useOperation } from '@/components';", "  const operation = useOperation();", '<BusinessForm fields={[{ name: "name", label: "名称", required: true }]} onSubmit={async values => { await operation.run(async signal => { signal.throwIfAborted(); console.info(values); }, { successMessage: "已保存" }); }} />');
  if (category === 'tables' && feature.id !== 'asynTree') return `import { BusinessTable, type ColumnSpec } from '@/components';
import { createLocalTableAdapter } from '@/adapters';
const columns: ColumnSpec[] = [
  { field: 'id', title: '编号', width: 150 },
  { field: 'name', title: '名称', width: 230, editable: true,
    validate: value => String(value).trim() ? undefined : '名称不能为空' },
];
const api = createLocalTableAdapter({ storage: localStorage,
  storageKey: 'example:data:v1', columns,
  initialRows: () => [{ id: 'R-001', version: 1, name: '示例记录' }] });
export default function Example() {
  return <BusinessTable title="业务数据" stateKey="example:view:v1"
    columns={columns} loadRows={api.loadRows} saveChanges={api.saveChanges} />;
}
// 实例控制、主子表和不同数据源的完整配置见 src/examples/table/。
`;
  if (category === 'tables') return wrap("import { AsyncTreeTable, type DataRow } from '@/components';", "  const rows: DataRow[] = [{ id: 'root', version: 1, name: '目录' }];", `<AsyncTreeTable rows={rows} columns={[{ field: 'name', title: '名称', width: 220 }]}
    hasChildren={row => row.id === 'root'}
    loadChildren={async (row, signal) => {
      if (signal.aborted) throw new DOMException('已取消', 'AbortError');
      return [{ id: row.id + '-child', version: 1, name: '子节点' }];
    }} />`);
  if (category === 'dialogs') {
    if (feature.id === 'layer') return wrap("import { Button, useModal } from '@/components';\n// 应用根部已包裹 ModalProvider。", '  const modal = useModal();', `<Button onClick={async () => {
    if (await modal.confirm('是否继续？')) modal.notify('已确认', 'success');
  }}>执行操作</Button>`);
    if (feature.id === 'table') return wrap(hooks + "\nimport { Button, RecordPicker, type DataRow } from '@/components';", "  const [open, setOpen] = useState(false), [selected, setSelected] = useState<DataRow[]>([]);\n  const rows: DataRow[] = [{ id: 'R-001', version: 1, name: '记录' }];", `<><Button onClick={() => setOpen(true)}>选择记录（{selected.length}）</Button>
    <RecordPicker open={open} title="选择业务记录" multiple rows={rows}
      columns={[{ field: 'name', title: '名称', width: 220 }]}
      initialIds={selected.map(row => row.id)} onConfirm={setSelected}
      onClose={() => setOpen(false)} /></>`);
    return wrap(hooks + "\nimport { Button, FormDialog } from '@/components';", '  const [open, setOpen] = useState(false);', `<><Button onClick={() => setOpen(true)}>新增记录</Button>
    <FormDialog open={open} title="新增记录"
      fields={[{ name: 'name', label: '名称', required: true }]}
      onSubmit={async values => { console.info(values); }}
      onClose={() => setOpen(false)} /></>`);
  }
  const simple: Record<string, [string, string, string]> = {
    button: ['Button, DropdownMenu', '', '<div className="ui-actions"><Button variant="primary" onClick={() => console.info("action")}>业务操作</Button><DropdownMenu label="更多" icon={<span>⋯</span>}>{close => <Button onClick={close}>完成并关闭</Button>}</DropdownMenu></div>'],
    grid: ['Card', '', '<div className="ui-card-grid"><Card title="左侧">业务内容</Card><Card title="右侧">业务内容</Card></div>'],
    timeline: ['Timeline', '', '<Timeline items={[{ id: "created", title: "已创建", time: "2026-11-27", content: "业务记录创建完成" }]} />'],
    progress_bars: ['Progress', '', '<Progress label="处理进度" value={65} striped animated />'],
    cards: ['Card, Button', '', '<Card title="业务卡片" actions={<Button onClick={() => console.info("edit")}>编辑</Button>}>可组合任意业务内容</Card>'],
    labels_tips: ['Badge, Notice, Tooltip, Button', '', '<div className="ui-stack"><Badge tone="success">已完成</Badge><Notice>提示信息</Notice><Tooltip label="操作说明"><Button>查看提示</Button></Tooltip></div>'],
    tabs_panels: ['Tabs, Accordion', '  const [tab, setTab] = useState("basic");', '<Tabs value={tab} onChange={setTab} items={[{ id: "basic", label: "基础资料", content: <Accordion items={[{ id: "details", title: "详细信息", content: "业务内容" }]} /> }, { id: "more", label: "其他资料", content: "更多内容" }]} />'],
    sortable: ['SortableBoard, type SortableItem', '  const [items, setItems] = useState<SortableItem[]>([{ id: "1", title: "任务一", group: "todo" }]);', '<SortableBoard groups={[{ id: "todo", title: "待处理" }, { id: "done", title: "已完成" }]} items={items} onChange={setItems} />'],
    jasny: ['MaskedInput', '  const [phone, setPhone] = useState("");', '<MaskedInput aria-label="固定电话" mask="9999-99999999" value={phone} onChange={setPhone} />'],
    invoice: ['PrintPreview, Button', '  const [open, setOpen] = useState(false);', '<><Button onClick={() => setOpen(true)}>打印预览</Button><PrintPreview open={open} title="业务单据" onClose={() => setOpen(false)}><h2>业务单据</h2><p>通过 children 传入已计算的数据。</p></PrintPreview></>'],
    localrefresh: ['AsyncPanel, Notice', '  const load = useCallback(async (signal: AbortSignal) => { if (signal.aborted) throw new DOMException("已取消", "AbortError"); return { count: 12 }; }, []);', '<AsyncPanel load={load} label="业务数据">{data => <Notice>{data.count} 条记录</Notice>}</AsyncPanel>'],
  };
  const item = simple[feature.id];
  if (item) return wrap(hooks + `\nimport { ${item[0]} } from '@/components';`, item[1], item[2]);
  const fields: Record<string, string> = {
    select: "{ name: 'department', label: '部门', kind: 'select', options: [{ value: 'dev', label: '研发部' }], required: true }",
    autocomplete: "{ name: 'person', label: '搜索成员', kind: 'autocomplete', options: [{ value: 'user-1', label: '林安' }] }",
    cxselect: "{ name: 'location', label: '地区', kind: 'cascader', options: [{ value: 'zhejiang', label: '浙江', children: [{ value: 'hangzhou', label: '杭州' }] }] }",
    duallistbox: "{ name: 'members', label: '成员', kind: 'transfer', options: [{ value: 'user-1', label: '林安' }], required: true }",
    upload: "{ name: 'files', label: '附件', kind: 'file', accept: '.png,.pdf,.txt', maxFiles: 4, maxSizeMB: 5 }",
    summernote: "{ name: 'content', label: '正文', kind: 'richtext', required: true, span: 12 }",
    datetime: "{ name: 'date', label: '日期', kind: 'date', required: true }",
    validate: "{ name: 'email', label: '邮箱', kind: 'email', required: true }",
  };
  return wrap("import { BusinessForm, type FormField } from '@/components';", `  const fields: FormField[] = [\n    { name: 'name', label: '名称', required: true },\n    ${fields[feature.id] ?? "{ name: 'amount', label: '金额', kind: 'number', min: 0 }"},\n  ];`, '<BusinessForm fields={fields} onSubmit={async values => { console.info(values); }} />') + '// 分步向导、远端校验、上传 API 等完整业务组合见 src/examples/forms/。\n';
}
