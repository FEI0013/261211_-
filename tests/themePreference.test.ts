import assert from 'node:assert/strict';
import {test} from 'node:test';
import vm from 'node:vm';
import {readThemePreference,resolveThemeMode,themeBootstrapScript} from '../src/theme/preference';
import {themeReportOption} from '../src/components/reports/theme';
import type {ReportChartOption} from '../src/components/reports/types';
test('theme preferences accept only explicit modes and tolerate blocked storage',()=>{
  for(const value of [null,undefined,'system','Dark','<script>'])assert.equal(resolveThemeMode(value),'light');
  assert.equal(readThemePreference({getItem:()=> 'dark'}),'dark');
  assert.equal(readThemePreference({getItem:()=>{throw new Error('Blocked');}}),'light');
});
test('first-paint theme bootstrap handles denied storage and restores both modes from the same definitions',()=>{
  for(const value of ['dark','light','invalid','blocked']){
    const values:Record<string,string>={},root={dataset:{} as Record<string,string>,style:{colorScheme:'',setProperty:(key:string,value:string)=>{values[key]=value;}}};
    vm.runInNewContext(themeBootstrapScript(),{document:{documentElement:root},localStorage:{getItem(){if(value==='blocked')throw new Error('Blocked');return value;}}});
    const dark=value==='dark';assert.equal(root.dataset.uiTheme,dark?'dark':'light');assert.equal(root.style.colorScheme,dark?'dark':'light');assert.equal(values['--ui-surface'],dark?'#1B222D':'#FFFFFF');
  }
});
test('report theme defaults recolor axes and rich-text tooltips without mutating module options or dropping interaction settings',()=>{
  const original:ReportChartOption={xAxis:{type:'category',data:['A']},yAxis:{type:'value'},legend:{selected:{收入:false}},dataZoom:[{type:'slider',start:20,end:60}],tooltip:{trigger:'axis'},series:[{name:'收入',type:'bar',data:[7],itemStyle:{color:'#abcdef'}}]};
  const before=JSON.stringify(original),result=themeReportOption(original,'dark','sans-serif') as Record<string,unknown>;
  assert.equal(JSON.stringify(original),before);assert.equal(result.backgroundColor,'#1B222D');
  assert.deepEqual((result.legend as {selected:unknown}).selected,{收入:false});
  assert.equal((result.dataZoom as {start:number}[])[0].start,20);assert.equal((result.tooltip as {renderMode:string}).renderMode,'richText');
  assert.equal((result.xAxis as {axisLabel:{color:string}}).axisLabel.color,'#9CAEC5');
  assert.equal((result.series as {itemStyle:{color:string}}[])[0].itemStyle.color,'#abcdef');
});
