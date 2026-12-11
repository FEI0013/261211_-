import { test, expect, type Page } from '@playwright/test';
import ExcelJS from 'exceljs';

async function file(rows: unknown[][]) {
  const book = new ExcelJS.Workbook(), sheet = book.addWorksheet('物料');
  sheet.addRow(['物料编号', '物料名称', '类别', '数量', '单价 / ¥', '状态']);
  rows.forEach(row => sheet.addRow(row));
  return { name: 'import.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from(await book.xlsx.writeBuffer()) };
}
async function start(page: Page) { await page.goto('/'); await expect(page.getByRole('heading', { name: '物料采购表', exact: true })).toBeVisible(); }

test('import is previewed first, can be undone, creates new records and saves across reload', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: '导入 Excel', exact: true }).click();
  await page.getByLabel('选择 Excel 文件').setInputFiles(await file([
    ['MAT-0001', '导入后的键盘', '办公设备', 66, 299, '已到货'],
    ['NEW-0001', '新增测试', '数码配件', 7, 99.5, '待采购'],
  ]));
  await expect(page.getByText('校验通过', { exact: true })).toBeVisible();
  await expect(page.getByText('新增 1', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '确认导入', exact: true })).toBeEnabled();
  expect(await page.evaluate(() => localStorage.getItem('table-lab-demo:v1'))).toBeNull();
  await page.getByRole('button', { name: '确认导入', exact: true }).click();
  await expect(page.getByTestId('dirty-status')).toContainText('2 行');
  await page.getByRole('textbox', { name: '搜索表格' }).fill('NEW-0001');
  await page.getByRole('checkbox', { name: '选择当前页记录' }).check();
  await expect(page.getByTestId('record-selection-count')).toContainText('1 条记录');
  await page.getByRole('button', { name: '撤销', exact: true }).click();
  await expect(page.getByTestId('dirty-status')).toHaveText('所有更改已保存');
  await expect(page.getByTestId('record-selection-count')).toContainText('0 条记录');
  await page.getByRole('textbox', { name: '搜索表格' }).fill('');
  await expect(page.getByTestId('page-total')).toContainText('全部 24 条');
  await page.getByRole('button', { name: '重做', exact: true }).click();
  await page.getByRole('button', { name: '批量保存', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('已批量保存 2 条记录');
  await page.reload();
  await expect(page.getByRole('textbox', { name: '单元格值', exact: true })).toHaveValue('导入后的键盘');
  await page.getByRole('textbox', { name: '搜索表格' }).fill('NEW-0001');
  await expect(page.getByTestId('page-total')).toContainText('匹配 1 条');
});

test('invalid import is blocked and a replacement file can be validated without applying the invalid rows', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: '导入 Excel', exact: true }).click();
  await page.getByLabel('选择 Excel 文件').setInputFiles(await file([['BAD', '', '设备', -1, 10, '错误状态']]));
  await expect(page.getByText(/处错误/, { exact: false })).toBeVisible();
  await expect(page.getByRole('button', { name: '确认导入', exact: true })).toBeDisabled();
  await page.getByLabel('仅看错误').check();
  await expect(page.locator('.import-table tbody tr')).toHaveCount(1);
  await page.getByLabel('选择 Excel 文件').setInputFiles(await file([['NEW', '合格物料', '设备', 2, 10, '待采购']]));
  await expect(page.getByText('校验通过', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '取消', exact: true }).click();
  await expect(page.getByTestId('dirty-status')).toHaveText('所有更改已保存');
});

test('exports cover every filtered page and selected rows outside the current filter, with full columns', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: '筛选', exact: true }).click();
  await page.getByRole('combobox', { name: '筛选字段', exact: true }).selectOption('status');
  await page.getByRole('combobox', { name: '筛选值', exact: true }).selectOption('待采购');
  await page.getByRole('button', { name: '筛选', exact: true }).click();
  await page.getByRole('combobox', { name: '每页条数' }).selectOption('5');
  await page.getByRole('checkbox', { name: '选择当前页记录' }).check();
  await page.getByRole('button', { name: '下一页', exact: true }).click();
  const canvas = page.getByTestId('grid-wrap').locator('canvas:visible').first();
  await expect(canvas).toBeVisible();
  const box = await canvas.boundingBox();
  await page.mouse.click(box!.x + 23, box!.y + 62);
  await expect(page.getByTestId('record-selection-count')).toContainText('6 条记录');
  await page.getByRole('button', { name: '导出', exact: true }).click();
  let pending = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出当前筛选结果（8 条）', exact: true }).click();
  const first = await pending, firstBook = new ExcelJS.Workbook();
  await firstBook.xlsx.readFile((await first.path())!);
  expect(firstBook.worksheets[0].rowCount).toBe(9);
  expect(firstBook.worksheets[0].getCell('A9').value).toBe('MAT-0022');
  await page.getByRole('textbox', { name: '搜索表格' }).fill('键盘');
  await page.getByRole('textbox', { name: '单元格值', exact: true }).fill('无线键盘_未保存');
  await page.getByRole('textbox', { name: '单元格值', exact: true }).press('Enter');
  await page.getByRole('button', { name: '显示列', exact: true }).click();
  await page.getByRole('checkbox', { name: '显示类别', exact: true }).uncheck();
  await page.getByRole('button', { name: '显示列', exact: true }).click();
  await page.getByRole('button', { name: '导出', exact: true }).click();
  pending = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出勾选记录（6 条）', exact: true }).click();
  const second = await pending, secondBook = new ExcelJS.Workbook();
  await secondBook.xlsx.readFile((await second.path())!);
  expect(secondBook.worksheets[0].rowCount).toBe(7);
  expect(secondBook.worksheets[0].columnCount).toBe(7);
  expect(secondBook.worksheets[0].getCell('B2').value).toBe('无线键盘_未保存');
  expect(secondBook.worksheets[0].getCell('A7').value).toBe('MAT-0016');
  expect(await page.evaluate(() => localStorage.getItem('table-lab-demo:v1'))).toBeNull();
});

test('toolbar stays in a single row on desktop and narrow layouts without page overflow', async ({ page }) => {
  await start(page);
  for (const width of [1440, 900, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    const tops = await page.getByTestId('compact-toolbar').evaluate(element => [...element.children].map(child => Math.round(child.getBoundingClientRect().top)));
    expect(Math.max(...tops) - Math.min(...tops)).toBeLessThanOrEqual(3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test('import preview blocks background save and history shortcuts until it is closed', async ({ page }) => {
  await start(page);
  await page.getByRole('textbox', { name: '单元格值', exact: true }).fill('尚未保存的编辑');
  await page.getByRole('textbox', { name: '单元格值', exact: true }).press('Enter');
  await page.getByRole('button', { name: '导入 Excel', exact: true }).click();
  await page.getByRole('button', { name: '关闭导入' }).focus();
  await page.keyboard.press('Control+z');
  await expect(page.getByTestId('dirty-status')).toContainText('1 行');
  await page.keyboard.press('Control+s');
  await expect(page.getByRole('button', { name: '批量保存', exact: true })).toBeEnabled();
  expect(await page.evaluate(() => localStorage.getItem('table-lab-demo:v1'))).toBeNull();
  await page.getByRole('button', { name: '取消', exact: true }).click();
  await page.getByRole('button', { name: '撤销', exact: true }).click();
  await expect(page.getByTestId('dirty-status')).toHaveText('所有更改已保存');
});
