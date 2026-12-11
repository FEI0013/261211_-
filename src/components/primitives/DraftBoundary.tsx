import { createContext, useCallback, useContext, useId, useLayoutEffect, useRef, type ReactNode } from 'react';
type Register = (id: string, dirty: boolean | null) => void;
const DraftContext = createContext<Register | null>(null);
export function DraftBoundary({ children, onDirtyChange }: { children: ReactNode; onDirtyChange: (dirty: boolean) => void }) {
  const states = useRef(new Map<string, boolean>()), callback = useRef(onDirtyChange); callback.current = onDirtyChange;
  const register = useCallback<Register>((id, dirty) => { if (dirty === null) states.current.delete(id); else states.current.set(id, dirty); callback.current([...states.current.values()].some(Boolean)); }, []);
  return <DraftContext.Provider value={register}>{children}</DraftContext.Provider>;
}
export function useDraftStatus(dirty: boolean) { const register = useContext(DraftContext), id = useId(); useLayoutEffect(() => { register?.(id, dirty); return () => register?.(id, null); }, [register, id, dirty]); }
