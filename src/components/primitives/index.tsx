import { forwardRef, useId, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { LoaderCircle, X } from 'lucide-react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'warning'; size?: 'sm' | 'md' | 'lg'; loading?: boolean; icon?: ReactNode;
}
export const Button=forwardRef<HTMLButtonElement,ButtonProps>(function Button({ variant = 'secondary', size = 'md', loading, icon, children, className = '', disabled, type = 'button', ...props }: ButtonProps, ref) {
  return <button {...props} ref={ref} type={type} className={`button ui-button ui-${variant} ui-${size} ${className}`} disabled={disabled || loading} aria-busy={loading || undefined}>{loading ? <LoaderCircle size={15} className="spin" /> : icon}{children}</button>;
});
export function Card({ title, description, actions, children, className = '' }: { title?: string; description?: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={'ui-card ' + className}>{(title || actions) && <div className="ui-card-heading"><div>{title && <h2>{title}</h2>}{description && <p title={description}>{description}</p>}</div>{actions && <div className="ui-actions">{actions}</div>}</div>}<div className="ui-card-body">{children}</div></section>;
}
export function Notice({ tone = 'info', children, onClose }: { tone?: 'info' | 'success' | 'warning' | 'error'; children: ReactNode; onClose?: () => void }) {
  return <div className={'ui-notice ui-notice-' + tone} role={tone === 'error' ? 'alert' : 'status'}><span>{children}</span>{onClose && <button className="icon-button" aria-label="关闭提示" onClick={onClose}><X size={14} /></button>}</div>;
}
export function Badge({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'success' | 'warning' | 'error' }) { return <span className={'ui-badge ui-badge-' + tone}>{children}</span>; }
export interface TabItem { id: string; label: string; disabled?: boolean; content: ReactNode }
export function Tabs({ items, value, onChange, label = '选项卡' }: { items: TabItem[]; value: string; onChange: (id: string) => void; label?: string }) {
  const id = useId(), current = items.find(item => item.id === value) ?? items[0];
  return <div className="ui-tabs"><div role="tablist" aria-label={label} className="ui-tab-list">{items.map(item => <button type="button" key={item.id} role="tab" id={id + item.id} aria-selected={item.id === current?.id} aria-controls={id + '-panel-' + item.id} disabled={item.disabled} tabIndex={item.id === current?.id ? 0 : -1} onClick={() => onChange(item.id)} onKeyDown={event => {
    const enabled = items.filter(tab => !tab.disabled), index = enabled.findIndex(tab => tab.id === item.id);
    const next = event.key === 'ArrowRight' ? enabled[(index + 1) % enabled.length] : event.key === 'ArrowLeft' ? enabled[(index + enabled.length - 1) % enabled.length] : event.key === 'Home' ? enabled[0] : event.key === 'End' ? enabled.at(-1) : undefined;
    if (next) { event.preventDefault(); onChange(next.id); document.getElementById(id + next.id)?.focus(); }
  }}>{item.label}</button>)}</div>{current && <div role="tabpanel" id={id + '-panel-' + current.id} aria-labelledby={id + current.id} className="ui-tab-panel">{current.content}</div>}</div>;
}
export function Accordion({ items }: { items: { id: string; title: string; content: ReactNode }[] }) {
  return <div className="ui-accordion">{items.map(item => <details key={item.id}><summary>{item.title}</summary><div>{item.content}</div></details>)}</div>;
}
export function Progress({ value, label = '进度', striped, animated, segments }: { value: number; label?: string; striped?: boolean; animated?: boolean; segments?: { value: number; label: string; tone?: string }[] }) {
  const values = segments ?? [{ value, label }], total = Math.max(0, Math.min(100, values.reduce((sum, item) => sum + item.value, 0)));
  return <div className="ui-progress-block"><div className="ui-inline-between"><span>{label}</span><strong>{Math.round(total)}%</strong></div><div className={`ui-progress ${striped ? 'striped' : ''} ${animated ? 'animated' : ''}`} role="progressbar" aria-label={label} aria-valuenow={total} aria-valuemin={0} aria-valuemax={100}>{values.map((item, index) => <span key={index} title={item.label} style={{ width: Math.max(0, Math.min(100, item.value)) + '%', backgroundColor: item.tone }} />)}</div></div>;
}
export function Timeline({ items }: { items: { id: string; title: string; time: string; content: ReactNode; tone?: string }[] }) {
  return <ol className="ui-timeline">{items.map(item => <li key={item.id}><i style={{ background: item.tone }} /><time>{item.time}</time><h3>{item.title}</h3><div>{item.content}</div></li>)}</ol>;
}
export function EmptyState({ title = '暂无数据', description, actions }: { title?: string; description?: string; actions?: ReactNode }) { return <div className="ui-empty"><h3>{title}</h3>{description && <p>{description}</p>}{actions}</div>; }
export function Tooltip({ label, children, placement = 'top' }: { label: string; children: ReactNode; placement?: 'top' | 'bottom' | 'left' | 'right' }) {
  const id = useId(); return <span className={'ui-tooltip-host ui-tooltip-' + placement} tabIndex={0} aria-describedby={id}>{children}<span role="tooltip" id={id}>{label}</span></span>;
}
export function Popover({ label, children }: { label: string; children: ReactNode }) { const [open, setOpen] = useState(false); return <span className="ui-popover-host"><Button aria-expanded={open} onClick={() => setOpen(value => !value)}>{label}</Button>{open && <span className="ui-popover" role="region" aria-label={label}>{children}<Button size="sm" variant="ghost" onClick={() => setOpen(false)}>关闭</Button></span>}</span>; }
