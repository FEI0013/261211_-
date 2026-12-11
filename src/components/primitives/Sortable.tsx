import { useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';
import { Button } from './index';

export interface SortableItem { id: string; title: string; group: string; description?: string }
export function SortableBoard({ groups, items, onChange, renderItem }: { groups: { id: string; title: string }[]; items: SortableItem[]; onChange: (items: SortableItem[]) => void; renderItem?: (item: SortableItem) => ReactNode }) {
  const [dragging, setDragging] = useState<string | null>(null);
  const move = (id: string, group: string, before?: string) => {
    const item = items.find(item => item.id === id); if (!item) return;
    const next = items.filter(item => item.id !== id), index = before ? next.findIndex(item => item.id === before) : -1;
    next.splice(index >= 0 ? index : next.length, 0, { ...item, group }); onChange(next);
  };
  return <div className="ui-sortable-board">{groups.map(group => <section key={group.id} className="ui-sortable-column" aria-label={group.title} onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); if (dragging) move(dragging, group.id); setDragging(null); }}><h3>{group.title}<span>{items.filter(item => item.group === group.id).length}</span></h3>{items.filter(item => item.group === group.id).map((item, index, list) => <article key={item.id} draggable onDragStart={event => { setDragging(item.id); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', item.id); }} onDragEnd={() => setDragging(null)} onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); event.stopPropagation(); if (dragging && dragging !== item.id) move(dragging, group.id, item.id); setDragging(null); }}>
    <div><GripVertical size={14} /><strong>{item.title}</strong></div>{renderItem ? renderItem(item) : item.description && <p>{item.description}</p>}<div className="ui-sortable-actions"><Button size="sm" aria-label={'上移 ' + item.title} disabled={index === 0} onClick={() => move(item.id, group.id, list[index - 1].id)}><ArrowUp size={12} /></Button><Button size="sm" aria-label={'下移 ' + item.title} disabled={index === list.length - 1} onClick={() => { const after = list[index + 2]; move(item.id, group.id, after?.id); }}><ArrowDown size={12} /></Button><select aria-label={'移动 ' + item.title + ' 到'} value={item.group} onChange={event => move(item.id, event.target.value)}>{groups.map(group => <option key={group.id} value={group.id}>{group.title}</option>)}</select></div>
  </article>)}</section>)}</div>;
}
