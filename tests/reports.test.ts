import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import { miniDomain, metricChange, parseMiniValues, reportFileName } from '../src/components/reports/model';
import { createReportData, defaultReportQuery, loadReport } from '../src/examples/reports/api';
import { chartKinds, chartOption, chartTable, primaryMetrics } from '../src/examples/reports/charts';

test('mini numeric parsing accepts signed decimals and rejects empty, nonfinite or oversized input', () => {
  assert.deepEqual(parseMiniValues(' 5, -2，0 3.5 '), [5,-2,0,3.5]);
  for (const value of ['', '1,NaN', '1,Infinity', 'a', '1,,3', Array(2001).fill(1).join(',')]) assert.throws(() => parseMiniValues(value), /有效数字/);
});
test('mini domains retain signed baselines and draw zero series without division by zero', () => {
  assert.deepEqual(miniDomain([0,0]), { min: -1, max: 1, total: 0 });
  assert.deepEqual(miniDomain([-5,3,0]), { min: -5, max: 3, total: -2 });
  for (const values of [[], [NaN], [-1e308,1e308], [1e308,1e308]]) assert.throws(() => miniDomain(values));
});
test('metric comparisons handle zero, negative bases and missing/nonfinite values honestly', () => {
  assert.equal(metricChange(120,100),20); assert.equal(metricChange(0,0),0); assert.equal(metricChange(10,0),undefined);
  assert.equal(metricChange(-80,-100),20); assert.equal(metricChange(Infinity,1),undefined); assert.equal(metricChange(10),undefined);
});
test('report queries produce consistent periods, region totals, OHLC bounds and empty results', () => {
  const month = createReportData(defaultReportQuery), region = createReportData({ ...defaultReportQuery, region: '华东' });
  assert.equal(month.labels.length,30); assert.equal(createReportData({ ...defaultReportQuery, period: 'week' }).labels.length,7);
  assert.equal(createReportData({ ...defaultReportQuery, period: 'year' }).labels.length,12);
  assert.ok(region.sales.reduce((a,b)=>a+b,0) < month.sales.reduce((a,b)=>a+b,0));
  for (const item of month.quotes) { assert.ok(item.low <= Math.min(item.open,item.close)); assert.ok(item.high >= Math.max(item.open,item.close)); }
  const empty = createReportData({ ...defaultReportQuery, empty: true }); assert.equal(empty.labels.length,0); assert.equal(empty.channels.length,0); assert.equal(primaryMetrics(empty)[0].value,0);
});
test('all nine charts have modern series types, matching data views, and licensed 34-region map data', () => {
  const data = createReportData(defaultReportQuery);
  for (const [kind] of chartKinds) {
    const option = chartOption(kind,data), series = option.series as {type:string}[];
    assert.equal(series[0].type,kind); assert.ok(chartTable(kind,data).rows.length > 0);
  }
  assert.equal(chartTable('candlestick',data).rows[0][1],data.quotes[0].open);
  const map = JSON.parse(fs.readFileSync('src/assets/maps/china.json','utf8'));
  assert.equal(map.features.length,34); assert.deepEqual(new Set(map.features.map((feature: {properties:{name:string}})=>feature.properties.name)),new Set(data.regions.map(item=>item.name)));
});
test('query failure occurs once, refresh retry succeeds and AbortSignal cancels outstanding work', async () => {
  const query = { ...defaultReportQuery, failOnce: true }, abort = new AbortController();
  await assert.rejects(loadReport(query,abort.signal),/加载失败/); assert.equal((await loadReport(query,abort.signal)).labels.length,30);
  const pending = loadReport(defaultReportQuery,abort.signal); abort.abort(); await assert.rejects(pending,{ name:'AbortError' });
});
test('metric and detail exports derive from the same successful query without mutating it', () => {
  const query = Object.freeze({ ...defaultReportQuery, region: '华北' as const }), data = createReportData(query), metrics = primaryMetrics(data);
  assert.equal(metrics[0].value,data.sales.reduce((sum,value)=>sum+value,0));
  assert.equal(metrics[1].value,data.revenue.reduce((sum,value)=>sum+value,0));
  assert.equal(metrics[2].value,metrics[1].value-data.costs.reduce((sum,value)=>sum+value,0));
  assert.equal(query.region,'华北');
});
test('image filenames keep meaningful labels while removing filesystem separators', () => {
  assert.equal(reportFileName('收入/成本:月报'),'收入_成本_月报.png'); assert.equal(reportFileName('   '),'报表.png');
});
