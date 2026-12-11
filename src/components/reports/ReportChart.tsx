import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { EChartsType, ECElementEvent } from 'echarts/core';
import { Download, Expand, RotateCcw } from 'lucide-react';
import { Button, Card, EmptyState, Notice } from '../primitives';
import { Modal } from '../modal/Modal';
import { errorMessage, reportFileName } from './model';
import type { ReportChartHandle, ReportChartOption, ReportMapDefinition, ReportPoint, ReportTableData } from './types';
import { useThemeMode } from '../theme/ThemeProvider';
import { getBlueTheme } from '../../theme/blue';
import { themeReportOption } from './theme';
export interface ReportChartProps {
  title: string; option: ReportChartOption; height?: number; data?: ReportTableData;
  loading?: boolean; empty?: boolean; error?: string; onRetry?: () => void;
  maps?: readonly ReportMapDefinition[]; onPointClick?: (point: ReportPoint) => void; expandable?: boolean;
}
export const ReportChart = forwardRef<ReportChartHandle, ReportChartProps>(function ReportChartView(props, ref) {
  const mode = useThemeMode(), modeRef = useRef(mode), appliedMode = useRef<typeof mode>(); modeRef.current = mode;
  const { title, option, height = 360, data, loading = false, empty = false, error, onRetry, maps, expandable = true } = props;
  const host = useRef<HTMLDivElement>(null), instance = useRef<EChartsType>(), latest = useRef(props), applyRef = useRef<() => void>(() => {}), [ready, setReady] = useState(false), [failure, setFailure] = useState(''), [actionError, setActionError] = useState(''), [attempt, setAttempt] = useState(0), [expanded, setExpanded] = useState(false);
  latest.current = props;
  const blocked = loading || empty || !!error;
  useEffect(() => {
    if (blocked || !host.current) return;
    const node = host.current; let stopped = false, frame = 0, engine: typeof import('./engine') | undefined;
    setReady(false); setFailure('');
    const apply = () => {
      const chart = instance.current; if (!chart || stopped) return;
      try {
        for (const map of latest.current.maps ?? []) engine?.registerMap(map.name, map.geoJSON);
        const themeChanged = appliedMode.current !== undefined && appliedMode.current !== modeRef.current;
        chart.setOption(themeReportOption(latest.current.option, modeRef.current, getComputedStyle(node).fontFamily), { notMerge: !themeChanged });
        appliedMode.current = modeRef.current;
        setFailure(''); setReady(true);
      } catch (cause) { setFailure(errorMessage(cause)); setReady(false); }
    };
    applyRef.current = apply;
    const fit = () => {
      if (stopped || !engine || node.clientWidth < 1 || node.clientHeight < 1) return;
      if (!instance.current) {
        const chart = engine.init(node, undefined, { renderer: 'canvas' }); instance.current = chart;
        chart.on('click', (event: ECElementEvent) => latest.current.onPointClick?.({ name: event.name, seriesName: event.seriesName ?? '', dataIndex: event.dataIndex, value: event.value }));
        apply();
      } else instance.current.resize();
    };
    const observer = new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(fit); }); observer.observe(node);
    void import('./engine').then(value => { if (!stopped) { engine = value; fit(); } }).catch(cause => { if (!stopped) setFailure(errorMessage(cause)); });
    return () => { stopped = true; observer.disconnect(); cancelAnimationFrame(frame); applyRef.current = () => {}; instance.current?.dispose(); instance.current = undefined; appliedMode.current = undefined; };
  }, [blocked, attempt]);
  useEffect(() => { applyRef.current(); }, [option, maps, mode]);
  const available = ready && !blocked && !failure;
  const exportImage = () => {
    if (!available || !instance.current) return;
    try { setActionError(''); const link = document.createElement('a'); link.download = reportFileName(title); link.href = instance.current.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: getBlueTheme(mode).surface }); link.click(); }
    catch (cause) { setActionError(errorMessage(cause)); }
  };
  const restore = () => { if (available) { instance.current?.dispatchAction({ type: 'restore' }); } };
  useImperativeHandle(ref, () => ({ exportImage, restore, resize: () => instance.current?.resize() }));
  return <Card title={title} className="ui-report-chart" actions={<>
    <Button size="sm" disabled={!available} icon={<RotateCcw size={13} />} aria-label={title + '还原'} onClick={restore}>还原</Button>
    {expandable && <Button size="sm" disabled={!available} icon={<Expand size={13} />} aria-label={title + '放大'} onClick={() => setExpanded(true)}>放大</Button>}
    <Button size="sm" disabled={!available} icon={<Download size={13} />} aria-label={title + '导出图片'} onClick={exportImage}>图片</Button>
  </>}>
    <div className="ui-report-stage" data-testid="report-chart" data-ready={available} aria-label={title + '图表'} aria-busy={loading || !ready && !failure && !empty && !error} style={{ height }}>
      <div ref={host} className="ui-report-canvas" style={{ visibility: blocked || failure ? 'hidden' : 'visible' }} />
      {(loading || !ready && !failure && !empty && !error) && <div className="ui-report-overlay" role="status">正在加载图表…</div>}
      {!loading && (error || failure) && <div className="ui-report-overlay"><Notice tone="error">{error || failure}<Button size="sm" onClick={() => { setFailure(''); setAttempt(value => value + 1); onRetry?.(); }}>重试图表</Button></Notice></div>}
      {!loading && !error && !failure && empty && <div className="ui-report-overlay"><EmptyState title="暂无报表数据" description="请调整查询条件后重试。" /></div>}
    </div>
    {actionError && <Notice tone="error">{actionError}</Notice>}
    {data && available && <details className="ui-report-data"><summary>查看图表数据</summary><div><table><thead><tr>{data.columns.map((name, index) => <th key={index}>{name}</th>)}</tr></thead><tbody>{data.rows.map((row, index) => <tr key={index}>{row.map((value, column) => <td key={column}>{value ?? '—'}</td>)}</tr>)}</tbody></table></div></details>}
    {expanded && <Modal open title={title + ' · 放大'} size="full" onClose={() => setExpanded(false)}><ReportChart {...props} expandable={false} height={480} /></Modal>}
  </Card>;
});
