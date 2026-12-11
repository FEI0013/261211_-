import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { GridCellKind, type CustomCell, type CustomRenderer, type Rectangle } from '@glideapps/glide-data-grid';
import { X } from 'lucide-react';

type ActionCell = CustomCell<{ kind: 'record-actions' }>;
export const rowActionRenderer: CustomRenderer<ActionCell> = {
  kind: GridCellKind.Custom,
  isMatch: (cell): cell is ActionCell => !!cell.data && 'kind' in cell.data && cell.data.kind === 'record-actions',
  needsHover: true,
  draw: ({ ctx, rect, theme, hoverAmount, overrideCursor }) => {
    overrideCursor?.('pointer');
    ctx.fillStyle = hoverAmount ? theme.accentLight : theme.bgCell;
    ctx.fillRect(rect.x + 8, rect.y + 6, rect.width - 16, rect.height - 12);
    ctx.fillStyle = theme.accentColor;
    ctx.font = theme.baseFontStyle + ' ' + theme.fontFamily;
    ctx.textBaseline = 'middle';
    ctx.fillText('操作 ⋯', rect.x + 15, rect.y + rect.height / 2);
  },
};
export function RowActionsMenu({ id, anchor, children, onClose }: { id: string; anchor: Rectangle; children: ReactNode; onClose: (restoreFocus: boolean) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) close.current(false); };
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close.current(true); } };
    const reposition = () => close.current(false);
    const outsideWheel = (event: WheelEvent) => { if (!root.current?.contains(event.target as Node)) close.current(false); };
    const frame = requestAnimationFrame(() => root.current?.querySelector<HTMLElement>('button:not([data-menu-close]):not(:disabled),a[href]')?.focus({preventScroll:true}));
    document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', key, true);
    window.addEventListener('resize', reposition); document.addEventListener('wheel', outsideWheel, true);
    return () => { cancelAnimationFrame(frame); document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', key, true); window.removeEventListener('resize', reposition); document.removeEventListener('wheel', outsideWheel, true); };
  }, [id]);
  const width = Math.min(280, innerWidth - 24);
  return createPortal(<div ref={root} className="tool-popup record-row-menu" role="region" aria-label="行操作菜单" style={{ left: Math.max(12, Math.min(anchor.x + anchor.width - width, innerWidth - width - 12)), top: Math.max(12, Math.min(anchor.y + anchor.height + 5, innerHeight - 280)), width, maxHeight: 'min(260px, calc(100dvh - 24px))' }}>
    <div className="record-row-menu-heading"><strong>记录操作</strong><button className="icon-button" data-menu-close aria-label="关闭行操作菜单" onClick={() => onClose(true)}><X size={15} /></button></div>
    <div className="record-row-menu-actions" onClick={event => { if ((event.target as HTMLElement).closest('button:not(:disabled),a[href]')) onClose(false); }}>{children}</div>
  </div>, document.body);
}
