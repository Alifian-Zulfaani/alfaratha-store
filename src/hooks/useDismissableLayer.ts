import { RefObject, useEffect, useRef } from 'react';

interface UseDismissableLayerOptions<T extends HTMLElement> {
  containerRef: RefObject<T | null>;
  onDismiss: () => void;
  isOpen?: boolean;
  returnFocusRef?: RefObject<HTMLElement | null>;
}

/**
 * Closes dropdown menus or drawers when clicking outside `containerRef`
 * or pressing `Escape`, with optional focus restoration.
 */
export function useDismissableLayer<T extends HTMLElement>({
  containerRef,
  onDismiss,
  isOpen = true,
  returnFocusRef,
}: UseDismissableLayerOptions<T>): void {
  const onDismissRef = useRef(onDismiss);

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onDismissRef.current();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onDismissRef.current();
        if (returnFocusRef?.current) {
          window.requestAnimationFrame(() => returnFocusRef.current?.focus());
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, containerRef, returnFocusRef]);
}
