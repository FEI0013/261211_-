import { Card } from '../primitives';
import { MiniChart } from './MiniChart';
import { metricChange } from './model';
import type { MetricDefinition } from './types';
export function MetricCard({ label, value, previous, unit, precision = 0, lowerIsBetter = false, trend }: Omit<MetricDefinition, 'id'>) {
  const change = metricChange(value, previous), valid = Number.isFinite(value), positive = change !== undefined && (lowerIsBetter ? change < 0 : change > 0);
  return <Card title={label} className="ui-metric-card"><div className="ui-metric-value"><strong>{valid ? value.toLocaleString('zh-CN', { maximumFractionDigits: precision, minimumFractionDigits: precision }) : '—'}</strong>{unit && <span>{unit}</span>}</div>
    <div className="ui-metric-footer"><span className={change === undefined || change === 0 ? 'ui-muted' : positive ? 'ui-report-positive' : 'ui-report-negative'}>{previous === undefined ? '暂无对比数据' : change === undefined ? '基期为零，无法计算涨跌幅' : (change > 0 ? '↑ ' : change < 0 ? '↓ ' : '') + Math.abs(change).toFixed(1) + '% 较上期'}</span>{trend?.length ? <MiniChart values={trend} label={label + '趋势'} width={96} height={30} /> : null}</div>
  </Card>;
}
