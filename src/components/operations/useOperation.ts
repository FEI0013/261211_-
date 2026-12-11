import { useEffect, useRef, useState } from 'react';
import { createOperationRunner, type OperationState } from './model';
export function useOperation() {
  const [state, setState] = useState<OperationState>({ status: 'idle', message: '' }), mounted = useRef(true);
  const [runner] = useState(() => createOperationRunner(next => { if (mounted.current) setState(next); }));
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; runner.abort(); }; }, [runner]);
  return { ...state, busy: state.status === 'running' || state.status === 'refreshing', run: runner.run, abort: runner.abort, reset: () => { if (!runner.busy) setState({ status: 'idle', message: '' }); } };
}
