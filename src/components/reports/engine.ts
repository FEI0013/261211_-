import { init, use, registerMap } from 'echarts/core';
import { LineChart, BarChart, ScatterChart, CandlestickChart, PieChart, RadarChart, GaugeChart, FunnelChart, MapChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent, RadarComponent, GeoComponent, VisualMapComponent, DataZoomComponent, ToolboxComponent, AriaComponent, MarkPointComponent, MarkLineComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
use([LineChart, BarChart, ScatterChart, CandlestickChart, PieChart, RadarChart, GaugeChart, FunnelChart, MapChart, GridComponent, LegendComponent, TooltipComponent, RadarComponent, GeoComponent, VisualMapComponent, DataZoomComponent, ToolboxComponent, AriaComponent, MarkPointComponent, MarkLineComponent, CanvasRenderer]);
export { init, registerMap };
