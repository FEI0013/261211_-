import { test, expect, type Page } from '@playwright/test';

const widths = [122, 220, 125, 104, 118, 126, 130];
async function start(page: Page) {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: '物料采购表', exact: true })).toBeVisible();
}
async function openHeader(page: Page, column: number, title: string) {
  const canvas = page.getByTestId('grid-wrap').locator('canvas:visible').first();
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  if (!box) throw new Error('No grid canvas');
  const right = box.x + 46 + widths.slice(0, column + 1).reduce((sum, width) => sum + width, 0);
  await page.mouse.click(right - 14, box.y + 21);
  const dialog = page.getByRole('dialog', { name: `${title}表头筛选` });
  await expect(dialog).toBeVisible();
  return dialog;
}
async function checkRecord(page: Page, row: number) {
  const canvas = page.getByTestId('grid-wrap').locator('canvas:visible').first();
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  if (!box) throw new Error('No grid canvas');
  await page.mouse.click(box.x + 23, box.y + 42 + row * 40 + 20);
}

test('checkbox record selection survives paging/sorting and batch edits are undoable and saved by ID', async ({ page }) => {
  await start(page);
  await checkRecord(page, 0);
  await expect(page.getByTestId('record-selection-count')).toHaveText('已选 1 条记录');
  await checkRecord(page, 1);
  await expect(page.getByTestId('record-selection-count')).toHaveText('已选 2 条记录');
  await page.getByRole('button', { name: '下一页', exact: true }).click();
  await checkRecord(page, 0);
  await expect(page.getByTestId('record-selection-count')).toHaveText('已选 3 条记录');
  await page.getByRole('combobox', { name: '排序字段' }).selectOption('quantity');
  await page.getByRole('button', { name: '切换为降序' }).click();
  await expect(page.getByTestId('record-selection-count')).toHaveText('已选 3 条记录');
  await page.getByRole('button', { name: '批量操作', exact: true }).click();
  await page.getByRole('combobox', { name: '批量修改值', exact: true }).selectOption('已到货');
  await page.getByRole('button', { name: '应用到已选记录' }).click();
  await expect(page.getByTestId('dirty-status')).toContainText('3 行');
  await page.getByRole('button', { name: '撤销', exact: true }).click();
  await expect(page.getByTestId('dirty-status')).toHaveText('所有更改已保存');
  await expect(page.getByTestId('record-selection-count')).toHaveText('已选 3 条记录');
  await page.getByRole('button', { name: '重做', exact: true }).click();
  await page.getByRole('button', { name: /批量保存/ }).click();
  await expect(page.getByRole('status')).toContainText('已批量保存 3 条记录');
  const rows = await page.evaluate(() => JSON.parse(localStorage.getItem('table-lab-demo:v1')!).rows);
  for (const id of ['MAT-0001', 'MAT-0002', 'MAT-0011']) expect(rows.find((row: { id: string }) => row.id === id).status).toBe('已到货');
  expect(rows.find((row: { id: string }) => row.id === 'MAT-0007').status).toBe('待采购');
  await page.getByRole('button', { name: '批量操作', exact: true }).click();
  await page.getByRole('button', { name: '清除选择', exact: true }).click();
  await expect(page.getByTestId('record-selection-count')).toHaveText('已选 0 条记录');
});

test('select all on a page and across matching pages; all selected records remain actionable when filtered out', async ({ page }) => {
  await start(page);
  await expect(page.locator('.table-title-row input[type="checkbox"]')).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: '选择当前页记录' })).toHaveCount(1);
  await page.getByRole('checkbox', { name: '选择当前页记录' }).check();
  await expect(page.getByTestId('record-selection-count')).toHaveText('已选 10 条记录');
  await page.getByRole('button', { name: '下一页', exact: true }).click();
  await page.getByRole('checkbox', { name: '选择当前页记录' }).check();
  await expect(page.getByTestId('record-selection-count')).toHaveText('已选 20 条记录');
  await page.getByRole('button', { name: '上一页', exact: true }).click();
  await page.getByRole('checkbox', { name: '选择当前页记录' }).uncheck();
  await expect(page.getByTestId('record-selection-count')).toHaveText('已选 10 条记录');
  const dialog = await openHeader(page, 5, '状态');
  await dialog.getByRole('button', { name: '清空选项' }).click();
  await dialog.getByRole('checkbox', { name: '筛选项 待采购', exact: true }).check();
  await dialog.getByRole('button', { name: '应用筛选' }).click();
  await expect(page.getByTestId('page-total')).toContainText('匹配 8 条');
  await page.getByRole('button', { name: '批量操作', exact: true }).click();
  await page.getByRole('button', { name: '选择全部筛选结果（8 条）', exact: true }).click();
  await expect(page.getByTestId('record-selection-count')).toHaveText('已选 8 条记录');
  await page.getByRole('combobox', { name: '批量修改值', exact: true }).selectOption('已到货');
  await page.getByRole('button', { name: '应用到已选记录' }).click();
  await expect(page.getByRole('heading', { name: '没有匹配的记录' })).toBeVisible();
  await page.getByRole('button', { name: '批量操作', exact: true }).click();
  await expect(page.getByText('其中 8 条不在当前筛选结果中')).toBeVisible();
  await page.getByRole('button', { name: '撤销', exact: true }).click();
  await expect(page.getByTestId('page-total')).toContainText('匹配 8 条');
  await page.getByRole('button', { name: '重做', exact: true }).click();
  await page.getByRole('button', { name: /批量保存/ }).click();
  await expect(page.getByRole('status')).toContainText('已批量保存 8 条记录');
});

test('each header opens value checklists; multiple column filters combine and hidden filters can be cleared', async ({ page }) => {
  await start(page);
  let dialog = await openHeader(page, 5, '状态');
  await dialog.getByRole('button', { name: '清空选项' }).click();
  for (const status of ['待采购', '已下单']) await dialog.getByRole('checkbox', { name: `筛选项 ${status}`, exact: true }).check();
  await dialog.getByRole('button', { name: '应用筛选' }).click();
  await expect(page.getByTestId('page-total')).toContainText('匹配 16 条');
  dialog = await openHeader(page, 2, '类别');
  await dialog.getByRole('button', { name: '清空选项' }).click();
  await dialog.getByRole('textbox', { name: '搜索筛选项' }).fill('办公设备');
  await dialog.getByRole('checkbox', { name: '全选匹配筛选项' }).check();
  await dialog.getByRole('button', { name: '应用筛选' }).click();
  await expect(page.getByTestId('page-total')).toContainText('匹配 4 条');
  dialog = await openHeader(page, 5, '状态');
  await expect(dialog.getByRole('checkbox', { name: '筛选项 待采购', exact: true })).toBeChecked();
  await expect(dialog.getByRole('checkbox', { name: '筛选项 已下单', exact: true })).toBeChecked();
  await dialog.getByRole('button', { name: '清除此列筛选' }).click();
  await expect(page.getByTestId('page-total')).toContainText('匹配 5 条');
  await page.getByRole('button', { name: '显示列', exact: true }).click();
  await page.getByRole('checkbox', { name: '显示类别', exact: true }).uncheck();
  await page.getByRole('button', { name: '显示列', exact: true }).click();
  await expect(page.getByTestId('page-total')).toContainText('匹配 5 条');
  await page.getByRole('button', { name: '筛选', exact: true }).click();
  await page.getByRole('button', { name: '清除类别筛选', exact: true }).click();
  await expect(page.getByTestId('page-total')).toContainText('匹配 24 条');
});

test('numeric and calculated headers filter independently; cancel does not apply a draft', async ({ page }) => {
  await start(page);
  let dialog = await openHeader(page, 3, '数量');
  await dialog.getByRole('spinbutton', { name: '列筛选条件值' }).fill('40');
  await dialog.getByRole('button', { name: '应用筛选' }).click();
  await expect(page.getByTestId('page-total')).toContainText('匹配 5 条');
  dialog = await openHeader(page, 4, '单价 / ¥');
  await dialog.getByRole('spinbutton', { name: '列筛选条件值' }).fill('100');
  await dialog.getByRole('button', { name: '应用筛选' }).click();
  await expect(page.getByTestId('page-total')).toContainText('匹配 2 条');
  dialog = await openHeader(page, 6, '小计 / ¥');
  await dialog.getByRole('spinbutton', { name: '列筛选条件值' }).fill('8000');
  await dialog.getByRole('button', { name: '应用筛选' }).click();
  await expect(page.getByTestId('page-total')).toContainText('匹配 1 条');
  dialog = await openHeader(page, 0, '物料编号');
  await dialog.getByRole('button', { name: '清空选项' }).click();
  await dialog.getByRole('button', { name: '关闭表头筛选' }).click();
  await expect(page.getByTestId('page-total')).toContainText('匹配 1 条');
  dialog = await openHeader(page, 1, '物料名称');
  await dialog.getByRole('button', { name: '清空选项' }).click();
  await dialog.getByRole('button', { name: '应用筛选' }).click();
  await expect(page.getByRole('heading', { name: '没有匹配的记录' })).toBeVisible();
  await page.getByRole('button', { name: '清除筛选', exact: true }).click();
  await expect(page.getByTestId('page-total')).toContainText('匹配 24 条');
});

test('reapplying an unchanged checklist retains its filter when another column narrows available values', async ({ page }) => {
  await start(page);
  let dialog = await openHeader(page, 5, '状态');
  await dialog.getByRole('button', { name: '清空选项' }).click();
  await dialog.getByRole('checkbox', { name: '筛选项 待采购', exact: true }).check();
  await dialog.getByRole('button', { name: '应用筛选' }).click();
  dialog = await openHeader(page, 1, '物料名称');
  await dialog.getByRole('button', { name: '清空选项' }).click();
  await dialog.getByRole('checkbox', { name: '筛选项 无线键盘', exact: true }).check();
  await dialog.getByRole('button', { name: '应用筛选' }).click();
  await expect(page.getByTestId('page-total')).toContainText('匹配 1 条');
  dialog = await openHeader(page, 5, '状态');
  await dialog.getByRole('button', { name: '应用筛选' }).click();
  await page.getByRole('button', { name: '筛选', exact: true }).click();
  await page.getByRole('button', { name: '清除物料名称筛选', exact: true }).click();
  await expect(page.getByTestId('page-total')).toContainText('匹配 8 条');
});

