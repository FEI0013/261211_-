import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
const root = process.cwd(), violations = [];
function files(dir) { return fs.readdirSync(dir, { withFileTypes: true }).flatMap(item => item.isDirectory() ? files(path.join(dir, item.name)) : /\.[cm]?[jt]sx?$/.test(item.name) ? [path.join(dir, item.name)] : []); }
for (const file of [...files('src/components'), ...files('src/modules'), ...files('src/adapters')]) {
  const text = fs.readFileSync(file, 'utf8'), ast = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true), name = file.replaceAll('\\', '/');
  const imports = []; function visit(node) { if (ts.isStringLiteral(node) && (ts.isImportDeclaration(node.parent) || ts.isExportDeclaration(node.parent) || ts.isCallExpression(node.parent) && (node.parent.expression.kind === ts.SyntaxKind.ImportKeyword || node.parent.expression.getText(ast) === 'require'))) imports.push(node.text); ts.forEachChild(node, visit); } visit(ast);
  for (const source of imports) {
    const resolved = source.startsWith('.') ? path.resolve(path.dirname(file), source).replaceAll('\\', '/') : source.startsWith('@/') ? path.resolve('src', source.slice(2)).replaceAll('\\', '/') : source;
    if (name.startsWith('src/components/') && /\/(modules|examples|catalog|references)\//.test(resolved)) violations.push(`${name}: 公共组件不能导入业务/示例/参考源码 ${source}`);
    if (name.startsWith('src/modules/') && /\/components\//.test(resolved) && !/\/components\/(index|styles)(\.[a-z]+)?$/.test(resolved)) violations.push(`${name}: 业务页面必须从 components 公共入口导入 ${source}`);
    if (name.startsWith('src/adapters/') && /\.(css|tsx)$/.test(source)) violations.push(`${name}: 数据适配器不能导入 UI 或样式 ${source}`);
    if (/jquery|bootstrap|references\/ruoyi/.test(source)) violations.push(`${name}: 禁止执行上游插件或加载覆盖主题 ${source}`);
  }
  if (name.startsWith('src/components/') && /\bfetch\s*\(\s*['"`]/.test(text)) violations.push(`${name}: 业务端点应放在 adapters`);
}
const modules = fs.readdirSync('src/modules', { withFileTypes: true }).filter(item => item.isDirectory());
const ids = new Set();
for (const item of modules) {
  const dir = path.join('src/modules', item.name), meta = path.join(dir, 'module.json');
  if (!fs.existsSync(meta)) { violations.push(`${dir}: 缺少 module.json`); continue; }
  const value = JSON.parse(fs.readFileSync(meta, 'utf8'));
  if (value.id !== item.name || !/^[a-z][a-z0-9-]*$/.test(value.id) || ids.has(value.id)) violations.push(`${meta}: id 必须唯一且与目录一致`); ids.add(value.id);
  for (const file of ['schema.ts', 'api.ts', 'index.tsx']) if (!fs.existsSync(path.join(dir, file))) violations.push(`${dir}: 缺少 ${file}`);
}
if (violations.length) { console.error(violations.join('\n')); process.exitCode = 1; }
else console.log(`架构检查通过：组件/数据/业务依赖边界，${modules.length} 个模块注册。`);
