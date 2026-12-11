import { test, expect, type Page } from '@playwright/test';

async function start(page: Page) { await page.goto('/'); await expect(page.getByRole('heading', { name: '物料采购表', exact: true })).toBeVisible(); }
async function more(page: Page, name: string) { await page.getByRole('button', { name: '更多', exact: true }).click(); await page.getByRole('button', { name, exact: true }).click(); }
async function openChildren(page: Page, id = 'MAT-0001') {
  await more(page, '父子表示例');
  const dialog = page.getByRole('dialog', { name: '表格功能示例', exact: true });
  await dialog.getByRole('button', { name: '展开 ' + id, exact: true }).click();
  await expect(dialog.getByRole('button', { name: '新增子项 ' + id, exact: true })).toBeVisible();
  return dialog;
}
async function editChild(page: Page, id: string, quantity: string) {
  await page.getByRole('button', { name: '编辑子项 ' + id, exact: true }).click();
  const editor = page.getByRole('dialog', { name: '编辑子项', exact: true });
  await expect(editor.getByLabel('子项采购批次', { exact: true })).toHaveAttribute('readonly', '');
  await editor.getByLabel('子项数量', { exact: true }).fill(quantity);
  await editor.getByRole('button', { name: '应用子项', exact: true }).click();
}

test('child add/edit/delete share undo history and save with main edits, then reload in parent and tree views', async ({ page }) => {
  await start(page);
  await page.getByLabel('单元格值', { exact: true }).fill('联合保存主项'); await page.getByLabel('单元格值', { exact: true }).press('Enter');
  const dialog = await openChildren(page);
  await dialog.getByRole('button', { name: '新增子项 MAT-0001', exact: true }).click();
  const create = page.getByRole('dialog', { name: '新增子项', exact: true });
  await expect(create.getByLabel('子项采购批次', { exact: true })).toHaveValue('MAT-0001-B03');
  await create.getByLabel('子项采购批次', { exact: true }).fill('MAT-0001-B01');
  await expect(create.getByText('编号已存在')).toBeVisible(); await expect(create.getByRole('button', { name: '应用子项' })).toBeDisabled();
  await create.getByLabel('子项采购批次', { exact: true }).fill('MAT-0001-B03');
  await create.getByLabel('子项仓库', { exact: true }).fill(''); await expect(create.getByRole('button', { name: '应用子项' })).toBeDisabled();
  await create.getByLabel('子项仓库', { exact: true }).fill('华东仓');
  await create.getByLabel('子项数量', { exact: true }).fill('-1'); await expect(create.getByText('数量必须是非负整数')).toBeVisible();
  await create.getByLabel('子项数量', { exact: true }).fill('5'); await create.getByLabel('子项单价 / ¥', { exact: true }).fill('30');
  await expect(create.getByLabel('子项小计 / ¥', { exact: true })).toHaveValue('150');
  await create.getByRole('button', { name: '应用子项' }).click();
  await expect(dialog.getByText('MAT-0001-B03', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: '撤销主子表操作' }).click(); await expect(dialog.getByText('MAT-0001-B03', { exact: true })).toHaveCount(0);
  await expect(page.getByTestId('dirty-status')).toContainText('1 行');
  await dialog.getByRole('button', { name: '重做主子表操作' }).click();
  await editChild(page, 'MAT-0001-B01', '7');
  await dialog.getByRole('button', { name: '删除子项 MAT-0001-B02', exact: true }).click();
  await page.getByRole('dialog', { name: '删除子项', exact: true }).getByRole('button', { name: '取消', exact: true }).click();
  await expect(dialog.getByText('MAT-0001-B02', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: '删除子项 MAT-0001-B02', exact: true }).click();
  await page.getByRole('button', { name: '确认删除 1 条', exact: true }).click();
  await expect(dialog.getByTestId('child-dirty-status')).toContainText('子项 3 处未保存');
  expect(await page.evaluate(() => localStorage.getItem('table-lab-demo:v1'))).toBeNull();
  await dialog.getByRole('button', { name: '主子表批量保存', exact: true }).click();
  await expect(dialog.getByRole('button', { name: '新增子项 MAT-0001', exact: true })).toBeDisabled();
  await expect(dialog.getByRole('status')).toContainText('已批量保存 1 条记录 · 3 个子项');
  await expect(dialog.getByTestId('child-dirty-status')).toHaveText('所有更改已保存');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('table-lab-demo:v1')!));
  expect(saved.rows[0].name).toBe('联合保存主项'); expect(saved.rows[0].version).toBe(2);
  expect(saved.children.find((row: { id: string }) => row.id === 'MAT-0001-B01').quantity).toBe(7);
  expect(saved.children.find((row: { id: string }) => row.id === 'MAT-0001-B03').warehouse).toBe('华东仓');
  expect(saved.children.some((row: { id: string }) => row.id === 'MAT-0001-B02')).toBe(false);
  await dialog.getByRole('button', { name: '关闭功能示例' }).click(); await page.reload();
  const restored = await openChildren(page);
  await expect(restored.getByText('华东仓', { exact: true })).toBeVisible();
  await expect(restored.getByText('MAT-0001-B02', { exact: true })).toHaveCount(0);
  await restored.getByRole('tab', { name: '树形表示例' }).click(); await restored.getByRole('button', { name: /办公设备\s*5\s*条/ }).click();
  await expect(restored.getByText('华东仓', { exact: true })).toBeVisible();
});

test('new parent starts empty, child edits survive closing/filtering and main toolbar saves both', async ({ page }) => {
  await start(page); await more(page, '新增记录');
  await page.getByLabel('记录物料编号', { exact: true }).fill('NEW-PARENT'); await page.getByLabel('记录物料名称', { exact: true }).fill('新增主记录');
  await page.getByRole('button', { name: '应用记录', exact: true }).click();
  await page.getByLabel('搜索表格', { exact: true }).fill('NEW-PARENT');
  const dialog = await openChildren(page, 'NEW-PARENT');
  await expect(dialog.getByText('还没有子项，点击右上角“新增子项”。', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: '新增子项 NEW-PARENT', exact: true }).click();
  await page.getByLabel('子项数量', { exact: true }).fill('2'); await page.getByRole('button', { name: '应用子项', exact: true }).click();
  await dialog.getByRole('button', { name: '关闭功能示例' }).click();
  await page.getByRole('button', { name: '撤销', exact: true }).click(); await expect(page.getByTestId('dirty-status')).not.toContainText('子项');
  await page.getByRole('button', { name: '重做', exact: true }).click();
  await page.getByLabel('搜索表格', { exact: true }).fill('MAT-0002');
  await page.getByRole('button', { name: '批量保存', exact: true }).click(); await expect(page.getByRole('status')).toContainText('已批量保存 1 条记录 · 1 个子项');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('table-lab-demo:v1')!));
  expect(saved.children.find((row: { id: string }) => row.id === 'NEW-PARENT-B01').quantity).toBe(2);
  expect(saved.rows.find((row: { id: string }) => row.id === 'NEW-PARENT').version).toBe(1);
});

test('nested child forms block background shortcuts; cancel keeps drafts and dialog-level shortcuts work', async ({ page }) => {
  await start(page); const dialog = await openChildren(page); await editChild(page, 'MAT-0001-B01', '9');
  await dialog.getByRole('button', { name: '新增子项 MAT-0001', exact: true }).click();
  const form = page.getByRole('dialog', { name: '新增子项', exact: true });
  await form.getByRole('button', { name: '关闭记录窗口' }).focus(); await page.keyboard.press('Control+z'); await page.keyboard.press('Control+s');
  expect(await page.evaluate(() => localStorage.getItem('table-lab-demo:v1'))).toBeNull();
  await expect(page.getByTestId('child-dirty-status')).toContainText('子项 1 处未保存');
  await page.keyboard.press('Escape'); await expect(form).toHaveCount(0); await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: '关闭功能示例' }).focus(); await page.keyboard.press('Control+z');
  await expect(dialog.getByTestId('child-dirty-status')).toHaveText('所有更改已保存');
  await page.keyboard.press('Control+y'); await expect(dialog.getByTestId('child-dirty-status')).toContainText('子项 1 处未保存');
  await page.keyboard.press('Control+s'); await expect(dialog.getByRole('status')).toContainText('已批量保存 1 个子项');
});

test('a concurrent main update rejects the entire parent-child batch and leaves drafts editable', async ({ page, context }) => {
  await start(page);
  await page.getByLabel('单元格值', { exact: true }).fill('冲突草稿'); await page.getByLabel('单元格值', { exact: true }).press('Enter');
  const dialog = await openChildren(page); await editChild(page, 'MAT-0001-B01', '88');
  const second = await context.newPage(); await start(second);
  await second.getByLabel('单元格值', { exact: true }).fill('其他窗口已保存'); await second.getByLabel('单元格值', { exact: true }).press('Enter');
  await second.getByRole('button', { name: '批量保存', exact: true }).click(); await expect(second.getByRole('status')).toContainText('已批量保存');
  await dialog.getByRole('button', { name: '主子表批量保存', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('保存失败');
  await expect(dialog.getByTestId('child-dirty-status')).toContainText('子项 1 处未保存');
  await expect(dialog.getByRole('button', { name: '编辑子项 MAT-0001-B01', exact: true })).toBeEnabled();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('table-lab-demo:v1')!));
  expect(saved.rows[0].name).toBe('其他窗口已保存'); expect(saved.children[0].quantity).toBe(12);
  await dialog.getByRole('button', { name: '撤销主子表操作' }).click(); await expect(dialog.getByTestId('child-dirty-status')).not.toContainText('子项');
  await second.close();
});

test('deleting all children persists an empty subtable and parent cascade can be undone', async ({ page }) => {
  await start(page); let dialog = await openChildren(page);
  for (const id of ['MAT-0001-B01', 'MAT-0001-B02']) { await dialog.getByRole('button', { name: '删除子项 ' + id, exact: true }).click(); await page.getByRole('button', { name: '确认删除 1 条', exact: true }).click(); }
  await dialog.getByRole('button', { name: '主子表批量保存', exact: true }).click(); await expect(dialog.getByRole('status')).toContainText('已批量保存 2 个子项');
  await dialog.getByRole('button', { name: '关闭功能示例' }).click(); await page.reload(); dialog = await openChildren(page);
  await expect(dialog.getByText('还没有子项，点击右上角“新增子项”。', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: '关闭功能示例' }).click();
  await page.getByLabel('搜索表格', { exact: true }).fill('MAT-0002'); await page.getByLabel('选择当前页记录', { exact: true }).check();
  await more(page, '删除勾选记录（1 条）'); await page.getByRole('button', { name: '确认删除 1 条', exact: true }).click();
  await expect(page.getByTestId('dirty-status')).toContainText('子项 2 处未保存');
  await page.getByRole('button', { name: '撤销', exact: true }).click(); await expect(page.getByTestId('dirty-status')).toHaveText('所有更改已保存');
  dialog = await openChildren(page, 'MAT-0002'); await expect(dialog.getByText('MAT-0002-B01', { exact: true })).toBeVisible();
});

test('child forms and action rows keep the existing layout usable on narrow screens', async ({ page }) => {
  await start(page); const dialog = await openChildren(page);
  for (const width of [900, 390]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const centers = await dialog.locator('.child-history-actions').evaluate(element => [...element.children].map(child => child.getBoundingClientRect()).filter(rect => rect.width > 0 && rect.height > 0).map(rect => rect.top + rect.height / 2));
    expect(Math.max(...centers) - Math.min(...centers)).toBeLessThanOrEqual(2);
  }
  await dialog.getByRole('button', { name: '新增子项 MAT-0001', exact: true }).click();
  await expect(page.getByRole('dialog', { name: '新增子项', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
