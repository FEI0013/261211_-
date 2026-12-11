import type { CSSProperties } from 'react';
import { getIcon } from './model';
export interface AppIconProps {
  name: string; size?: number; label?: string; tone?: 'inherit' | 'primary' | 'muted' | 'success' | 'warning' | 'danger';
  rotate?: 0 | 90 | 180 | 270; flip?: 'none' | 'horizontal' | 'vertical' | 'both'; spin?: boolean; pulse?: boolean; className?: string;
}
export function AppIcon({ name, size = 16, label, tone = 'inherit', rotate = 0, flip = 'none', spin = false, pulse = false, className = '' }: AppIconProps) {
  const icon = getIcon(name), dimension = Number.isFinite(size) ? Math.max(8,Math.min(256,size)) : 16;
  const transform = 'rotate('+([0,90,180,270].includes(rotate)?rotate:0)+'deg) scale('+(flip==='horizontal'||flip==='both'?-1:1)+','+(flip==='vertical'||flip==='both'?-1:1)+')';
  return <span className={'ui-app-icon ui-icon-tone-'+tone+' '+className} data-icon={icon?.id ?? 'unknown'} role={label?'img':undefined} aria-label={label} aria-hidden={label?undefined:true} style={{ width:dimension,height:dimension,fontSize:dimension } as CSSProperties}>
    <span className="ui-icon-transform" style={{transform}}><span className={'ui-icon-glyph'+(spin?' is-spinning':'')+(pulse?' is-pulsing':'')} data-icon-pack={icon?.pack}>{icon?String.fromCodePoint(parseInt(icon.codepoint,16)):'?'}</span></span>
  </span>;
}
