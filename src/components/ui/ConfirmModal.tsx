import React from 'react';
import { AlertTriangle, LogOut, Trash2, HelpCircle } from 'lucide-react';
import { ModalShell } from './ModalShell';

export interface ConfirmModalProps {
  isOpen: boolean;
  variant?: 'danger' | 'warning' | 'primary';
  icon?: 'logout' | 'delete' | 'warning' | 'question';
  title: string;
  message: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  variant = 'danger',
  icon = 'warning',
  title,
  message,
  description,
  confirmLabel = 'Ya, Lanjutkan',
  cancelLabel = 'Batal',
  onCancel,
  onConfirm,
}) => {
  const IconComponent =
    icon === 'logout'
      ? LogOut
      : icon === 'delete'
      ? Trash2
      : icon === 'question'
      ? HelpCircle
      : AlertTriangle;

  const iconColorClass =
    variant === 'danger'
      ? 'text-[#BA1A1A]'
      : variant === 'warning'
      ? 'text-[#6F5330]'
      : 'text-[#3A6B5C]';

  const confirmButtonClass =
    variant === 'danger'
      ? 'bg-[#BA1A1A] hover:bg-[#93000A] text-white'
      : variant === 'warning'
      ? 'bg-[#6F5330] hover:bg-[#594225] text-white'
      : 'bg-[#3A6B5C] hover:bg-[#2E5649] text-white';

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onCancel}
      titleId="confirm-modal-title"
      title={title}
      headerIcon={<IconComponent className={`w-4 h-4 shrink-0 ${iconColorClass}`} />}
      closeLabel="Tutup dialog konfirmasi"
      maxWidthClass="max-w-md"
      footer={
        <div className="px-5 py-3.5 bg-[#F8FAF9] border-t border-[#E2E8E5] flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            className="h-9 px-4 border border-[#E2E8E5] bg-white hover:bg-[#F1F5F3] text-xs font-semibold text-[#52605A] cursor-pointer transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`h-9 px-4 text-xs font-semibold cursor-pointer transition-colors ${confirmButtonClass}`}
          >
            {confirmLabel}
          </button>
        </div>
      }
    >
      <div className="p-5 space-y-2">
        <p className="text-sm text-[#18221E] font-medium leading-snug">{message}</p>
        {description && (
          <p className="text-xs text-[#52605A] leading-relaxed">{description}</p>
        )}
      </div>
    </ModalShell>
  );
};
