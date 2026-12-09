import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAsyncMutation } from '../useAsyncMutation';
import { useExcelExport } from '../useExcelExport';

const mockToast = {
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
  info: vi.fn(),
};

vi.mock('../../context/ToastContext', () => ({
  useToast: () => ({ toast: mockToast }),
}));

describe('useAsyncMutation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('handles validation failures with optional warning toast', () => {
    const { result } = renderHook(() => useAsyncMutation());

    act(() => {
      result.current.failValidation('Jumlah tidak valid', 'Validasi');
    });
    expect(result.current.error).toBe('Jumlah tidak valid');
    expect(mockToast.warning).toHaveBeenCalledWith('Jumlah tidak valid', { title: 'Validasi' });

    act(() => {
      result.current.resetStatus();
    });
    expect(result.current.error).toBe('');
    expect(result.current.isSubmitting).toBe(false);
  });

  it('sets error and fires error toast on failed action result', async () => {
    const { result } = renderHook(() => useAsyncMutation());
    const onSuccess = vi.fn();

    await act(async () => {
      await result.current.run({
        action: async () => ({ ok: false, error: 'SKU duplikat' }),
        fallbackError: 'Gagal menyimpan.',
        errorTitle: 'Gagal',
        successTitle: 'Berhasil',
        successMessage: 'Tersimpan',
        onSuccess,
      });
    });

    expect(result.current.error).toBe('SKU duplikat');
    expect(result.current.isSubmitting).toBe(false);
    expect(onSuccess).not.toHaveBeenCalled();
    expect(mockToast.error).toHaveBeenCalledWith('SKU duplikat', { title: 'Gagal' });
  });

  it('fires success toast, calls onSuccess, and skips blocked or concurrent runs', async () => {
    const { result } = renderHook(() => useAsyncMutation());
    const action = vi.fn(async () => ({ ok: true }));
    const onSuccess = vi.fn();

    await act(async () => {
      const blocked = await result.current.run({
        action,
        fallbackError: 'Err',
        errorTitle: 'Err',
        successTitle: 'OK',
        successMessage: 'Saved',
        isBlocked: true,
        onSuccess,
      });
      expect(blocked).toBeNull();
    });
    expect(action).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.run({
        action,
        fallbackError: 'Err',
        errorTitle: 'Err',
        successTitle: 'Simpan Berhasil',
        successMessage: () => 'Data diperbarui',
        onSuccess,
      });
    });

    expect(result.current.error).toBe('');
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(mockToast.success).toHaveBeenCalledWith('Data diperbarui', {
      title: 'Simpan Berhasil',
    });
  });
});

describe('useExcelExport', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('emits success toast on export completion and error toast on exception', async () => {
    const { result } = renderHook(() => useExcelExport());

    await act(async () => {
      await result.current.runExport({
        task: async () => {},
        successMessage: 'Unduhan berhasil',
        fallbackErrorMessage: 'Unduhan gagal',
      });
    });
    expect(result.current.isExporting).toBe(false);
    expect(mockToast.success).toHaveBeenCalledWith('Unduhan berhasil', {
      title: 'Export Excel Berhasil',
    });

    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    await act(async () => {
      await result.current.runExport({
        task: async () => {
          throw new Error('Disk penuh');
        },
        successMessage: 'Unduhan berhasil',
        fallbackErrorMessage: 'Unduhan gagal',
      });
    });
    consoleErrorSpy.mockRestore();

    expect(result.current.isExporting).toBe(false);
    expect(mockToast.error).toHaveBeenCalledWith('Disk penuh', {
      title: 'Export Gagal',
    });
  });
});
