import React, {
  Suspense,
  createContext,
  lazy,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

const LazyToastViewport = lazy(() =>
  import('../components/ui/ToastViewport').then((m) => ({ default: m.ToastViewport }))
);

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastOptions {
  title?: string;
  durationMs?: number;
  replaceKey?: string;
}

export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  message: string;
  durationMs: number;
  replaceKey?: string;
  createdAt: number;
}

interface ToastTimerEntry {
  timerId: number | null;
  remainingMs: number;
  startedAt: number;
}

interface ToastApi {
  success: (message: string, options?: ToastOptions) => string;
  error: (message: string, options?: ToastOptions) => string;
  warning: (message: string, options?: ToastOptions) => string;
  info: (message: string, options?: ToastOptions) => string;
}

interface ToastContextValue {
  toasts: ToastItem[];
  toast: ToastApi;
  dismissToast: (id: string) => void;
  pauseToast: (id: string) => void;
  resumeToast: (id: string) => void;
}

const MAX_VISIBLE_TOASTS = 3;

const DEFAULT_TITLES: Record<ToastType, string> = {
  success: 'Berhasil',
  error: 'Terjadi Kesalahan',
  warning: 'Perhatian',
  info: 'Informasi',
};

const DEFAULT_DURATIONS_MS: Record<ToastType, number> = {
  success: 3500,
  info: 3200,
  warning: 4400,
  error: 5000,
};

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [hasViewportActivated, setHasViewportActivated] = useState(false);
  const timersRef = useRef<Map<string, ToastTimerEntry>>(new Map());
  const counterRef = useRef(0);

  useEffect(() => {
    if (toasts.length > 0 && !hasViewportActivated) {
      setHasViewportActivated(true);
    }
  }, [toasts.length, hasViewportActivated]);

  const clearTimer = useCallback((id: string) => {
    const entry = timersRef.current.get(id);
    if (entry?.timerId !== null && entry?.timerId !== undefined) {
      window.clearTimeout(entry.timerId);
    }
    timersRef.current.delete(id);
  }, []);

  const dismissToast = useCallback(
    (id: string) => {
      clearTimer(id);
      setToasts((prev) => prev.filter((item) => item.id !== id));
    },
    [clearTimer]
  );

  const scheduleTimer = useCallback(
    (id: string, durationMs: number) => {
      clearTimer(id);
      if (durationMs <= 0) return;

      const timerId = window.setTimeout(() => {
        timersRef.current.delete(id);
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, durationMs);

      timersRef.current.set(id, {
        timerId,
        remainingMs: durationMs,
        startedAt: Date.now(),
      });
    },
    [clearTimer]
  );

  const pauseToast = useCallback((id: string) => {
    const entry = timersRef.current.get(id);
    if (!entry || entry.timerId === null) return;
    window.clearTimeout(entry.timerId);
    const elapsed = Date.now() - entry.startedAt;
    timersRef.current.set(id, {
      timerId: null,
      remainingMs: Math.max(400, entry.remainingMs - elapsed),
      startedAt: Date.now(),
    });
  }, []);

  const resumeToast = useCallback(
    (id: string) => {
      const entry = timersRef.current.get(id);
      if (!entry || entry.timerId !== null) return;
      scheduleTimer(id, entry.remainingMs);
    },
    [scheduleTimer]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const entry of timers.values()) {
        if (entry.timerId !== null) {
          window.clearTimeout(entry.timerId);
        }
      }
      timers.clear();
    };
  }, []);

  const pushToast = useCallback(
    (type: ToastType, message: string, options?: ToastOptions): string => {
      const cleanMsg = message.trim();
      if (!cleanMsg) return '';

      const durationMs = options?.durationMs ?? DEFAULT_DURATIONS_MS[type];
      const title = options?.title?.trim() || DEFAULT_TITLES[type];
      const replaceKey = options?.replaceKey;

      let targetId = '';
      if (replaceKey) {
        targetId = `toast-key-${replaceKey}`;
      } else {
        counterRef.current += 1;
        targetId = `toast-${Date.now()}-${counterRef.current}`;
      }

      const nextItem: ToastItem = {
        id: targetId,
        type,
        title,
        message: cleanMsg,
        durationMs,
        replaceKey,
        createdAt: Date.now(),
      };

      setToasts((prev) => {
        const filtered = replaceKey
          ? prev.filter((item) => item.replaceKey !== replaceKey)
          : prev;
        const nextList = [nextItem, ...filtered];
        const dropped = nextList.slice(MAX_VISIBLE_TOASTS);
        for (const oldItem of dropped) {
          clearTimer(oldItem.id);
        }
        return nextList.slice(0, MAX_VISIBLE_TOASTS);
      });

      scheduleTimer(targetId, durationMs);
      return targetId;
    },
    [clearTimer, scheduleTimer]
  );

  const toast = useMemo<ToastApi>(
    () => ({
      success: (message, options) => pushToast('success', message, options),
      error: (message, options) => pushToast('error', message, options),
      warning: (message, options) => pushToast('warning', message, options),
      info: (message, options) => pushToast('info', message, options),
    }),
    [pushToast]
  );

  return (
    <ToastContext.Provider
      value={{
        toasts,
        toast,
        dismissToast,
        pauseToast,
        resumeToast,
      }}
    >
      {children}
      {hasViewportActivated && (
        <Suspense fallback={null}>
          <LazyToastViewport
            toasts={toasts}
            onDismiss={dismissToast}
            onPause={pauseToast}
            onResume={resumeToast}
          />
        </Suspense>
      )}
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
