import type { MenuItem } from '../components';
import { categoryFeatures, type ComponentCategory } from './features';
import { componentDomains } from './registry';
import { composeMenus, MENU_ROOTS } from '../components/navigation/compose';
import { parseMenuOptions, type ModuleMetadata, type ModuleMenuConfig } from '../modules/metadata';
import menuGroups from './menu-groups.json';
export const fourLevelMenu: MenuItem = {
  id: 'four-level', label: '四层菜单', path: '/navigation', icon: 'menu', columns: 2,
  children: [
    { id: 'module-mounting-example', label: '模块挂载', path: '/navigation/mounting' },
    { id: 'business-management', label: '业务管理', columns: 2, children: [
      { id: 'purchase-management', label: '采购管理', columns: 2, children: [
        { id: 'purchase-orders', label: '采购订单', path: '/navigation/orders' },
        { id: 'purchase-suppliers', label: '供应商', path: '/navigation/suppliers' },
      ] },
    ] },
    { id: 'system-management', label: '系统管理', columns: 2, children: [
      { id: 'organization-management', label: '组织管理', columns: 2, children: [
        { id: 'organization-users', label: '用户管理', path: '/navigation/users' },
        { id: 'organization-roles', label: '角色管理', path: '/navigation/roles' },
      ] },
    ] },
  ],
};
export const componentMenus: readonly MenuItem[] = [...componentDomains.map(item => ({
  id: item.key, label: item.label, path: item.route, icon: item.key,
  columns: 2 as const,
  ...(item.status === 'ready' ? { children: categoryFeatures[item.key as ComponentCategory].map(feature => ({ id: item.key + '-' + feature.id, label: feature.title, path: '/' + item.key + '/' + feature.id })) } : {}),
})), { id: 'diagrams', label: 'X6 图编辑', icon: 'menu', columns: 2, children: [{ id: 'diagram-official', label: 'X6 官方示例', path: '/diagrams/official' }, { id: 'diagram-sop', label: 'SOP 编辑器', path: '/diagrams/sop' }, { id: 'diagram-er', label: 'ER 图编辑器', path: '/diagrams/er' }] }, fourLevelMenu];
export interface MenuGroupConfig extends ModuleMenuConfig { id: string; label: string }
export function parseMenuGroups(value: unknown): MenuGroupConfig[] {
  if (!Array.isArray(value)) throw new Error('menu-groups.json 必须是目录配置数组');
  return value.map((item, index) => {
    const context = `menu-groups.json[${index}]`, options = parseMenuOptions(item, context, ['id']);
    if (typeof item.id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(item.id)) throw new Error(context + '.id 必须是稳定的小写目录 ID');
    if (!options.label) throw new Error(context + '.label 不能为空');
    return { ...options, id: item.id, label: options.label };
  });
}
export function buildApplicationMenus(modules: readonly ModuleMetadata[], groupsInput: unknown = menuGroups) {
  const groups = parseMenuGroups(groupsInput);
  return composeMenus({ components: componentMenus, business: [] }, [
    ...groups.map(({ id, parentId, order, label, ...options }) => ({ item: { ...options, id, label, columns: options.columns ?? 2, children: [] } as MenuItem, parentId, order })),
    ...modules.map(module => {
      const { parentId = MENU_ROOTS.business, order, label = module.title, ...options } = module.menu ?? {};
      return { item: { id: 'module-' + module.id, label, path: '/modules/' + module.id, icon: module.id === 'procurement' ? 'tables' : 'record', columns: 2 as const, ...options }, parentId, order };
    }),
    { item: { id: 'theme-guide', label: '主题规范', path: '/theme', icon: 'fa:paint-brush' }, order: Number.MAX_SAFE_INTEGER-1 },
    { item: { id: 'component-management', label: '组件管理', path: '/management', icon: 'record' }, order: Number.MAX_SAFE_INTEGER-2 },
    { item: { id: 'docs', label: '调用规范', path: '/docs', icon: 'docs' }, order: Number.MAX_SAFE_INTEGER },
  ]);
}
