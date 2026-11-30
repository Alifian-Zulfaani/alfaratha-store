import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastItem, ToastType } from '../../context/ToastContext';

interface ToastViewportProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
  onPause: (id: string) => void;
  onResume: (id: string) => void;
}

const TOAST_STYLES: Record<
  ToastType,
  {
    accentBar: string;
    iconWrap: string;
    titleText: string;
    Icon: React.FC<{ className?: string }>;
  }
> = {
  success: {
    accentBar: 'border-l-[4px] border-l-[#3A6B5C]',
    iconWrap: 'bg-[#E6EFEA] text-[#2C5246]',
    titleText: 'text-[#18221E]',
    Icon: CheckCircle2,
  },
  error: {
    accentBar: 'border-l-[4px] border-l-[#BA1A1A]',
    iconWrap: 'bg-[#FFF5F5] text-[#BA1A1A]',
    titleText: 'text-[#93000A]',
    Icon: AlertCircle,
  },
  warning: {
    accentBar: 'border-l-[4px] border-l-[#8C6D46]',
    iconWrap: 'bg-[#F5EFE6] text-[#8C6D46]',
    titleText: 'text-[#755935]',
    Icon: AlertTriangle,
  },
  info: {
    accentBar: 'border-l-[4px] border-l-[#18221E]',
    iconWrap: 'bg-[#F1F5F3] text-[#18221E]',
    titleText: 'text-[#18221E]',
    Icon: Info,
  },
};

export const ToastViewport: React.FC<ToastViewportProps> = ({
  toasts,
  onDismiss,
  onPause,
  onResume,
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      aria-label="Notifikasi sistem"
      className="fixed top-3 left-3 right-3 sm:left-auto sm:top-5 sm:right-5 sm:w-[380px] z-[80] pointer-events-none flex flex-col gap-2 print:hidden"
    >
      <AnimatePresence initial={false}>
        {toasts.map((item) => {
          const style = TOAST_STYLES[item.type];
          const Icon = style.Icon;
          const isAssertive = item.type === 'error';

          return (
            <motion.div
              key={item.id}
              layout
              role={isAssertive ? 'alert' : 'status'}
              aria-live={isAssertive ? 'assertive' : 'polite'}
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: 24, scale: 0.98 }
              }
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 1, x: 0, scale: 1 }
              }
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: 24, scale: 0.98 }
              }
              transition={{ duration: 0.18, ease: 'easeOut' }}
              onMouseEnter={() => onPause(item.id)}
              onMouseLeave={() => onResume(item.id)}
              onFocus={() => onPause(item.id)}
              onBlur={() => onResume(item.id)}
              className={`pointer-events-auto bg-white border border-[#E2E8E5] ${style.accentBar} shadow-[0_8px_28px_-4px_rgba(24,34,30,0.16)] p-3.5 flex items-start gap-3`}
            >
              <div
                className={`w-8 h-8 flex items-center justify-center shrink-0 ${style.iconWrap}`}
              >
                <Icon className="w-4 h-4 shrink-0" />
              </div>

              <div className="flex-1 min-w-0">
                <p
                  className={`font-headline text-xs font-bold leading-snug ${style.titleText}`}
                >
                  {item.title}
                </p>
                <p className="text-[11.5px] text-[#52605A] leading-relaxed mt-0.5 break-words">
                  {item.message}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onDismiss(item.id)}
                aria-label="Tutup notifikasi"
                className="w-6 h-6 flex items-center justify-center text-[#7E8E87] hover:text-[#18221E] hover:bg-[#F1F5F3] transition-colors cursor-pointer shrink-0 -mt-0.5 -mr-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
