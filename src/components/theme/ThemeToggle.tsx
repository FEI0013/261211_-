import {Moon,Sun} from 'lucide-react';
import {Button} from '../primitives';
import {useTheme} from './ThemeProvider';

/** One global preference controller; never remount business content on mode changes. */
export function ThemeToggle({placement="toolbar"}:{placement?:"toolbar"|"menu"}){
  const {mode,toggleMode}=useTheme();
  return <Button type="button" className={"theme-toggle"+(placement==="menu"?" ui-theme-menu-item":"")} role={placement==="menu"?"menuitemcheckbox":undefined} size="sm" aria-label={mode==='light'?'切换为深色主题':'切换为浅色主题'} aria-pressed={placement==="toolbar"?mode==='dark':undefined} aria-checked={placement==="menu"?mode==='dark':undefined} title={mode==='light'?'切换为深色主题':'切换为浅色主题'} icon={mode==='light'?<Sun size={14}/>:<Moon size={14}/>} onClick={toggleMode}>{mode==='light'?'Light · 浅色':'Dark · 深色'}</Button>;
}
