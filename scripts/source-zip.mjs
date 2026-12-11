import fs from 'node:fs';
import path from 'node:path';
// ExcelJS already ships JSZip; resolve it from its own dependency context.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), excelRequire = createRequire(require.resolve('exceljs'));
const JSZip = excelRequire('jszip');
const zip = new JSZip(), root = process.cwd();
const directories = ['src', 'tests', 'scripts', 'docs', 'references', 'licenses', 'public'];
const files = ['README.md', 'COMPONENT_CONTRACT.md', 'THIRD_PARTY_NOTICES.md', 'package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'tsconfig.json', 'vite.config.ts', 'playwright.config.ts', 'index.html', '.gitignore', '.gitattributes', 'start-demo.cmd'];
function add(file) { const info = fs.statSync(file); if (info.isDirectory()) { for (const name of fs.readdirSync(file)) add(path.join(file, name)); } else zip.file('react-table-demo/' + path.relative(root, file).replaceAll('\\', '/'), fs.readFileSync(file)); }
for (const entry of [...directories, ...files]) add(path.resolve(root, entry));
const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } });
const destination = path.resolve(root, '..', 'component-system.zip');
fs.writeFileSync(destination, buffer);
// Preserve the existing download name for users of the earlier demo.
fs.writeFileSync(path.resolve(root, '..', 'react-table-demo.zip'), buffer);
console.log(`${destination}\n${zip.filter(() => true).length} entries · ${buffer.length} bytes`);
