import { useCallback, useRef, useState } from 'react';
import { useToast } from '../context/ToastContext';

interface RunExportOptions {
  task: () => Promise<void>;
  successMessage: string;
  fallbackErrorMessage: string;
  logLabel?: string;
}

/**
 * Shared state and toast wrapper for async Excel (.xlsx) export buttons.
 */
export function useExcelExport() {
  const { toast } = useToast();
  const [isExporting, setIsExporting] = useState(false);
  const exportingRef = useRef(false);

  const runExport = useCallback(
    async ({
      task,
      successMessage,
      fallbackErrorMessage,
      logLabel = 'Gagal mengekspor Excel:',
    }: RunExportOptions) => {
      if (exportingRef.current) return;
      setIsExporting(true);
      exportingRef.current = true;
      try {
        await task();
        toast.success(successMessage, { title: 'Export Excel Berhasil' });
      } catch (err) {
        console.error(logLabel, err);
        toast.error(err instanceof Error ? err.message : fallbackErrorMessage, {
          title: 'Export Gagal',
        });
      } finally {
        setIsExporting(false);
        exportingRef.current = false;
      }
    },
    [toast]
  );

  return { isExporting, runExport };
}
