import { test, expect, type Page } from '@playwright/test';
import ExcelJS from 'exceljs';
import fs from 'node:fs/promises';
import { chartKinds } from '../src/examples/reports/charts';
async function start(page: Page, id = '') { await page.goto('/#/reports' + (id ? '/' + id : '')); await expect(page.getByTestId('report-row-count')).toContainText('30 条'); }
async function chartReady(page: Page) { await expect(page.getByTestId('report-chart').first()).toHaveAttribute('data-ready','true'); }

test('reports alias exposes four ready menu entries and all nine ECharts render with data views', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror',e=>errors.push(e.message)); await start(page);
  await expect(page.locator('.sidebar').getByRole('link',{name:'报表',exact:true})).toBeVisible();
  for (const [kind,title] of chartKinds) {
    await page.getByLabel('图表类型',{exact:true}).selectOption(kind); await chartReady(page);
    await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible();
    await page.getByText('查看图表数据',{exact:true}).click(); await expect(page.locator('.ui-report-data tbody tr').first()).toBeVisible();
    if (kind === 'map') await expect(page.locator('.ui-report-data tbody tr')).toHaveCount(34);
    await page.getByText('查看图表数据',{exact:true}).click();
  }
  expect(errors).toEqual([]);
});
test('draft filters apply only after querying; export contains all records of the applied region and period', async ({ page }) => {
  await start(page); await page.getByLabel('统计周期').selectOption('week'); await page.getByLabel('统计区域').selectOption('华东');
  await expect(page.getByTestId('report-row-count')).toContainText('30 条');
  await page.getByRole('button',{name:'查询',exact:true}).click(); await expect(page.getByTestId('report-row-count')).toContainText('7 条'); await chartReady(page);
  const pending = page.waitForEvent('download'); await page.getByRole('button',{name:'导出数据',exact:true}).click(); const downloaded = await pending;
  const book = new ExcelJS.Workbook(); await book.xlsx.readFile((await downloaded.path())!);
  expect(book.worksheets[0].rowCount).toBe(8); expect(book.worksheets[0].getCell('B2').value).toBe(30);
  await page.getByRole('button',{name:'刷新',exact:true}).click(); await expect(page.getByTestId('report-row-count')).toContainText('7 条');
});
test('load failures retry successfully, and empty queries never export stale chart data', async ({ page }) => {
  await start(page); await page.getByLabel('模拟下次失败').check(); await page.getByRole('button',{name:'查询',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('报表加载失败'); await expect(page.getByRole('button',{name:'导出数据',exact:true})).toBeDisabled();
  await page.getByRole('button',{name:'重试加载',exact:true}).click(); await expect(page.getByTestId('report-row-count')).toContainText('30 条');
  await page.getByLabel('模拟下次失败').uncheck(); await page.getByLabel('空数据',{exact:true}).check(); await page.getByRole('button',{name:'查询',exact:true}).click();
  await expect(page.getByRole('heading',{name:'暂无报表数据',exact:true})).toBeVisible(); await expect(page.getByTestId('report-chart')).toHaveCount(0); await expect(page.getByRole('button',{name:'导出数据',exact:true})).toBeDisabled();
});
test('image export creates real PNG pixels and chart expansion restores focus without background shortcuts', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror',error => errors.push(error.message));
  await start(page); await chartReady(page);
  let pending = page.waitForEvent('download'); await page.getByRole('button',{name:'折线图导出图片',exact:true}).click(); const file = await pending;
  const png = await fs.readFile((await file.path())!); expect(png.subarray(1,4).toString()).toBe('PNG'); expect(png.readUInt32BE(16)).toBeGreaterThan(500); expect(png.readUInt32BE(20)).toBe(720); expect(png.length).toBeGreaterThan(10000);
  const opener = page.getByRole('button',{name:'折线图放大',exact:true}); await opener.click();
  const modal = page.getByRole('dialog',{name:'折线图 · 放大',exact:true}); await expect(modal.getByTestId('report-chart')).toHaveAttribute('data-ready','true');
  await page.keyboard.press('Escape'); await expect(modal).toHaveCount(0); await expect(opener).toBeFocused();
  await page.getByRole('button',{name:'折线图还原',exact:true}).click(); await chartReady(page);
  expect(errors).toEqual([]);
});
test('Peity validates edits, supports signed and zero data and shows accessible click feedback', async ({ page }) => {
  await start(page,'peity'); await page.getByLabel('迷你图数据').fill('1,NaN'); await page.getByRole('button',{name:'应用数据',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('有效数字');
  await page.getByLabel('迷你图数据').fill('0,0,0'); await page.getByRole('button',{name:'应用数据',exact:true}).click();
  await expect(page.getByRole('alert')).toHaveCount(0); await expect(page.locator('svg[data-chart-type="donut"] circle')).toHaveCount(2);
  await page.getByLabel('迷你图数据').fill('5,-3,0'); await page.getByRole('button',{name:'应用数据',exact:true}).click(); await expect(page.getByText('饼图：饼图数值不能为负数',{exact:true})).toBeVisible();
  const line = page.getByRole('group',{name:'折线图：5，-3，0',exact:true}); await line.getByRole('button',{name:'第2项：-3',exact:true}).press('Enter'); await expect(page.getByText('折线图：第 2 项 = -3',{exact:true})).toBeVisible();
});
test('mini chart updates and configurable widths work; leaving a live page releases its timer', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror',e=>errors.push(e.message)); await start(page,'peity');
  await page.getByRole('button',{name:'更新一次',exact:true}).click(); await expect(page.getByTestId('mini-update-count')).toContainText('1 次');
  await page.getByLabel('迷你图宽度').selectOption('220'); await expect(page.locator('svg[data-chart-type="line"]')).toHaveAttribute('viewBox','0 0 220 60');
  await page.getByLabel('自动更新',{exact:true}).check(); await expect(page.getByTestId('mini-update-count')).not.toHaveText('已更新 1 次');
  await page.locator('.sidebar').getByRole('link',{name:'Sparkline 趋势图',exact:true}).click(); await expect(page.getByTestId('mini-update-count')).toHaveText('已更新 0 次');
  expect(errors).toEqual([]);
});
test('Sparkline renders signed bars, three-state/discrete charts and comparison lines', async ({ page }) => {
  await start(page,'sparkline'); await expect(page.locator('svg[data-chart-type="tristate"]')).toHaveCount(2); await expect(page.locator('svg[data-chart-type="discrete"]')).toHaveCount(1);
  const negative = page.getByRole('img',{name:'正负柱状对比：5，6，7，2，0，-4，-2，4',exact:true}); await expect(negative.locator('rect[fill="var(--ui-danger)"]')).toHaveCount(2);
  const comparison = page.getByRole('img',{name:/双序列趋势/}); await expect(comparison.locator('polyline')).toHaveCount(2);
});
test('metric dashboard combines real derived totals, utilization, trend charts and detail callbacks', async ({ page }) => {
  await start(page,'metrics'); await chartReady(page); await expect(page.getByRole('heading',{name:'Q1 销量',exact:true})).toBeVisible(); await expect(page.getByRole('heading',{name:'毛利率',exact:true})).toBeVisible();
  await expect(page.getByRole('progressbar')).toHaveCount(4); await expect(page.getByTestId('report-chart')).toHaveCount(2);
  const alerts = page.locator('.ui-card').filter({has:page.getByRole('heading',{name:'预警',exact:true})}); await alerts.getByRole('button',{name:'查看',exact:true}).click(); await expect(page.getByRole('dialog',{name:'预警明细',exact:true})).toContainText('资源使用率达到 65%'); await page.keyboard.press('Escape');
});
test('reports keep single-line controls and responsive charts at desktop and mobile widths', async ({ page }) => {
  for (const width of [1177,390]) {
    await page.setViewportSize({width,height:844}); await start(page); await chartReady(page);
    expect(await page.getByRole('form',{name:'报表查询',exact:true}).evaluate(el=>getComputedStyle(el).flexWrap)).toBe('nowrap');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
    await page.getByLabel('图表类型').selectOption('map'); await chartReady(page);
    await start(page,'metrics'); await chartReady(page); expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  }
});
