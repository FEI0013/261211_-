export function parseMiniValues(text: string): number[] {
  const cells = text.trim().split(/[,，\s]+/);
  if (!text.trim() || /(^|[,，])\s*([,，]|$)/.test(text) || cells.length > 2000 || cells.some(cell => !cell || !Number.isFinite(Number(cell)))) throw new Error('请输入 1–2,000 个有效数字，以逗号或空格分隔');
  return cells.map(Number);
}
export function miniDomain(values: readonly number[]) {
  if (!values.length || values.length > 2000 || values.some(value => !Number.isFinite(value))) throw new Error('图表数据必须包含 1–2,000 个有限数字');
  let min = Math.min(0, ...values), max = Math.max(0, ...values);
  if (min === max) { min = -1; max = 1; }
  const total = values.reduce((sum, value) => sum + value, 0);
  if (!Number.isFinite(max - min) || !Number.isFinite(total)) throw new Error('图表数值超出可绘制范围');
  return { min, max, total };
}
export function metricChange(value: number, previous?: number) {
  if (!Number.isFinite(value) || previous === undefined || !Number.isFinite(previous)) return undefined;
  if (previous === 0) return value === 0 ? 0 : undefined;
  return (value - previous) / Math.abs(previous) * 100;
}
export function reportFileName(title: string) { return (title.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').trim() || '报表') + '.png'; }
export function errorMessage(error: unknown) { return error instanceof Error ? error.message : typeof error === 'string' ? error : '加载失败，请重试'; }
