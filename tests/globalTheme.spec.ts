import {test,expect,type Page} from '@playwright/test';
const key='tablelab:theme:v1';
async function toggle(page:Page){await page.getByRole('button',{name:/切换为[深浅]色主题/}).click();}
async function mode(page:Page,value:'light'|'dark'){await expect(page.locator('html')).toHaveAttribute('data-ui-theme',value);}
async function backgroundColorError(page:Page,selector:string,expected:number[]){
  const actual=await page.locator(selector).evaluate(el=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
    const ctx=canvas.getContext('2d')!;ctx.fillStyle=getComputedStyle(el).backgroundColor;ctx.fillRect(0,0,1,1);
    return [...ctx.getImageData(0,0,1,1).data];
  });
  // Normalize rgba/color(srgb) serialization; allow one 8-bit level for premultiplied alpha rounding.
  return Math.max(...actual.map((value,index)=>Math.abs(value-expected[index])));
}
async function pixel(page:Page,x:number,y:number,selector='[data-testid="grid-wrap"] canvas:visible'){
  return page.locator(selector).first().evaluate((node,p)=>{
    const canvas=node as HTMLCanvasElement,box=canvas.getBoundingClientRect(),ctx=canvas.getContext('2d')!;
    return [...ctx.getImageData(Math.floor(p.x*canvas.width/box.width),Math.floor(p.y*canvas.height/box.height),1,1).data].slice(0,3);
  },{x,y});
}
test('saved preferences apply before React, persist across reloads and synchronize across tabs',async({page,context})=>{
  await page.addInitScript(k=>localStorage.setItem(k,'dark'),key);
  await page.route('**/src/main.tsx',route=>route.abort());await page.goto('/');await mode(page,'dark');
  expect(await page.locator('html').evaluate(el=>el.style.getPropertyValue('--ui-bg'))).toBe('#11151C');await page.unroute('**/src/main.tsx');
  const working=await context.newPage();await working.goto('/#/forms/basic');await mode(working,'dark');
  await expect(working.getByRole('link',{name:'HOREY',exact:true})).toBeVisible();
  await expect(working.locator('.topbar')).toContainText('业务与流程模块');
  await expect(working.locator('.topbar')).not.toContainText('本地演示');
  await expect(working.locator('.topbar').getByRole('navigation',{name:'面包屑',exact:true})).toHaveCount(0);
  await expect(working.locator('main').getByRole('navigation',{name:'面包屑',exact:true})).toHaveText('组件系统/表单组件');
  await expect.poll(()=>backgroundColorError(working,'.sidebar',[30,45,70,209])).toBeLessThanOrEqual(1);
  const peer=await context.newPage();await peer.goto('/#/icons');await mode(peer,'dark');
  await toggle(working);await mode(working,'light');await mode(peer,'light');
  await expect.poll(()=>backgroundColorError(working,'.sidebar',[238,244,255,209])).toBeLessThanOrEqual(1);
  await expect(working.locator('.brand-wordmark')).toHaveCSS('color','rgb(37, 99, 235)');
  await expect(working.locator('.brand-mark')).toHaveCSS('color','rgb(255, 255, 255)');
  await expect(working.locator('.sidebar').getByRole('link',{name:'表单',exact:true})).toHaveCSS('color','rgb(37, 99, 235)');
  await working.reload();await mode(working,'light');
  await toggle(peer);await mode(working,'dark');await working.reload();await mode(working,'dark');
  await peer.evaluate(k=>localStorage.removeItem(k),key);await mode(working,'light');
});
test('blocked local storage falls back safely and still permits in-memory switching',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Blocked','SecurityError');}}));
  await page.goto('/#/forms/basic');await mode(page,'light');await toggle(page);await mode(page,'dark');
  await expect(page.getByLabel('姓名',{exact:true})).toBeVisible();expect(errors).toEqual([]);
});
test('form drafts, validation and an open dialog survive appearance changes from another tab',async({page,context})=>{
  await page.goto('/#/forms/basic');const name=page.getByLabel('姓名',{exact:true});await name.fill('未保存的主题草稿');
  await page.getByRole('button',{name:'提交表单',exact:true}).click();await expect(page.getByText('此项不能为空',{exact:true}).first()).toBeVisible();
  await toggle(page);await mode(page,'dark');await expect(name).toHaveValue('未保存的主题草稿');await expect(name).toHaveCSS('background-color','rgb(27, 34, 45)');
  await page.getByRole('button',{name:'弹出表单',exact:true}).click();const dialog=page.getByRole('dialog',{name:'弹出业务表单',exact:true});
  const field=dialog.getByLabel('姓名',{exact:true});await field.fill('弹窗草稿');await expect(dialog).toHaveCSS('background-color','rgb(41, 51, 67)');
  const peer=await context.newPage();await peer.goto('/#/theme');await toggle(peer);await mode(page,'light');
  await expect(dialog).toBeVisible();await expect(field).toHaveValue('弹窗草稿');await expect(field).toBeFocused();await expect(dialog).toHaveCSS('background-color','rgb(255, 255, 255)');
  await page.keyboard.press('Escape');await expect(name).toHaveValue('未保存的主题草稿');
});
test('canvas cells repaint while edits, selection, undo-redo, filters and batch saves retain stable identities',async({page})=>{
  await page.goto('/');await expect(page.getByLabel('单元格值',{exact:true})).toHaveValue('无线键盘');
  await page.getByRole('checkbox',{name:'选择当前页记录',exact:true}).check();
  await page.getByRole('button',{name:'粘贴数据',exact:true}).click();await page.getByRole('button',{name:'填入示例',exact:true}).click();await page.getByRole('button',{name:'应用粘贴',exact:true}).click();
  await toggle(page);await mode(page,'dark');await expect(page.getByTestId('dirty-status')).toContainText('3 行');await expect(page.getByTestId('record-selection-count')).toHaveText('已选 10 条记录');
  await expect(page.getByLabel('单元格值',{exact:true})).toHaveValue('机械键盘');await page.getByRole('checkbox',{name:'选择当前页记录',exact:true}).uncheck();
  await expect.poll(()=>pixel(page,350,300)).toEqual([27,34,45]);await expect.poll(()=>pixel(page,90,300)).toEqual([35,45,59]);
  await page.getByRole('button',{name:'撤销',exact:true}).click();await expect(page.getByLabel('单元格值',{exact:true})).toHaveValue('无线键盘');await page.getByRole('button',{name:'重做',exact:true}).click();
  await page.getByLabel('搜索表格').fill('机械');await toggle(page);await mode(page,'light');await expect(page.getByLabel('搜索表格')).toHaveValue('机械');await expect(page.getByTestId('dirty-status')).toContainText('3 行');
  await page.getByRole('button',{name:'批量保存',exact:true}).click();await expect(page.getByRole('status')).toContainText('已批量保存 3 条记录');
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('table-lab-demo:v1')!).rows[0].name)).toBe('机械键盘');
});
test('dark canvas editors and header filters inherit the theme and retain their live state',async({page,context})=>{
  await page.goto('/');await expect(page.getByLabel('单元格值',{exact:true})).toHaveValue('无线键盘');await toggle(page);
  const canvas=page.getByTestId('grid-wrap').locator('canvas:visible').first(),box=(await canvas.boundingBox())!;
  await page.mouse.dblclick(box.x+230,box.y+62);const editor=page.locator('#portal textarea, #portal input').first();await expect(editor).toBeVisible();
  await expect(editor).toHaveCSS('color','rgb(230, 235, 242)');await editor.fill('深色网格编辑');await editor.press('Enter');await expect(page.getByTestId('dirty-status')).toContainText('1 行');
  await page.mouse.click(box.x+46+122-14,box.y+21);const filter=page.getByRole('dialog',{name:'物料编号表头筛选',exact:true});await expect(filter).toBeVisible();await expect(filter).toHaveCSS('background-color','rgb(41, 51, 67)');
  const peer=await context.newPage();await peer.goto('/#/theme');await toggle(peer);await mode(page,'light');await expect(filter).toBeVisible();
  await page.keyboard.press('Escape');await expect(page.getByTestId('dirty-status')).toContainText('1 行');
});
test('nested child editors retain drafts and shared undo history across a cross-tab theme change',async({page,context})=>{
  await page.goto('/');await expect(page.getByLabel('单元格值',{exact:true})).toHaveValue('无线键盘');await toggle(page);
  await page.getByLabel('单元格值',{exact:true}).fill('主题主表草稿');await page.getByLabel('单元格值',{exact:true}).press('Enter');
  await page.getByRole('button',{name:'更多',exact:true}).click();await page.getByRole('button',{name:'父子表示例',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'表格功能示例',exact:true});await dialog.getByRole('button',{name:'展开 MAT-0001',exact:true}).click();
  await dialog.getByRole('button',{name:'编辑子项 MAT-0001-B01',exact:true}).click();const child=page.getByRole('dialog',{name:'编辑子项',exact:true});
  await child.getByLabel('子项数量',{exact:true}).fill('17');await expect(child).toHaveCSS('background-color','rgb(41, 51, 67)');
  const peer=await context.newPage();await peer.goto('/#/theme');await toggle(peer);await mode(page,'light');await expect(child.getByLabel('子项数量',{exact:true})).toHaveValue('17');
  await child.getByRole('button',{name:'应用子项',exact:true}).click();await expect(dialog.getByTestId('child-dirty-status')).toContainText('子项 1');
  await dialog.getByRole('button',{name:'撤销主子表操作',exact:true}).click();await expect(dialog.getByTestId('child-dirty-status')).toHaveText('1 行 · 1 处未保存');
  await dialog.getByRole('button',{name:'重做主子表操作',exact:true}).click();await dialog.getByRole('button',{name:'主子表批量保存',exact:true}).click();
  await expect(dialog.getByTestId('child-dirty-status')).toHaveText('所有更改已保存');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('table-lab-demo:v1')!));expect(saved.rows[0].name).toBe('主题主表草稿');expect(saved.children.find((row:{id:string})=>row.id==='MAT-0001-B01').quantity).toBe(17);
});
test('ECharts and SVG redraw all chart types and export the displayed theme without refetching',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/#/reports/echarts');await expect(page.getByTestId('report-chart')).toHaveAttribute('data-ready','true');
  await page.getByLabel('统计周期').selectOption('week');
  const handle=await page.locator('.ui-report-canvas canvas').first().elementHandle();
  await toggle(page);await mode(page,'dark');await expect(page.getByLabel('统计周期')).toHaveValue('week');await expect(page.getByTestId('report-row-count')).toContainText('30 条');
  expect(await handle!.evaluate(node=>node.isConnected)).toBe(true);await expect.poll(()=>pixel(page,3,3,'.ui-report-canvas canvas')).toEqual([27,34,45]);
  for(const kind of ['bar','scatter','candlestick','pie','radar','gauge','funnel','map']){await page.getByLabel('图表类型',{exact:true}).selectOption(kind);await expect(page.getByTestId('report-chart')).toHaveAttribute('data-ready','true');await expect.poll(()=>pixel(page,3,3,'.ui-report-canvas canvas')).toEqual([27,34,45]);}
  const pending=page.waitForEvent('download');await page.getByRole('button',{name:'中国地图导出图片',exact:true}).click();expect((await pending).suggestedFilename()).toMatch(/\.png$/);
  await page.goto('/#/reports/peity');await expect(page.locator('svg[data-chart-type="donut"]').first()).toBeVisible();await expect(page.locator('svg[data-chart-type="donut"] path').nth(1)).toHaveAttribute('fill','#B6D1FF');
  expect(errors).toEqual([]);
});
test('all domains use dark surfaces and single-row topbars at desktop and compact widths',async({page})=>{
  await page.goto('/#/theme');await toggle(page);
  for(const width of [1177,390]){
    await page.setViewportSize({width,height:844});
    for(const route of ['/forms/basic','/forms/summernote','/tables/search','/dialogs/dialog','/operations/table','/reports/metrics','/icons/fontawesome']){
      await page.goto('/#'+route);await mode(page,'dark');await expect(page.locator('.catalog-feature-heading')).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route).toBe(true);
      await expect(page.locator('.topbar')).toHaveCSS('flex-wrap','nowrap');await expect(page.getByRole('button',{name:'切换为浅色主题',exact:true})).toBeVisible();
      const context=page.locator('.workspace-context'),breadcrumb=context.getByRole('navigation',{name:'面包屑',exact:true});
      await expect(context).toHaveCSS('flex-wrap','nowrap');await expect(context.getByText('本地演示',{exact:true})).toBeVisible();await expect(breadcrumb).toContainText('组件系统');
      const headerBox=(await page.locator('.topbar').boundingBox())!,contextBox=(await context.boundingBox())!,contentBox=(await page.locator('.ui-card,.table-card').first().boundingBox())!;
      expect(contextBox.y).toBeGreaterThanOrEqual(headerBox.y+headerBox.height);expect(contextBox.y+contextBox.height).toBeLessThanOrEqual(contentBox.y);
      await expect(page.locator('.ui-card,.table-card').first()).toHaveCSS('background-color','rgb(27, 34, 45)');
    }
  }
  await page.goto('/#/tables/print');await page.getByRole('button',{name:'打印筛选结果',exact:true}).click();await page.emulateMedia({media:'print'});
  await expect(page.locator('html')).toHaveCSS('background-color','rgb(255, 255, 255)');await expect(page.locator('.print-document')).toHaveCSS('background-color','rgb(255, 255, 255)');await expect(page.locator('html')).toHaveCSS('color-scheme','light');
  await page.emulateMedia({media:null});await expect(page.locator('html')).toHaveCSS('background-color','rgb(17, 21, 28)');
  await page.keyboard.press('Escape');await page.goto('/#/icons/fontawesome');
  await page.getByLabel('图标目录搜索').fill('fa:home');await page.getByRole('listitem').getByRole('button',{name:'fa:home',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'图标详情',exact:true});await expect(dialog).toHaveCSS('background-color','rgb(41, 51, 67)');await page.keyboard.press('Escape');
  await toggle(page);await expect(page.locator('.ui-icon-cell').first()).toHaveCSS('background-color','rgb(239, 246, 255)');await expect(page.locator('.ui-icon-cell').first()).toHaveAttribute('aria-pressed','true');
});
