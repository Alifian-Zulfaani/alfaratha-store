import { RefObject, useEffect, useRef } from 'react';

interface UsePosShortcutsOptions {
  searchInputRef: RefObject<HTMLInputElement | null>;
  isBlocked: boolean;
  onCheckout: () => void | Promise<void>;
}

/**
 * Registers POS terminal keyboard shortcuts (`F2` or `/` to focus search, `F9` to checkout).
 */
export function usePosShortcuts({
  searchInputRef,
  isBlocked,
  onCheckout,
}: UsePosShortcutsOptions): void {
  const isBlockedRef = useRef(isBlocked);
  const onCheckoutRef = useRef(onCheckout);

  useEffect(() => {
    isBlockedRef.current = isBlocked;
    onCheckoutRef.current = onCheckout;
  }, [isBlocked, onCheckout]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isTyping =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        Boolean(target?.isContentEditable);

      if (e.key === 'F2' || (e.key === '/' && !isTyping && !isBlockedRef.current)) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'F9') {
        e.preventDefault();
        if (isBlockedRef.current) return;
        void onCheckoutRef.current();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [searchInputRef]);
}
