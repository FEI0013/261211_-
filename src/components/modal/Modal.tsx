import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from 'react';
import { X } from 'lucide-react';

export interface ModalProps { open: boolean; title: ReactNode; placement?: 'center' | 'right'; style?: CSSProperties; children: ReactNode; onClose: () => void; footer?: ReactNode; size?: 'sm' | 'md' | 'lg' | 'full'; busy?: boolean; closeOnEscape?: boolean; className?: string; onSaveShortcut?: () => void }
export function Modal({ open, title, children, onClose, footer, size = 'md', busy = false, closeOnEscape = true, className = '', onSaveShortcut, placement='center', style }: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null), opener = useRef<HTMLElement | null>(null), titleId = useId();
  const callback = useRef(onClose); callback.current = onClose;
  useEffect(() => {
    const element = dialog.current; if (!element) return;
    if (open && !element.open) { opener.current = document.activeElement as HTMLElement; element.showModal(); }
    else if (!open && element.open) element.close();
    return () => { if (element.open) element.close(); if (opener.current?.isConnected) opener.current.focus(); };
  }, [open]);
  useEffect(()=>{if(!open)return;const key=(event:KeyboardEvent)=>{const all=[...document.querySelectorAll('dialog[open]')];if(all.at(-1)!==dialog.current||event.key!=='Escape')return;event.preventDefault();event.stopPropagation();if(!busy&&closeOnEscape)callback.current();};window.addEventListener('keydown',key,true);return()=>window.removeEventListener('keydown',key,true);},[open,busy,closeOnEscape]);
  if (!open) return null;
  return <dialog ref={dialog} style={style} data-component-engine="Modal" aria-labelledby={titleId} className={`ui-modal ui-modal-${size} ui-modal-${placement} ${className}`} onCancel={event => { event.preventDefault(); event.stopPropagation(); if (!busy && closeOnEscape) callback.current(); }} onClose={event => { event.stopPropagation(); }} onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); event.stopPropagation(); if (!busy) onSaveShortcut?.(); } }}>
    <div className="ui-modal-heading"><h2 id={titleId}>{title}</h2><button className="icon-button" type="button" aria-label={typeof title==='string'?'关闭'+title:'关闭详情'} disabled={busy} onClick={onClose}><X size={18} /></button></div><div className="ui-modal-body" aria-busy={busy}>{children}</div>{footer && <div className="ui-modal-footer">{footer}</div>}
  </dialog>;
}
