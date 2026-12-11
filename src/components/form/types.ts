import type { ReactNode } from 'react';
import type { IconPack } from '../icons/model';

export type FormValue = string | number | boolean | string[] | File[];
export type FormValues = Record<string, FormValue>;
export interface FieldOption { value: string; label: string; disabled?: boolean; children?: FieldOption[] }
export type FieldKind = 'text' | 'password' | 'email' | 'url' | 'tel' | 'number' | 'textarea' | 'select' | 'multiselect' | 'radio' | 'checkbox' | 'switch' | 'date' | 'datetime-local' | 'time' | 'month' | 'week' | 'range' | 'color' | 'autocomplete' | 'cascader' | 'transfer' | 'file' | 'richtext' | 'icon';
export interface FormRule { required?: boolean; min?: number; max?: number; minLength?: number; maxLength?: number; pattern?: string; equalsField?: string; message?: string }
export interface FormField {
  name: string; label: string; kind?: FieldKind; placeholder?: string; help?: string; defaultValue?: FormValue; required?: boolean;
  options?: readonly FieldOption[] | ((values: FormValues) => readonly FieldOption[]); rules?: readonly FormRule[];
  disabled?: boolean | ((values: FormValues) => boolean); visible?: boolean | ((values: FormValues) => boolean); readonly?: boolean;
  span?: 4 | 6 | 12; min?: number; max?: number; step?: number; dependsOn?: string[]; accept?: string; maxFiles?: number; maxSizeMB?: number;
  search?: (query: string, signal: AbortSignal) => Promise<readonly FieldOption[]>;
  iconPacks?: readonly IconPack[];
  validate?: (value: FormValue, values: FormValues) => string | undefined;
  validateAsync?: (value: FormValue, values: FormValues, signal: AbortSignal) => Promise<string | undefined>;
  render?: (props: { value: FormValue; onChange: (value: FormValue) => void; disabled: boolean }) => ReactNode;
}
export interface BusinessFormHandle { submit: () => Promise<boolean>; reset: () => void; getValues: () => FormValues; validate: () => Promise<boolean> }
