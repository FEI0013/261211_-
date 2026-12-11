import { useCallback, useState } from 'react';

const SIDEBAR_STORAGE_KEY = 'horey:sidebar-collapsed:v1';
export function useSidebarPreference() {
  const [collapsed, updateCollapsed] = useState(() => {
    try { return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true'; } catch { return false; }
  });
  const setCollapsed = useCallback((next: boolean) => {
    updateCollapsed(next);
    try { window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next)); } catch { /* Keep the current layout usable without storage. */ }
  }, []);
  return [collapsed, setCollapsed] as const;
}
