import { usageFor } from '../../catalog/usage';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AsyncTreeTable, BusinessForm, BusinessTable, Button, Card, EmptyState, Notice, createLocalTableAdapter, useModal, type BusinessTableHandle, type BusinessTableProps, type ColumnSpec, type DataRow, type FormValues } from '../../components';
import { SourcePanel } from '../../catalog/SourcePanel';
import { tableFeatures } from '../../catalog/features';
import { childConfig, childColumns, columns, sampleTsv, seedChildren, seedRows } from '../../modules/procurement/schema';
import { pause } from '../forms/data';

const demoApi = createLocalTableAdapter({ storage: localStorage, storageKey: 'component-system:gallery-table:v1', columns, childColumns, initialRows: seedRows, initialChildren: seedChildren });
const virtualApi = createLocalTableAdapter({ storage: localStorage, storageKey: 'component-system:virtual-table:v1', columns, initialRows: () => { const template = seedRows(); return Array.from({ length: 10000 }, (_, index) => ({ ...template[index % template.length], id: 'VIRTUAL-' + String(index + 1).padStart(5, '0'), name: '演示物料 ' + (index + 1) })); } });
const queryApi = createLocalTableAdapter({ storage: localStorage, storageKey: 'component-system:query-table:v1', columns, initialRows: seedRows });
function IndependentTables() {
  const [active, setActive] = useState(0), adapters = useMemo(() => [0, 1].map(index => createLocalTableAdapter({ storage: localStorage, storageKey: `component-system:multi-${index}:data`, columns, initialRows: () => seedRows().slice(index * 5, index * 5 + 5) })), []);
  return <div className="ui-stack">{adapters.map((api, index) => <div key={index} onPointerDownCapture={() => setActive(index)} onFocusCapture={() => setActive(index)}><BusinessTable title={'独立表格 ' + (index + 1)} stateKey={'component-system:multi-' + index + ':view'} columns={columns} loadRows={api.loadRows} saveChanges={api.saveChanges} height={285} active={active === index} /></div>)}</div>;
}
function QueryTable() {
  const [query, setQuery] = useState<FormValues>({ name: '', status: '' }), [dirty, setDirty] = useState(false), [request, setRequest] = useState('');
  const filter = useCallback((rows: DataRow[]) => rows.filter(row => (!query.name || String(row.name).includes(String(query.name))) && (!query.status || row.status === query.status)), [query]);
  const loadRows = useCallback(async () => { setRequest(JSON.stringify({ name: query.name, status: query.status, source: '本地演示适配器' })); await pause(220); const result = await queryApi.loadRows(); return { ...result, rows: filter(result.rows) }; }, [query, filter]);
  const saveChanges = useCallback<BusinessTableProps['saveChanges']>(async (rows, children) => { const result = await queryApi.saveChanges(rows, children); return { ...result, rows: filter(result.rows) }; }, [filter]);
  return <div className="ui-stack"><Card title="业务查询参数"><BusinessForm label="自定义查询参数" fields={[{ name: 'name', label: '物料名称' }, { name: 'status', label: '采购状态', kind: 'select', options: ['待采购', '已下单', '已到货'].map(value => ({ label: value, value })) }]} onSubmit={values => { if (dirty) throw new Error('请先保存或放弃当前表格草稿，再重新查询。'); setQuery(values); }} submitLabel="查询" />{request && <p className="ui-muted ui-demo-gap">最近加载参数：{request}</p>}</Card><BusinessTable title="参数查询结果" stateKey="component-system:query-table:view" columns={columns} loadRows={loadRows} saveChanges={saveChanges} onDirtyChange={setDirty} /></div>;
}
function TreeExample() {
  const rows = useRef(seedRows()), fail = useRef(false), [failure, setFailure] = useState(false), modal = useModal();
  const roots = useMemo<DataRow[]>(() => [...new Set(rows.current.map(row => String(row.category)))].map((category, index) => ({ id: 'category-' + index, version: 1, name: category, kind: 'category', category, quantity: rows.current.filter(row => row.category === category).length })), []);
  const load = useCallback(async (row: DataRow, signal: AbortSignal) => { await pause(320, signal); if (fail.current) throw new Error('模拟节点加载失败，可关闭故障开关后重试'); return rows.current.filter(item => item.category === row.category); }, []);
  const schema = useMemo<ColumnSpec[]>(() => [{ field: 'name', title: '名称 / 层级', width: 240 }, { field: 'id', title: '节点编号', width: 180 }, { field: 'quantity', title: '数量 / 子节点数', width: 130, type: 'number' }], []);
  return <Card title="按节点异步加载" actions={<label className="ui-demo-check"><input type="checkbox" checked={failure} onChange={event => { setFailure(event.target.checked); fail.current = event.target.checked; }} />模拟节点加载失败</label>}><AsyncTreeTable rows={roots} columns={schema} hasChildren={row => row.kind === 'category'} loadChildren={load} onRowClick={row => void modal.alert(`${String(row.name)} · ${row.id}`, { title: '节点详情' })} /></Card>;
}
function SharedFeatureTable({ featureId }: { featureId: string }) {
  const table = useRef<BusinessTableHandle>(null), [loaded, setLoaded] = useState(featureId !== 'button'), [extraColumn, setExtraColumn] = useState(false), [cards, setCards] = useState(featureId === 'customView'), [events, setEvents] = useState<string[]>([]), [dirty, setDirty] = useState(false), modal = useModal();
  const schema = useMemo<ColumnSpec[]>(() => [...columns.map(column => featureId === 'headerStyle' ? { ...column, headerEmphasis: column.type === 'number', title: column.title + (column.field === 'quantity' ? '（件）' : '') } : column), ...(extraColumn ? [{ field: 'taxedTotal', title: '含税金额 / ¥', width: 145, type: 'number' as const, aggregate: 'sum' as const, group: '采购信息', value: (row: DataRow) => typeof row.quantity === 'number' && typeof row.price === 'number' ? row.quantity * row.price * 1.13 : '' }] : [])], [extraColumn, featureId]);
  useEffect(() => { setCards(featureId === 'customView'); table.current?.setView({ grouped: featureId === 'groupHeader', freeze: featureId === 'fixedColumns' ? 2 : 1, summary: true }); }, [featureId]);
  const onEvent = useCallback<NonNullable<BusinessTableProps['onEvent']>>(event => setEvents(previous => [JSON.stringify(event), ...previous].slice(0, 8)), []);
  let actions;
  switch (featureId) {
    case 'groupHeader': actions = <><Button size="sm" onClick={() => table.current?.setView({ grouped: true })}>显示组合表头</Button><Button size="sm" onClick={() => table.current?.setView({ grouped: false })}>恢复单层表头</Button></>; break;
    case 'export': case 'exportSelected': actions = <><Button size="sm" onClick={() => void table.current?.export('filtered')}>导出当前筛选结果</Button><span className="ui-muted">通过表格“导出”菜单选择列或导出勾选记录。</span></>; break;
    case 'detail': actions = <Button size="sm" onClick={() => table.current?.openDetails()}>查看当前记录详情</Button>; break;
    case 'child': case 'subdata': actions = <Button size="sm" onClick={() => table.current?.openChildren('child')}>打开可编辑父子表</Button>; break;
    case 'image': actions = <Button size="sm" onClick={() => table.current?.openChildren('image')}>打开图片预览</Button>; break;
    case 'curd': actions = <><Button size="sm" onClick={() => table.current?.openCreate()}>新增业务记录</Button><Button size="sm" onClick={() => table.current?.openImport()}>预览导入 Excel</Button></>; break;
    case 'editable': actions = <Button size="sm" onClick={() => table.current?.openPaste()}>打开批量粘贴</Button>; break;
    case 'fixedColumns': actions = <><Button size="sm" onClick={() => table.current?.setView({ freeze: 2 })}>冻结左侧两列</Button><Button size="sm" onClick={() => table.current?.setView({ freeze: 0 })}>取消冻结</Button></>; break;
    case 'print': actions = <Button size="sm" onClick={() => table.current?.print('filtered')}>打印筛选结果</Button>; break;
    case 'refresh': actions = <><Button size="sm" disabled={dirty} onClick={() => void table.current?.refresh()}>刷新数据</Button><span className="ui-muted">定时刷新在“更多”菜单设置；有草稿时暂停。</span></>; break;
    case 'dynamicColumns': actions = <Button size="sm" onClick={() => setExtraColumn(value => !value)}>{extraColumn ? '移除含税金额列' : '增加含税金额列'}</Button>; break;
    case 'customView': actions = <><Button size="sm" variant={!cards ? 'primary' : 'secondary'} onClick={() => setCards(false)}>网格视图</Button><Button size="sm" variant={cards ? 'primary' : 'secondary'} onClick={() => setCards(true)}>卡片视图</Button></>; break;
    case 'button': actions = <Button size="sm" disabled={dirty} onClick={() => { if (loaded) void table.current?.refresh(); else setLoaded(true); }}>{loaded ? '重新加载表格' : '点击加载表格'}</Button>; break;
    case 'other': actions = <><Button size="sm" onClick={() => void modal.alert(table.current?.getSelectedIds().join('、') || '尚未勾选记录', { title: '已选编号' })}>获取勾选编号</Button><Button size="sm" onClick={() => void modal.alert(`当前数据集 ${table.current?.getRows().length ?? 0} 条记录`)}>获取全部记录数量</Button><Button size="sm" onClick={() => table.current?.setView({ hiddenFields: ['category'] })}>隐藏类别列</Button><Button size="sm" onClick={() => table.current?.setView({ hiddenFields: [] })}>显示全部列</Button></>; break;
    case 'virtualScroll': actions = <Notice>当前加载 10,000 行并关闭分页，使用 Canvas 按可见区域绘制。</Notice>; break;
    default: actions = null;
  }
  return <div className="ui-stack">{actions && <div className="ui-actions catalog-demo-actions">{actions}</div>}{loaded ? <BusinessTable ref={table} title={featureId === 'virtualScroll' ? '一万行虚拟表格' : '组件表格示例'} stateKey={featureId === 'virtualScroll' ? 'component-system:virtual:view' : 'component-system:gallery-table:view'} columns={schema} childConfig={featureId === 'virtualScroll' ? undefined : childConfig} loadRows={featureId === 'virtualScroll' ? virtualApi.loadRows : demoApi.loadRows} saveChanges={featureId === 'virtualScroll' ? virtualApi.saveChanges : demoApi.saveChanges} sampleTsv={sampleTsv} pagination={featureId !== 'virtualScroll'} display={cards ? 'cards' : 'grid'} onEvent={featureId === 'event' ? onEvent : undefined} onDirtyChange={setDirty} /> : <Card><EmptyState title="表格尚未加载" description="点击上方按钮后才会调用加载接口。" /></Card>}{featureId === 'event' && <Card title="最近事件"><pre className="ui-result">{events.join('\n') || '点击单元格、表头或勾选记录，查看组件回调。'}</pre></Card>}</div>;
}
export default function TableGallery({ id }: { id: string }) {
  const feature = tableFeatures.find(feature => feature.id === id) ?? tableFeatures[0];
  return <div className="catalog-example"><div className="catalog-feature-heading"><h2>{feature.title}</h2></div>{feature.id === 'multi' ? <IndependentTables /> : feature.id === 'params' ? <QueryTable /> : feature.id === 'asynTree' ? <TreeExample /> : <SharedFeatureTable featureId={feature.id} />}<SourcePanel key={feature.id} feature={feature} usage={usageFor(feature, 'tables')} /></div>;
}
