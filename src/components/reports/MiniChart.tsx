import { useId, type CSSProperties } from 'react';
import { miniDomain } from './model';
import type { MiniChartType } from './types';
import { useThemeMode } from '../theme/ThemeProvider';
import { getBlueChartColors } from '../../theme/blue';
export interface MiniChartProps {
  values: readonly number[]; type?: MiniChartType; label: string; width?: number; height?: number;
  color?: string; negativeColor?: string; area?: boolean; comparison?: readonly number[];
  onValueClick?: (index: number, value: number) => void;
}
export function MiniChart({ values, type = 'line', label, width = 140, height = 48, color = 'var(--ui-primary)', negativeColor = 'var(--ui-danger)', area = true, comparison, onValueClick }: MiniChartProps) {
  const id = useId(), mode = useThemeMode();
  let domain: ReturnType<typeof miniDomain>;
  try { domain = miniDomain(comparison ? [...values, ...comparison] : values); if (!values.length) throw new Error('暂无数据'); if ((type === 'pie' || type === 'donut') && values.some(value => value < 0)) throw new Error('饼图数值不能为负数'); }
  catch (error) { return <span className="ui-muted" role="status">{label}：{(error as Error).message}</span>; }
  const w = Number.isFinite(width) ? Math.max(24, width) : 140, h = Number.isFinite(height) ? Math.max(24, height) : 48, pad = 4;
  const y = (value: number) => h - pad - (value - domain.min) / (domain.max - domain.min) * (h - 2 * pad);
  const x = (index: number, length = values.length) => pad + index * (w - 2 * pad) / Math.max(1, length - 1);
  const points = values.map((value, index) => x(index) + ',' + y(value)).join(' ');
  const action = (index: number, value: number) => onValueClick ? { role: 'button', tabIndex: 0, 'aria-label': '第' + (index + 1) + '项：' + value, onClick: () => onValueClick(index, value), onKeyDown: (event: React.KeyboardEvent<SVGElement>) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onValueClick(index, value); } } } : {};
  const colors = [color, ...getBlueChartColors(mode).series.slice(1)];
  let start = -Math.PI / 2;
  return <svg className="ui-mini-chart" role={onValueClick ? 'group' : 'img'} aria-labelledby={id} data-chart-type={type} viewBox={'0 0 ' + w + ' ' + h} style={{ width: w, height: h, maxWidth: '100%', '--ui-mini-color': color } as CSSProperties}>
    <title id={id}>{label + '：' + values.join('，')}</title>
    {(type === 'pie' || type === 'donut') ? domain.total <= 0 ? <circle cx={w / 2} cy={h / 2} r={Math.min(w, h) / 2 - pad} fill="var(--ui-border)" /> : values.map((value, index) => {
      if (!value) return null;
      const angle = value / domain.total * Math.PI * 2, end = start + angle, r = Math.min(w, h) / 2 - pad, cx = w / 2, cy = h / 2;
      const path = angle >= Math.PI * 2 - 1e-8 ? null : 'M' + cx + ',' + cy + ' L' + (cx + r * Math.cos(start)) + ',' + (cy + r * Math.sin(start)) + ' A' + r + ',' + r + ' 0 ' + (angle > Math.PI ? 1 : 0) + ',1 ' + (cx + r * Math.cos(end)) + ',' + (cy + r * Math.sin(end)) + ' Z';
      start = end;
      return path ? <path key={index} d={path} fill={colors[index % colors.length]} {...action(index, value)}><title>{value}</title></path> : <circle key={index} cx={cx} cy={cy} r={r} fill={color} {...action(index, value)}><title>{value}</title></circle>;
    }) : type === 'line' ? <>
      {area && <polygon points={pad + ',' + y(0) + ' ' + points + ' ' + x(values.length - 1) + ',' + y(0)} fill={color} opacity=".12" />}
      <polyline points={points} stroke={color} strokeWidth="2" fill="none" strokeLinejoin="round" />
      {comparison && <polyline points={comparison.map((value, index) => x(index, comparison.length) + ',' + y(value)).join(' ')} stroke="var(--ui-muted)" strokeDasharray="3 3" strokeWidth="1.5" fill="none" />}
      {values.map((value, index) => <circle key={index} cx={x(index)} cy={y(value)} r={onValueClick ? 4 : 2} fill={color} {...action(index, value)}><title>{value}</title></circle>)}
    </> : values.map((value, index) => {
      const step = (w - pad * 2) / values.length, barWidth = Math.max(.5, step - 2), center = pad + index * step;
      const top = type === 'tristate' ? value > 0 ? pad : h / 2 : y(Math.max(0, value));
      const bottom = type === 'tristate' ? value < 0 ? h - pad : h / 2 : y(Math.min(0, value));
      return type === 'discrete' ? <line key={index} x1={center} x2={center + barWidth} y1={y(value)} y2={y(value)} stroke={color} strokeWidth="3" {...action(index, value)}><title>{value}</title></line> : <rect key={index} x={center} y={top} width={barWidth} height={Math.max(1, bottom - top)} fill={value < 0 ? negativeColor : value === 0 ? 'var(--ui-muted)' : color} {...action(index, value)}><title>{value}</title></rect>;
    })}
    {type === 'donut' && <circle cx={w / 2} cy={h / 2} r={(Math.min(w, h) / 2 - pad) * .6} fill="var(--ui-surface)" />}
  </svg>;
}
