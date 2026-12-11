import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { AppIcon } from '../icons/AppIcon';
import { getIcon } from '../icons/model';
import { filterMenu, findMenuTrail, validateMenu, type MenuItem } from './model';
export interface NavigationMenuProps {
  items: readonly MenuItem[];
  activePath: string;
  onNavigate?: (path: string) => void | Promise<unknown>;
  label?: string;
  permissions?: ReadonlySet<string>;
  renderIcon?: (name: string) => ReactNode;
  expandedIds?: ReadonlySet<string>;
  onExpandedChange?: (ids: Set<string>) => void;
  className?: string;
  compact?: boolean;
  onRequestExpand?: () => void;
}
export function NavigationMenu({ items, activePath, onNavigate, label = '导航菜单', permissions, renderIcon, expandedIds, onExpandedChange, className = '', compact = false, onRequestExpand }: NavigationMenuProps) {
  const prefix = useId();
  const visible = useMemo(() => { validateMenu(items); return filterMenu(items, permissions); }, [items, permissions]);
  const trail = useMemo(() => findMenuTrail(visible, activePath), [visible, activePath]);
  const [localExpanded, setLocalExpanded] = useState(() => new Set(trail.filter(item => item.children?.length).map(item => item.id)));
  const expanded = expandedIds ?? localExpanded;
  const change = (next: Set<string>) => { if (!expandedIds) setLocalExpanded(next); onExpandedChange?.(next); };
  // Route changes reveal the active branch; manually collapsed branches stay closed until the route changes.
  useEffect(() => {
    const required = trail.filter(item => item.children?.length).map(item => item.id);
    if (required.every(id => expanded.has(id))) return;
    change(new Set([...expanded, ...required]));
  }, [visible, activePath]);
  const activeIds = new Set(trail.map(item => item.id));
  const render = (nodes: readonly MenuItem[], depth: number, columns: 1 | 2 = 1, ancestorDisabled = false): ReactNode => <ul className="ui-nav-list" data-columns={columns} data-depth={depth}>{nodes.map(item => {
    const disabled = ancestorDisabled || !!item.disabled, branch = !!item.children?.length, open = expanded.has(item.id), panelId = prefix + '-' + item.id;
    const toggle = (value = !open) => { const next = new Set(expanded); if (value) next.add(item.id); else next.delete(item.id); change(next); };
    const renderedIcon = item.icon ? renderIcon?.(item.icon) ?? (getIcon(item.icon)?<AppIcon name={item.icon}/>:null) : null;
    const content = <>{renderedIcon ? <span className="ui-nav-icon">{renderedIcon}</span> : compact && depth === 1 ? <span className="ui-nav-icon ui-nav-initial" aria-hidden="true">{item.label.slice(0, 1)}</span> : null}<span className="ui-nav-label">{item.label}</span>{item.badge !== undefined && <span className="ui-nav-badge">{item.badge}</span>}</>;
    return <li key={item.id} className={'ui-nav-item' + (branch ? ' ui-nav-branch' : '') + (activeIds.has(item.id) ? ' is-active' : '') + (disabled ? ' is-disabled' : '')}>
      <div className="ui-nav-row">{item.path ? <a href={'#' + item.path} className="ui-nav-link" title={item.label} aria-current={!branch && item.path === activePath ? 'page' : undefined} aria-disabled={disabled || undefined} tabIndex={disabled ? -1 : undefined} onClick={event => {
        if (disabled) { event.preventDefault(); return; }
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
        if (branch && !open) toggle(true);
        if (onNavigate) { event.preventDefault(); void onNavigate(item.path!); }
      }}>{content}</a> : <button type="button" className="ui-nav-link" title={item.label} disabled={disabled} aria-expanded={compact ? false : open} aria-controls={compact ? undefined : panelId} onClick={() => { if (compact && onRequestExpand) { toggle(true); onRequestExpand(); } else toggle(); }}>{content}</button>}
      {branch && !compact && <button type="button" className="ui-nav-toggle" disabled={disabled} aria-label={(open ? '收起' : '展开') + item.label + '菜单'} aria-expanded={open} aria-controls={panelId} onClick={() => toggle()} onKeyDown={event => { if (event.key === 'ArrowRight') { event.preventDefault(); toggle(true); } else if (event.key === 'ArrowLeft') { event.preventDefault(); toggle(false); } }}>{open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}</button>}</div>
      {branch && !compact && <div id={panelId} hidden={!open} className="ui-nav-children">{render(item.children!, depth + 1, item.columns, disabled)}</div>}
    </li>;
  })}</ul>;
  return <nav aria-label={label} className={'ui-navigation ' + (compact ? 'ui-navigation-compact ' : '') + className}>{render(visible, 1)}</nav>;
}
