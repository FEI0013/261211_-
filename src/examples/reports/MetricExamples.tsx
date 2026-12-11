import { useState } from 'react';
import { Badge, Button, Card, MiniChart, Modal, Progress, ReportDashboard, useThemeMode, type MetricDefinition } from '../../components';
import { reportNotices, type ReportData } from './api';
import { chartOption, primaryMetrics, reportSeriesTable } from './charts';
export function MetricExamples({ data }: { data: ReportData }) {
  const mode = useThemeMode();
  const [detail, setDetail] = useState('');
  const quarters: MetricDefinition[] = [1,2,3,4].map((quarter, index) => ({ id: 'q' + quarter, label: 'Q' + quarter + ' 销量', value: data.sales.filter((_, i) => i % 4 === index).reduce((sum, value) => sum + value, 0), previous: 200 + index * 120, unit: '单', trend: data.sales.slice(index, index + 8) }));
  const visits: MetricDefinition[] = ['本日访问量','本周访问量','本月访问量','平均停留时间'].map((label, index) => ({ id: 'visit' + index, label, value: index === 3 ? 6.67 : data.sales.reduce((sum, value) => sum + value, 0) * (index + 1) * 8, precision: index === 3 ? 2 : 0, unit: index === 3 ? '分钟' : '次', trend: data.sales.slice(index, index + 8) }));
  return <div className="ui-stack"><ReportDashboard metrics={quarters} /><ReportDashboard metrics={visits} />
    <div className="ui-report-metrics">{[65,50,14,20].map((value, index) => <Card key={index} title={'使用率 ' + (index + 1)}><Progress value={value} label="资源使用率" /><div className="ui-report-mini-row"><span>完成 / 剩余</span><MiniChart type="donut" label={'资源 ' + (index + 1)} values={[value, 100 - value]} width={64} height={64} /></div></Card>)}</div>
    <ReportDashboard metrics={primaryMetrics(data)} panels={[{ id: 'trend', title: '收入与成本组合', option: { ...chartOption('bar', data, mode), series: [{ name: '收入', type: 'bar', data: data.revenue }, { name: '成本', type: 'line', data: data.costs, smooth: true }] }, data: reportSeriesTable(data), height: 280 }, { id: 'source', title: '访问来源占比', option: chartOption('pie', data, mode), data: { columns: ['来源','数量'], rows: data.channels.map(item => [item.name, item.value]) }, height: 280 }]} />
    <div className="ui-report-metrics">{['预警','项目','消息','通知'].map((label, index) => <Card key={label} title={label} actions={<Badge>{index + 1}</Badge>}><div className="ui-report-mini-row"><span>{index + 1} 条待处理</span><Button size="sm" onClick={() => setDetail(label)}>查看</Button></div></Card>)}</div>
    <Modal open={!!detail} title={detail + '明细'} onClose={() => setDetail('')}><div className="ui-report-data"><div><table><thead><tr><th>编号</th><th>内容</th><th>状态</th></tr></thead><tbody>{(reportNotices[detail] ?? []).map((content, index) => <tr key={index}><td>{String(index + 1).padStart(3, '0')}</td><td>{content}</td><td>待处理</td></tr>)}</tbody></table></div></div></Modal>
  </div>;
}
