import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { KpiStatCard } from '../KpiStatCard';
import { ModalShell } from '../ModalShell';

describe('ModalShell', () => {
  it('renders nothing when closed and renders dialog title, subtitle, and footer when open', () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <ModalShell
        isOpen={false}
        onClose={onClose}
        titleId="test-modal-title"
        title="Dialog Test"
      >
        <p>Body Content</p>
      </ModalShell>
    );
    expect(screen.queryByRole('dialog')).toBeNull();

    rerender(
      <ModalShell
        isOpen
        onClose={onClose}
        titleId="test-modal-title"
        title="Dialog Test"
        subtitle="Subjudul Test"
        closeLabel="Tutup modal uji"
        footer={<button type="button">Footer Action</button>}
      >
        <p>Body Content</p>
      </ModalShell>
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-labelledby')).toBe('test-modal-title');
    expect(screen.getByText('Dialog Test')).toBeTruthy();
    expect(screen.getByText('Subjudul Test')).toBeTruthy();
    expect(screen.getByText('Body Content')).toBeTruthy();
    expect(screen.getByText('Footer Action')).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Tutup modal uji'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('prevents backdrop and close button dismissal while isBusy is true', () => {
    const onClose = vi.fn();
    render(
      <ModalShell
        isOpen
        isBusy
        onClose={onClose}
        titleId="busy-modal-title"
        title="Busy Modal"
        closeLabel="Tutup"
      >
        <p>Working...</p>
      </ModalShell>
    );

    const dialog = screen.getByRole('dialog');
    fireEvent.click(dialog);
    fireEvent.click(screen.getByLabelText('Tutup'));
    expect(onClose).not.toHaveBeenCalled();
    expect((screen.getByLabelText('Tutup') as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('KpiStatCard', () => {
  it('renders label, value, extra badge, header icon, and subtitle cleanly', () => {
    render(
      <KpiStatCard
        label="Omzet Bersih"
        value="Rp 12.500.000"
        valueExtra={<span>18 Faktur</span>}
        headerRight={<span data-testid="kpi-icon">ICON</span>}
        subtitle="Update realtime WIB"
      />
    );

    expect(screen.getByText('Omzet Bersih')).toBeTruthy();
    expect(screen.getByText('Rp 12.500.000')).toBeTruthy();
    expect(screen.getByText('18 Faktur')).toBeTruthy();
    expect(screen.getByTestId('kpi-icon')).toBeTruthy();
    expect(screen.getByText('Update realtime WIB')).toBeTruthy();
  });
});
