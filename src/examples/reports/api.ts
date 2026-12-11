export interface ReportQuery { period: 'week' | 'month' | 'year'; region: '全部' | '华东' | '华北' | '华南'; failOnce?: boolean; empty?: boolean }
export interface ReportData {
  query: ReportQuery; labels: string[]; sales: number[]; revenue: number[]; costs: number[];
  channels: { name: string; value: number }[]; regions: { name: string; value: number }[];
  quotes: { label: string; open: number; close: number; low: number; high: number }[];
}
export const defaultReportQuery: ReportQuery = { period: 'month', region: '全部' };
export const reportNotices: Record<string, readonly string[]> = {
  预警: ['资源使用率达到 65%，请关注容量'],
  项目: ['月度经营分析', '季度目标复盘'],
  消息: ['统计数据已更新', '分析任务已完成', '报表导出已完成'],
  通知: ['指标变更说明', '月度总结提醒', '数据口径更新', '报表共享邀请'],
};
const provinces = ['台湾','河北','山西','内蒙古','辽宁','吉林','黑龙江','江苏','浙江','安徽','福建','江西','山东','河南','湖北','湖南','广东','广西','海南','四川','贵州','云南','西藏','陕西','甘肃','青海','宁夏','新疆','北京','天津','上海','重庆','香港','澳门'];
export function createReportData(query: ReportQuery): ReportData {
  const count = query.empty ? 0 : query.period === 'year' ? 12 : query.period === 'week' ? 7 : 30, factor = { 全部: 1, 华东: .62, 华北: .48, 华南: .55 }[query.region];
  const labels = Array.from({ length: count }, (_, i) => query.period === 'year' ? (i + 1) + '月' : '11-' + String(i + 1).padStart(2, '0'));
  const sales = labels.map((_, i) => Math.round((48 + i * 3 + i % 4 * 15) * factor)), revenue = sales.map((value, i) => value * (130 + i % 3 * 20)), costs = revenue.map(value => Math.round(value * .64));
  const quotes = labels.map((label, i) => { const open = 80 + i * .6 + i % 3 * 2, close = open + (i % 2 ? -2 : 3); return { label, open, close, low: Math.min(open, close) - 2, high: Math.max(open, close) + 3 }; });
  return { query: { ...query }, labels, sales, revenue, costs, quotes, channels: count ? ['自然搜索','直接访问','合作渠道','活动推广','其他'].map((name, i) => ({ name, value: Math.round((320 - i * 48) * factor) })) : [], regions: count ? provinces.map((name, i) => ({ name, value: Math.round((30 + i * 13 + i % 4 * 21) * factor) })) : [] };
}
const attempted = new WeakSet<ReportQuery>();
export async function loadReport(query: ReportQuery, signal: AbortSignal): Promise<ReportData> {
  signal.throwIfAborted();
  await new Promise<void>((resolve, reject) => { const done = () => { signal.removeEventListener('abort', abort); resolve(); }, timer = setTimeout(done, 220); const abort = () => { clearTimeout(timer); reject(new DOMException('请求已取消', 'AbortError')); }; signal.addEventListener('abort', abort, { once: true }); });
  signal.throwIfAborted();
  if (query.failOnce && !attempted.has(query)) { attempted.add(query); throw new Error('报表加载失败，请重试。'); }
  return createReportData(query);
}
