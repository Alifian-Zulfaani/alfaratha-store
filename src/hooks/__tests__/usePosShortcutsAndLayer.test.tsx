import React, { useRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useDismissableLayer } from '../useDismissableLayer';
import { usePosShortcuts } from '../usePosShortcuts';

interface ShortcutHarnessProps {
  isBlocked: boolean;
  onCheckout: () => void;
}

const ShortcutHarness: React.FC<ShortcutHarnessProps> = ({ isBlocked, onCheckout }) => {
  const searchRef = useRef<HTMLInputElement>(null);
  usePosShortcuts({ searchInputRef: searchRef, isBlocked, onCheckout });

  return (
    <div>
      <input ref={searchRef} aria-label="Search SKU" />
      <input aria-label="Other Field" />
      <button type="button">Action</button>
    </div>
  );
};

interface LayerHarnessProps {
  isOpen: boolean;
  onDismiss: () => void;
}

const LayerHarness: React.FC<LayerHarnessProps> = ({ isOpen, onDismiss }) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useDismissableLayer({
    containerRef: panelRef,
    isOpen,
    onDismiss,
    returnFocusRef: triggerRef,
  });

  return (
    <div>
      <button ref={triggerRef} type="button">
        Trigger
      </button>
      <div data-testid="outside">Outside Area</div>
      {isOpen && (
        <div ref={panelRef} data-testid="layer">
          Inside Drawer
        </div>
      )}
    </div>
  );
};

describe('usePosShortcuts', () => {
  it('focuses search on F2 or non-typing slash, ignores slash while typing, and fires F9 only when unblocked', () => {
    const onCheckout = vi.fn();
    const { rerender } = render(
      <ShortcutHarness isBlocked={false} onCheckout={onCheckout} />
    );

    const searchInput = screen.getByLabelText('Search SKU');
    const otherInput = screen.getByLabelText('Other Field');

    fireEvent.keyDown(document.body, { key: 'F2' });
    expect(document.activeElement).toBe(searchInput);

    otherInput.focus();
    fireEvent.keyDown(otherInput, { key: '/' });
    expect(document.activeElement).toBe(otherInput);

    (document.activeElement as HTMLElement).blur();
    fireEvent.keyDown(window, { key: '/' });
    expect(document.activeElement).toBe(searchInput);

    fireEvent.keyDown(window, { key: 'F9' });
    expect(onCheckout).toHaveBeenCalledTimes(1);

    rerender(<ShortcutHarness isBlocked={true} onCheckout={onCheckout} />);
    fireEvent.keyDown(window, { key: 'F9' });
    expect(onCheckout).toHaveBeenCalledTimes(1);
  });
});

describe('useDismissableLayer', () => {
  it('ignores clicks inside container, dismisses on outside mousedown, and restores focus on Escape', () => {
    const onDismiss = vi.fn();
    const rafSpy = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((cb) => {
        cb(0);
        return 1;
      });

    render(<LayerHarness isOpen={true} onDismiss={onDismiss} />);

    fireEvent.mouseDown(screen.getByTestId('layer'));
    expect(onDismiss).not.toHaveBeenCalled();

    fireEvent.mouseDown(screen.getByTestId('outside'));
    expect(onDismiss).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onDismiss).toHaveBeenCalledTimes(2);
    expect(document.activeElement).toBe(screen.getByText('Trigger'));

    rafSpy.mockRestore();
  });
});
