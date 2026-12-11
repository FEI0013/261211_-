import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const prototype=path.resolve(root,'../../../06_原型与演示/业务协同工作台');
const failures=[];
const read=file=>fs.readFileSync(file,'utf8');
// Business presentation consumes semantic roles. Canonical JSON and data/media are exempt.
if(fs.existsSync(prototype))for(const entry of fs.readdirSync(prototype)){
 const file=path.join(prototype,entry);
 if(entry.endsWith('.css')&&/(?:#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\()/i.test(read(file)))failures.push(entry+': 业务CSS颜色必须引用组件Tokens');
 if(entry.endsWith('.jsx')&&/(?:fill|stroke|color|background(?:Color)?)\s*[:=]\s*["'](?:#[0-9a-f]{3,8}\b|rgba?\()/i.test(read(file)))failures.push(entry+': 图表/内联样式必须引用语义颜色');
}
const layout=read(path.join(root,'src/components/table/record-layout.css'))+read(path.join(root,'src/components/system.css'));
if(/(?:^|})\s*\.ui-field\s*\{[^}]*grid-column\s*:/m.test(layout))failures.push('ControlledField不可全局固定跨列；由FormGrid/FormFields容器定义列');
if(failures.length){console.error(failures.join('\n'));process.exitCode=1;}else console.log(fs.existsSync(prototype)?'组件接入检查通过：业务展示无并行色板，字段列宽由容器管理。':'独立仓库：组件字段布局检查通过；原业务原型未包含，跳过原型色板检查。');
