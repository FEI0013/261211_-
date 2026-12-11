export interface ModuleMenuConfig {
  parentId?: string;
  label?: string;
  order?: number;
  icon?: string;
  badge?: string | number;
  columns?: 1 | 2;
  permission?: string;
  hidden?: boolean;
  disabled?: boolean;
}
export interface ModuleMetadata { $schema?: string; id: string; title: string; menu?: ModuleMenuConfig }
const fields = ['parentId', 'label', 'order', 'icon', 'badge', 'columns', 'permission', 'hidden', 'disabled'];
export function parseMenuOptions(value: unknown, context: string, extraKeys: string[] = []): ModuleMenuConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(context + ' 必须是对象');
  const input = value as Record<string, unknown>;
  for (const key of Object.keys(input)) if (![...fields, ...extraKeys].includes(key)) throw new Error(`${context} 包含未知字段 ${key}`);
  for (const key of ['parentId', 'label', 'icon', 'permission']) if (input[key] !== undefined && (typeof input[key] !== 'string' || !String(input[key]).trim())) throw new Error(`${context}.${key} 必须是非空字符串`);
  if (input.order !== undefined && (typeof input.order !== 'number' || !Number.isFinite(input.order))) throw new Error(context + '.order 必须是有限数字');
  if (input.columns !== undefined && input.columns !== 1 && input.columns !== 2) throw new Error(context + '.columns 只支持 1 或 2');
  if (input.badge !== undefined && typeof input.badge !== 'string' && (typeof input.badge !== 'number' || !Number.isFinite(input.badge))) throw new Error(context + '.badge 必须是字符串或有限数字');
  for (const key of ['hidden', 'disabled']) if (input[key] !== undefined && typeof input[key] !== 'boolean') throw new Error(`${context}.${key} 必须是布尔值`);
  return Object.fromEntries(fields.filter(key => input[key] !== undefined).map(key => [key, input[key]])) as ModuleMenuConfig;
}
export function parseModuleMetadata(value: unknown, directory?: string): ModuleMetadata {
  const context = directory ? `src/modules/${directory}/module.json` : 'module.json';
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(context + ' 必须是对象');
  const input = value as Record<string, unknown>;
  for (const key of Object.keys(input)) if (!['$schema', 'id', 'title', 'menu'].includes(key)) throw new Error(`${context} 包含未知字段 ${key}`);
  if (typeof input.id !== 'string' || !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(input.id) || input.id.length > 48 || directory && directory !== input.id) throw new Error(context + ' 的 id 必须是小写模块名且与目录一致');
  if (typeof input.title !== 'string' || !input.title.trim()) throw new Error(context + ' 的 title 不能为空');
  if (input.$schema !== undefined && typeof input.$schema !== 'string') throw new Error(context + ' 的 $schema 必须是字符串');
  return { ...(input.$schema !== undefined ? { $schema: input.$schema as string } : {}), id: input.id, title: input.title, ...(input.menu !== undefined ? { menu: parseMenuOptions(input.menu, context + '.menu') } : {}) };
}
