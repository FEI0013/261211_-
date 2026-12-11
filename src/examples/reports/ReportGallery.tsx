import { useMemo, useState } from 'react';
import { Download, RefreshCw, Search } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Notice, ReportChart, ReportDashboard, downloadExcel, useReportData, useThemeMode, type ColumnSpec, type DataRow, type ReportMapDefinition } from '../../components';
import china from '../../assets/maps/china.json';
import { reportFeatures } from '../../catalog/features';
import { SourcePanel } from '../../catalog/SourcePanel';
import { usageFor } from '../../catalog/usage';
import { defaultReportQuery, loadReport, type ReportQuery } from './api';
import { CHINA_MAP, chartKinds, chartOption, chartTable, primaryMetrics, type ChartKind } from './charts';
import { MiniExamples } from './MiniExamples';
import { MetricExamples } from './MetricExamples';
const maps: ReportMapDefinition[] = [{ name: CHINA_MAP, geoJSON: china as ReportMapDefinition['geoJSON'] }];
const exportColumns: ColumnSpec[] = [{ field: 'id', title: '日期', width: 120 }, { field: 'orders', title: '订单数', width: 100, type: 'number' }, { field: 'revenue', title: '收入 / 元', width: 120, type: 'number' }, { field: 'cost', title: '成本 / 元', width: 120, type: 'number' }];
export default function ReportGallery({ id = 'echarts' }: { id?: string }) {
  const feature = reportFeatures.find(item => item.id === id) ?? reportFeatures[0], [draft, setDraft] = useState(defaultReportQuery), [query, setQuery] = useState(defaultReportQuery), [kind, setKind] = useState<ChartKind>('line'), [point, setPoint] = useState(''), [exporting, setExporting] = useState(false), [exportError, setExportError] = useState(''), resource = useReportData(loadReport, query);
  const mode = useThemeMode(), data = resource.data, option = useMemo(() => data ? chartOption(kind, data, mode) : {}, [data, kind, mode]);
  const exportRows = async () => { if (!data || resource.loading || resource.error || exporting || !data.labels.length) return; setExporting(true); setExportError(''); try { const rows: DataRow[] = data.labels.map((id, i) => ({ id, version: 1, orders: data.sales[i], revenue: data.revenue[i], cost: data.costs[i] })); await downloadExcel(rows, exportColumns, '完整查询结果', '报表数据'); } catch (cause) { setExportError((cause as Error).message); } finally { setExporting(false); } };
  const ready = data && !resource.loading && !resource.error && data.labels.length > 0;
  return <div className="catalog-example"><div className="catalog-feature-heading"><h2>{feature.title}</h2></div><div className="ui-stack">
    <form className="ui-report-filter" aria-label="报表查询" onSubmit={event => { event.preventDefault(); setPoint(''); setQuery({ ...draft }); }}>
      <label>周期<select aria-label="统计周期" value={draft.period} onChange={event => setDraft(previous => ({ ...previous, period: event.target.value as ReportQuery['period'] }))}><option value="week">近 7 天</option><option value="month">近 30 天</option><option value="year">本年度</option></select></label>
      <label>区域<select aria-label="统计区域" value={draft.region} onChange={event => setDraft(previous => ({ ...previous, region: event.target.value as ReportQuery['region'] }))}>{['全部','华东','华北','华南'].map(region => <option key={region}>{region}</option>)}</select></label>
      {feature.id === 'echarts' && <label>图表<select aria-label="图表类型" value={kind} onChange={event => { setKind(event.target.value as ChartKind); setPoint(''); }}>{chartKinds.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>}
      <Button size="sm" type="submit" variant="primary" icon={<Search size={13} />} loading={resource.loading}>查询</Button><Button size="sm" icon={<RefreshCw size={13} />} disabled={resource.loading} onClick={resource.refresh}>刷新</Button>
      <Button size="sm" icon={<Download size={13} />} disabled={!ready} loading={exporting} onClick={() => void exportRows()}>导出数据</Button>
      <label><input type="checkbox" checked={!!draft.failOnce} onChange={event => setDraft(previous => ({ ...previous, failOnce: event.target.checked }))} />模拟下次失败</label><label><input type="checkbox" checked={!!draft.empty} onChange={event => setDraft(previous => ({ ...previous, empty: event.target.checked }))} />空数据</label>
    </form>
    {exportError && <Notice tone="error">{exportError}</Notice>}
    {resource.error ? <Notice tone="error">{resource.error}<Button size="sm" onClick={resource.refresh}>重试加载</Button></Notice> : resource.loading ? <Card><div className="ui-loading" role="status">正在加载报表…</div></Card> : !ready ? <Card><EmptyState title="暂无报表数据" description="调整查询条件后重新查询。" /></Card> : <>
      <div className="ui-actions"><Badge>{data.query.region} · {data.query.period === 'year' ? '本年度' : data.query.period === 'week' ? '近 7 天' : '近 30 天'}</Badge><span className="ui-muted" data-testid="report-row-count">{data.labels.length} 条统计记录</span><span className="ui-muted">示例数据</span></div>
      {feature.id === 'echarts' ? <><ReportDashboard metrics={primaryMetrics(data)} /><ReportChart title={chartKinds.find(item => item[0] === kind)![1]} option={option} data={chartTable(kind, data)} maps={kind === 'map' ? maps : undefined} onPointClick={item => setPoint(item.seriesName + ' · ' + item.name + '：' + JSON.stringify(item.value))} />{point && <Notice>{point}</Notice>}</> : feature.id === 'metrics' ? <MetricExamples data={data} /> : <MiniExamples key={JSON.stringify(data.query)} family={feature.id === 'peity' ? 'peity' : 'sparkline'} data={data} />}
    </>}
    <SourcePanel key={feature.id} feature={feature} usage={usageFor(feature, 'reports')} />
  </div></div>;
}
