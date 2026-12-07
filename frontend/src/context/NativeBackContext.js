import { createContext, useContext, useEffect, useRef } from 'react';

export const NativeBackContext = createContext(null);

export function useNativeBack(callback, enabled = true, priority = 0) {
  const handlers = useContext(NativeBackContext);
  const callbackRef = useRef(callback);
  callbackRef.current = callback;
  useEffect(() => {
    if (!handlers || !enabled) return undefined;
    const key = Symbol('native-back-handler');
    const registry = handlers.current;
    registry.set(key, { callback: callbackRef, priority });
    return () => { registry.delete(key); };
  }, [handlers, enabled, priority]);
}
