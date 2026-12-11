import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AppIcon } from '../src/components/icons/AppIcon';
import { filterIcons,getIcon,iconCatalog,iconCategories,iconPage,iconUsage,normalizeIconName } from '../src/components/icons/model';
import { initialFormValues,validateForm } from '../src/components/form/model';

test('complete catalogs contain unique glyphs and every declared alias resolves to the same icon',()=>{
  assert.equal(iconCatalog.filter(icon=>icon.pack==='fa').length,675); assert.equal(iconCatalog.filter(icon=>icon.pack==='glyphicon').length,262);
  assert.equal(new Set(iconCatalog.map(icon=>icon.id)).size,937);
  assert.equal(iconCatalog.reduce((sum,icon)=>sum+1+icon.aliases.length,0),1049);
  for(const icon of iconCatalog)for(const alias of icon.aliases)assert.equal(getIcon(icon.pack+':'+alias),icon);
  assert.ok(Object.isFrozen(iconCatalog));assert.ok(Object.isFrozen(iconCatalog[0].aliases));
});
test('legacy classes normalize safely while unsupported names, markup and mixed classes are rejected',()=>{
  assert.equal(normalizeIconName('fa fa-remove'),'fa:times');assert.equal(normalizeIconName('fa-close'),'fa:times');assert.equal(normalizeIconName(' GLYPHICON:EUR '),'glyphicon:euro');
  for(const name of ['check','fa:not-real','<i class="fa fa-check">','fa fa-check onclick=alert(1)','javascript:alert(1)',null,{},'glyphicon glyphicon-ok fa-spin'])assert.equal(getIcon(name),undefined);
});
test('catalog search intersects keywords, aliases, category and pack without mutating the catalog',()=>{
  assert.ok(filterIcons('搜索',['fa']).some(icon=>icon.id==='fa:search'));assert.ok(filterIcons('remove',['fa']).some(icon=>icon.id==='fa:times'));
  assert.ok(filterIcons('文件',['glyphicon']).length);assert.equal(filterIcons('never-matches',[]).length,0);
  const category=getIcon('fa:credit-card')!.categories[0];assert.ok(filterIcons('credit-card',['fa'],category).some(icon=>icon.id==='fa:credit-card'));
  assert.ok(iconCategories(['fa']).includes('文件类型'));assert.equal(iconCatalog.length,937);
});
test('pagination clamps stale pages and keeps every glyph reachable exactly once',()=>{
  const ids:string[]=[];for(let page=1;page<=iconPage(iconCatalog,1,48).pages;page++)ids.push(...iconPage(iconCatalog,page,48).items.map(icon=>icon.id));
  assert.equal(ids.length,937);assert.equal(new Set(ids).size,937);assert.equal(iconPage([],99,48).page,1);assert.equal(iconPage(iconCatalog,Infinity,1).pageSize,48);
  assert.equal(iconPage(iconCatalog,999,192).page,5);
});
test('copy snippets are canonical and refuse unsafe identifiers',()=>{
  assert.equal(iconUsage('fa fa-remove','react'),'<AppIcon name="fa:times" size={16} />');
  assert.equal(iconUsage('glyphicon:ok','class'),'glyphicon glyphicon-ok');
  assert.throws(()=>iconUsage('fa:check" onClick="bad"'),/无效/);
});
test('icon form fields validate required values and pack restrictions while respecting readonly and disabled',()=>{
  const fields=[{name:'icon',label:'图标',kind:'icon' as const,required:true,iconPacks:['fa' as const]}];
  assert.equal(initialFormValues(fields).icon,'');assert.ok(validateForm(fields,{icon:''}).icon);assert.deepEqual(validateForm(fields,{icon:'fa:home'}),{});
  assert.ok(validateForm(fields,{icon:'glyphicon:home'}).icon);assert.ok(validateForm(fields,{icon:'bad'}).icon);
  assert.deepEqual(validateForm([{...fields[0],readonly:true}],{icon:'bad'}),{});
  assert.deepEqual(validateForm([{...fields[0],disabled:true}],{icon:''}),{});
});
test('font metadata covers all upstream CSS glyphs and pinned asset hashes are intact',()=>{
  for(const [pack,name,version,prefix] of [['fa','font-awesome','4.7.0','fa'],['glyphicon','bootstrap','3.4.1','glyphicon']]){
    const css=fs.readFileSync('references/icon-libraries/'+name+'-'+version+'/source.css','utf8');
    for(const match of css.matchAll(/([^{}]+)\{\s*content:\s*["']\\([a-fA-F0-9]+)["'];?\s*\}/g))for(const icon of match[1].matchAll(new RegExp('\\.'+prefix+'-([a-z0-9-]+):before','g')))assert.equal(getIcon(pack+':'+icon[1])?.codepoint,match[2].toLowerCase());
  }
  const source=JSON.parse(fs.readFileSync('src/assets/icons/SOURCE.json','utf8'));
  for(const pkg of source.packages)for(const file of pkg.files)assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file.file)).digest('hex'),file.sha256);
});
test('standalone icons keep decoration hidden and accessible labels escaped, including unknown-name fallback',()=>{
  assert.match(renderToStaticMarkup(createElement(AppIcon,{name:'fa:home'})),/aria-hidden="true"/);
  const named=renderToStaticMarkup(createElement(AppIcon,{name:'unknown',label:'<用户>',size:Infinity}));
  assert.match(named,/aria-label="&lt;用户&gt;"/);assert.match(named,/data-icon="unknown"/);assert.match(named,/width:16px/);assert.ok(named.includes('?'));
});
