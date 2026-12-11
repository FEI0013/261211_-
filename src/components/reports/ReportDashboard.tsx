import { ReportChart, type ReportChartProps } from './ReportChart';
import { MetricCard } from './MetricCard';
import type { MetricDefinition } from './types';
export interface ReportPanelDefinition extends ReportChartProps { id: string }
export function ReportDashboard({ metrics = [], panels = [] }: { metrics?: readonly MetricDefinition[]; panels?: readonly ReportPanelDefinition[] }) {
  return <div className="ui-stack"><div className="ui-report-metrics">{metrics.map(({ id, ...metric }) => <MetricCard key={id} {...metric} />)}</div><div className="ui-card-grid">{panels.map(({ id, ...panel }) => <ReportChart key={id} {...panel} />)}</div></div>;
}
