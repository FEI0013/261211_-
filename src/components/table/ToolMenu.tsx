import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export function ToolMenu({ label, icon, badge, children, className = '', disabled = false }: {
  label: string; icon: ReactNode; badge?: number; children: ReactNode | ((close: () => void) => ReactNode); className?: string; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState({ left: 0, top: 0 });
  const button = useRef<HTMLButtonElement>(null), popup = useRef<HTMLDivElement>(null);
  const close = () => setOpen(false);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!button.current?.contains(event.target as Node) && !popup.current?.contains(event.target as Node)) setOpen(false); };
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', key);
    window.addEventListener('resize', close);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', key); window.removeEventListener('resize', close); };
  }, [open]);
  return <div className={`tool-menu ${className}`}><button ref={button} className="button" aria-label={label} title={label} aria-expanded={open} disabled={disabled} onClick={() => {
    const rect = button.current!.getBoundingClientRect();
    setAnchor({ left: Math.max(8, Math.min(rect.right - 290, innerWidth - 306)), top: rect.bottom + 7 }); setOpen(value => !value);
  }}>{icon}<span className="tool-label">{label}</span>{!!badge && <span className="tool-badge">{badge}</span>}</button>
    {open && createPortal(<div ref={popup} className={`tool-popup ${className}`} role="region" aria-label={`${label}菜单`} style={{ ...anchor, maxHeight: Math.max(160, innerHeight - anchor.top - 12) }}>{typeof children === 'function' ? children(close) : children}</div>, document.body)}
  </div>;
}
