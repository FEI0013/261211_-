import { test, expect } from '@playwright/test';
test('legacy procurement URL highlights its configured parent in either menu section', async ({ page }) => {
  await page.route(/\/src\/modules\/procurement\/module\.json(?:\?.*)?$/, route => route.fulfill({ status: 200, contentType: 'application/javascript', body: 'export default ' + JSON.stringify({ id: 'procurement', title: '采购工作台', menu: { parentId: 'tables' } }) + ';' }));
  await page.goto('/');
  const nav = page.locator('.sidebar').getByRole('navigation', { name: '组件分类', exact: true });
  await expect(nav.getByRole('link', { name: '采购工作台', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(nav.locator('.ui-nav-item.is-active')).toHaveCount(2);
  await expect(page.getByRole('heading', { name: '物料采购表', exact: true })).toBeVisible();
});
test('configuration preview mounts modules at four levels using unchanged menu components', async ({ page }) => {
  await page.goto('/#/navigation/mounting');
  await expect(page.getByTestId('module-mount-path')).toHaveText('业务中心 / 供应链 / 采购管理 / 库存管理');
  const config = page.getByTestId('module-mount-config'), parent = page.getByLabel('挂载到父菜单', { exact: true });
  await expect(config).toContainText('"parentId": "purchasing"');
  await parent.selectOption('business-root'); await expect(page.getByTestId('module-mount-path')).toHaveText('库存管理');
  await parent.selectOption('business-center'); await expect(page.getByTestId('module-mount-path')).toHaveText('业务中心 / 库存管理');
  await parent.selectOption('supply-chain'); await expect(page.getByTestId('module-mount-path')).toHaveText('业务中心 / 供应链 / 库存管理');
  await parent.selectOption('purchasing');
  await page.getByLabel('模块菜单名称', { exact: true }).fill('库存台账');
  const preview = page.getByRole('navigation', { name: '模块挂载预览', exact: true });
  await expect(preview.getByRole('link', { name: '库存台账', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(preview.locator('.ui-nav-item.is-active')).toHaveCount(4);
  await expect(config).toContainText('"label": "库存台账"');
  await expect(parent.locator('option[value="purchase-orders"]')).toBeDisabled();
});
test('actual registry honors module.json placement; moving a module preserves its route and saved records', async ({ page }) => {
  let parentId = 'purchasing';
  // Change metadata only in this isolated browser context; workspace files and the user's page are untouched.
  await page.route(/\/src\/modules\/contacts\/module\.json(?:\?.*)?$/, route => route.fulfill({ status: 200, contentType: 'application/javascript', body: 'export default ' + JSON.stringify({ id: 'contacts', title: '客户档案', menu: { parentId, label: '挂载客户示例', order: 10 } }) + ';' }));
  await page.goto('/#/modules/contacts');
  const sidebar = page.locator('.sidebar').getByRole('navigation', { name: '业务与规范', exact: true });
  const customer = sidebar.getByRole('link', { name: '挂载客户示例', exact: true });
  await expect(customer).toBeVisible(); await expect(sidebar.locator('.ui-nav-item.is-active')).toHaveCount(4);
  await page.getByRole('button', { name: '新建客户（表单弹窗）' }).click();
  const dialog = page.getByRole('dialog', { name: '新建客户', exact: true });
  await dialog.getByLabel('客户名称', { exact: true }).fill('迁移后保留');
  await dialog.getByLabel('联系邮箱', { exact: true }).fill('migration@example.com');
  await page.keyboard.press('Control+s'); await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId('page-total')).toContainText('3 条');
  parentId = 'business-root'; await page.reload();
  await expect(customer).toBeVisible(); await expect(sidebar.locator('.ui-nav-item.is-active')).toHaveCount(1);
  await expect(page).toHaveURL(/#\/modules\/contacts$/);
  await expect(page.getByTestId('page-total')).toContainText('3 条');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('component-system:contacts:data:v1')!).rows.some((row: { name: string }) => row.name === '迁移后保留'))).toBe(true);
});
test('a business module may mount below an existing component parent and opens from the mobile drawer', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route(/\/src\/modules\/contacts\/module\.json(?:\?.*)?$/, route => route.fulfill({ status: 200, contentType: 'application/javascript', body: 'export default ' + JSON.stringify({ id: 'contacts', title: '客户档案', menu: { parentId: 'tables', label: '表格下的客户档案' } }) + ';' }));
  await page.goto('/#/tables/search'); await page.getByRole('button', { name: '打开导航菜单', exact: true }).click();
  const drawer = page.getByRole('dialog', { name: '导航菜单', exact: true });
  await drawer.getByRole('navigation', { name: '组件分类', exact: true }).getByRole('link', { name: '表格下的客户档案', exact: true }).click();
  await expect(drawer).toHaveCount(0); await expect(page.getByRole('heading', { name: '客户档案', exact: true }).first()).toBeVisible();
  await expect(page).toHaveURL(/#\/modules\/contacts$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});
