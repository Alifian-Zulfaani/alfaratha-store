import { useCallback, useRef, useState } from 'react';
import { useToast } from '../context/ToastContext';

export interface MutationActionResult {
  ok: boolean;
  error?: string;
}

export interface RunMutationOptions<T extends MutationActionResult> {
  action: () => Promise<T>;
  fallbackError: string;
  errorTitle: string;
  successMessage: string | ((result: T) => string);
  successTitle: string;
  isBlocked?: boolean;
  onSuccess?: (result: T) => void;
}

/**
 * Shared mutation state manager handling `isSubmitting`, `error`,
 * double-submit protection, validation warnings, and toast notifications.
 */
export function useAsyncMutation() {
  const { toast } = useToast();
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const resetStatus = useCallback(() => {
    setError('');
    setIsSubmitting(false);
    submittingRef.current = false;
  }, []);

  const failValidation = useCallback(
    (message: string, warningTitle?: string) => {
      setError(message);
      if (warningTitle) {
        toast.warning(message, { title: warningTitle });
      }
    },
    [toast]
  );

  const run = useCallback(
    async <T extends MutationActionResult>({
      action,
      fallbackError,
      errorTitle,
      successMessage,
      successTitle,
      isBlocked = false,
      onSuccess,
    }: RunMutationOptions<T>): Promise<T | null> => {
      if (submittingRef.current || isBlocked) {
        return null;
      }

      setError('');
      setIsSubmitting(true);
      submittingRef.current = true;

      try {
        const res = await action();
        if (!res.ok) {
          const msg = res.error || fallbackError;
          setError(msg);
          toast.error(msg, { title: errorTitle });
          return res;
        }

        const resolvedSuccessMsg =
          typeof successMessage === 'function' ? successMessage(res) : successMessage;
        toast.success(resolvedSuccessMsg, { title: successTitle });
        onSuccess?.(res);
        return res;
      } finally {
        setIsSubmitting(false);
        submittingRef.current = false;
      }
    },
    [toast]
  );

  return {
    error,
    setError,
    isSubmitting,
    resetStatus,
    failValidation,
    run,
  };
}
