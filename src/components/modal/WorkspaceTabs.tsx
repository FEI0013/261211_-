import { useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
export interface WorkspaceTab { id: string; title: string; content: ReactNode; closable?: boolean }
export function useWorkspaceTabs(initialTabs: WorkspaceTab[]) {
  const [tabs, setTabs] = useState(initialTabs), [activeId, setActiveId] = useState(initialTabs[0]?.id ?? '');
  const openTab = (tab: WorkspaceTab) => { setTabs(previous => previous.some(item => item.id === tab.id) ? previous.map(item => item.id === tab.id ? tab : item) : [...previous, tab]); setActiveId(tab.id); };
  const closeTab = (id: string) => { const next = tabs.filter(item => item.id !== id || item.closable === false); setTabs(next); if (!next.some(item => item.id === activeId)) setActiveId(next.at(-1)?.id ?? ''); };
  return { tabs, activeId, setActiveId, openTab, closeTab };
}
export function WorkspaceTabs({ tabs, activeId, onSelect, onClose }: { tabs: WorkspaceTab[]; activeId: string; onSelect: (id: string) => void; onClose: (id: string) => void }) {
  return <div className="ui-workspace-tabs"><div className="ui-tab-list" role="tablist" aria-label="工作页签">{tabs.map(tab => <div className="ui-workspace-tab" key={tab.id}><button role="tab" type="button" aria-selected={activeId === tab.id} onClick={() => onSelect(tab.id)}>{tab.title}</button>{tab.closable !== false && <button type="button" className="icon-button" aria-label={'关闭页签 ' + tab.title} onClick={() => onClose(tab.id)}><X size={12} /></button>}</div>)}</div>{tabs.map(tab => <div key={tab.id} role="tabpanel" hidden={activeId !== tab.id} className="ui-tab-panel">{tab.content}</div>)}</div>;
}
