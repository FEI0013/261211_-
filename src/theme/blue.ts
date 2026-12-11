import definition from './blue-theme.json' with { type: 'json' };
export type BlueThemeMode = 'light' | 'dark';
export type BlueThemeRole = keyof typeof definition.modes.light;
function freeze<T>(value:T):Readonly<T> { if(value&&typeof value==='object'){Object.freeze(value);for(const child of Object.values(value))freeze(child);}return value; }
export const BLUE_THEME = freeze(definition);
export function getBlueTheme(mode:BlueThemeMode='light') { return BLUE_THEME.modes[mode==='dark'?'dark':'light']; }
export function blueThemeVariables(mode:BlueThemeMode):Record<string,string> {
  const tokens = getBlueTheme(mode), output:Record<string,string> = {};
  for(const [role,name]of Object.entries(BLUE_THEME.cssVariables))output[name]=tokens[role as BlueThemeRole];
  for(const [index,color] of BLUE_THEME.chartSeries[mode].entries())output['--ui-chart-'+(index+1)]=color;
  for(const [level,value]of Object.entries(BLUE_THEME.palette))output['--blue-'+level]=value;
  return {...output,'--ui-radius':BLUE_THEME.layout.radius+'px','--ui-card-radius':BLUE_THEME.layout.cardRadius+'px','--ui-control-height':BLUE_THEME.layout.controlHeight+'px'};
}
export function blueThemeCss(mode?:BlueThemeMode) {
  const modes:BlueThemeMode[]=mode?[mode]:['light','dark'];
  return modes.map(item=>':root[data-ui-theme="'+item+'"], .ui-blue-theme-scope[data-ui-theme="'+item+'"] {\n  color-scheme: '+item+';\n'+Object.entries(blueThemeVariables(item)).map(([name,value])=>'  '+name+': '+value+';').join('\n')+'\n}').join('\n\n')+'\n';
}
export function contrastRatio(foreground:string,background:string) {
  const luminance = (hex:string)=>{
    const value=hex.replace(/^#/,''); if(!/^(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(value))throw new Error('对比度计算需要不透明 HEX 颜色');
    const full=value.length===3?value.split('').map(char=>char+char).join(''):value;
    const linear=[0,2,4].map(index=>{const channel=parseInt(full.slice(index,index+2),16)/255;return channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4;});
    return linear[0]*.2126+linear[1]*.7152+linear[2]*.0722;
  };
  const a=luminance(foreground),b=luminance(background);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
}
export function blueThemeContrast(mode:BlueThemeMode) {
  const colors=getBlueTheme(mode);
  return BLUE_THEME.contrastPairs.map(pair=>({...pair,ratio:contrastRatio(colors[pair.foreground as BlueThemeRole],colors[pair.background as BlueThemeRole])}));
}
export function getBlueGridColors(mode:BlueThemeMode) {
  const t=getBlueTheme(mode);
  return {accentColor:t.primary,accentFg:mode==='dark'?t.background:t.onAction,accentLight:t.selection,textDark:t.text,textMedium:t.textSecondary,textLight:t.textMuted,textHeader:t.textSecondary,textGroupHeader:t.textSecondary,textHeaderSelected:t.text,textBubble:t.text,bgIconHeader:t.textMuted,fgIconHeader:t.surface,bgCell:t.surface,bgCellMedium:t.subtle,bgHeader:t.subtle,bgHeaderHovered:t.primarySoft,bgHeaderHasFocus:t.selection,bgBubble:t.subtle,bgBubbleSelected:t.selection,bgSearchResult:t.warningSoft,drilldownBorder:t.borderStrong,borderColor:t.border,horizontalBorderColor:t.border,headerBottomBorderColor:t.border,resizeIndicatorColor:t.focus,linkColor:t.primary};
}
export function getBlueChartColors(mode:BlueThemeMode) { const t=getBlueTheme(mode);return {background:t.surface,text:t.text,muted:t.textMuted,grid:t.border,series:[...BLUE_THEME.chartSeries[mode==='dark'?'dark':'light']]}; }
