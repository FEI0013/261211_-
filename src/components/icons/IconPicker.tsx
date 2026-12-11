import { useEffect, useState } from 'react';
import { Button } from '../primitives';
import { Modal } from '../modal/Modal';
import { AppIcon } from './AppIcon';
import { IconBrowser } from './IconBrowser';
import { getIcon, ICON_PACKS, type IconPack } from './model';
export interface IconPickerProps { value: string; onChange: (value: string) => void; packs?: readonly IconPack[]; label?: string; disabled?: boolean; readOnly?: boolean; clearable?: boolean; id?: string; invalid?: boolean; describedBy?: string }
export function IconPicker({ value,onChange,packs=ICON_PACKS,label='图标',disabled=false,readOnly=false,clearable=true,id,invalid,describedBy }: IconPickerProps) {
  const [open,setOpen] = useState(false), [draft,setDraft] = useState(value), icon = getIcon(value), chosen = getIcon(draft);
  useEffect(()=>{if(open)setDraft(value);},[open,value]);
  useEffect(()=>{if(disabled||readOnly)setOpen(false);},[disabled,readOnly]);
  return <><div className="ui-icon-picker"><Button id={id} aria-label={label} aria-invalid={invalid||undefined} aria-describedby={describedBy} disabled={disabled||readOnly} onClick={()=>setOpen(true)} icon={icon?<AppIcon name={icon.id}/>:undefined}>{icon?.id||(value?'无效图标':'选择图标')}</Button>{clearable&&value&&!readOnly&&<Button size="sm" aria-label={'清除'+label} disabled={disabled} onClick={()=>onChange('')}>清除</Button>}</div>
    <Modal open={open} title={label+' · 选择图标'} size="lg" onClose={()=>setOpen(false)} footer={<><Button onClick={()=>setOpen(false)}>取消</Button><Button variant="primary" disabled={disabled||readOnly||!chosen||!packs.includes(chosen.pack)} onClick={()=>{if(!disabled&&!readOnly&&chosen&&packs.includes(chosen.pack)){onChange(chosen.id);setOpen(false);}}}>确认图标</Button></>}>
      <IconBrowser packs={packs} value={draft} onSelect={setDraft} label="选择器图标"/><div className="ui-actions"><span className="ui-muted">已选</span>{chosen?<><AppIcon name={chosen.id}/><code>{chosen.id}</code></>:<span className="ui-muted">尚未选择</span>}</div>
    </Modal>
  </>;
}
