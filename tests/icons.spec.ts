import { test,expect,type Page } from '@playwright/test';
const browser=(page:Page)=>page.getByRole('region',{name:'图标目录',exact:true});
async function start(page:Page,id=''){await page.goto('/#/icons'+(id?'/'+id:''));await expect(browser(page).getByRole('list',{name:'图标目录列表',exact:true})).toBeVisible();}
test('icons root alias opens both full catalogs with local fonts and a ready two-column menu',async({page})=>{
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));await start(page);
  await expect(page.locator('.sidebar').getByRole('link',{name:'图标',exact:true})).toBeVisible();await expect(browser(page).getByTestId('icon-total')).toHaveText('675 个图标');
  await expect(browser(page).getByRole('listitem')).toHaveCount(48);expect(await page.evaluate(()=>document.fonts.check('16px "TableLabFontAwesome"'))).toBe(true);
  await page.locator('.sidebar').getByRole('link',{name:'Glyphicons',exact:true}).click();await expect(browser(page).getByTestId('icon-total')).toHaveText('262 个图标');await expect(browser(page).getByRole('listitem')).toHaveCount(48);
  expect(await page.evaluate(()=>document.fonts.check('16px "TableLabGlyphicons"'))).toBe(true);expect(errors).toEqual([]);
});
test('search finds Chinese terms and legacy aliases; copies canonical name, React call and old class',async({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);await start(page);
  const search=page.getByLabel('图标目录搜索',{exact:true});await search.fill('搜索');await expect(browser(page).getByRole('button',{name:'fa:search',exact:true})).toBeVisible();
  await search.fill('fa:times');await browser(page).getByRole('button',{name:'fa:times',exact:true}).click();
  const modal=page.getByRole('dialog',{name:'图标详情',exact:true});await expect(modal).toContainText('remove');
  for(const [label,text]of [['复制名称','fa:times'],['复制 React 调用','<AppIcon name="fa:times" size={16} />'],['复制类名','fa fa-times']]){
    await modal.getByRole('button',{name:label,exact:true}).click();await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toBe(text);
  }
  await page.keyboard.press('Escape');await expect(modal).toHaveCount(0);await expect(browser(page).getByRole('button',{name:'fa:times',exact:true})).toBeFocused();
});
test('preview size, rotation, flip, semantic color and reduced-motion animation are configurable',async({page})=>{
  await start(page);await page.getByLabel('图标目录搜索').fill('fa:refresh');await browser(page).getByRole('button',{name:'fa:refresh',exact:true}).click();
  const modal=page.getByRole('dialog',{name:'图标详情',exact:true}),preview=modal.getByRole('img',{name:'当前图标预览',exact:true});
  await modal.getByLabel('图标预览尺寸').selectOption('64');await modal.getByLabel('图标旋转',{exact:true}).selectOption('90');await modal.getByLabel('图标翻转').selectOption('horizontal');await modal.getByLabel('图标色彩').selectOption('success');await modal.getByLabel('图标动画').selectOption('spin');
  await expect(preview).toHaveAttribute('style',/font-size: 64px/);await expect(preview.locator('.ui-icon-transform')).toHaveAttribute('style',/rotate\(90deg\).*scale\(-1/);
  expect(await preview.evaluate(el=>getComputedStyle(el).color)).toBe('rgb(34, 122, 86)');await expect(preview.locator('.ui-icon-glyph')).toHaveClass(/is-spinning/);
  await page.emulateMedia({reducedMotion:'reduce'});expect(await preview.locator('.ui-icon-glyph').evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
});
test('picker confirmation, cancellation, clearing, validation and failed-save retry preserve the form value',async({page})=>{
  await start(page);const form=page.getByRole('form',{name:'图标配置表单',exact:true}),opener=form.getByRole('button',{name:'菜单图标',exact:true});
  await expect(form.getByRole('button',{name:'只读图标',exact:true})).toBeDisabled();await expect(form.getByRole('button',{name:'禁用图标',exact:true})).toBeDisabled();
  await opener.click();let modal=page.getByRole('dialog',{name:'菜单图标 · 选择图标',exact:true});
  await modal.getByLabel('选择器图标搜索').fill('fa:check');await modal.getByRole('button',{name:'fa:check',exact:true}).click();await modal.getByRole('button',{name:'取消',exact:true}).click();await expect(opener).toContainText('fa:home');
  await opener.click();modal=page.getByRole('dialog',{name:'菜单图标 · 选择图标',exact:true});await modal.getByLabel('选择器图标搜索').fill('fa:check');await modal.getByRole('button',{name:'fa:check',exact:true}).click();await modal.getByRole('button',{name:'确认图标',exact:true}).click();await expect(opener).toContainText('fa:check');
  await form.getByRole('button',{name:'清除菜单图标',exact:true}).click();await form.getByRole('button',{name:'保存配置',exact:true}).click();await expect(form.getByText('此项不能为空',{exact:true})).toBeVisible();
  await opener.click();modal=page.getByRole('dialog',{name:'菜单图标 · 选择图标',exact:true});await modal.getByLabel('选择器图标搜索').fill('glyphicon:ok');await modal.getByRole('button',{name:'glyphicon:ok',exact:true}).click();await modal.getByRole('button',{name:'确认图标',exact:true}).click();
  await page.getByLabel('模拟保存失败').check();await form.getByRole('button',{name:'保存配置',exact:true}).click();await expect(form.getByRole('alert')).toContainText('图标选择已保留');await expect(opener).toContainText('glyphicon:ok');
  await page.getByLabel('模拟保存失败').uncheck();await form.getByRole('button',{name:'保存配置',exact:true}).click();await expect(page.getByTestId('icon-form-result')).toContainText('glyphicon:ok');
});
test('pagination and category search combine, reset and keep icon names on one line',async({page})=>{
  await start(page);const first=await browser(page).getByRole('listitem').first().getByRole('button').getAttribute('aria-label');
  await browser(page).getByRole('button',{name:'下一页',exact:true}).click();expect(await browser(page).getByRole('listitem').first().getByRole('button').getAttribute('aria-label')).not.toBe(first);
  await page.getByLabel('图标目录每页条数').selectOption('96');await expect(browser(page).getByRole('listitem')).toHaveCount(96);
  await page.getByLabel('图标目录分类').selectOption('文件类型');await page.getByLabel('图标目录搜索').fill('zz-nothing');await expect(page.getByRole('heading',{name:'没有匹配的图标',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'清除筛选',exact:true}).click();await expect(browser(page).getByTestId('icon-total')).toHaveText('675 个图标');
  expect(await browser(page).locator('.ui-icon-cell>span:last-child').first().evaluate(el=>getComputedStyle(el).whiteSpace)).toBe('nowrap');
});
test('a failed font download shows a retry and recovers through a new font load',async({page})=>{
  let requests=0;await page.route('**/*fontawesome*.woff2*',route=>{requests++;return requests===1?route.abort():route.continue();});
  await page.goto('/#/icons');await expect(browser(page).getByRole('alert')).toBeVisible();await browser(page).getByRole('button',{name:'重试字体',exact:true}).click();
  await expect(browser(page).getByRole('listitem')).toHaveCount(48);expect(requests).toBeGreaterThan(1);
});
test('registered icons work in standard buttons and the default navigation renderer',async({page})=>{
  await start(page);const nav=page.getByRole('navigation',{name:'图标菜单示例',exact:true});await expect(nav.locator('[data-icon="fa:home"]')).toBeVisible();await expect(nav.locator('[data-icon="glyphicon:th-list"]')).toBeVisible();
  await nav.getByRole('link',{name:'模块设置',exact:true}).click();await expect(page.getByTestId('icon-menu-current')).toHaveText('当前：模块设置');
  await page.getByRole('button',{name:'新增',exact:true}).click();await expect(page.getByRole('dialog',{name:'图标详情',exact:true})).toContainText('fa:plus');
});
test('compact desktop and mobile keep toolbars in one row and icon dialogs inside the viewport',async({page})=>{
  for(const width of [1177,390]){await page.setViewportSize({width,height:844});await start(page);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);expect(await browser(page).locator('.ui-icon-toolbar').first().evaluate(el=>getComputedStyle(el).flexWrap)).toBe('nowrap');
    await browser(page).getByRole('listitem').first().getByRole('button').press('Enter');const modal=page.getByRole('dialog',{name:'图标详情',exact:true});await expect(modal).toBeVisible();
    const box=await modal.boundingBox();expect(box!.width).toBeLessThanOrEqual(width);await page.keyboard.press('Escape');
  }
});
