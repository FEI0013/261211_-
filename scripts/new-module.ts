import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseModuleMetadata } from '../src/modules/metadata';
import { loadNavigationProject } from './lib/navigation-project';

export function parseModuleArgs(args: string[]) {
  let id = '', title: string | undefined, parentId = 'business-root', order = 0, dryRun = false;
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (!arg.startsWith('--')) { if (id) throw new Error('只允许一个模块名'); id = arg; continue; }
    const split = arg.indexOf('='), flag = split < 0 ? arg : arg.slice(0, split);
    if (flag === '--dry-run') { if (split >= 0) throw new Error('--dry-run 不接收参数'); dryRun = true; continue; }
    if (!['--parent', '--title', '--order'].includes(flag)) throw new Error('未知选项：' + flag);
    const value = split >= 0 ? arg.slice(split + 1) : args[++index];
    if (!value || value.startsWith('--')) throw new Error(flag + ' 缺少参数');
    if (flag === '--parent') parentId = value;
    if (flag === '--title') title = value;
    if (flag === '--order') { order = Number(value); if (!Number.isFinite(order)) throw new Error('--order 必须是有限数字'); }
  }
  if (!id) throw new Error('用法：pnpm module:new my-module [--title 名称] [--parent 父菜单ID] [--order 数字] [--dry-run]');
  return { id, title: title ?? id, parentId, order, dryRun };
}
export function createModule(args: string[], projectRoot = fileURLToPath(new URL('..', import.meta.url))) {
  const { id, title, parentId, order, dryRun } = parseModuleArgs(args);
  const metadata = parseModuleMetadata({ $schema: '../../../docs/module.schema.json', id, title, menu: { parentId, order } });
  const root = path.resolve(projectRoot, 'src/modules'), dir = path.resolve(root, id);
  if (!dir.startsWith(root + path.sep) || fs.existsSync(dir)) throw new Error('目标越界或模块已存在，不覆盖现有文件。');
  const { menus } = loadNavigationProject(projectRoot, metadata);
  const location = menus.locations.find(item => item.id === 'module-' + id)!;
  const files: Record<string, string> = {
    'module.json': JSON.stringify(metadata, null, 2) + '\n',
  'schema.ts': `import type { ColumnSpec, FormField } from '@/components';
export const columns: ColumnSpec[] = [
  { field: 'id', title: '编号', width: 160 },
  { field: 'name', title: '名称', width: 240, editable: true, validate: value => String(value).trim() ? undefined : '名称不能为空' },
];
export const fields: FormField[] = [{ name: 'name', label: '名称', required: true, span: 12 }];
`,
  'api.ts': `import { createLocalTableAdapter } from '@/adapters';
import { columns } from './schema';
export const api = createLocalTableAdapter({ storage: localStorage, storageKey: '${id}:data:v1', columns, initialRows: () => [{ id: 'R-001', version: 1, name: '示例记录' }] });
// 正式后端可换为 createHttpTableAdapter({ url: '/api/${id}' })；保持原子保存和版本检查。
`,
  'index.tsx': `import { useRef, useState } from 'react';
import { BusinessTable, Button, FormDialog, type BusinessTableHandle } from '@/components';
import { columns, fields } from './schema';
import { api } from './api';
import moduleInfo from './module.json';
export default function Module({ active = true }: { active?: boolean }) {
  const table = useRef<BusinessTableHandle>(null), [open, setOpen] = useState(false), [dirty, setDirty] = useState(false);
  return <div className="ui-stack">
    <div className="ui-actions"><Button variant="primary" disabled={dirty} onClick={() => setOpen(true)}>新增记录</Button></div>
    <BusinessTable ref={table} title={moduleInfo.title} stateKey="${id}:view:v1" active={active} columns={columns} loadRows={api.loadRows} saveChanges={api.saveChanges} onDirtyChange={setDirty} />
    <FormDialog open={open} title="新增记录" fields={fields} onClose={() => setOpen(false)} onSubmit={async values => { await api.saveChanges([{ id: crypto.randomUUID(), version: 0, kind: 'create', changes: { name: String(values.name) } }]); await table.current?.refresh(); }} />
  </div>;
}
`,
};
  const plan = { directory: dir, files: Object.keys(files), route: '/#/modules/' + id, metadata, menuPath: location.trail, menuDepth: location.depth, dryRun };
  if (!dryRun) { fs.mkdirSync(dir); for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), text, { flag: 'wx' }); }
  return plan;
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  try { console.log(JSON.stringify(createModule(process.argv.slice(2)), null, 2)); }
  catch (error) { console.error('模块生成失败：' + (error as Error).message); process.exitCode = 1; }
}
