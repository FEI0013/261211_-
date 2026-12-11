import type { FormField, FormRule, FormValue, FormValues } from './types';
import { getIcon } from '../icons/model';
const noOptions: readonly import('./types').FieldOption[] = [];
export const fieldVisible = (field: FormField, values: FormValues) => typeof field.visible === 'function' ? field.visible(values) : field.visible !== false;
export const fieldDisabled = (field: FormField, values: FormValues) => typeof field.disabled === 'function' ? field.disabled(values) : !!field.disabled;
export const fieldOptions = (field: FormField, values: FormValues) => typeof field.options === 'function' ? field.options(values) : field.options ?? noOptions;
export function initialFormValues(fields: readonly FormField[], initial: FormValues = {}): FormValues {
  return Object.fromEntries(fields.map(field => [field.name, initial[field.name] ?? field.defaultValue ?? (['multiselect', 'cascader', 'transfer', 'file'].includes(field.kind ?? '') ? [] : ['checkbox', 'switch'].includes(field.kind ?? '') ? false : '')]));
}
const empty = (value: FormValue) => Array.isArray(value) ? !value.length : value === false || value === '' || typeof value === 'string' && !value.trim();
function checkRule(rule: FormRule, value: FormValue, values: FormValues) {
  if (rule.required && empty(value)) return '此项不能为空';
  if (empty(value)) return;
  const length = typeof value === 'string' || Array.isArray(value) ? value.length : 0;
  if (rule.minLength !== undefined && length < rule.minLength) return `至少 ${rule.minLength} 个字符或选项`;
  if (rule.maxLength !== undefined && length > rule.maxLength) return `最多 ${rule.maxLength} 个字符或选项`;
  if (rule.min !== undefined && (!Number.isFinite(Number(value)) || Number(value) < rule.min)) return `不能小于 ${rule.min}`;
  if (rule.max !== undefined && (!Number.isFinite(Number(value)) || Number(value) > rule.max)) return `不能大于 ${rule.max}`;
  if (rule.pattern) { try { if (!new RegExp(rule.pattern).test(String(value))) return '格式不正确'; } catch { return '校验规则配置不正确'; } }
  if (rule.equalsField && value !== values[rule.equalsField]) return '两次输入不一致';
}
export function validateForm(fields: readonly FormField[], values: FormValues): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    if (!fieldVisible(field, values) || fieldDisabled(field, values) || field.readonly) continue;
    const value = values[field.name] ?? '';
    const rules = [{ required: field.required, min: field.min, max: field.max }, ...(field.rules ?? [])];
    for (const rule of rules) { const error = checkRule(rule, value, values); if (error) { errors[field.name] = rule.message ?? error; break; } }
    if (!errors[field.name] && !empty(value)) {
      if (field.kind === 'richtext' && field.required && !/<(img|table)\b/i.test(String(value)) && !String(value).replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim()) errors[field.name] = '此项不能为空';
      if (field.kind === 'number' && !Number.isFinite(Number(value))) errors[field.name] = '请输入有效数字';
      if (field.kind === 'icon') { const icon = getIcon(value); if (!icon || field.iconPacks && !field.iconPacks.includes(icon.pack)) errors[field.name] = '请选择有效图标'; }
      if (field.kind === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value))) errors[field.name] = '请输入有效邮箱';
      if (field.kind === 'url') { try { const url = new URL(String(value)); if (!['http:', 'https:'].includes(url.protocol)) throw new Error(); } catch { errors[field.name] = '请输入有效网址'; } }
      if (field.kind === 'select' || field.kind === 'radio') { if (!fieldOptions(field, values).some(option => option.value === value && !option.disabled)) errors[field.name] = '请选择有效选项'; }
      if (field.kind === 'multiselect' || field.kind === 'transfer') { if (!Array.isArray(value) || value.some(key => !fieldOptions(field, values).some(option => option.value === key && !option.disabled))) errors[field.name] = '包含无效选项'; }
      if (field.kind === 'cascader') { let options = fieldOptions(field, values); if (!Array.isArray(value)) errors[field.name] = '请选择有效选项'; else for (const key of value) { const option = options.find(option => option.value === key && !option.disabled); if (!option) { errors[field.name] = '请选择有效的联动路径'; break; } options = option.children ?? []; } }
    }
    const custom = field.validate?.(value, values); if (custom) errors[field.name] = custom;
  }
  return errors;
}
export function changeFormValue(fields: readonly FormField[], values: FormValues, name: string, value: FormValue): FormValues {
  const next = { ...values, [name]: value }, reset = new Set([name]);
  // Follow dependencies transitively, without looping when a schema contains a cycle.
  for (let pass = 0; pass < fields.length; pass++) for (const field of fields) if (field.name !== name && !reset.has(field.name) && field.dependsOn?.some(key => reset.has(key))) { next[field.name] = initialFormValues([field])[field.name]; reset.add(field.name); }
  return next;
}
