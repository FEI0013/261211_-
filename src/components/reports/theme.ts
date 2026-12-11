import { getBlueChartColors, getBlueTheme, type BlueThemeMode } from '../../theme/blue';
import type { ReportChartOption } from './types';
type Config = Record<string, unknown>;
const object = (value: unknown): Config => value && typeof value === 'object' && !Array.isArray(value) ? value as Config : {};
/** Apply semantic defaults without mutating module options or replacing business colors. */
export function themeReportOption(option: ReportChartOption, mode: BlueThemeMode, fontFamily: string): ReportChartOption {
  const t=getBlueTheme(mode), palette=getBlueChartColors(mode), source=option as Config;
  const merge=(value:unknown,defaults:Config)=>({...defaults,...object(value)});
  const each=(value:unknown,convert:(item:Config)=>Config)=>Array.isArray(value)?value.map(item=>convert(object(item))):convert(object(value));
  const axis=(item:Config)=>({...item,axisLabel:merge(item.axisLabel,{color:t.textMuted}),nameTextStyle:merge(item.nameTextStyle,{color:t.textMuted}),axisLine:{...object(item.axisLine),lineStyle:merge(object(item.axisLine).lineStyle,{color:t.borderStrong})},splitLine:{...object(item.splitLine),lineStyle:merge(object(item.splitLine).lineStyle,{color:t.border})}});
  const result:Config={animation:false,color:palette.series,backgroundColor:t.surface,...source,textStyle:merge(source.textStyle,{color:t.text,fontFamily}),aria:{enabled:true,...object(source.aria)}};
  for(const key of ['xAxis','yAxis','radiusAxis','angleAxis'])if(source[key])result[key]=each(source[key],axis);
  for(const key of ['title','legend','visualMap'])if(source[key])result[key]=each(source[key],item=>({...item,textStyle:merge(item.textStyle,{color:t.textSecondary}),...(key==='legend'?{inactiveColor:t.textDisabled}:{})}));
  result.tooltip=each(source.tooltip,item=>({backgroundColor:t.raised,borderColor:t.borderStrong,...item,textStyle:merge(item.textStyle,{color:t.text}),renderMode:'richText',confine:true}));
  if(source.toolbox)result.toolbox={...object(source.toolbox),iconStyle:{borderColor:t.textMuted},emphasis:{iconStyle:{borderColor:t.primary}}};
  if(source.dataZoom)result.dataZoom=each(source.dataZoom,item=>({borderColor:t.border,backgroundColor:t.subtle,fillerColor:t.selection,textStyle:{color:t.textMuted},handleStyle:{color:t.primary,borderColor:t.primary},dataBackground:{lineStyle:{color:t.textMuted},areaStyle:{color:t.primarySoft}},selectedDataBackground:{lineStyle:{color:t.primary},areaStyle:{color:t.selection}},...item}));
  return result as ReportChartOption;
}
