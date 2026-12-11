import fs from 'node:fs';
import { blueThemeVariables } from '../src/theme/blue';
const variables = blueThemeVariables('light');
const output = '/* Generated from blue-theme.json by pnpm theme:generate. */\n:root{'+Object.entries(variables).map(([name,value])=>name+':'+value).join(';')+";--ui-font:Inter,'Segoe UI','Microsoft YaHei',sans-serif}\n";
fs.writeFileSync('src/theme/tokens.css',output);
console.log('Light fallback tokens generated from blue-theme.json.');
