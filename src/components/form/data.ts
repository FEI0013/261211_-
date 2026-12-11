import type { FormValues } from './types';
export function formData(values: FormValues): FormData {
  const result = new FormData();
  for (const [key, value] of Object.entries(values)) {
    if (Array.isArray(value)) for (const item of value) { if (typeof item === 'string') result.append(key, item); else result.append(key, item, item.name); }
    else result.append(key, String(value));
  }
  return result;
}
