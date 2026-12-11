import { loadNavigationProject } from './lib/navigation-project';
import { MAX_MENU_DEPTH } from '../src/components/navigation/model';
import { MENU_ROOTS } from '../src/components/navigation/compose';
try {
  const { modules, menus } = loadNavigationProject(process.cwd());
  if (process.argv.includes('--list')) console.log(JSON.stringify({ maxDepth: MAX_MENU_DEPTH, roots: MENU_ROOTS, targets: menus.locations.map(item => ({ ...item, canMount: item.depth < MAX_MENU_DEPTH })) }, null, 2));
  else {
    console.log(`菜单挂载检查通过：${modules.length} 个模块，最多 ${MAX_MENU_DEPTH} 层。`);
    for (const module of modules) { const item = menus.locations.find(item => item.id === 'module-' + module.id)!; console.log(`  ${module.id} → ${item.parentId} · 第 ${item.depth} 层 · ${item.trail.join(' / ')}`); }
  }
} catch (error) { console.error('菜单配置错误：' + (error as Error).message); process.exitCode = 1; }
