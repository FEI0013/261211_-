import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { applyDocumentTheme, readThemePreference, resolveThemeMode, THEME_STORAGE_KEY } from '../../theme/preference';
import type { BlueThemeMode } from '../../theme/blue';

export interface ThemeContextValue { mode: BlueThemeMode; setMode: (mode: BlueThemeMode) => void; toggleMode: () => void }
const ThemeContext = createContext<ThemeContextValue | null>(null);
export const ThemeModeContext = createContext<BlueThemeMode>('light');
/** Global preference controller. UI components read useThemeMode for nested scopes. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, updateMode] = useState<BlueThemeMode>(() => {
    try { return readThemePreference(window.localStorage); } catch { return 'light'; }
  });
  const setMode = useCallback((value: BlueThemeMode) => {
    const next = resolveThemeMode(value); updateMode(next);
    try { window.localStorage.setItem(THEME_STORAGE_KEY, next); } catch { /* In-memory switching still works. */ }
  }, []);
  useLayoutEffect(() => { applyDocumentTheme(mode, document.documentElement); }, [mode]);
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      try { if (event.storageArea && event.storageArea !== window.localStorage) return; } catch { return; }
      if (event.key === THEME_STORAGE_KEY || event.key === null) updateMode(resolveThemeMode(event.newValue));
    };
    window.addEventListener('storage', sync); return () => window.removeEventListener('storage', sync);
  }, []);
  const value = useMemo(() => ({ mode, setMode, toggleMode: () => setMode(mode === 'light' ? 'dark' : 'light') }), [mode, setMode]);
  return <ThemeContext.Provider value={value}><ThemeModeContext.Provider value={mode}>{children}</ThemeModeContext.Provider></ThemeContext.Provider>;
}
export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme 需要位于 ThemeProvider 内');
  return value;
}
export function useThemeMode() { return useContext(ThemeModeContext); }
