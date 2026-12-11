import { blueThemeVariables, getBlueTheme, type BlueThemeMode } from './blue';

export const THEME_STORAGE_KEY = 'tablelab:theme:v1';
export const resolveThemeMode = (value: unknown): BlueThemeMode => value === 'dark' ? 'dark' : 'light';
export function readThemePreference(storage?: Pick<Storage, 'getItem'>): BlueThemeMode {
  try { return resolveThemeMode(storage?.getItem(THEME_STORAGE_KEY)); } catch { return 'light'; }
}
export function applyDocumentTheme(mode: BlueThemeMode, root: HTMLElement) {
  root.dataset.uiTheme = mode;
  root.style.colorScheme = mode;
  for (const [name, value] of Object.entries(blueThemeVariables(mode))) root.style.setProperty(name, value);
  root.ownerDocument.querySelector('meta[name="theme-color"]')?.setAttribute('content', getBlueTheme(mode).background);
}
/** Vite injects the same tokens before the first paint; no parallel CSS palette. */
export function themeBootstrapScript() {
  const definitions = { light: blueThemeVariables('light'), dark: blueThemeVariables('dark') };
  return '(function(){var m="light";try{if(localStorage.getItem('+JSON.stringify(THEME_STORAGE_KEY)+')==="dark")m="dark"}catch(e){}var r=document.documentElement;r.dataset.uiTheme=m;r.style.colorScheme=m;var t='+JSON.stringify(definitions)+';Object.keys(t[m]).forEach(function(k){r.style.setProperty(k,t[m][k])})})();';
}
