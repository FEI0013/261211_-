import { test, expect, type Page } from '@playwright/test';
import ExcelJS from 'exceljs';

async function start(page: Page) { await page.goto('/'); await expect(page.getByRole('heading', { name: '物料采购表', exact: true })).toBeVisible(); }
async function more(page: Page, name: string) { await page.getByRole('button', { name: '更多', exact: true }).click(); await page.getByRole('button', { name, exact: true }).click(); }

test('record creation and deletion are validated, undoable and included in atomic saves', async ({ page }) => {
  await start(page); await more(page, '新增记录');
  const dialog = page.getByRole('dialog', { name: '新增记录', exact: true });
  await dialog.getByLabel('记录物料编号', { exact: true }).fill('MAT-0001');
  await expect(dialog.getByText('编号已存在')).toBeVisible();
  await dialog.getByLabel('记录物料编号', { exact: true }).fill('CUSTOM-01');
  await dialog.getByLabel('记录物料名称', { exact: true }).fill('新建物料');
  await dialog.getByLabel('记录数量', { exact: true }).fill('3');
  await dialog.getByLabel('记录单价 / ¥', { exact: true }).fill('25');
  await dialog.getByRole('button', { name: '应用记录' }).click();
  await expect(page.getByTestId('page-total')).toContainText('全部 25 条');
  await expect(page.getByTestId('page-number')).toContainText('第 3 / 3 页');
  await page.getByRole('button', { name: '撤销', exact: true }).click();
  await expect(page.getByTestId('dirty-status')).toHaveText('所有更改已保存');
  await page.getByRole('button', { name: '重做', exact: true }).click();
  await page.getByLabel('搜索表格', { exact: true }).fill('CUSTOM-01');
  await page.getByLabel('选择当前页记录', { exact: true }).check();
  await page.getByLabel('搜索表格', { exact: true }).fill('MAT-0001');
  await page.getByLabel('选择当前页记录', { exact: true }).check();
  await more(page, '删除勾选记录（2 条）');
  await page.getByRole('button', { name: '确认删除 2 条' }).click();
  await expect(page.getByTestId('dirty-status')).toContainText('删除 1 条');
  await page.getByRole('button', { name: '撤销', exact: true }).click();
  await expect(page.getByTestId('page-total')).toContainText('全部 25 条');
  await page.getByRole('button', { name: '重做', exact: true }).click();
  await page.getByRole('button', { name: '批量保存', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('已批量保存 1 条记录');
  await page.reload();
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('table-lab-demo:v1')!).rows);
  expect(stored).toHaveLength(23);
  expect(stored.some((row: { id: string }) => ['MAT-0001', 'CUSTOM-01'].includes(row.id))).toBe(false);
});

test('record details are readonly, edit dialog preserves IDs and blocks background shortcuts', async ({ page }) => {
  await start(page); await more(page, '当前记录详情');
  await expect(page.getByLabel('记录物料名称', { exact: true })).toHaveAttribute('readonly', '');
  await page.getByRole('button', { name: '关闭', exact: true }).click();
  await more(page, '编辑当前记录');
  await expect(page.getByLabel('记录物料编号', { exact: true })).toHaveAttribute('readonly', '');
  await page.getByLabel('记录物料名称', { exact: true }).fill('整行编辑');
  await page.getByRole('button', { name: '应用记录' }).click();
  await more(page, '当前记录详情');
  await page.getByRole('button', { name: '关闭记录窗口' }).focus();
  await page.keyboard.press('Control+z'); await page.keyboard.press('Control+s');
  expect(await page.evaluate(() => localStorage.getItem('table-lab-demo:v1'))).toBeNull();
  await expect(page.getByTestId('dirty-status')).toContainText('1 行');
  await page.getByRole('button', { name: '关闭', exact: true }).click();
  await page.getByRole('button', { name: '撤销', exact: true }).click();
  await expect(page.getByLabel('单元格值', { exact: true })).toHaveValue('无线键盘');
});

test('query, sort, pagination, selection, grouped headers and column layout restore after reload', async ({ page }) => {
  await start(page);
  await page.getByLabel('每页条数', { exact: true }).selectOption('5');
  await page.getByLabel('排序字段', { exact: true }).selectOption('price');
  await page.getByLabel('跳转页码', { exact: true }).fill('3');
  await page.getByRole('button', { name: '跳转', exact: true }).click();
  await page.getByLabel('选择当前页记录', { exact: true }).check();
  await page.getByRole('button', { name: '显示列', exact: true }).click();
  await page.getByLabel('显示类别', { exact: true }).uncheck();
  await page.getByLabel('组合表头', { exact: true }).check();
  await page.getByLabel('行高', { exact: true }).selectOption('32');
  await page.getByLabel('冻结列数', { exact: true }).selectOption('2');
  await page.getByRole('button', { name: '显示列', exact: true }).click();
  await page.reload();
  await expect(page.getByTestId('page-number')).toContainText('第 3 / 5 页');
  await expect(page.getByTestId('record-selection-count')).toHaveText('已选 5 条记录');
  await expect(page.getByLabel('排序字段', { exact: true })).toHaveValue('price');
  await page.getByRole('button', { name: '显示列', exact: true }).click();
  await expect(page.getByLabel('显示类别', { exact: true })).not.toBeChecked();
  await expect(page.getByLabel('组合表头', { exact: true })).toBeChecked();
  await expect(page.getByLabel('行高', { exact: true })).toHaveValue('32');
  await page.getByRole('button', { name: '显示列', exact: true }).click();
  await page.getByLabel('搜索表格', { exact: true }).fill('无线');
  await page.reload();
  await expect(page.getByLabel('搜索表格', { exact: true })).toHaveValue('无线');
  await more(page, '恢复默认视图');
  await expect(page.getByLabel('搜索表格', { exact: true })).toHaveValue('');
  await expect(page.getByTestId('record-selection-count')).toHaveText('已选 0 条记录');
});

test('summary scope includes all matching pages, visible page or cross-page selected IDs and live edits', async ({ page }) => {
  await start(page);
  await expect(page.getByTestId('table-summary')).toContainText('24 条');
  await page.getByLabel('汇总范围', { exact: true }).selectOption('page');
  await expect(page.getByTestId('table-summary')).toContainText('10 条');
  await page.getByLabel('选择当前页记录', { exact: true }).check();
  await page.getByRole('button', { name: '下一页', exact: true }).click();
  await page.getByLabel('选择当前页记录', { exact: true }).check();
  await page.getByLabel('汇总范围', { exact: true }).selectOption('selected');
  await expect(page.getByTestId('table-summary')).toContainText('20 条');
  await page.getByLabel('搜索表格', { exact: true }).fill('无线键盘');
  await expect(page.getByTestId('table-summary')).toContainText('20 条');
  await page.getByLabel('汇总范围', { exact: true }).selectOption('filtered');
  await expect(page.getByTestId('table-summary')).toContainText('6,936');
  await page.getByRole('button', { name: '批量操作', exact: true }).click();
  await page.getByLabel('批量修改字段', { exact: true }).selectOption('quantity');
  await page.getByLabel('批量修改值', { exact: true }).fill('2');
  await page.getByRole('button', { name: '应用到已选记录' }).click();
  await expect(page.getByTestId('table-summary')).toContainText('578');
});

test('column-selective XLSX and print preview contain the full scope and respect field order', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: '导出', exact: true }).click();
  await page.getByText('选择导出列（7 / 7）', { exact: true }).click();
  for (const title of ['类别', '数量', '单价 / ¥', '状态', '小计 / ¥']) await page.getByLabel('导出' + title, { exact: true }).uncheck();
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出当前筛选结果（24 条）', exact: true }).click();
  const download = await pending, book = new ExcelJS.Workbook(); await book.xlsx.readFile((await download.path())!);
  expect(book.worksheets[0].columnCount).toBe(2); expect(book.worksheets[0].rowCount).toBe(25);
  await page.getByRole('button', { name: '导出', exact: true }).click();
  await page.getByRole('button', { name: '打印当前筛选结果', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '打印预览' });
  await expect(dialog.locator('tbody tr')).toHaveCount(24); await expect(dialog.locator('th')).toHaveCount(2);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('body > .print-document')).toBeVisible();
  await expect(page.locator('#root')).not.toBeVisible();
  await page.emulateMedia({ media: 'screen' });
  await dialog.getByRole('button', { name: '关闭', exact: true }).click();
});

test('real column and row drags preserve identities and persist the display order', async ({ page }) => {
  await start(page);
  const canvas = page.getByTestId('grid-wrap').locator('canvas:visible').first(); await canvas.waitFor();
  let box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + 230, box.y + 21);
  await page.mouse.down(); await page.mouse.move(box.x + 460, box.y + 21, { steps: 20 }); await page.mouse.up();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('table-lab-view:v1')!).view.order.slice(0, 3))).toEqual(['id', 'category', 'name']);
  box = (await canvas.boundingBox())!;
  await page.mouse.click(box.x + 220, box.y + 62);
  await page.getByLabel('单元格值', { exact: true }).fill('拖列后的类别'); await page.getByLabel('单元格值', { exact: true }).press('Enter');
  await page.getByRole('button', { name: '批量保存', exact: true }).click(); await expect(page.getByRole('status')).toContainText('已批量保存');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('table-lab-demo:v1')!).rows[0].category)).toBe('拖列后的类别');
  box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + 23, box.y + 62); await page.mouse.down(); await page.mouse.move(box.x + 23, box.y + 182, { steps: 20 }); await page.mouse.up();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('table-lab-view:v1')!).view.rowOrder.slice(0, 4))).toEqual(['MAT-0002', 'MAT-0003', 'MAT-0004', 'MAT-0001']);
  await page.reload(); await more(page, '当前记录详情');
  await expect(page.getByLabel('记录物料编号', { exact: true })).toHaveValue('MAT-0002');
});

test('auto refresh loads external changes, pauses for dirty drafts and manual refresh retains the view', async ({ page }) => {
  await start(page); await page.clock.install();
  await page.getByRole('button', { name: '更多', exact: true }).click(); await page.getByLabel('自动刷新', { exact: true }).selectOption('15'); await page.getByRole('button', { name: '更多', exact: true }).click();
  await page.evaluate(() => { const rows = [{ id: 'EXTERNAL', version: 1, name: '外部记录', category: '设备', quantity: 2, price: 20, status: '待采购' }]; localStorage.setItem('table-lab-demo:v1', JSON.stringify({ schema: 1, rows, savedAt: null })); });
  await page.clock.fastForward(15001);
  await expect(page.getByTestId('page-total')).toContainText('全部 1 条');
  await page.getByLabel('单元格值', { exact: true }).fill('未保存草稿'); await page.getByLabel('单元格值', { exact: true }).press('Enter');
  await page.clock.fastForward(30001); await expect(page.getByLabel('单元格值', { exact: true })).toHaveValue('未保存草稿');
  await page.getByRole('button', { name: '更多', exact: true }).click(); await expect(page.getByRole('button', { name: '刷新数据', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: '更多', exact: true }).click();
  await page.getByRole('button', { name: '撤销', exact: true }).click();
  await page.getByLabel('搜索表格', { exact: true }).fill('外部'); await more(page, '刷新数据');
  await expect(page.getByRole('status')).toContainText('已刷新数据'); await expect(page.getByLabel('搜索表格', { exact: true })).toHaveValue('外部');
  await more(page, '表格全屏'); await expect(page.locator('.expanded-table')).toBeVisible(); await page.keyboard.press('Escape'); await expect(page.locator('.expanded-table')).toHaveCount(0);
});

test('parent-child and lazy tree examples expand, retry errors and share record selection', async ({ page }) => {
  await start(page); await more(page, '父子表示例');
  const dialog = page.getByRole('dialog', { name: '表格功能示例', exact: true });
  await dialog.getByRole('button', { name: '展开 MAT-0001', exact: true }).click();
  await expect(dialog.getByText('MAT-0001-B01', { exact: true })).toBeVisible();
  await dialog.getByLabel('示例勾选 MAT-0001', { exact: true }).check();
  await dialog.getByLabel('模拟下次加载失败', { exact: true }).check();
  await dialog.getByRole('button', { name: '展开 MAT-0002', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('子记录加载失败');
  await dialog.getByRole('button', { name: '重试加载' }).click(); await expect(dialog.getByText('MAT-0002-B01', { exact: true })).toBeVisible();
  await dialog.getByRole('tab', { name: '树形表示例' }).click();
  await dialog.getByRole('button', { name: /办公设备\s*5\s*条/, exact: true }).click();
  await expect(dialog.getByText('MAT-0001-B01', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: '全部折叠' }).click(); await expect(dialog.getByText('MAT-0001-B01', { exact: true })).toHaveCount(0);
  await dialog.getByRole('button', { name: '关闭功能示例' }).click(); await expect(page.getByTestId('record-selection-count')).toHaveText('已选 1 条记录');
});

test('image example previews, zooms, rotates and navigates without changing purchase records', async ({ page }) => {
  await start(page); await more(page, '图片预览示例');
  await page.getByRole('button', { name: '预览图片 MAT-0001', exact: true }).click();
  const preview = page.getByRole('dialog', { name: '物料图片预览', exact: true });
  await expect(preview.getByRole('img', { name: '无线键盘 大图' })).toBeVisible();
  await preview.getByRole('button', { name: '放大图片' }).click(); await expect(preview.getByText('125%', { exact: true })).toBeVisible();
  await preview.getByRole('button', { name: '旋转图片' }).click(); await expect(preview.locator('img')).toHaveAttribute('style', /rotate\(90deg\)/);
  await preview.getByRole('button', { name: '下一张图片' }).click(); await expect(preview.getByRole('img', { name: '人体工学鼠标 大图' })).toBeVisible();
  await preview.getByRole('button', { name: '关闭图片预览' }).click(); await expect(page.getByRole('dialog', { name: '表格功能示例' })).toBeVisible();
  await page.getByRole('button', { name: '关闭功能示例' }).click(); await expect(page.getByTestId('dirty-status')).toHaveText('所有更改已保存');
});
