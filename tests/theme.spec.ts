import { test,expect,type Page } from '@playwright/test';
import fs from 'node:fs/promises';
const scene=(page:Page,mode:'Light'|'Dark')=>page.getByRole('region',{name:mode+' 主题预览',exact:true});
test('theme guide compares light and dark scopes while leaving the workspace and six component domains intact',async({page})=>{
  await page.goto('/#/forms/basic');await page.locator('.sidebar').getByRole('link',{name:'主题规范',exact:true}).click();
  await expect(page.getByRole('heading',{name:'蓝色主题规范',exact:true})).toBeVisible();await expect(scene(page,'Light')).toBeVisible();await expect(scene(page,'Dark')).toBeVisible();
  expect(await scene(page,'Dark').evaluate(el=>getComputedStyle(el).backgroundColor)).toBe('rgb(17, 21, 28)');
  expect(await scene(page,'Light').evaluate(el=>getComputedStyle(el).backgroundColor)).toBe('rgb(246, 248, 252)');
  await page.getByLabel('主题预览模式').selectOption('dark');await expect(scene(page,'Light')).toHaveCount(0);await expect(scene(page,'Dark')).toBeVisible();
  expect(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--ui-primary').trim())).toBe('#2563EB');
  await page.locator('.sidebar').getByRole('link',{name:'表单',exact:true}).click();await expect(page.getByRole('heading',{name:'表单组件',exact:true})).toBeVisible();
});
test('comparison examples keep independent selections and dark dialogs inherit the same semantic tokens',async({page})=>{
  await page.goto('/#/theme');const light=scene(page,'Light'),dark=scene(page,'Dark');
  await light.getByLabel('light全选示例记录').check();await expect(page.getByTestId('light-preview-selected')).toHaveText('已选 3 条');await expect(page.getByTestId('dark-preview-selected')).toHaveText('已选 1 条');
  await dark.getByLabel('dark名称查询').fill('库存');await expect(light.getByLabel('light名称查询')).toHaveValue('');
  const opener=dark.getByRole('button',{name:'新增记录',exact:true});await opener.click();const modal=page.getByRole('dialog',{name:'dark · 弹窗预览',exact:true});
  await expect(modal).toBeVisible();expect(await modal.evaluate(el=>getComputedStyle(el).backgroundColor)).toBe('rgb(41, 51, 67)');
  await expect(modal.getByLabel('dark弹窗名称')).toHaveValue('采购记录');await page.keyboard.press('Escape');await expect(modal).toHaveCount(0);await expect(opener).toBeFocused();
});
test('theme JSON, CSS, Markdown and clipboard exports agree with the current preview mode',async({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);await page.goto('/#/theme');
  let pending=page.waitForEvent('download');await page.getByRole('button',{name:'下载 JSON',exact:true}).click();let download=await pending;const json=JSON.parse(await fs.readFile((await download.path())!,'utf8'));
  expect(json.palette['600']).toBe('#2563EB');expect(json.modes.dark.surface).toBe('#1B222D');expect(json.cssVariables.action).toBe('--ui-action-bg');
  await page.getByLabel('主题预览模式').selectOption('dark');pending=page.waitForEvent('download');await page.getByRole('button',{name:'下载 CSS',exact:true}).click();download=await pending;const css=await fs.readFile((await download.path())!,'utf8');
  expect(css).toContain('data-ui-theme="dark"');expect(css).not.toContain('data-ui-theme="light"');expect(css).toContain('--ui-surface: '+json.modes.dark.surface);
  await page.getByRole('button',{name:'复制 CSS 变量',exact:true}).click();await expect.poll(async()=> (await page.evaluate(()=>navigator.clipboard.readText())).replace(/\r\n/g,'\n')).toBe(css.replace(/\r\n/g,'\n'));
  pending=page.waitForEvent('download');await page.getByRole('button',{name:'下载规范',exact:true}).click();download=await pending;expect(await fs.readFile((await download.path())!,'utf8')).toContain('HOREY Blue');
});
test('action, placeholder, disabled and keyboard focus states use explicit dark theme roles',async({page})=>{
  await page.goto('/#/theme');const dark=scene(page,'Dark'),primary=dark.getByRole('button',{name:'新增记录',exact:true});
  await expect(primary).toHaveCSS('min-height','32px');
  expect(await primary.evaluate(el=>getComputedStyle(el).backgroundColor)).toBe('rgb(37, 99, 235)');expect(await primary.evaluate(el=>getComputedStyle(el).color)).toBe('rgb(255, 255, 255)');
  await primary.hover();await expect(primary).toHaveCSS('background-color','rgb(29, 78, 216)');
  await primary.press('Tab');const query=dark.getByRole('button',{name:'查询',exact:true});await expect(query).toBeFocused();
  expect(await query.evaluate(el=>getComputedStyle(el).outlineColor)).toBe('rgb(140, 184, 255)');expect(await query.evaluate(el=>getComputedStyle(el).outlineWidth)).toBe('2px');
  const input=dark.getByLabel('dark名称查询');expect(await input.evaluate(el=>getComputedStyle(el,'::placeholder').color)).toBe('rgb(156, 174, 197)');
  await expect(dark.getByRole('button',{name:'禁用',exact:true})).toBeDisabled();
});
test('theme preview keeps single-row controls, scrollable tokens and a contained modal at narrow widths',async({page})=>{
  for(const width of [1177,390]){await page.setViewportSize({width,height:844});await page.goto('/#/theme');await expect(scene(page,'Dark')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
    expect(await scene(page,'Dark').locator('.ui-theme-controls').first().evaluate(el=>getComputedStyle(el).flexWrap)).toBe('nowrap');
    await scene(page,'Dark').getByRole('button',{name:'新增记录',exact:true}).click();const modal=page.getByRole('dialog',{name:'dark · 弹窗预览',exact:true});expect((await modal.boundingBox())!.width).toBeLessThanOrEqual(width);await page.keyboard.press('Escape');
  }
});
