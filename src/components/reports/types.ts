import type { ComposeOption, registerMap } from 'echarts/core';
import type { LineSeriesOption, BarSeriesOption, ScatterSeriesOption, CandlestickSeriesOption, PieSeriesOption, RadarSeriesOption, GaugeSeriesOption, FunnelSeriesOption, MapSeriesOption } from 'echarts/charts';
import type { GridComponentOption, LegendComponentOption, TooltipComponentOption, RadarComponentOption, GeoComponentOption, VisualMapComponentOption, DataZoomComponentOption, ToolboxComponentOption, AriaComponentOption, MarkPointComponentOption, MarkLineComponentOption } from 'echarts/components';
export type ReportChartOption = ComposeOption<LineSeriesOption | BarSeriesOption | ScatterSeriesOption | CandlestickSeriesOption | PieSeriesOption | RadarSeriesOption | GaugeSeriesOption | FunnelSeriesOption | MapSeriesOption | GridComponentOption | LegendComponentOption | TooltipComponentOption | RadarComponentOption | GeoComponentOption | VisualMapComponentOption | DataZoomComponentOption | ToolboxComponentOption | AriaComponentOption | MarkPointComponentOption | MarkLineComponentOption>;
export interface ReportMapDefinition { name: string; geoJSON: Parameters<typeof registerMap>[1] }
export interface ReportTableData { columns: readonly string[]; rows: readonly (readonly (string | number | null)[])[] }
export interface ReportPoint { name: string; seriesName: string; dataIndex: number; value: unknown }
export interface ReportChartHandle { exportImage: () => void; restore: () => void; resize: () => void }
export type MiniChartType = 'line' | 'bar' | 'pie' | 'donut' | 'tristate' | 'discrete';
export interface MetricDefinition {
  id: string; label: string; value: number; previous?: number; unit?: string;
  precision?: number; lowerIsBetter?: boolean; trend?: readonly number[];
}
