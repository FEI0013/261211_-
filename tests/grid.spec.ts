import { test, expect, type Page } from '@playwright/test';
import { sampleTsv } from '../src/modules/procurement/schema';

async function start(page: Page) {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: '物料采购表', exact: true })).toBeVisible();
  await expect(page.getByRole('textbox', { name: '单元格值' })).toHaveValue('无线键盘');
}

async function position(page: Page, column: number, row: number, widths = [122, 220, 125, 104, 118, 126, 130]) {
  await page.getByTestId('grid-wrap').locator('canvas:visible').first().waitFor({ state: 'visible' });
  const box = await page.getByTestId('grid-wrap').locator('canvas:visible').first().boundingBox();
  if (!box) throw new Error('Grid canvas unavailable');
  const left = box.x + 46 + widths.slice(0, column).reduce((sum, width) => sum + width, 0);
  return { x: left + widths[column] / 2, y: box.y + 42 + row * 40 + 20, right: left + widths[column], bottom: box.y + 42 + (row + 1) * 40 };
}

test('paste dialog, whole-batch undo/redo, save and reload persistence', async ({ page }) => {
  const runtimeErrors: string[] = [];
  page.on('pageerror', error => runtimeErrors.push(error.message));
  await start(page);
  await page.getByRole('button', { name: '粘贴数据', exact: true }).click();
  await page.getByRole('button', { name: '填入示例' }).click();
  await page.getByRole('button', { name: '应用粘贴' }).click();
  await expect(page.getByTestId('dirty-status')).toContainText('3 行');
  await expect(page.getByRole('textbox', { name: '单元格值' })).toHaveValue('机械键盘');
  await page.getByRole('button', { name: '撤销', exact: true }).click();
  await expect(page.getByRole('textbox', { name: '单元格值' })).toHaveValue('无线键盘');
  await expect(page.getByTestId('dirty-status')).toHaveText('所有更改已保存');
  await page.getByRole('button', { name: '重做', exact: true }).click();
  await expect(page.getByRole('textbox', { name: '单元格值' })).toHaveValue('机械键盘');
  await page.screenshot({ path: 'demo-preview.png', fullPage: true });
  await page.getByRole('button', { name: /批量保存/ }).click();
  await expect(page.getByRole('status')).toContainText('已批量保存 3 条记录');
  await expect(page.getByRole('button', { name: '撤销', exact: true })).toBeDisabled();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('table-lab-demo:v1')!));
  expect(saved.rows[0].name).toBe('机械键盘');
  expect(saved.rows[1].quantity).toBe(50);
  expect(saved.rows[0].version).toBe(2);
  await page.reload();
  await expect(page.getByRole('textbox', { name: '单元格值' })).toHaveValue('机械键盘');
  expect(runtimeErrors).toEqual([]);
});

test('native clipboard paste, keyboard undo/redo, and real fill-handle drag', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await start(page);
  const name = await position(page, 1, 0);
  await page.mouse.click(name.x, name.y);
  await page.evaluate(text => navigator.clipboard.writeText(text), sampleTsv);
  await page.keyboard.press('Control+v');
  await expect(page.getByTestId('dirty-status')).toContainText('3 行');
  await page.keyboard.press('Control+z');
  await expect(page.getByTestId('dirty-status')).toHaveText('所有更改已保存');
  await page.keyboard.press('Control+Shift+z');
  await expect(page.getByTestId('dirty-status')).toContainText('3 行');
  const quantity = await position(page, 3, 0);
  await page.mouse.click(quantity.x, quantity.y);
  await expect(page.getByRole('textbox', { name: '单元格值' })).toHaveValue('30');
  await page.mouse.move(quantity.right - 1, quantity.bottom - 1);
  await page.mouse.down();
  await page.mouse.move(quantity.right - 1, quantity.bottom + 3 * 40 - 3, { steps: 18 });
  await page.mouse.up();
  await expect(page.getByRole('status')).toContainText('拖拽填充');
  const fourth = await position(page, 3, 3);
  await page.mouse.click(fourth.x, fourth.y);
  await expect(page.getByRole('textbox', { name: '单元格值' })).toHaveValue('30');
  await page.keyboard.press('Control+z');
  await expect(page.getByRole('textbox', { name: '单元格值' })).toHaveValue('40');
  await page.keyboard.press('Control+Shift+z');
  await expect(page.getByRole('textbox', { name: '单元格值' })).toHaveValue('30');
});

test('invalid input blocks save and can be corrected without losing other changes', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: '粘贴数据', exact: true }).click();
  await page.getByRole('textbox', { name: '批量粘贴内容' }).fill('测试物料\t办公设备\t-2\t100\t待采购');
  await page.getByRole('button', { name: '应用粘贴' }).click();
  await expect(page.getByText('1 个单元格需要修正')).toBeVisible();
  await expect(page.getByRole('button', { name: /批量保存/ })).toBeDisabled();
  await page.getByRole('button', { name: /MAT-0001 · 数量/ }).click();
  await page.getByRole('textbox', { name: '单元格值' }).fill('10');
  await page.getByRole('textbox', { name: '单元格值' }).press('Enter');
  await expect(page.getByText('1 个单元格需要修正')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /批量保存/ })).toBeEnabled();
  await page.getByRole('button', { name: /批量保存/ }).click();
  await expect(page.getByRole('status')).toContainText('已批量保存 1 条记录');
});

test('native cell editor and Escape discard work, with no layout overflow on mobile', async ({ page }) => {
  await start(page);
  const name = await position(page, 1, 0);
  await page.mouse.dblclick(name.x, name.y);
  const input = page.locator('#portal textarea, #portal input').first();
  await expect(input).toBeVisible();
  await input.fill('浏览器编辑测试');
  await input.press('Enter');
  await expect(page.getByTestId('dirty-status')).toContainText('1 行');
  await page.mouse.click(name.x, name.y);
  const formula = page.getByRole('textbox', { name: '单元格值' });
  await formula.fill('不应提交');
  await formula.press('Escape');
  await expect(formula).toHaveValue('浏览器编辑测试');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('button', { name: /批量保存/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'demo-mobile.png', fullPage: true });
});

test('a second tab cannot overwrite a newer saved version; failed edits are retained', async ({ page, context }) => {
  await start(page);
  const second = await context.newPage();
  await start(second);
  for (const [tab, quantity] of [[page, '77'], [second, '88']] as const) {
    const target = await position(tab, 3, 0);
    await tab.mouse.click(target.x, target.y);
    await tab.getByRole('textbox', { name: '单元格值' }).fill(quantity);
    await tab.getByRole('textbox', { name: '单元格值' }).press('Enter');
    await tab.getByRole('button', { name: /批量保存/ }).click();
    if (tab === page) await expect(tab.getByRole('status')).toContainText('已批量保存');
  }
  await expect(second.getByRole('alert')).toContainText('已在其他窗口更新');
  await expect(second.getByTestId('dirty-status')).toContainText('1 行');
  await expect(second.getByRole('textbox', { name: '单元格值' })).toHaveValue('88');
  const saved = await second.evaluate(() => JSON.parse(localStorage.getItem('table-lab-demo:v1')!));
  expect(saved.rows[0].quantity).toBe(77);
});

test('search, field filters, numeric sort, pagination and empty states work together', async ({ page }) => {
  await start(page);
  await expect(page.getByTestId('page-total')).toContainText('1–10 / 匹配 24 条');
  await page.getByRole('button', { name: '下一页', exact: true }).click();
  await expect(page.getByTestId('page-number')).toHaveText('第 2 / 3 页');
  let id = await position(page, 0, 0);
  await page.mouse.click(id.x, id.y);
  await expect(page.getByRole('textbox', { name: '单元格值' })).toHaveValue('MAT-0011');
  await page.getByRole('textbox', { name: '搜索表格' }).fill('键盘');
  await expect(page.getByTestId('page-number')).toHaveText('第 1 / 1 页');
  await expect(page.getByTestId('page-total')).toContainText('匹配 1 条');
  await page.getByRole('textbox', { name: '搜索表格' }).fill('没有这条记录');
  await expect(page.getByRole('heading', { name: '没有匹配的记录' })).toBeVisible();
  await expect(page.getByRole('button', { name: '粘贴数据', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: '清除筛选', exact: true }).click();
  await page.getByRole('button', { name: '筛选', exact: true }).click();
  await page.getByRole('combobox', { name: '筛选字段', exact: true }).selectOption('status');
  await page.getByRole('combobox', { name: '筛选值', exact: true }).selectOption('待采购');
  await expect(page.getByTestId('page-total')).toContainText('匹配 8 条');
  await page.getByRole('combobox', { name: '筛选字段', exact: true }).selectOption('quantity');
  await page.getByRole('spinbutton', { name: '筛选值', exact: true }).fill('40');
  await expect(page.getByTestId('page-total')).toContainText('匹配 5 条');
  await page.getByRole('combobox', { name: '排序字段' }).selectOption('quantity');
  await page.getByRole('button', { name: '切换为降序' }).click();
  id = await position(page, 0, 0);
  await page.mouse.click(id.x, id.y);
  await expect(page.getByRole('textbox', { name: '单元格值' })).toHaveValue('MAT-0007');
  await page.getByRole('combobox', { name: '每页条数' }).selectOption('5');
  await expect(page.getByRole('button', { name: '下一页', exact: true })).toBeDisabled();
});

test('hidden columns, sorted paste/fill and cross-page undo/save preserve record identity', async ({ page }) => {
  await start(page);
  await page.getByRole('combobox', { name: '每页条数' }).selectOption('5');
  await page.getByRole('combobox', { name: '排序字段' }).selectOption('quantity');
  await page.getByRole('button', { name: '切换为降序' }).click();
  await page.getByRole('button', { name: '显示列', exact: true }).click();
  await page.getByRole('checkbox', { name: '显示物料编号', exact: true }).uncheck();
  await page.getByRole('checkbox', { name: '显示类别', exact: true }).uncheck();
  await page.getByRole('button', { name: '显示列', exact: true }).click();
  const visibleWidths = [220, 104, 118, 126, 130];
  const quantity = await position(page, 1, 0, visibleWidths);
  await page.mouse.click(quantity.x, quantity.y);
  await expect(page.getByRole('textbox', { name: '单元格值' })).toHaveValue('80');
  await page.getByRole('button', { name: '粘贴数据', exact: true }).click();
  await page.getByRole('textbox', { name: '批量粘贴内容' }).fill('81\n61');
  await page.getByRole('button', { name: '应用粘贴' }).click();
  await expect(page.getByTestId('dirty-status')).toContainText('2 行');
  await expect(page.getByRole('textbox', { name: '单元格值' })).toHaveValue('81');
  await page.mouse.move(quantity.right - 1, quantity.bottom - 1);
  await page.mouse.down();
  await page.mouse.move(quantity.right - 1, quantity.bottom + 2 * 40 - 3, { steps: 15 });
  await page.mouse.up();
  await expect(page.getByRole('status')).toContainText('拖拽填充');
  await page.getByRole('button', { name: '下一页', exact: true }).click();
  const name = await position(page, 0, 0, visibleWidths);
  await page.mouse.click(name.x, name.y);
  await expect(page.getByRole('textbox', { name: '单元格值' })).toHaveValue('人体工学鼠标');
  await page.getByRole('textbox', { name: '单元格值' }).fill('第二页的修改');
  await page.getByRole('textbox', { name: '单元格值' }).press('Enter');
  await page.getByRole('button', { name: '上一页', exact: true }).click();
  await page.getByRole('button', { name: '撤销', exact: true }).click();
  await expect(page.getByTestId('dirty-status')).toContainText('3 行');
  await page.getByRole('button', { name: '重做', exact: true }).click();
  await expect(page.getByTestId('dirty-status')).toContainText('4 行');
  await page.getByRole('button', { name: /批量保存/ }).click();
  await expect(page.getByRole('status')).toContainText('已批量保存 4 条记录');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('table-lab-demo:v1')!).rows);
  for (const id of ['MAT-0007', 'MAT-0009', 'MAT-0018']) expect(saved.find((row: { id: string }) => row.id === id).quantity).toBe(81);
  expect(saved.find((row: { id: string }) => row.id === 'MAT-0002').name).toBe('第二页的修改');
  expect(saved.find((row: { id: string }) => row.id === 'MAT-0007').category).toBe('网络设备');
});

test('errors hidden by a filter/column/page can be located and fixed', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: '下一页', exact: true }).click();
  const quantity = await position(page, 3, 0);
  await page.mouse.click(quantity.x, quantity.y);
  await page.getByRole('textbox', { name: '单元格值' }).fill('-1');
  await page.getByRole('textbox', { name: '单元格值' }).press('Enter');
  await page.getByRole('button', { name: '显示列', exact: true }).click();
  await page.getByRole('checkbox', { name: '显示数量', exact: true }).uncheck();
  await page.getByRole('button', { name: '显示列', exact: true }).click();
  await page.getByRole('textbox', { name: '搜索表格' }).fill('不存在的记录');
  await expect(page.getByRole('heading', { name: '没有匹配的记录' })).toBeVisible();
  await expect(page.getByRole('button', { name: /批量保存/ })).toBeDisabled();
  await page.getByRole('button', { name: /MAT-0011 · 数量/ }).click();
  await expect(page.getByRole('textbox', { name: '搜索表格' })).toHaveValue('');
  await expect(page.getByTestId('page-number')).toHaveText('第 2 / 3 页');
  await expect(page.getByRole('textbox', { name: '单元格值' })).toHaveValue('-1');
  await page.getByRole('textbox', { name: '单元格值' }).fill('8');
  await page.getByRole('textbox', { name: '单元格值' }).press('Enter');
  await expect(page.getByText('1 个单元格需要修正')).toHaveCount(0);
  await expect(page.getByTestId('dirty-status')).toHaveText('所有更改已保存');
});

test('column controls enforce one visible column; header sorting cycles and mobile controls fit', async ({ page }) => {
  await start(page);
  const quantity = await position(page, 3, 0);
  const box = await page.getByTestId('grid-wrap').locator('canvas:visible').first().boundingBox();
  await page.mouse.click(quantity.x, box!.y + 20);
  await expect(page.getByRole('combobox', { name: '排序字段' })).toHaveValue('quantity');
  await expect(page.getByRole('button', { name: '切换为降序' })).toBeVisible();
  await page.mouse.click(quantity.x, box!.y + 20);
  await expect(page.getByRole('button', { name: '切换为升序' })).toBeVisible();
  await page.mouse.click(quantity.x, box!.y + 20);
  await expect(page.getByRole('combobox', { name: '排序字段' })).toHaveValue('');
  await page.getByRole('button', { name: '显示列', exact: true }).click();
  for (const title of ['物料名称', '类别', '数量', '单价 / ¥', '状态', '小计 / ¥']) await page.getByRole('checkbox', { name: `显示${title}`, exact: true }).uncheck();
  await expect(page.getByRole('checkbox', { name: '显示物料编号', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: '粘贴数据', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: '恢复全部', exact: true }).click();
  await expect(page.getByRole('checkbox', { name: '显示物料名称', exact: true })).toBeChecked();
  await page.getByRole('button', { name: '显示列', exact: true }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('combobox', { name: '排序字段' })).toBeVisible();
  await expect(page.getByRole('button', { name: '下一页', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'demo-mobile.png', fullPage: true });
});

