import React, { useEffect, useState } from 'react';
import { X, AlertTriangle, Ban, ShieldAlert } from 'lucide-react';
import { TransactionRecord } from '../../types';
import { formatIDR } from '../../utils/whatsapp';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';

interface VoidTransactionModalProps {
  transaction: TransactionRecord | null;
  onClose: () => void;
}

const PRESET_VOID_REASONS = [
  'Salah input nominal / item produk',
  'Pelanggan membatalkan pesanan',
  'Pembayaran gagal / duplikasi faktur',
];

export const VoidTransactionModal: React.FC<VoidTransactionModalProps> = ({
  transaction,
  onClose,
}) => {
  const { voidTransaction } = useStore();
  const { toast } = useToast();
  const [reason, setReason] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setReason('');
    setErrorMsg('');
    setIsSubmitting(false);
  }, [transaction?.id]);

  useEffect(() => {
    if (!transaction) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [transaction, isSubmitting, onClose]);

  if (!transaction) return null;

  const trimmedReason = reason.trim();
  const totalQty = transaction.items.reduce((acc, item) => acc + item.quantity, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg('');

    if (trimmedReason.length < 3) {
      const msg = 'Alasan pembatalan wajib diisi minimal 3 karakter.';
      setErrorMsg(msg);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await voidTransaction(transaction.id, trimmedReason);
      if (!res.ok) {
        const msg = res.error || 'Gagal membatalkan transaksi.';
        setErrorMsg(msg);
        toast.error(msg, { title: 'Void Transaksi Gagal' });
        return;
      }

      toast.success(
        `Faktur ${transaction.invoiceNumber} dibatalkan dan ${totalQty} unit stok dikembalikan.`,
        { title: 'Transaksi Di-Void' }
      );
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 !mt-0 m-0 z-50 flex items-center justify-center p-4 bg-[#18221E]/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="void-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="bg-white border border-[#E2E8E5] w-full max-w-md shadow-2xl overflow-hidden">
        <div className="px-5 py-4 bg-[#BA1A1A] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Ban className="w-4 h-4 shrink-0" />
            <h2 id="void-modal-title" className="text-sm font-bold tracking-tight">
              Batalkan Transaksi (Void Faktur)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Tutup dialog void"
            className="p-1 text-white/80 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-4">
          <div className="p-3 bg-[#FFF5F5] border border-[#BA1A1A]/30 text-[#93000A] text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#BA1A1A]" />
            <div className="space-y-1 leading-relaxed">
              <p className="font-semibold">Tindakan Permanen &amp; Pemulihan Stok Otomatis</p>
              <p>
                Faktur <strong>{transaction.invoiceNumber}</strong> akan ditandai sebagai{' '}
                <strong>DIBATALKAN (VOID)</strong>, dikeluarkan dari total omzet laporan, dan{' '}
                <strong>{totalQty} unit stok</strong> produk otomatis dikembalikan ke inventori
                sebagai log <em>Retur / Void</em>.
              </p>
            </div>
          </div>

          <div className="bg-[#F8FAF9] border border-[#E2E8E5] p-3 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-[#52605A]">Pelanggan</span>
              <span className="font-semibold text-[#18221E]">{transaction.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#52605A]">Kasir</span>
              <span className="text-[#18221E]">{transaction.cashierName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#52605A]">Total Faktur</span>
              <span className="font-headline font-bold text-[#18221E]">
                {formatIDR(transaction.total)}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="void-reason-input"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A]"
            >
              Alasan Pembatalan *
            </label>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_VOID_REASONS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setReason(preset)}
                  className="px-2 py-1 text-[10.5px] bg-[#F1F5F3] hover:bg-[#E2E8E5] text-[#18221E] border border-[#E2E8E5] transition-colors cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
            <textarea
              id="void-reason-input"
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="Tuliskan alasan pembatalan transaksi untuk jejak audit..."
              disabled={isSubmitting}
              className="w-full p-2.5 bg-white border border-[#E2E8E5] focus:border-[#BA1A1A] focus:outline-none text-xs text-[#18221E] placeholder:text-[#7E8E87]"
            />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-2.5 bg-[#FFF5F5] border border-[#BA1A1A]/40 text-[#93000A] text-xs flex items-center gap-2"
            >
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E2E8E5]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-9 px-4 bg-[#F1F5F3] hover:bg-[#E2E8E5] text-[#18221E] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting || trimmedReason.length < 3}
              className="h-9 px-4 bg-[#BA1A1A] hover:bg-[#93000A] disabled:bg-[#E2E8E5] disabled:text-[#7E8E87] disabled:cursor-not-allowed text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Memproses Void...' : 'Konfirmasi Void Faktur'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
