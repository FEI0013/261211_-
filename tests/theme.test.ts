import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BLUE_THEME,blueThemeVariables,blueThemeCss,blueThemeContrast,contrastRatio,getBlueTheme,getBlueGridColors,getBlueChartColors } from '../src/theme/blue';
import { BlueThemeScope } from '../src/components/theme/BlueThemeScope';
test('blue theme has complete semantic parity, preserved brand and immutable definitions',()=>{
  assert.deepEqual(Object.keys(BLUE_THEME.modes.light).sort(),Object.keys(BLUE_THEME.modes.dark).sort());
  assert.deepEqual(Object.keys(BLUE_THEME.modes.light).sort(),Object.keys(BLUE_THEME.cssVariables).sort());
  assert.equal(BLUE_THEME.palette[600],'#2563EB');assert.equal(BLUE_THEME.defaultMode,'light');assert.equal(BLUE_THEME.layout.controlHeight,34);
  assert.ok(Object.isFrozen(BLUE_THEME.modes.dark));assert.ok(Object.isFrozen(BLUE_THEME.chartSeries.dark));
});
test('all declared opaque text, action, status, border and focus contrast pairs meet their raw threshold',()=>{
  assert.equal(contrastRatio('#000','#fff'),21);assert.equal(contrastRatio('#FFFFFF','#000000'),21);
  assert.ok(contrastRatio('#777777','#FFFFFF')<4.5);assert.throws(()=>contrastRatio('#0008','#fff'),/不透明/);
  for(const mode of ['light','dark'] as const)for(const pair of blueThemeContrast(mode))assert.ok(pair.ratio>=pair.minimum,mode+' '+pair.foreground+'/'+pair.background+' '+pair.ratio);
});
test('scoped variables distinguish bright dark-mode accents from white-text action backgrounds',()=>{
  const light=blueThemeVariables('light'),dark=blueThemeVariables('dark');
  assert.equal(dark['--ui-primary'],'#8CB8FF');assert.equal(dark['--ui-action-bg'],'#2563EB');assert.equal(dark['--ui-on-action'],'#FFFFFF');
  assert.equal(light['--ui-surface'],'#FFFFFF');assert.equal(dark['--ui-surface'],'#1B222D');assert.equal(dark['--ui-control-height'],'34px');
  assert.equal(getBlueTheme('light').primary,'#2563EB');
});
test('downloaded CSS selectors and declarations derive from exactly the same theme definitions',()=>{
  const both=blueThemeCss();assert.match(both,/data-ui-theme="light"/);assert.match(both,/data-ui-theme="dark"/);
  const dark=blueThemeCss('dark');assert.doesNotMatch(dark,/data-ui-theme="light"/);
  for(const [key,value]of Object.entries(blueThemeVariables('dark')))assert.ok(dark.includes(key+': '+value+';'));
});
test('canvas adapters use matching semantic surfaces and return independent chart series arrays',()=>{
  const grid=getBlueGridColors('dark'),chart=getBlueChartColors('dark');
  assert.equal(grid.bgCell,getBlueTheme('dark').surface);assert.equal(grid.accentLight,getBlueTheme('dark').selection);assert.equal(chart.background,grid.bgCell);
  chart.series[0]='#000000';assert.equal(getBlueChartColors('dark').series[0],'#8CB8FF');
});
test('theme scope renders isolated and nested CSS variables without document-level side effects',()=>{
  const markup=renderToStaticMarkup(createElement(BlueThemeScope,{mode:'dark',label:'深色',children:createElement(BlueThemeScope,{mode:'light',children:'示例'})}));
  assert.match(markup,/data-ui-theme="dark"/);assert.match(markup,/data-ui-theme="light"/);assert.match(markup,/color-scheme:dark/);assert.match(markup,/--ui-surface:#1B222D/);assert.doesNotMatch(markup,/<html/);
});
