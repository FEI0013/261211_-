import { test, expect, type Page } from '@playwright/test';
import { formFeatures, tableFeatures, dialogFeatures, operationFeatures, reportFeatures, iconFeatures } from '../src/catalog/features';

for (const [category, features] of Object.entries({ forms: formFeatures, tables: tableFeatures, dialogs: dialogFeatures, operations: operationFeatures, reports: reportFeatures, icons: iconFeatures })) {
  test(`${category}: every catalog example renders without runtime errors`, async ({ page }) => {
    test.setTimeout(120000); const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
    for (const feature of features) {
      await page.goto('/#/' + category + '/' + feature.id);
      await expect(page.locator('.catalog-feature-heading h2')).toHaveText(feature.title);
      await expect(page.locator('.catalog-source')).toBeVisible();
      await expect(page.getByText('正在加载组件示例…')).toHaveCount(0);
      if (category === 'tables' && !['button', 'asynTree'].includes(feature.id)) await expect(page.getByTestId('page-total').first()).toBeVisible();
    }
    expect(errors).toEqual([]);
  });
}
async function fillBase(page: Page, scope = page.getByRole('dialog', { name: '编辑业务资料' })) {
  await scope.getByRole('textbox', { name: '姓名', exact: true }).fill('组件用户');
  await scope.getByRole('textbox', { name: '邮箱', exact: true }).fill('demo@example.com');
  await scope.getByRole('combobox', { name: '所属部门', exact: true }).selectOption({ index: 1 });
}
test('validation handles async duplicate checks, failed save retains values, retry succeeds', async ({ page }) => {
  await page.goto('/#/forms/validate');
  await page.getByLabel('账号', { exact: true }).fill('admin');
  await page.getByLabel('电子邮箱', { exact: true }).fill('demo@example.com');
  await page.getByLabel('手机号', { exact: true }).fill('13800138000');
  await page.getByLabel('年龄', { exact: true }).fill('28');
  await page.getByLabel('演示口令', { exact: true }).fill('secret123');
  await page.getByLabel('重复口令', { exact: true }).fill('secret123');
  await page.getByLabel('确认输入', { exact: true }).check();
  await page.getByRole('button', { name: '校验并保存' }).click();
  await expect(page.getByText('此账号已被占用', { exact: true })).toBeVisible();
  await page.getByLabel('账号', { exact: true }).fill('new-user');
  await page.getByLabel('模拟保存失败').check();
  await page.getByRole('button', { name: '校验并保存' }).click();
  await expect(page.getByText('模拟服务暂时不可用，输入内容仍保留。')).toBeVisible();
  await expect(page.getByLabel('账号', { exact: true })).toHaveValue('new-user');
  await page.getByLabel('模拟保存失败').uncheck();
  await page.getByRole('button', { name: '校验并保存' }).click();
  await expect(page.locator('.catalog-result')).toContainText('new-user');
  await expect(page.locator('.catalog-result')).not.toContainText('secret123');
});
test('cascader clears lower levels and dependent fields reset when parents change', async ({ page }) => {
  await page.goto('/#/forms/cxselect');
  await page.getByLabel('省市区联动第1级').selectOption({ index: 1 });
  await page.getByLabel('省市区联动第2级').selectOption({ index: 1 });
  await page.getByLabel('省市区联动第3级').selectOption({ index: 1 });
  await page.getByLabel('省市区联动第1级').selectOption({ index: 2 });
  await expect(page.getByLabel('省市区联动第2级')).toHaveValue('');
  await expect(page.getByLabel('省市区联动第3级')).toHaveCount(0);
  await page.getByLabel('部门', { exact: true }).selectOption({ index: 1 });
  await page.getByLabel('岗位', { exact: true }).selectOption({ index: 1 });
  await page.getByLabel('部门', { exact: true }).selectOption({ index: 2 });
  await expect(page.getByLabel('岗位', { exact: true })).toHaveValue('');
});
test('transfer filters batch movement; autocomplete reports failure and allows keyboard recovery', async ({ page }) => {
  await page.goto('/#/forms/duallistbox');
  await page.getByLabel('项目成员可选搜索').fill('张');
  await page.getByRole('button', { name: '全部添加', exact: true }).click();
  await page.getByRole('button', { name: '提交并查看数据' }).click();
  await expect(page.locator('.catalog-result')).toContainText('members');
  await page.goto('/#/forms/autocomplete');
  const input = page.getByRole('combobox', { name: '异步供应商搜索' });
  await input.fill('error');
  await expect(page.getByRole('alert')).toContainText('模拟搜索服务失败');
  await input.fill('星');
  await expect(page.getByRole('option', { name: /星河办公/ })).toBeVisible();
  await input.press('ArrowDown'); await input.press('Enter');
  await expect(input).toHaveValue('星河办公');
  await expect(input).toHaveAttribute('aria-expanded', 'false');
});
test('file upload validates type and size, previews files and removes them', async ({ page }) => {
  await page.goto('/#/forms/upload'); const input = page.getByLabel('上传附件', { exact: true });
  await input.setInputFiles({ name: 'bad.exe', mimeType: 'application/octet-stream', buffer: Buffer.from('x') });
  await expect(page.getByRole('alert')).toContainText('文件类型不支持');
  await input.setInputFiles({ name: 'large.txt', mimeType: 'text/plain', buffer: Buffer.alloc(6 * 1024 * 1024) });
  await expect(page.getByRole('alert')).toContainText('超过 5 MB');
  await input.setInputFiles({ name: 'pixel.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aNl8AAAAASUVORK5CYII=', 'base64') });
  await expect(page.getByRole('img', { name: 'pixel.png预览' })).toBeVisible();
  await page.getByRole('button', { name: '移除文件 pixel.png' }).click();
  await expect(page.locator('.ui-file-list li')).toHaveCount(0);
});
test('rich text source sanitizes executable markup and keeps normal text/table editing', async ({ page }) => {
  await page.goto('/#/forms/summernote');
  await expect(page.getByRole('textbox', { name: '正文内容', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'HTML 源码', exact: true }).click();
  await page.getByRole('textbox', { name: 'HTML 源码', exact: true }).fill('<p>安全正文</p><script>window.bad=1</script><img src="x" onerror="window.bad=1"><a href="javascript:alert(1)">链接</a>');
  await page.getByRole('button', { name: '应用 HTML' }).click();
  const editor = page.getByRole('textbox', { name: '正文内容', exact: true });
  await expect(editor).toContainText('安全正文');
  await expect(editor.locator('script,[onerror],[href^="javascript:"]')).toHaveCount(0);
  await editor.click(); await page.getByRole('button', { name: '插入表格', exact: true }).click();
  await expect(editor.locator('table')).toHaveCount(1);
  await page.getByRole('button', { name: '提交并查看数据' }).click();
  await expect(page.locator('.catalog-result')).toContainText('安全正文');
});
test('wizard validates each step and retains earlier input through back navigation', async ({ page }) => {
  await page.goto('/#/forms/wizard'); await page.getByRole('button', { name: '下一步', exact: true }).click();
  await expect(page.getByText('此项不能为空', { exact: true }).first()).toBeVisible();
  await page.getByLabel('申请人', { exact: true }).fill('向导用户');
  await page.getByLabel('联系邮箱', { exact: true }).fill('wizard@example.com');
  await page.getByRole('button', { name: '下一步', exact: true }).click();
  await page.getByLabel('申请部门', { exact: true }).selectOption({ index: 1 });
  await page.getByLabel('申请金额', { exact: true }).fill('120');
  await page.getByLabel('申请说明', { exact: true }).fill('采购申请');
  await page.getByRole('button', { name: '上一步', exact: true }).click();
  await expect(page.getByLabel('申请人', { exact: true })).toHaveValue('向导用户');
  await page.getByRole('button', { name: '下一步', exact: true }).click();
  await expect(page.getByLabel('申请金额', { exact: true })).toHaveValue('120');
  await page.getByRole('button', { name: '下一步', exact: true }).click();
  await page.getByLabel('核对信息', { exact: true }).check();
  await page.getByRole('button', { name: '提交申请', exact: true }).click();
  await expect(page.getByText('表单已完成统一校验与演示提交。')).toBeVisible();
  await expect(page.locator('.catalog-result')).toContainText('向导用户');
});
test('nested modal Escape closes top window and restores focus; form shortcut submits only active dialog', async ({ page }) => {
  await page.goto('/#/dialogs/dialog');
  await page.getByRole('button', { name: '标准窗口', exact: true }).click();
  const standard = page.getByRole('dialog', { name: '标准业务窗口' });
  await standard.getByRole('button', { name: '打开嵌套确认' }).click();
  await expect(page.getByRole('dialog', { name: '嵌套确认窗口' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: '嵌套确认窗口' })).toHaveCount(0);
  await expect(standard).toBeVisible();
  await expect(standard.getByRole('button', { name: '打开嵌套确认' })).toBeFocused();
  await page.keyboard.press('Escape'); await expect(standard).toHaveCount(0);
  await page.getByLabel('模拟保存失败').check();
  await page.getByRole('button', { name: '打开表单弹窗' }).click();
  await fillBase(page);
  await page.keyboard.press('Control+s');
  const form = page.getByRole('dialog', { name: '编辑业务资料' });
  await expect(form.getByRole('alert')).toContainText('输入内容已保留');
  await expect(form.getByLabel('姓名', { exact: true })).toHaveValue('组件用户');
  await form.getByRole('button', { name: '取消', exact: true }).click();
  await page.getByLabel('模拟保存失败').uncheck();
  await page.getByRole('button', { name: '打开表单弹窗' }).click();
  await fillBase(page); await page.keyboard.press('Control+s');
  await expect(form).toHaveCount(0);
  await expect(page.locator('.ui-result')).toContainText('组件用户');
});
test('record picker retains cross-page checks, normalizes radio and fills parent window', async ({ page }) => {
  await page.goto('/#/dialogs/table'); await page.getByRole('button', { name: '打开多选表格' }).click();
  let picker = page.getByRole('dialog', { name: '选择业务记录' });
  await picker.getByRole('checkbox').first().check();
  await picker.getByRole('button', { name: '选择器下一页' }).click();
  await picker.getByRole('checkbox').first().check();
  await expect(picker).toContainText('已选择 2 条记录');
  await picker.getByRole('button', { name: '确认选择' }).click();
  await page.getByRole('button', { name: '打开单选表格' }).click();
  picker = page.getByRole('dialog', { name: '选择业务记录' });
  await expect(picker).toContainText('已选择 1 条记录');
  await picker.getByRole('radio').nth(2).check();
  await picker.getByRole('button', { name: '确认选择' }).click();
  await page.getByRole('button', { name: '打开父窗口选择' }).click();
  const parent = page.getByRole('dialog', { name: '父窗口回填' });
  await parent.getByRole('button', { name: '在父窗口中选择记录' }).click();
  await page.getByRole('dialog', { name: '选择业务记录' }).getByRole('button', { name: '确认选择' }).click();
  await expect(parent.getByLabel('父窗口选择结果')).not.toHaveValue('');
  await parent.getByRole('button', { name: '保存父窗口' }).click();
  await expect(page.getByText(/父窗口已收到：/)).toBeVisible();
});
test('draft guard prevents accidental route loss and source viewer loads inert reference source', async ({ page }) => {
  await page.goto('/#/forms/basic');
  await page.getByLabel('姓名', { exact: true }).fill('草稿');
  await page.locator('.sidebar').getByRole('link', { name: '弹窗', exact: true }).click();
  const confirm = page.getByRole('dialog').filter({ hasText: '草稿' });
  await expect(confirm).toBeVisible();
  await confirm.getByRole('button', { name: '取消', exact: true }).click();
  await expect(page.getByLabel('姓名', { exact: true })).toHaveValue('草稿');
  await page.getByRole('button', { name: '重置', exact: true }).click();
  await page.locator('.catalog-source summary').click();
  await page.getByRole('tab', { name: 'React 源码', exact: true }).click();
  await expect(page.locator('.catalog-source pre')).toContainText('BusinessForm');
  await page.getByRole('tab', { name: '若依参考源码', exact: true }).click();
  await expect(page.locator('.catalog-source pre')).toContainText('<!DOCTYPE html>');
  await expect(page.locator('.catalog-source pre script')).toHaveCount(0);
});
test('independent contacts module creates via public form and saves using its own adapter', async ({ page }) => {
  await page.goto('/#/modules/contacts');
  await page.getByRole('button', { name: '新建客户（表单弹窗）' }).click();
  const dialog = page.getByRole('dialog', { name: '新建客户', exact: true });
  await dialog.getByLabel('客户名称', { exact: true }).fill('新客户');
  await dialog.getByLabel('联系邮箱', { exact: true }).fill('new@example.com');
  await page.keyboard.press('Control+s');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId('page-total')).toContainText('3 条');
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('component-system:contacts:data:v1')!));
  expect(stored.rows.find((row: { name: string }) => row.name === '新客户').email).toBe('new@example.com');
  expect(await page.evaluate(() => localStorage.getItem('table-lab-demo:v1'))).toBeNull();
});
for (const width of [390, 900]) test(`clean layouts fit viewport ${width} without page overflow`, async ({ page }) => {
  await page.setViewportSize({ width, height: 844 });
  for (const route of ['forms/basic', 'forms/summernote', 'tables/search', 'dialogs/table', 'docs', 'reports']) {
    await page.goto('/#/' + route); await expect(page.locator('.page-footer')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), route).toBe(true);
  }
});
