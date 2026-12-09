import React from 'react';
import { X } from 'lucide-react';
import { useAccessibleModal } from '../../hooks/useAccessibleModal';

export interface ModalShellProps {
  isOpen: boolean;
  onClose: () => void;
  titleId: string;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  headerIcon?: React.ReactNode;
  headerContent?: React.ReactNode;
  headerVariant?: 'default' | 'danger';
  closeLabel?: string;
  isBusy?: boolean;
  maxWidthClass?: string;
  backdropClassName?: string;
  panelClassName?: string;
  headerClassName?: string;
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Reusable accessible dialog shell wrapping `useAccessibleModal`,
 * backdrop click guard, standardized header strip, and optional fixed footer.
 */
export const ModalShell: React.FC<ModalShellProps> = ({
  isOpen,
  onClose,
  titleId,
  title,
  subtitle,
  headerIcon,
  headerContent,
  headerVariant = 'default',
  closeLabel = 'Tutup dialog',
  isBusy = false,
  maxWidthClass = 'max-w-lg',
  backdropClassName = '',
  panelClassName = '',
  headerClassName = '',
  initialFocusRef,
  footer,
  children,
}) => {
  const modalRef = useAccessibleModal<HTMLDivElement>({
    isOpen,
    isBusy,
    onClose,
    initialFocusRef,
  });

  if (!isOpen) return null;

  const isDangerHeader = headerVariant === 'danger';

  const resolvedHeaderClass = isDangerHeader
    ? 'px-5 py-4 bg-[#BA1A1A] text-white flex items-center justify-between gap-2 shrink-0'
    : 'px-4 sm:px-5 py-3.5 bg-[#F1F5F3] border-b border-[#E2E8E5] flex items-center justify-between gap-2 shrink-0';

  const resolvedCloseClass = isDangerHeader
    ? 'p-1 text-white/80 hover:text-white transition-colors cursor-pointer disabled:opacity-50 shrink-0'
    : 'w-8 h-8 flex items-center justify-center bg-white border border-[#E2E8E5] text-[#52605A] hover:text-[#18221E] transition-colors cursor-pointer disabled:opacity-50 shrink-0';

  return (
    <div
      className={`fixed inset-0 !mt-0 m-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#18221E]/60 backdrop-blur-sm ${backdropClassName}`.trim()}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isBusy) {
          onClose();
        }
      }}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className={`bg-white border border-[#E2E8E5] shadow-[0_8px_32px_rgba(24,34,30,0.16)] w-full ${maxWidthClass} max-h-[90vh] flex flex-col overflow-hidden focus:outline-none ${panelClassName}`.trim()}
      >
        <div className={`${resolvedHeaderClass} ${headerClassName}`.trim()}>
          {headerContent ? (
            headerContent
          ) : (
            <div className="min-w-0 flex-1 flex items-center gap-2">
              {headerIcon}
              <div className="min-w-0 flex-1">
                <h2
                  id={titleId}
                  className={`font-headline text-sm sm:text-base font-semibold truncate ${
                    isDangerHeader ? 'text-white' : 'text-[#18221E]'
                  }`}
                >
                  {title}
                </h2>
                {subtitle && (
                  <p
                    className={`text-[11px] truncate ${
                      isDangerHeader ? 'text-white/85' : 'text-[#52605A]'
                    }`}
                  >
                    {subtitle}
                  </p>
                )}
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            aria-label={closeLabel}
            className={resolvedCloseClass}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {children}

        {footer}
      </div>
    </div>
  );
};
