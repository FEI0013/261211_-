import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { LoaderCircle } from 'lucide-react';
import { Button, Notice } from '../primitives';
import { Modal, type ModalProps } from './Modal';

export type NoticeTone = 'info' | 'success' | 'warning' | 'error';
interface OpenOptions<T = unknown> { title: string; render: (controls: { resolve: (value: T) => void; cancel: () => void }) => ReactNode; size?: ModalProps['size']; closeOnEscape?: boolean }
interface DialogRequest { id: number; options: OpenOptions<unknown>; finish: (value: unknown) => void }
export interface ModalService {
  open: <T>(options: OpenOptions<T>) => Promise<T | undefined>;
  alert: (message: string, options?: { title?: string; tone?: NoticeTone }) => Promise<void>;
  confirm: (message: string, options?: { title?: string; confirmLabel?: string; danger?: boolean }) => Promise<boolean>;
  prompt: (options: { title: string; label?: string; initialValue?: string; multiline?: boolean; secret?: boolean; validate?: (value: string) => string | undefined }) => Promise<string | undefined>;
  notify: (message: string, tone?: NoticeTone, duration?: number) => void;
  loading: (message?: string) => () => void;
}
const Context = createContext<ModalService | null>(null);
function PromptContent({ options, resolve, cancel }: { options: Parameters<ModalService['prompt']>[0]; resolve: (value: string) => void; cancel: () => void }) {
  const [value, setValue] = useState(options.initialValue ?? ''), error = options.validate?.(value);
  return <form className="ui-form" onSubmit={event => { event.preventDefault(); if (!error) resolve(value); }}><label className="ui-field"><span>{options.label ?? '请输入内容'}</span>{options.multiline ? <textarea autoFocus value={value} onChange={event => setValue(event.target.value)} /> : <input autoFocus type={options.secret ? 'password' : 'text'} value={value} onChange={event => setValue(event.target.value)} />}{error && <small className="ui-field-error">{error}</small>}</label><div className="ui-form-actions"><Button onClick={cancel}>取消</Button><Button variant="primary" type="submit" disabled={!!error}>确认</Button></div></form>;
}
export function ModalProvider({ children }: { children: ReactNode }) {
  const [dialogs, setDialogs] = useState<DialogRequest[]>([]), [notices, setNotices] = useState<{ id: number; message: string; tone: NoticeTone }[]>([]);
  const id = useRef(0), pending = useRef(new Map<number, (value: unknown) => void>()), timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const finish = useCallback((key: number, value?: unknown) => { pending.current.get(key)?.(value); pending.current.delete(key); setDialogs(items => items.filter(item => item.id !== key)); }, []);
  const open = useCallback(<T,>(options: OpenOptions<T>) => new Promise<T | undefined>(resolve => { const key = ++id.current; pending.current.set(key, resolve as (value: unknown) => void); setDialogs(items => [...items, { id: key, options: options as OpenOptions<unknown>, finish: value => finish(key, value) }]); }), [finish]);
  useEffect(() => () => { for (const resolve of pending.current.values()) resolve(undefined); pending.current.clear(); for (const timer of timers.current) clearTimeout(timer); }, []);
  const notify = useCallback((message: string, tone: NoticeTone = 'info', duration = 3500) => {
    const key = ++id.current; setNotices(items => [...items.slice(-5), { id: key, message, tone }]);
    if (duration > 0) { const timer = setTimeout(() => { setNotices(items => items.filter(item => item.id !== key)); timers.current.delete(timer); }, duration); timers.current.add(timer); }
  }, []);
  const service: ModalService = {
    open,
    alert: async (message, options) => { await open({ title: options?.title ?? '提示', render: ({ resolve }) => <><Notice tone={options?.tone}>{message}</Notice><div className="ui-form-actions"><Button variant="primary" onClick={() => resolve(true)}>知道了</Button></div></> }); },
    confirm: async (message, options) => !!await open<boolean>({ title: options?.title ?? '确认操作', render: ({ resolve, cancel }) => <><p className="ui-dialog-message">{message}</p><div className="ui-form-actions"><Button onClick={cancel}>取消</Button><Button variant={options?.danger ? 'danger' : 'primary'} onClick={() => resolve(true)}>{options?.confirmLabel ?? '确认'}</Button></div></> }),
    prompt: options => open<string>({ title: options.title, render: controls => <PromptContent options={options} {...controls} /> }),
    notify,
    loading: (message = '正在加载…') => { const key = ++id.current; setDialogs(items => [...items, { id: key, options: { title: '处理中', closeOnEscape: false, render: () => <div className="ui-loading"><LoaderCircle className="spin" size={20} /><span>{message}</span><Button size="sm" onClick={() => finish(key)}>关闭</Button></div> }, finish: () => finish(key) }]); return () => finish(key); },
  };
  return <Context.Provider value={service}>{children}{dialogs.map(request => <Modal key={request.id} open title={request.options.title} size={request.options.size} closeOnEscape={request.options.closeOnEscape} onClose={() => request.finish(undefined)}>{request.options.render({ resolve: request.finish, cancel: () => request.finish(undefined) })}</Modal>)}{createPortal(<div className="ui-toast-stack" aria-live="polite">{notices.map(notice => <Notice key={notice.id} tone={notice.tone} onClose={() => setNotices(items => items.filter(item => item.id !== notice.id))}>{notice.message}</Notice>)}</div>, document.body)}</Context.Provider>;
}
export function useModal(): ModalService { const context = useContext(Context); if (!context) throw new Error('useModal 必须在 ModalProvider 内使用。'); return context; }
