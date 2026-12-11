import { useMemo, useState } from 'react';
import { Button, EmptyState, Notice } from '../primitives';
import { AppIcon } from './AppIcon';
import { filterIcons, getIcon, iconCategories, iconPage, ICON_PACKS, type IconDefinition, type IconPack } from './model';
import { useIconFonts } from './useIconFonts';
export interface IconBrowserProps { packs?: readonly IconPack[]; value?: string; onSelect?: (name: string, icon: IconDefinition) => void; size?: number; label?: string }
export function IconBrowser({ packs = ICON_PACKS, value, onSelect, size = 20, label = '图标目录' }: IconBrowserProps) {
  const [query,setQuery] = useState(''), [pack,setPack] = useState(''), [category,setCategory] = useState(''), [page,setPage] = useState(1), [pageSize,setPageSize] = useState(48), [local,setLocal] = useState('');
  const allowed = ICON_PACKS.filter(item=>packs.includes(item)), effective = pack && allowed.includes(pack as IconPack)?[pack as IconPack]:allowed;
  const items = useMemo(()=>filterIcons(query,effective,category),[query,effective.join(','),category]), view = iconPage(items,page,pageSize), selected = getIcon(value??local)?.id, fonts = useIconFonts(effective);
  const reset = ()=>{setQuery('');setCategory('');setPack('');setPage(1);};
  return <section className="ui-icon-browser" aria-label={label}><div className="ui-icon-toolbar">
    <label>搜索<input aria-label={label+'搜索'} placeholder="名称、别名或中文关键词" value={query} onChange={event=>{setQuery(event.target.value);setPage(1);}} /></label>
    {allowed.length>1&&<label>图标库<select aria-label={label+'图标库'} value={pack} onChange={event=>{setPack(event.target.value);setCategory('');setPage(1);}}><option value="">全部</option>{allowed.map(item=><option key={item} value={item}>{item==='fa'?'Font Awesome':'Glyphicons'}</option>)}</select></label>}
    <label>分类<select aria-label={label+'分类'} value={category} onChange={event=>{setCategory(event.target.value);setPage(1);}}><option value="">全部分类</option>{iconCategories(effective).map(item=><option key={item}>{item}</option>)}</select></label>
    <Button size="sm" onClick={reset}>重置筛选</Button><span className="ui-muted" data-testid="icon-total">{view.total} 个图标</span>
  </div>
  {fonts.error?<Notice tone="error">{fonts.error}<Button size="sm" onClick={fonts.retry}>重试字体</Button></Notice>:fonts.loading?<div className="ui-loading" role="status">正在加载图标…</div>:!view.total?<EmptyState title="没有匹配的图标" actions={<Button size="sm" onClick={reset}>清除筛选</Button>}/>:<div className="ui-icon-grid" role="list" aria-label={label+'列表'}>{view.items.map(icon=><div role="listitem" key={icon.id}><button type="button" className={'ui-icon-cell'+(selected===icon.id?' is-selected':'')} aria-label={icon.id} aria-pressed={selected===icon.id} title={icon.id+(icon.aliases.length?' · 别名：'+icon.aliases.join('、'):'')} onClick={()=>{setLocal(icon.id);onSelect?.(icon.id,icon);}}><AppIcon name={icon.id} size={size}/><span>{icon.name}</span></button></div>)}</div>}
  <div className="ui-icon-toolbar ui-icon-pagination"><span className="ui-muted">第 {view.page} / {view.pages} 页</span><label>每页<select aria-label={label+'每页条数'} value={view.pageSize} onChange={event=>{setPageSize(Number(event.target.value));setPage(1);}}>{[48,96,192].map(count=><option key={count} value={count}>{count} 个</option>)}</select></label><Button size="sm" disabled={view.page===1||fonts.loading} onClick={()=>setPage(view.page-1)}>上一页</Button><Button size="sm" disabled={view.page===view.pages||fonts.loading} onClick={()=>setPage(view.page+1)}>下一页</Button></div>
  </section>;
}
