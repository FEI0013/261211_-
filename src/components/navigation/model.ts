export interface MenuItem {
  id: string;
  label: string;
  path?: string;
  icon?: string;
  badge?: string | number;
  children?: readonly MenuItem[];
  columns?: 1 | 2;
  permission?: string;
  hidden?: boolean;
  disabled?: boolean;
}
export const MAX_MENU_DEPTH = 4;
export function validateMenu(items: readonly MenuItem[]): void {
  const ids = new Set<string>();
  const visit = (nodes: readonly MenuItem[], depth: number) => {
    if (depth > MAX_MENU_DEPTH) throw new Error('菜单最多支持四层');
    for (const node of nodes) {
      if (!node.id.trim() || ids.has(node.id)) throw new Error('菜单 ID 不能为空或重复：' + node.id);
      ids.add(node.id);
      if (!node.label.trim()) throw new Error('菜单名称不能为空：' + node.id);
      if (node.path !== undefined && (!node.path.startsWith('/') || node.path.startsWith('//') || /[\s\\?#]/.test(node.path))) throw new Error('菜单路径须为站内绝对路径：' + node.id);
      if (node.columns !== undefined && ![1, 2].includes(node.columns)) throw new Error('子菜单列数只支持 1 或 2');
      if (!node.path && !Array.isArray(node.children)) throw new Error('末级菜单必须定义 path：' + node.id);
      if (node.children?.length) visit(node.children, depth + 1);
    }
  };
  visit(items, 1);
}
export function filterMenu(items: readonly MenuItem[], permissions?: ReadonlySet<string>): MenuItem[] {
  return items.flatMap(node => {
    if (node.hidden || node.permission && !permissions?.has(node.permission)) return [];
    const children = node.children ? filterMenu(node.children, permissions) : undefined;
    if (node.children && !children?.length && !node.path) return [];
    return [{ ...node, ...(children ? { children } : {}) }];
  });
}
export function findMenuTrail(items: readonly MenuItem[], path: string): MenuItem[] {
  let best: MenuItem[] = [];
  const visit = (nodes: readonly MenuItem[], parents: MenuItem[]) => {
    for (const node of nodes) {
      const trail = [...parents, node];
      if (node.path === path && trail.length > best.length) best = trail;
      if (node.children?.length) visit(node.children, trail);
    }
  };
  visit(items, []);
  return best;
}
