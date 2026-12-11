import rows from './catalog.json';
export type IconPack = 'fa' | 'glyphicon';
export type IconName = `${IconPack}:${string}`;
export interface IconDefinition { id: IconName; pack: IconPack; name: string; codepoint: string; aliases: readonly string[]; categories: readonly string[]; keywords: string }
export const ICON_PACKS: readonly IconPack[] = Object.freeze(['fa','glyphicon']);
export const iconCatalog: readonly IconDefinition[] = Object.freeze(rows.map(row => {
  const [pack,name,codepoint,aliases,categories,keywords] = row as [IconPack,string,string,string[],string[],string];
  return Object.freeze({ id: (pack+':'+name) as IconName, pack, name, codepoint, aliases: Object.freeze(aliases), categories: Object.freeze(categories), keywords });
}));
const byName = new Map<string,IconDefinition>();
for (const icon of iconCatalog) for (const name of [icon.name,...icon.aliases]) byName.set(icon.pack+':'+name,icon);
export function getIcon(value: unknown): IconDefinition | undefined {
  if (typeof value !== 'string' || value.length > 180) return;
  const text = value.trim().toLowerCase(), match = text.match(/^(fa|glyphicon):([a-z0-9-]+)$/) ?? text.match(/^(fa|glyphicon)-([a-z0-9-]+)$/) ?? text.match(/^(fa|glyphicon)\s+\1-([a-z0-9-]+)$/);
  return match ? byName.get(match[1]+':'+match[2]) : undefined;
}
export function normalizeIconName(value: unknown) { return getIcon(value)?.id; }
export function iconCategories(packs: readonly IconPack[] = ICON_PACKS): string[] { return [...new Set(iconCatalog.filter(icon=>packs.includes(icon.pack)).flatMap(icon=>[...icon.categories]))].sort((a,b)=>a.localeCompare(b,'zh-CN')); }
export function filterIcons(query = '', packs: readonly IconPack[] = ICON_PACKS, category = '') {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return iconCatalog.filter(icon => packs.includes(icon.pack) && (!category || icon.categories.includes(category)) && terms.every(term => [icon.id,icon.name,icon.keywords,...icon.aliases,...icon.categories].join(' ').toLowerCase().includes(term)));
}
export function iconPage<T>(items: readonly T[], page: number, size: number) {
  const pageSize = [48,96,192].includes(size) ? size : 48, pages = Math.max(1,Math.ceil(items.length/pageSize)), current = Math.max(1,Math.min(pages,Number.isFinite(page)?Math.floor(page):1));
  return { items: items.slice((current-1)*pageSize,current*pageSize), page: current, pages, total: items.length, pageSize };
}
export function iconUsage(value: string, format: 'name' | 'react' | 'class' = 'react') {
  const icon = getIcon(value); if (!icon) throw new Error('图标名称无效');
  return format === 'name' ? icon.id : format === 'class' ? (icon.pack==='fa'?'fa fa-':'glyphicon glyphicon-')+icon.name : '<AppIcon name="'+icon.id+'" size={16} />';
}
