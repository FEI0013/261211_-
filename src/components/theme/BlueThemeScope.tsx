import type { CSSProperties,ReactNode } from 'react';
import { blueThemeVariables,type BlueThemeMode } from '../../theme/blue';
import { ThemeModeContext } from './ThemeProvider';
export interface BlueThemeScopeProps { mode:BlueThemeMode; children:ReactNode; label?:string; className?:string }
export function BlueThemeScope({mode,children,label,className=''}:BlueThemeScopeProps) {
  const resolved=mode==='dark'?'dark':'light';
  return <ThemeModeContext.Provider value={resolved}><section className={'ui-blue-theme-scope '+className} data-ui-theme={resolved} aria-label={label} style={{...blueThemeVariables(resolved),colorScheme:resolved} as CSSProperties}>{children}</section></ThemeModeContext.Provider>;
}
