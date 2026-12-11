import { lazy, type ComponentType } from 'react';
import ProcurementModule from './procurement';
import { parseModuleMetadata, type ModuleMetadata } from './metadata';
export interface ModuleDefinition extends ModuleMetadata { route: string; component: ComponentType<{ active?: boolean }> }
const pages = import.meta.glob<{ default: ComponentType<{ active?: boolean }> }>(['./*/index.tsx', '!./procurement/index.tsx']);
const metadata = import.meta.glob<unknown>('./*/module.json', { eager: true, import: 'default' });
export const businessModules: ModuleDefinition[] = Object.entries(metadata).map(([file, value]) => {
  const meta = parseModuleMetadata(value, file.split('/')[1]);
  const loader = pages[file.replace('module.json', 'index.tsx')];
  if ((!loader && meta.id !== 'procurement') || !/^[a-z][a-z0-9-]*$/.test(meta.id)) throw new Error('模块注册无效：' + file);
  return { ...meta, route: '/modules/' + meta.id, component: meta.id === 'procurement' ? ProcurementModule : lazy(loader) };
}).sort((a, b) => a.id === 'procurement' ? -1 : b.id === 'procurement' ? 1 : a.title.localeCompare(b.title, 'zh-CN'));
if (new Set(businessModules.map(item => item.id)).size !== businessModules.length) throw new Error('模块 ID 不能重复');
