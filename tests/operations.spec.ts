import { test, expect, type Page } from '@playwright/test';
import ExcelJS from 'exceljs';
const bar = (page: Page) => page.getByRole('group', { name: '用户业务操作', exact: true });
async function start(page: Page) { await page.goto('/#/operations'); await expect(page.getByRole('heading', { name: '用户操作表', exact: true })).toBeVisible(); }
const selection = (page: Page) => page.getByRole('checkbox', { name: '选择当前页记录', exact: true });
test('operations root alias opens both implemented examples alongside ready report and icon domains', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message)); await start(page);
  const nav = page.locator('.sidebar').getByRole('navigation', { name: '组件分类' });
  await expect(nav.getByRole('link', { name: '操作', exact: true })).toBeVisible();
  await expect(nav.getByRole('link', { name: '表格操作', exact: true })).toHaveAttribute('aria-current', 'page');
  await nav.getByRole('link', { name: '其他操作', exact: true }).click();
  await expect(page.getByRole('heading', { name: '保存不刷新', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: '保存后刷新', exact: true })).toBeVisible();
  await expect(nav.getByRole('link', { name: '报表', exact: true })).toBeVisible();
  await expect(nav.getByRole('link', { name: '图标', exact: true })).toBeVisible(); expect(errors).toEqual([]);
});
test('operation toolbar creates, edits and shows selected records while preserving undo and batch save', async ({ page }) => {
  await start(page); await expect(bar(page).getByRole('button', { name: '修改', exact: true })).toBeDisabled();
  await bar(page).getByRole('button', { name: '新增', exact: true }).click();
  let dialog = page.getByRole('dialog', { name: '新增记录', exact: true });
  for (const [label, value] of Object.entries({ 用户ID: 'USER-NEW', 用户编号: 'U9999', 用户姓名: '新增用户', 用户手机: '13800138000', 用户邮箱: 'new@example.com', 用户余额: '200' })) await dialog.getByLabel('记录' + label, { exact: true }).fill(value);
  await dialog.getByRole('button', { name: '应用记录', exact: true }).click(); await expect(page.getByTestId('dirty-status')).toContainText('1 行');
  await page.getByRole('button', { name: '撤销', exact: true }).click(); await expect(page.getByTestId('page-total')).toContainText('全部 12 条');
  await page.getByRole('button', { name: '重做', exact: true }).click(); await page.getByRole('button', { name: '批量保存', exact: true }).click();
  await expect(page.getByTestId('dirty-status')).toHaveText('所有更改已保存');
  await page.getByLabel('搜索表格', { exact: true }).fill('USER-NEW'); await selection(page).check();
  await bar(page).getByRole('button', { name: '详细', exact: true }).click(); dialog = page.getByRole('dialog', { name: '记录详情', exact: true });
  await expect(dialog.getByLabel('记录用户姓名', { exact: true })).toHaveAttribute('readonly', ''); await dialog.getByRole('button', { name: '关闭', exact: true }).click();
  await bar(page).getByRole('button', { name: '修改', exact: true }).click(); dialog = page.getByRole('dialog', { name: '编辑记录', exact: true });
  await dialog.getByLabel('记录用户姓名', { exact: true }).fill('修改后用户'); await dialog.getByRole('button', { name: '应用记录', exact: true }).click();
  await page.getByRole('button', { name: '批量保存', exact: true }).click(); await expect(page.getByTestId('dirty-status')).toHaveText('所有更改已保存');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('component-system:operations:users:v1')!).rows.find((row: { id: string }) => row.id === 'USER-NEW'));
  expect(saved.userName).toBe('修改后用户'); expect(saved.version).toBe(2);
});
test('delete and full cleanup confirm their scope, undo as one transaction and persist an empty table', async ({ page }) => {
  await start(page); await selection(page).check(); await bar(page).getByRole('button', { name: '删除', exact: true }).click();
  await page.getByRole('button', { name: '确认删除 10 条', exact: true }).click(); await expect(page.getByTestId('page-total')).toContainText('全部 2 条');
  await page.getByRole('button', { name: '撤销', exact: true }).click(); await page.getByLabel('搜索表格', { exact: true }).fill('林安');
  await expect(page.getByTestId('page-total')).toContainText('匹配 1 条'); await bar(page).getByRole('button', { name: '清空', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '清空全部记录', exact: true }); await expect(dialog).toContainText('包括其他页和被筛选隐藏的记录');
  await dialog.getByRole('button', { name: '确认清空 12 条', exact: true }).click(); await expect(page.getByTestId('page-total')).toContainText('全部 0 条');
  await page.getByRole('button', { name: '撤销', exact: true }).click(); await expect(page.getByTestId('page-total')).toContainText('全部 12 条');
  await page.getByRole('button', { name: '重做', exact: true }).click(); await page.getByRole('button', { name: '批量保存', exact: true }).click();
  await expect(page.getByTestId('dirty-status')).toHaveText('所有更改已保存'); await page.reload(); await expect(page.getByTestId('page-total')).toContainText('全部 0 条');
  await expect(bar(page).getByRole('button', { name: '清空', exact: true })).toBeDisabled(); await expect(bar(page).getByRole('button', { name: '新增', exact: true })).toBeEnabled();
});
test('operation export honors checked records, template downloads and Excel import previews before commit', async ({ page }) => {
  await start(page); await selection(page).check();
  await page.getByRole('button', { name: '导出', exact: true }).click();
  let downloadPromise = page.waitForEvent('download'); await page.getByRole('button', { name: '导出勾选记录（10 条）', exact: true }).click();
  let download = await downloadPromise, workbook = new ExcelJS.Workbook(); await workbook.xlsx.readFile((await download.path())!); expect(workbook.worksheets[0].rowCount).toBe(11);
  downloadPromise = page.waitForEvent('download'); await bar(page).getByRole('button', { name: '下载模板', exact: true }).click();
  download = await downloadPromise; workbook = new ExcelJS.Workbook(); await workbook.xlsx.readFile((await download.path())!); expect(workbook.worksheets[0].rowCount).toBe(1);
  const sheet = workbook.worksheets[0]; sheet.addRow(['USER-IMPORTED', 'U8888', '导入用户', '13900139000', 'import@example.com', 50, '正常']);
  const buffer = await workbook.xlsx.writeBuffer(); await page.getByRole('button', { name: '导入 Excel', exact: true }).click();
  await page.getByLabel('选择 Excel 文件', { exact: true }).setInputFiles({ name: 'users.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from(buffer) });
  await expect(page.getByRole('dialog', { name: '导入 Excel', exact: true })).toContainText('导入用户');
  await page.getByRole('button', { name: '确认导入', exact: true }).click(); await expect(page.getByTestId('dirty-status')).toContainText('1 行');
  await page.getByRole('button', { name: '撤销', exact: true }).click(); await expect(page.getByTestId('page-total')).toContainText('全部 12 条');
});
test('failed form saves retain input and retry saves once without refreshing the form', async ({ page }) => {
  await page.goto('/#/operations/other'); const card = page.locator('section.ui-card').filter({ has: page.getByRole('heading', { name: '保存不刷新', exact: true }) });
  const form = card.getByRole('form', { name: '不刷新示例表单', exact: true });
  await form.getByLabel('用户名称', { exact: true }).fill('  保留原输入  '); await card.getByLabel('模拟保存失败', { exact: true }).check();
  await form.getByRole('button', { name: '保存并保留输入', exact: true }).click(); await expect(form.getByRole('alert')).toContainText('输入内容已保留');
  await expect(form.getByLabel('用户名称', { exact: true })).toHaveValue('  保留原输入  ');
  await card.getByLabel('模拟保存失败', { exact: true }).uncheck(); await form.getByRole('button', { name: '保存并保留输入', exact: true }).dblclick();
  await expect(card.getByText('已保存，当前表单输入保持', { exact: true })).toBeVisible(); await expect(form.getByLabel('用户名称', { exact: true })).toHaveValue('  保留原输入  ');
  await expect(page.getByTestId('profile-a-refresh-count')).toHaveText('已刷新 0 次');
  const row = await page.evaluate(() => JSON.parse(localStorage.getItem('component-system:operations:forms:v1')!).rows.find((row: { id: string }) => row.id === 'profile-a'));
  expect(row.version).toBe(2); expect(row.userName).toBe('保留原输入');
});
test('refresh failure keeps successful save distinct; refresh retry preserves the other form draft', async ({ page }) => {
  await page.goto('/#/operations/other'); await page.getByRole('form', { name: '不刷新示例表单' }).getByLabel('用户名称', { exact: true }).fill('另一份草稿');
  const card = page.locator('section.ui-card').filter({ has: page.getByRole('heading', { name: '保存后刷新', exact: true }) });
  await card.getByLabel('用户名称', { exact: true }).fill('  刷新后姓名  '); await card.getByLabel('模拟刷新失败', { exact: true }).check();
  await card.getByRole('button', { name: '保存并刷新数据', exact: true }).click(); await expect(card.getByText(/操作已成功，但刷新失败/)).toBeVisible();
  await card.getByLabel('模拟刷新失败', { exact: true }).uncheck(); await card.getByRole('button', { name: '仅重试刷新', exact: true }).click();
  await expect(card.getByLabel('用户名称', { exact: true })).toHaveValue('刷新后姓名'); await expect(page.getByTestId('profile-b-refresh-count')).toHaveText('已刷新 1 次');
  await expect(page.getByRole('form', { name: '不刷新示例表单' }).getByLabel('用户名称', { exact: true })).toHaveValue('另一份草稿');
  const row = await page.evaluate(() => JSON.parse(localStorage.getItem('component-system:operations:forms:v1')!).rows.find((row: { id: string }) => row.id === 'profile-b')); expect(row.version).toBe(2);
});
test('operation controls stay on one line and fit compact/mobile layouts', async ({ page }) => {
  for (const width of [1177, 390]) { await page.setViewportSize({ width, height: 844 }); await start(page);
    expect(await bar(page).evaluate(el => getComputedStyle(el).flexWrap)).toBe('nowrap'); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await bar(page).getByRole('button', { name: '新增', exact: true }).click(); await expect(page.getByRole('dialog', { name: '新增记录', exact: true })).toBeVisible(); await page.getByRole('button', { name: '关闭记录窗口', exact: true }).click();
    await page.goto('/#/operations/other'); await expect(page.getByRole('form', { name: '刷新示例表单', exact: true })).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
});
