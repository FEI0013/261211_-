import { useEffect, useState } from 'react';
import type { IconPack } from './model';
const replacementFonts = new Map<string,FontFace>();
export function useIconFonts(packs: readonly IconPack[]) {
  const key = [...packs].sort().join(','), [state,setState] = useState({loading:true,error:''}), [attempt,setAttempt] = useState(0);
  useEffect(()=>{
    let stopped = false; setState({loading:true,error:''});
    void Promise.all(key.split(',').filter(Boolean).map(async pack=>{
      const family = pack==='fa'?'TableLabFontAwesome':'TableLabGlyphicons';
      if (replacementFonts.get(family)?.status==='loaded') return;
      if (attempt) {
        const source = pack==='fa'?new URL('../../assets/icons/fontawesome.woff2',import.meta.url):new URL('../../assets/icons/glyphicons.woff2',import.meta.url);
        const face = new FontFace(family,'url("'+source.href+'") format("woff2")'); await face.load(); document.fonts.add(face); replacementFonts.set(family,face); return;
      }
      const fonts = await document.fonts.load('16px "'+family+'"'); if(!fonts.length)throw new Error('未找到图标字体，请检查组件样式是否已加载');
    })).then(()=>{if(!stopped)setState({loading:false,error:''});}).catch(error=>{if(!stopped)setState({loading:false,error:(error as Error).message||'字体加载失败'});});
    return ()=>{stopped=true;};
  },[key,attempt]);
  return {...state,retry:()=>setAttempt(value=>value+1)};
}
