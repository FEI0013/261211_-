import fs from 'node:fs';
import path from 'node:path';
import { buildApplicationMenus } from '../../src/catalog/navigation';
import { parseModuleMetadata, type ModuleMetadata } from '../../src/modules/metadata';
export function loadNavigationProject(root: string, candidate?: ModuleMetadata) {
  const moduleRoot = path.join(root, 'src/modules');
  const modules = fs.readdirSync(moduleRoot, { withFileTypes: true }).filter(item => item.isDirectory()).map(item => parseModuleMetadata(JSON.parse(fs.readFileSync(path.join(moduleRoot, item.name, 'module.json'), 'utf8')), item.name));
  // Preserve existing default ordering while explicit menu.order is handled by composition.
  modules.sort((a, b) => a.id === 'procurement' ? -1 : b.id === 'procurement' ? 1 : a.title.localeCompare(b.title, 'zh-CN'));
  if (candidate) modules.push(candidate);
  const groups = JSON.parse(fs.readFileSync(path.join(root, 'src/catalog/menu-groups.json'), 'utf8'));
  const menus = buildApplicationMenus(modules, groups);
  return { modules, groups, menus };
}
