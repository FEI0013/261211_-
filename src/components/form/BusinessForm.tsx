import { forwardRef, lazy, Suspense, useCallback, useEffect, useId, useImperativeHandle, useRef, useState } from 'react';
import { Button, Notice } from '../primitives';
import { useDraftStatus } from '../primitives/DraftBoundary';
import { Autocomplete, Cascader, Transfer } from './ChoiceControls';
import { FileUpload } from './FileUpload';
import { IconPicker } from '../icons/IconPicker';
import { changeFormValue, fieldDisabled, fieldOptions, fieldVisible, initialFormValues, validateForm } from './model';
import type { BusinessFormHandle, FormField, FormValue, FormValues } from './types';
const RichTextEditor = lazy(() => import('./RichTextEditor'));

export interface BusinessFormProps {
  fields: readonly FormField[]; initialValues?: FormValues; values?: FormValues; onChange?: (values: FormValues) => void;
  onSubmit: (values: FormValues) => void | Promise<void>; submitLabel?: string; label?: string; layout?: 'vertical' | 'horizontal' | 'inline';
  disabled?: boolean; showActions?: boolean; showReset?: boolean; onBusyChange?: (busy: boolean) => void;
}
export const BusinessForm = forwardRef<BusinessFormHandle, BusinessFormProps>(function BusinessForm({ fields, initialValues = {}, values: controlled, onChange, onSubmit, submitLabel = '保存', label = '业务表单', layout = 'vertical', disabled = false, showActions = true, showReset = true, onBusyChange }, ref) {
  const [local, setLocal] = useState(() => initialFormValues(fields, initialValues)), [errors, setErrors] = useState<Record<string, string>>({}), [serverError, setServerError] = useState(''), [busy, setBusy] = useState(false);
  const values = controlled ? { ...initialFormValues(fields, initialValues), ...controlled } : local, current = useRef(values), host = useRef<HTMLFormElement>(null), controller = useRef<AbortController>(), mounted = useRef(true), busyRef = useRef(false), busyCallback = useRef(onBusyChange), prefix = useId();
  busyCallback.current = onBusyChange;
  current.current = values;
  const [baseline, setBaseline] = useState(values);
  useDraftStatus(fields.some(field => { const before = baseline[field.name], after = values[field.name]; return Array.isArray(before) && Array.isArray(after) ? before.length !== after.length || before.some((value, index) => value !== after[index]) : !Object.is(before, after); }));
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; busyRef.current = false; controller.current?.abort(); busyCallback.current?.(false); }; }, []);
  const update = (name: string, value: FormValue) => {
    if (busyRef.current || disabled) return;
    const next = changeFormValue(fields, current.current, name, value); current.current = next; if (!controlled) setLocal(next); onChange?.(next);
    setErrors(previous => Object.fromEntries(Object.entries(previous).filter(([field]) => field !== name && !(fields.find(item => item.name === field)?.dependsOn?.includes(name))))); setServerError('');
  };
  const setLoading = useCallback((loading: boolean) => { busyRef.current = loading; if (mounted.current) { setBusy(loading); busyCallback.current?.(loading); } }, []);
  const check = async () => {
    controller.current?.abort(); const abort = new AbortController(); controller.current = abort;
    const snapshot = { ...current.current }, next = validateForm(fields, snapshot);
    await Promise.all(fields.filter(field => field.validateAsync && !field.readonly && fieldVisible(field, snapshot) && !fieldDisabled(field, snapshot) && !next[field.name]).map(async field => {
      try { const error = await field.validateAsync!(snapshot[field.name] ?? '', snapshot, abort.signal); if (error) next[field.name] = error; }
      catch (error) { if (!abort.signal.aborted) next[field.name] = (error as Error).message || '校验服务暂时不可用'; }
    }));
    if (abort.signal.aborted || !mounted.current) return false;
    setErrors(next);
    if (Object.keys(next).length) requestAnimationFrame(() => host.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
    return !Object.keys(next).length;
  };
  const submit = async () => {
    if (busyRef.current || disabled) return false;
    setLoading(true); setServerError('');
    try {
      if (!await check()) return false;
      const payload = Object.fromEntries(fields.filter(field => fieldVisible(field, current.current) && !fieldDisabled(field, current.current)).map(field => [field.name, current.current[field.name] ?? '']));
      await onSubmit(payload); if (mounted.current) setBaseline({ ...current.current }); return true;
    } catch (error) { if (mounted.current) setServerError((error as Error).message || '保存失败，请稍后重试'); return false; }
    finally { setLoading(false); }
  };
  const reset = () => { if (busyRef.current) return; const next = initialFormValues(fields, initialValues); current.current = next; if (!controlled) setLocal(next); onChange?.(next); setBaseline(next); setErrors({}); setServerError(''); };
  useImperativeHandle(ref, () => ({ submit, reset, getValues: () => ({ ...current.current }), validate: async () => { if (busyRef.current) return false; setLoading(true); try { return await check(); } finally { setLoading(false); } } }));
  return <form ref={host} aria-label={label} className={'ui-form ui-form-' + layout} noValidate onSubmit={event => { event.preventDefault(); void submit(); }}>
    {serverError && <Notice tone="error">{serverError}</Notice>}
    <div className="ui-form-fields">{fields.filter(field => fieldVisible(field, values)).map(field => {
      const id = prefix + '-' + field.name, error = errors[field.name], locked = disabled || busy || fieldDisabled(field, values) || !!field.readonly, kind = field.kind ?? 'text', value = values[field.name] ?? '', options = fieldOptions(field, values);
      const stringValue = String(value), list = Array.isArray(value) ? value as string[] : [];
      const common = { id, 'aria-label': field.label, 'aria-invalid': !!error, 'aria-describedby': error || field.help ? id + '-help' : undefined, disabled: locked, readOnly: field.readonly };
      let control;
      if (field.render) control = field.render({ value, onChange: next => update(field.name, next), disabled: locked });
      else if (kind === 'textarea') control = <textarea {...common} rows={4} placeholder={field.placeholder} value={stringValue} onChange={event => update(field.name, event.target.value)} />;
      else if (kind === 'select' || kind === 'multiselect') control = <select {...common} multiple={kind === 'multiselect'} value={kind === 'multiselect' ? list : stringValue} onChange={event => update(field.name, kind === 'multiselect' ? Array.from(event.target.selectedOptions, option => option.value) : event.target.value)}>{kind === 'select' && <option value="">{field.placeholder ?? '请选择'}</option>}{options.map(option => <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}</select>;
      else if (kind === 'radio') control = <div className="ui-choice-group" role="radiogroup" aria-label={field.label}>{options.map(option => <label key={option.value}><input type="radio" name={id} disabled={locked || option.disabled} value={option.value} checked={value === option.value} onChange={() => update(field.name, option.value)} />{option.label}</label>)}</div>;
      else if (kind === 'checkbox' || kind === 'switch') control = <label className={'ui-toggle ' + (kind === 'switch' ? 'ui-switch' : '')}><input {...common} role={kind === 'switch' ? 'switch' : undefined} type="checkbox" checked={!!value} onChange={event => update(field.name, event.target.checked)} /><span>{field.placeholder ?? '启用'}</span></label>;
      else if (kind === 'autocomplete') control = <Autocomplete id={id} label={field.label} value={stringValue} onChange={value => update(field.name, value)} options={options} search={field.search} disabled={locked} />;
      else if (kind === 'cascader') control = <Cascader label={field.label} value={list} onChange={value => update(field.name, value)} options={options} disabled={locked} />;
      else if (kind === 'transfer') control = <Transfer label={field.label} value={list} onChange={value => update(field.name, value)} options={options} disabled={locked} />;
      else if (kind === 'file') control = <FileUpload label={field.label} value={Array.isArray(value) ? value as File[] : []} onChange={files => update(field.name, files)} accept={field.accept} maxFiles={field.maxFiles} maxSizeMB={field.maxSizeMB} disabled={locked} />;
      else if (kind === 'icon') control = <IconPicker id={id} label={field.label} value={stringValue} onChange={value=>update(field.name,value)} packs={field.iconPacks} disabled={locked} readOnly={field.readonly} invalid={!!error} describedBy={error||field.help?id+'-help':undefined}/>;
      else if (kind === 'richtext') control = <Suspense fallback={<span className="ui-muted">正在加载编辑器…</span>}><RichTextEditor value={stringValue} onChange={value => update(field.name, value)} label={field.label} disabled={locked || field.readonly} /></Suspense>;
      else control = <><input {...common} type={kind} min={field.min} max={field.max} step={field.step} placeholder={field.placeholder} value={stringValue} onChange={event => update(field.name, kind === 'number' || kind === 'range' ? event.target.value === '' ? '' : Number(event.target.value) : event.target.value)} />{kind === 'range' && <output htmlFor={id}>{stringValue}</output>}</>;
      return <div key={field.name} className={`ui-field ui-span-${field.span ?? (['file', 'richtext', 'transfer'].includes(kind) ? 12 : 6)}`} data-field={field.name}><label htmlFor={id}>{field.label}{field.required && <em aria-hidden="true">*</em>}</label>{control}{(error || field.help) && <small id={id + '-help'} className={error ? 'ui-field-error' : 'ui-field-help'}>{error ?? field.help}</small>}</div>;
    })}</div>
    {showActions && <div className="ui-form-actions">{showReset && <Button onClick={reset} disabled={busy || disabled}>重置</Button>}<Button variant="primary" type="submit" disabled={disabled} loading={busy}>{submitLabel}</Button></div>}
  </form>;
});

