import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const inventory = JSON.parse(fs.readFileSync('licenses/dependencies.json', 'utf8'));
for (const root of ['node_modules/echarts', 'node_modules/.pnpm/zrender@6.1.0/node_modules/zrender']) {
  const meta = JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')), directory = 'licenses/' + meta.name + '@' + meta.version;
  const files = ['LICENSE','NOTICE','licenses/LICENSE-d3'].filter(file => fs.existsSync(path.join(root,file))).map(file => {
    const target = directory + '/' + file; fs.mkdirSync(path.dirname(target),{recursive:true}); fs.copyFileSync(path.join(root,file),target); return target;
  });
  const entry = { name: meta.name, versions: [meta.version], license: meta.license, author: meta.author ?? '', homepage: meta.homepage ?? meta.repository?.url ?? '', files };
  const index = inventory.findIndex(item => item.name === meta.name); if (index >= 0) inventory[index] = entry; else inventory.push(entry);
}
inventory.sort((a,b)=>a.name.localeCompare(b.name)); fs.writeFileSync('licenses/dependencies.json', JSON.stringify(inventory,null,2)+'\n');
const file = 'src/assets/maps/china.json';
fs.writeFileSync('src/assets/maps/SOURCE.json', JSON.stringify({ file, repository: 'https://github.com/apache/echarts', ref: '4.9.0', upstreamPath: 'map/json/china.json', url: 'https://github.com/apache/echarts/blob/4.9.0/map/json/china.json', license: 'Apache-2.0', licenseFile: 'licenses/echarts-map@4.9.0/LICENSE', sha256: crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'), normalization: 'UTF-8, local file hash' },null,2)+'\n');
console.log('已更新 ECharts、ZRender 许可证与地图来源校验。');
