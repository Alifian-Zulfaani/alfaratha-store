import { useEffect, useRef } from 'react';

/**
 * Prompts browser confirmation before leaving or reloading the tab when `enabled` is true.
 */
export function useBeforeUnloadWarning(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [enabled]);
}

/**
 * Synchronizes a child editor's dirty state with its parent guard and resets on unmount.
 */
export function useReportDirtyState(
  isDirty: boolean,
  onDirtyChange?: (dirty: boolean) => void
): void {
  const callbackRef = useRef(onDirtyChange);

  useEffect(() => {
    callbackRef.current = onDirtyChange;
  }, [onDirtyChange]);

  useEffect(() => {
    callbackRef.current?.(isDirty);
  }, [isDirty]);

  useEffect(() => () => callbackRef.current?.(false), []);
}
