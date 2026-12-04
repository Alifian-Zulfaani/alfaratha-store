import React, { useEffect } from 'react';
import { X, Printer, CheckCircle2, Ban } from 'lucide-react';
import { TransactionRecord } from '../../types';
import { formatIDR, normalizeWhatsAppPhone } from '../../utils/whatsapp';
import { WhatsAppIcon } from '../ui/WhatsAppIcon';
import { BrandLogo } from '../ui/BrandLogo';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';

interface ReceiptModalProps {
  transaction: TransactionRecord | null;
  onClose: () => void;
}

const PAYMENT_LABEL: Record<TransactionRecord['paymentMethod'], string> = {
  cash: 'Tunai / Cash',
  qris: 'QRIS Dinamis',
  transfer: 'Transfer Bank',
  edc: 'Debit EDC',
};

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ transaction, onClose }) => {
  const { siteContent } = useStore();
  const { toast } = useToast();
  const { general } = siteContent;

  useEffect(() => {
    if (!transaction) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [transaction, onClose]);

  if (!transaction) return null;

  const isVoided = transaction.status === 'voided';
  const formattedDate = `${new Date(transaction.timestamp).toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    dateStyle: 'medium',
    timeStyle: 'short',
  })} WIB`;
  const formattedVoidDate = transaction.voidedAt
    ? `${new Date(transaction.voidedAt).toLocaleString('id-ID', {
        timeZone: 'Asia/Jakarta',
        dateStyle: 'medium',
        timeStyle: 'short',
      })} WIB`
    : null;
  const normalizedCustomerWa = normalizeWhatsAppPhone(transaction.customerPhone);

  const handlePrint = () => {
    toast.info(`Menyiapkan pratinjau cetak struk ${transaction.invoiceNumber}...`, {
      title: 'Cetak Struk',
      durationMs: 2200,
    });
    window.print();
  };

  const discountPct =
    transaction.discount > 0 && transaction.subtotal > 0
      ? Math.round((transaction.discount / transaction.subtotal) * 100)
      : 0;

  const buildWhatsAppReceiptUrl = () => {
    const itemsText = transaction.items
      .map(
        (item) =>
          `• ${item.productName} (${item.variantLabel}) x${item.quantity} = ${formatIDR(
            item.lineTotal
          )}`
      )
      .join('\n');

    const statusLine = isVoided
      ? `*STATUS: TRANSAKSI DIBATALKAN (VOID)*\n` +
        (transaction.voidReason ? `Alasan: ${transaction.voidReason}\n` : '')
      : '';

    const msg =
      `*STRUK DIGITAL ${general.storeName.toUpperCase()}*\n` +
      statusLine +
      `No. Faktur: ${transaction.invoiceNumber}\n` +
      `Tanggal: ${formattedDate}\n` +
      `Pelanggan: ${transaction.customerName}\n` +
      (transaction.customerPhone ? `No. Telp/WA: ${transaction.customerPhone}\n` : '') +
      `Kasir: ${transaction.cashierName}\n` +
      `Mode Harga: ${transaction.pricingMode === 'jamaah' ? 'Paket Jamaah' : 'Eceran / Retail'}\n` +
      `--------------------------------\n` +
      `${itemsText}\n` +
      `--------------------------------\n` +
      `Subtotal: ${formatIDR(transaction.subtotal)}\n` +
      (transaction.discount > 0
        ? `Diskon Paket Jamaah${discountPct > 0 ? ` (${discountPct}%)` : ''}: -${formatIDR(transaction.discount)}\n`
        : '') +
      `*TOTAL TAGIHAN: ${formatIDR(transaction.total)}*\n` +
      `Metode: ${PAYMENT_LABEL[transaction.paymentMethod]} (${isVoided ? 'DIBATALKAN / VOID' : 'LUNAS'})\n` +
      (transaction.paymentMethod === 'cash'
        ? `Tunai Diterima: ${formatIDR(transaction.cashReceived)}\nKembalian: ${formatIDR(
            transaction.changeAmount
          )}\n`
        : `Nominal Dibayar: ${formatIDR(transaction.cashReceived)}\n`) +
      (transaction.notes ? `Catatan: ${transaction.notes}\n` : '') +
      `\nJazakumullahu Khairan. Semoga berkah & menjadi oleh-oleh yang dinanti keluarga.`;

    return normalizedCustomerWa
      ? `https://wa.me/${normalizedCustomerWa}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div
      className="fixed inset-0 !mt-0 m-0 z-50 flex items-center justify-center p-4 bg-[#18221E]/60 backdrop-blur-sm print:static print:bg-white print:p-0 print:backdrop-blur-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-[#E2E8E5] shadow-[0_8px_32px_rgba(24,34,30,0.16)] w-full max-w-md max-h-[92vh] flex flex-col overflow-hidden print:shadow-none print:border-0 print:max-h-none print:overflow-visible">
        {/* Modal Top Bar (hidden on print) */}
        <div className="px-5 py-3.5 bg-[#F1F5F3] border-b border-[#E2E8E5] flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-2 text-[#2C5246]">
            <CheckCircle2 className="w-5 h-5 text-[#3A6B5C]" />
            <h2 id="receipt-modal-title" className="font-headline text-sm font-semibold">
              Transaksi Selesai • Struk Digital
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal struk"
            className="w-8 h-8 flex items-center justify-center bg-white border border-[#E2E8E5] text-[#52605A] hover:text-[#18221E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Printable Receipt Body */}
        <div
          id="receipt-print-root"
          className="p-4 sm:p-6 overflow-y-auto flex-1 font-sans text-xs text-[#18221E] print:overflow-visible print:p-2"
        >
          <div className="text-center pb-4 border-b border-dashed border-[#C3C8C4]">
            <BrandLogo
              alt={`Logo ${general.storeName}`}
              size="lg"
              surface="light"
              className="mx-auto mb-2"
            />
            <h3 className="font-headline text-base font-bold tracking-tight uppercase">
              {general.storeName}
            </h3>
            <p className="text-[11px] text-[#52605A]">
              Kurma Pilihan &amp; Oleh-Oleh Haji Umroh
            </p>
            <p className="text-[10px] text-[#52605A] mt-0.5">
              {general.storeName} • WA: {general.whatsappDisplay}
            </p>
          </div>

          {isVoided && (
            <div className="my-3 p-2.5 bg-red-50 border-2 border-red-600 text-center space-y-0.5">
              <div className="inline-flex items-center justify-center gap-1.5 text-red-700 font-extrabold text-[11px] uppercase tracking-wider">
                <Ban className="w-3.5 h-3.5" />
                <span>TRANSAKSI DIBATALKAN (VOID)</span>
              </div>
              {transaction.voidedByName && (
                <p className="text-[10.5px] text-red-700">
                  Oleh: {transaction.voidedByName}
                  {formattedVoidDate ? ` • ${formattedVoidDate}` : ''}
                </p>
              )}
              {transaction.voidReason && (
                <p className="text-[10.5px] text-red-800 italic">
                  Alasan: &ldquo;{transaction.voidReason}&rdquo;
                </p>
              )}
            </div>
          )}

          {/* Transaction Metadata */}
          <div className="py-3 border-b border-dashed border-[#C3C8C4] space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span className="text-[#52605A]">No. Faktur</span>
              <span className="font-mono font-semibold">{transaction.invoiceNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#52605A]">Waktu</span>
              <span>{formattedDate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#52605A]">Kasir</span>
              <span>{transaction.cashierName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#52605A]">Pelanggan</span>
              <span className="font-medium text-right max-w-[60%] truncate">
                {transaction.customerName}
              </span>
            </div>
            {transaction.customerPhone && (
              <div className="flex justify-between">
                <span className="text-[#52605A]">No. WA</span>
                <span className="font-mono text-right">{transaction.customerPhone}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#52605A]">Mode Harga</span>
              <span className="uppercase font-semibold text-[#3A6B5C]">
                {transaction.pricingMode === 'jamaah' ? 'Paket Jamaah' : 'Eceran / Retail'}
              </span>
            </div>
          </div>

          {/* Itemized Lines */}
          <div className="py-3 border-b border-dashed border-[#C3C8C4] space-y-2.5">
            {transaction.items.map((item) => (
              <div key={`${item.productId}-${item.variantId}`} className="flex flex-col">
                <div className="flex justify-between gap-2 font-medium">
                  <span>
                    {item.productName} ({item.variantLabel})
                  </span>
                  <span className="font-mono shrink-0">{formatIDR(item.lineTotal)}</span>
                </div>
                <span className="text-[10.5px] text-[#52605A] font-mono">
                  {item.quantity} x {formatIDR(item.unitPrice)} • {item.sku}
                </span>
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="py-3 border-b border-dashed border-[#C3C8C4] space-y-1.5 text-[11.5px]">
            <div className="flex justify-between text-[#52605A]">
              <span>Subtotal</span>
              <span className="font-mono">{formatIDR(transaction.subtotal)}</span>
            </div>
            {transaction.discount > 0 && (
              <div className="flex justify-between text-[#3A6B5C] font-medium">
                <span>
                  Diskon Paket Jamaah{discountPct > 0 ? ` (${discountPct}%)` : ''}
                </span>
                <span className="font-mono">-{formatIDR(transaction.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-bold text-[#18221E] pt-1 border-t border-[#E2E8E5]">
              <span>TOTAL TAGIHAN</span>
              <span className="font-headline">{formatIDR(transaction.total)}</span>
            </div>
            <div className="flex justify-between text-[#52605A] pt-1">
              <span>Metode Pembayaran</span>
              <span className="font-semibold text-[#18221E]">
                {PAYMENT_LABEL[transaction.paymentMethod]}
              </span>
            </div>
            {transaction.paymentMethod === 'cash' ? (
              <>
                <div className="flex justify-between text-[#52605A]">
                  <span>Tunai Diterima</span>
                  <span className="font-mono">{formatIDR(transaction.cashReceived)}</span>
                </div>
                <div className="flex justify-between font-semibold text-[#2C5246]">
                  <span>Kembalian</span>
                  <span className="font-mono">{formatIDR(transaction.changeAmount)}</span>
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-between text-[#52605A]">
                  <span>Nominal Dibayar ({PAYMENT_LABEL[transaction.paymentMethod]})</span>
                  <span className="font-mono">{formatIDR(transaction.cashReceived)}</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span className={isVoided ? 'text-red-700' : 'text-[#2C5246]'}>
                    Status Pembayaran
                  </span>
                  <span className={isVoided ? 'text-red-700 font-bold' : 'text-[#2C5246]'}>
                    {isVoided ? 'DIBATALKAN (VOID)' : 'LUNAS'}
                  </span>
                </div>
              </>
            )}
          </div>

          {transaction.notes && (
            <div className="py-2.5 border-b border-dashed border-[#C3C8C4] text-[11px] text-[#52605A]">
              <span className="font-semibold text-[#18221E]">Catatan: </span>
              {transaction.notes}
            </div>
          )}

          <div className="pt-4 text-center text-[10.5px] text-[#52605A] space-y-0.5">
            <p className="font-semibold text-[#18221E]">Jazakumullahu Khairan Katsiran</p>
            <p>Terima kasih telah berbelanja • Simpan di tempat sejuk &amp; tertutup</p>
          </div>
        </div>

        {/* Modal Footer Actions (hidden on print) */}
        <div className="p-4 bg-[#F8FAF9] border-t border-[#E2E8E5] grid grid-cols-2 gap-2.5 print:hidden">
          <button
            type="button"
            onClick={handlePrint}
            className="h-10 bg-[#18221E] hover:bg-[#26332E] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Struk</span>
          </button>

          <a
            href={buildWhatsAppReceiptUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="h-10 bg-[#3A6B5C] hover:bg-[#2E5649] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <WhatsAppIcon className="w-4 h-4 text-white" />
            <span>{normalizedCustomerWa ? 'Kirim ke WA Pelanggan' : 'Kirim ke WA'}</span>
          </a>
        </div>
      </div>
    </div>
  );
};
