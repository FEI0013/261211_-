import { MAX_MENU_DEPTH, validateMenu, type MenuItem } from './model';

export const MENU_ROOTS = { components: 'component-root', business: 'business-root' } as const;
export interface MenuRegistration { item: MenuItem; parentId?: string; order?: number }
export interface MenuLocation { id: string; label: string; parentId: string; depth: number; section: 'components' | 'business'; trail: string[] }
export interface ComposedMenus { components: MenuItem[]; business: MenuItem[]; locations: MenuLocation[] }

/** Register first, then resolve parents so declaration/file order cannot affect placement. */
export function composeMenus(base: { components: readonly MenuItem[]; business: readonly MenuItem[] }, additions: readonly MenuRegistration[]): ComposedMenus {
  type Entry = { item: MenuItem; parentId: string; order: number; sequence: number; location?: MenuLocation };
  const entries = new Map<string, Entry>(), roots = new Map<string, 'components' | 'business'>(Object.entries(MENU_ROOTS).map(([section, id]) => [id, section as 'components' | 'business']));
  const register = (item: MenuItem, parentId: string, order = 0) => {
    if (roots.has(item.id) || entries.has(item.id)) throw new Error('菜单 ID 重复或使用了保留根 ID：' + item.id);
    if (!Number.isFinite(order)) throw new Error('菜单排序值必须是有限数字：' + item.id);
    entries.set(item.id, { item, parentId, order, sequence: entries.size });
    for (const child of item.children ?? []) register(child, item.id);
  };
  for (const [section, nodes] of Object.entries(base)) for (const node of nodes) register(node, MENU_ROOTS[section as keyof typeof MENU_ROOTS]);
  for (const addition of additions) register(addition.item, addition.parentId ?? MENU_ROOTS.business, addition.order);
  const visiting = new Set<string>();
  const resolve = (entry: Entry): MenuLocation => {
    if (entry.location) return entry.location;
    const { item, parentId } = entry;
    if (visiting.has(item.id)) throw new Error('菜单挂载形成循环：' + [...visiting, item.id].join(' → '));
    visiting.add(item.id);
    const rootSection = roots.get(parentId), parent = entries.get(parentId);
    if (!rootSection && !parent) throw new Error(`找不到父菜单 ID「${parentId}」（菜单 ${item.id}）`);
    const parentLocation = parent ? resolve(parent) : undefined;
    const depth = (parentLocation?.depth ?? 0) + 1;
    if (depth > MAX_MENU_DEPTH) throw new Error(`菜单「${item.label}」挂载后为第 ${depth} 层，最多支持四层（父菜单 ${parentId}）`);
    entry.location = { id: item.id, label: item.label, parentId, depth, section: rootSection ?? parentLocation!.section, trail: [...(parentLocation?.trail ?? []), item.label] };
    visiting.delete(item.id);
    return entry.location;
  };
  for (const entry of entries.values()) resolve(entry);
  const siblings = new Map<string, Entry[]>();
  for (const entry of entries.values()) { const list = siblings.get(entry.parentId) ?? []; list.push(entry); siblings.set(entry.parentId, list); }
  const build = (parentId: string): MenuItem[] => (siblings.get(parentId) ?? []).sort((a, b) => a.order - b.order || a.sequence - b.sequence).map(({ item }) => {
    const children = build(item.id);
    return { ...item, ...(children.length || item.children !== undefined ? { children } : {}) };
  });
  const result = { components: build(MENU_ROOTS.components), business: build(MENU_ROOTS.business), locations: [...entries.values()].map(entry => entry.location!) };
  // Include hidden and currently empty directories in structural validation.
  validateMenu([...result.components, ...result.business]);
  return result;
}
