import { getBlueTheme, type BlueThemeMode } from '../../adapters';
import type { MetricDefinition, ReportChartOption, ReportTableData } from '../../components';
import type { ReportData } from './api';
export const chartKinds = [['line','折线图'],['bar','柱状图'],['scatter','散点图'],['candlestick','K线图'],['pie','饼状图'],['radar','雷达图'],['gauge','仪表盘'],['funnel','漏斗图'],['map','中国地图']] as const;
export type ChartKind = typeof chartKinds[number][0];
export const CHINA_MAP = 'tablelab-china-echarts-4.9.0';
export function reportSeriesTable(data: ReportData): ReportTableData { return { columns: ['日期','订单数','收入 / 元','成本 / 元'], rows: data.labels.map((label, i) => [label, data.sales[i], data.revenue[i], data.costs[i]]) }; }
export function chartTable(kind: ChartKind, data: ReportData): ReportTableData {
  if (kind === 'map') return { columns: ['地区','访问量'], rows: data.regions.map(item => [item.name, item.value]) };
  if (kind === 'pie' || kind === 'funnel') return { columns: ['来源','数量'], rows: data.channels.map(item => [item.name, item.value]) };
  if (kind === 'candlestick') return { columns: ['日期','开盘','收盘','最低','最高'], rows: data.quotes.map(item => [item.label,item.open,item.close,item.low,item.high]) };
  if (kind === 'gauge') return { columns: ['指标','完成率 / %'], rows: [['订单完成率', 76]] };
  if (kind === 'radar') return { columns: ['维度','预算','实际'], rows: ['销售','服务','运营','技术','市场'].map((name, i) => [name, 80 - i * 5, 65 + i * 3]) };
  return reportSeriesTable(data);
}
export function chartOption(kind: ChartKind, data: ReportData, mode: BlueThemeMode = 'light'): ReportChartOption {
  const t = getBlueTheme(mode);
  const tooltip = { trigger: 'axis' as const, renderMode: 'richText' as const, confine: true }, grid = { left: 18, right: 24, top: 45, bottom: 48, containLabel: true }, legend = { top: 2, textStyle: { fontSize: 11, color: t.textMuted } };
  const axis = { axisLine: { lineStyle: { color: t.borderStrong } }, axisLabel: { color: t.textMuted, fontSize: 10 }, splitLine: { lineStyle: { color: t.border } } };
  if (kind === 'line' || kind === 'bar') return { tooltip, grid, legend, xAxis: { ...axis, type: 'category', data: data.labels }, yAxis: { ...axis, type: 'value' }, dataZoom: [{ type: 'inside' }, { type: 'slider', height: 14, bottom: 2 }], toolbox: { right: 8, feature: { magicType: { type: ['line','bar'] } } }, series: [{ name: '收入', type: kind, data: data.revenue, ...(kind === 'line' ? { smooth: true, areaStyle: { opacity: .08 } } : {}) }, { name: '成本', type: kind, data: data.costs }] };
  if (kind === 'scatter') return { tooltip: { renderMode: 'richText' }, grid, xAxis: { ...axis, type: 'value', name: '订单' }, yAxis: { ...axis, type: 'value', name: '收入' }, series: [{ name: '订单与收入', type: 'scatter', symbolSize: 13, data: data.sales.map((value, i) => [value, data.revenue[i]]) }] };
  if (kind === 'candlestick') return { tooltip, grid, xAxis: { ...axis, type: 'category', data: data.labels }, yAxis: { ...axis, type: 'value', scale: true }, dataZoom: [{ type: 'inside' }, { type: 'slider', height: 14, bottom: 2 }], series: [{ name: '示例行情', type: 'candlestick', data: data.quotes.map(item => [item.open,item.close,item.low,item.high]), itemStyle: { color: t.primary, color0: t.selection, borderColor: t.primary, borderColor0: t.textMuted } }] };
  if (kind === 'pie') return { tooltip: { trigger: 'item', renderMode: 'richText' }, legend: { ...legend, type: 'scroll' }, series: [{ name: '访问来源', type: 'pie', radius: ['35%','68%'], center: ['50%','55%'], label: { color: t.textSecondary, fontSize: 11 }, data: data.channels }] };
  if (kind === 'radar') return { legend, tooltip: { renderMode: 'richText' }, radar: { radius: '65%', indicator: ['销售','服务','运营','技术','市场'].map(name => ({ name, max: 100 })), axisName: { color: t.textSecondary }, splitArea: { areaStyle: { color: [t.subtle,t.primarySoft] } } }, series: [{ type: 'radar', data: [{ name: '预算', value: [80,75,70,65,60] }, { name: '实际', value: [65,68,71,74,77] }], areaStyle: { opacity: .08 } }] };
  if (kind === 'gauge') return { series: [{ type: 'gauge', radius: '86%', progress: { show: true, width: 14 }, axisLine: { lineStyle: { width: 14, color: [[1,t.primarySoft]] } }, axisTick: { show: false }, splitLine: { length: 9, lineStyle: { color: t.selection } }, axisLabel: { distance: 22, color: t.textMuted }, detail: { formatter: '{value}%', fontSize: 30, color: t.text }, title: { color: t.textMuted, fontSize: 12 }, data: [{ value: 76, name: '订单完成率' }] }] };
  if (kind === 'funnel') return { tooltip: { trigger: 'item', renderMode: 'richText' }, legend, series: [{ name: '转化漏斗', type: 'funnel', top: 45, bottom: 16, left: '12%', width: '76%', label: { position: 'outer', color: t.text }, data: data.channels }] };
  return { tooltip: { trigger: 'item', renderMode: 'richText' }, visualMap: { min: 0, max: Math.max(1, ...data.regions.map(item => item.value)), left: 0, bottom: 0, text: ['高','低'], textStyle: { color: t.textMuted }, calculable: true, inRange: { color: [t.primarySoft,t.primary] } }, series: [{ name: '地区访问量', type: 'map', map: CHINA_MAP, roam: true, emphasis: { label: { show: true }, itemStyle: { areaColor: t.selection } }, itemStyle: { borderColor: t.surface, borderWidth: 1 }, data: data.regions }] };
}
export function primaryMetrics(data: ReportData): MetricDefinition[] {
  const total = (values: number[]) => values.reduce((sum, value) => sum + value, 0), orders = total(data.sales), income = total(data.revenue), cost = total(data.costs);
  return [
    { id: 'orders', label: '订单总量', value: orders, previous: Math.round(orders * .86), unit: '单', trend: data.sales },
    { id: 'income', label: '收入', value: income, previous: Math.round(income * .92), unit: '元', trend: data.revenue },
    { id: 'profit', label: '毛利润', value: income - cost, previous: Math.round((income - cost) * .81), unit: '元', trend: data.revenue.map((value, i) => value - data.costs[i]) },
    { id: 'margin', label: '毛利率', value: income ? (income - cost) / income * 100 : 0, previous: 34, unit: '%', precision: 1 },
  ];
}
