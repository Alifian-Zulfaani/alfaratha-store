import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  CreditCard,
  Landmark,
  Minus,
  Phone,
  Plus,
  Printer,
  QrCode,
  ShoppingCart,
  Tag,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { CartItem, PaymentMethod, PricingMode } from '../../types';
import { formatIDR } from '../../utils/whatsapp';
import { JAMAAH_MIN_ELIGIBLE_UNITS, PosPricingSummary } from '../../utils/pricing';
import { PAYMENT_METHOD_LABELS } from '../../utils/storeLabels';

interface PaymentOptionItem {
  id: PaymentMethod;
  label: string;
  sub: string;
  icon: React.FC<{ className?: string }>;
}

const PAYMENT_OPTIONS: readonly PaymentOptionItem[] = [
  { id: 'cash', label: PAYMENT_METHOD_LABELS.cash, sub: 'Kasir Langsung', icon: Banknote },
  { id: 'qris', label: PAYMENT_METHOD_LABELS.qris, sub: 'Scan QR', icon: QrCode },
  { id: 'transfer', label: PAYMENT_METHOD_LABELS.transfer, sub: 'BSI / BCA', icon: Landmark },
  { id: 'edc', label: PAYMENT_METHOD_LABELS.edc, sub: 'Kartu Debit', icon: CreditCard },
];

function formatQuickCashLabel(val: number): string {
  if (val >= 1_000_000) {
    const jt = val / 1_000_000;
    const formatted = Number.isInteger(jt)
      ? String(jt)
      : jt.toLocaleString('id-ID', { maximumFractionDigits: 2 });
    return `${formatted}jt`;
  }
  return `${Math.round(val / 1000)}rb`;
}

interface PosCartPanelProps {
  visibleOnMobile: boolean;
  cart: readonly CartItem[];
  pricing: PosPricingSummary;
  pricingMode: PricingMode;
  onPricingModeChange: (mode: PricingMode) => void;
  customerName: string;
  onCustomerNameChange: (val: string) => void;
  customerPhone: string;
  onCustomerPhoneChange: (val: string) => void;
  notes: string;
  onNotesChange: (val: string) => void;
  paymentMethod: PaymentMethod;
  onPaymentMethodChange: (method: PaymentMethod) => void;
  cashReceivedInput: string;
  onCashReceivedChange: (val: string) => void;
  numericCashReceived: number;
  changeAmount: number;
  isCashShort: boolean;
  errorMsg: string;
  isProcessingCheckout: boolean;
  onRequestClearCart: () => void;
  onUpdateQty: (productId: string, variantId: string, delta: number) => void;
  onCommitExactQty: (productId: string, variantId: string, parsedQty: number) => number | null;
  onRemoveItem: (productId: string, variantId: string) => void;
  onCheckout: () => void;
}

export const PosCartPanel: React.FC<PosCartPanelProps> = ({
  visibleOnMobile,
  cart,
  pricing,
  pricingMode,
  onPricingModeChange,
  customerName,
  onCustomerNameChange,
  customerPhone,
  onCustomerPhoneChange,
  notes,
  onNotesChange,
  paymentMethod,
  onPaymentMethodChange,
  cashReceivedInput,
  onCashReceivedChange,
  numericCashReceived,
  changeAmount,
  isCashShort,
  errorMsg,
  isProcessingCheckout,
  onRequestClearCart,
  onUpdateQty,
  onCommitExactQty,
  onRemoveItem,
  onCheckout,
}) => {
  const [editingQty, setEditingQty] = useState<{ key: string; value: string } | null>(null);

  const {
    totalUnits: totalUnitsInCart,
    eligibleUnits,
    fixedGrosirUnits,
    subtotal,
    discountRate,
    discount,
    grandTotal,
    qualifiesForJamaahDiscount,
    unitsNeededForJamaah,
  } = pricing;

  const quickCashOptions = useMemo(() => {
    if (grandTotal <= 0) return [50000, 100000, 200000, 500000];
    const roundUp50 = Math.ceil(grandTotal / 50000) * 50000;
    const roundUp100 = Math.ceil(grandTotal / 100000) * 100000;
    const candidates = Array.from(
      new Set([
        grandTotal,
        roundUp50 === grandTotal ? grandTotal + 50000 : roundUp50,
        roundUp100 <= roundUp50 ? roundUp50 + 50000 : roundUp100,
        Math.max(500000, roundUp100 + 100000),
      ])
    );
    return candidates.slice(0, 4);
  }, [grandTotal]);

  const handleQtyInputChange = (productId: string, variantId: string, rawValue: string) => {
    const itemKey = `${productId}-${variantId}`;
    const digitsOnly = rawValue.replace(/\D/g, '');
    if (digitsOnly === '') {
      setEditingQty({ key: itemKey, value: '' });
      return;
    }
    const parsed = parseInt(digitsOnly, 10);
    if (!Number.isFinite(parsed)) return;

    const appliedQty = onCommitExactQty(productId, variantId, parsed);
    if (appliedQty !== null) {
      setEditingQty({ key: itemKey, value: String(appliedQty) });
    }
  };

  return (
    <aside
      className={`w-full lg:w-[38%] xl:w-[36%] bg-white border-t lg:border-t-0 lg:border-l border-[#E2E8E5] flex flex-col flex-1 lg:flex-none h-full overflow-y-auto min-h-0 ${
        visibleOnMobile ? 'flex' : 'hidden lg:flex'
      }`}
    >
      {/* Cart Header & Mode Switch */}
      <div className="p-3.5 sm:p-4 bg-[#F1F5F3] border-b border-[#E2E8E5] space-y-2.5 shrink-0">
        <div className="flex items-center justify-between">
          <p className="font-headline text-sm font-bold text-[#18221E]">
            Keranjang Kasir • {totalUnitsInCart} Item
          </p>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={onRequestClearCart}
              className="text-[11px] font-semibold text-[#BA1A1A] hover:underline cursor-pointer"
            >
              Kosongkan
            </button>
          )}
        </div>

        {/* Pricing Mode Toggle (Eceran vs Jamaah) */}
        <div className="grid grid-cols-2 bg-[#E2E8E5] p-1 gap-1">
          <button
            type="button"
            onClick={() => onPricingModeChange('eceran')}
            className={`py-1.5 text-[10.5px] font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
              pricingMode === 'eceran'
                ? 'bg-[#18221E] text-white'
                : 'text-[#52605A] hover:text-[#18221E]'
            }`}
          >
            Eceran / Walk-In
          </button>
          <button
            type="button"
            onClick={() => onPricingModeChange('jamaah')}
            className={`py-1.5 text-[10.5px] font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
              pricingMode === 'jamaah'
                ? 'bg-[#3A6B5C] text-white'
                : 'text-[#52605A] hover:text-[#18221E]'
            }`}
          >
            Harga Jamaah (-20% Min. {JAMAAH_MIN_ELIGIBLE_UNITS})
          </button>
        </div>

        {pricingMode === 'jamaah' && (
          <div
            className={`px-2.5 py-1.5 text-[10.5px] border leading-snug ${
              qualifiesForJamaahDiscount
                ? 'bg-[#E6EFEA] border-[#3A6B5C]/30 text-[#2C5246]'
                : 'bg-[#FBF7F0] border-[#8C6D46]/30 text-[#6F5330]'
            }`}
          >
            {cart.length === 0 ? (
              <span>
                Diskon Jamaah -20% berlaku untuk belanja item reguler minimal {JAMAAH_MIN_ELIGIBLE_UNITS} unit (varian grosir pakai tarif tetap).
              </span>
            ) : eligibleUnits === 0 && fixedGrosirUnits > 0 ? (
              <span>
                Keranjang hanya berisi varian Grosir Tetap (sudah bertarif grosir tanpa potongan % tambahan).
              </span>
            ) : qualifiesForJamaahDiscount ? (
              <span>
                Diskon Jamaah -20% aktif untuk {eligibleUnits} unit item reguler
                {fixedGrosirUnits > 0
                  ? ` (${fixedGrosirUnits} unit grosir pakai tarif tetap)`
                  : ''}
                .
              </span>
            ) : (
              <span>
                Baru {eligibleUnits}/{JAMAAH_MIN_ELIGIBLE_UNITS} unit item reguler. Tambah{' '}
                <strong>{unitsNeededForJamaah} unit</strong> lagi untuk aktifkan diskon -20%.
              </span>
            )}
          </div>
        )}

        {/* Customer Inputs */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 bg-white border border-[#E2E8E5] px-3 py-1.5 focus-within:border-[#3A6B5C]">
            <UserCheck className="w-4 h-4 text-[#3A6B5C] shrink-0" />
            <input
              id="pos-customer-name"
              name="customerName"
              type="text"
              value={customerName}
              onChange={(e) => onCustomerNameChange(e.target.value)}
              placeholder="Nama Pelanggan / Rombongan KBIH..."
              aria-label="Nama pelanggan atau rombongan"
              className="w-full text-xs text-[#18221E] placeholder:text-[#7E8E87] focus:outline-none bg-transparent"
            />
          </div>
          <div className="flex items-center gap-2 bg-white border border-[#E2E8E5] px-3 py-1.5 focus-within:border-[#3A6B5C]">
            <Phone className="w-3.5 h-3.5 text-[#7E8E87] shrink-0" />
            <input
              id="pos-customer-phone"
              name="customerPhone"
              type="tel"
              value={customerPhone}
              onChange={(e) => onCustomerPhoneChange(e.target.value)}
              placeholder="No. Telp / WA Pelanggan (opsional, untuk kirim struk)..."
              aria-label="Nomor telepon atau WhatsApp pelanggan"
              className="w-full text-xs text-[#18221E] placeholder:text-[#7E8E87] focus:outline-none bg-transparent"
            />
          </div>
        </div>
      </div>

      {/* Error Feedback Banner */}
      {errorMsg && (
        <div
          role="alert"
          className="mx-3.5 mt-3 p-2.5 bg-[#FFF5F5] border border-[#BA1A1A]/30 text-[#93000A] text-xs flex items-start gap-2 shrink-0"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Cart Items List */}
      <div className="p-3.5 sm:p-4 space-y-2.5 flex-1">
        {cart.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-6 text-[#52605A]">
            <ShoppingCart className="w-7 h-7 text-[#C3C8C4] mb-1.5" />
            <p className="text-xs font-semibold text-[#18221E]">Keranjang Masih Kosong</p>
            <p className="text-[11px] mt-0.5 max-w-[220px]">
              Klik tombol &ldquo;Tambah&rdquo; pada produk untuk memulai transaksi.
            </p>
          </div>
        ) : (
          cart.map((item) => {
            const itemKey = `${item.productId}-${item.variantId}`;
            return (
              <div
                key={itemKey}
                className="bg-[#F8FAF9] border border-[#E2E8E5] p-2.5 flex flex-col gap-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#18221E] leading-tight truncate">
                      {item.productName}
                    </p>
                    <p className="text-[10.5px] text-[#52605A] mt-0.5 flex flex-wrap items-center gap-1.5">
                      <span>
                        {item.variantLabel} • {formatIDR(item.unitPrice)} (Sisa: {item.maxStock})
                      </span>
                      {item.isGrosirFixed && (
                        <span className="px-1.5 py-0.5 bg-[#F5EFE6] text-[#6F5330] text-[9.5px] font-semibold uppercase">
                          Tarif Grosir Tetap
                        </span>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.productId, item.variantId)}
                    aria-label={`Hapus ${item.productName} dari keranjang`}
                    className="text-[#7E8E87] hover:text-[#BA1A1A] p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center border border-[#E2E8E5] bg-white">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.productId, item.variantId, -1)}
                      aria-label="Kurangi jumlah"
                      className="w-7 h-7 flex items-center justify-center text-[#18221E] hover:bg-[#F1F5F3] cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <input
                      id={`pos-cart-qty-${item.variantId}`}
                      name={`cartQty_${item.variantId}`}
                      type="text"
                      inputMode="numeric"
                      aria-label={`Jumlah ${item.productName} ${item.variantLabel}`}
                      value={
                        editingQty?.key === itemKey
                          ? editingQty.value
                          : String(item.quantity)
                      }
                      onFocus={(e) => {
                        e.currentTarget.select();
                        setEditingQty({
                          key: itemKey,
                          value: String(item.quantity),
                        });
                      }}
                      onChange={(e) =>
                        handleQtyInputChange(item.productId, item.variantId, e.target.value)
                      }
                      onBlur={() => setEditingQty(null)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.currentTarget.blur();
                        }
                      }}
                      className="w-11 h-7 text-center text-xs font-mono font-semibold text-[#18221E] border-x border-[#E2E8E5] bg-white focus:outline-none focus:bg-[#F8FAF9]"
                    />
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.productId, item.variantId, 1)}
                      aria-label="Tambah jumlah"
                      className="w-7 h-7 flex items-center justify-center text-[#18221E] hover:bg-[#F1F5F3] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  <span className="font-headline text-sm font-bold text-[#18221E]">
                    {formatIDR(item.unitPrice * item.quantity)}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Checkout Calculator Footer */}
      <div className="p-3.5 sm:p-4 bg-[#F8FAF9] border-t border-[#E2E8E5] space-y-2.5 shrink-0">
        {/* Subtotal & Discount Summary */}
        <div className="space-y-1 text-xs">
          <div className="flex justify-between text-[#52605A]">
            <span>Subtotal ({totalUnitsInCart} unit)</span>
            <span className="font-mono font-medium text-[#18221E]">
              {formatIDR(subtotal)}
            </span>
          </div>

          {discount > 0 && (
            <div className="flex justify-between text-[#3A6B5C] font-medium">
              <span className="flex items-center gap-1">
                <Tag className="w-3 h-3" />
                Diskon Jamaah ({Math.round(discountRate * 100)}% item reguler)
              </span>
              <span className="font-mono">-{formatIDR(discount)}</span>
            </div>
          )}

          <div className="flex justify-between items-baseline pt-1.5 border-t border-[#E2E8E5]">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#52605A]">
              Total Tagihan
            </span>
            <span className="font-headline text-lg sm:text-xl font-bold text-[#18221E]">
              {formatIDR(grandTotal)}
            </span>
          </div>
        </div>

        {/* Payment Method Grid */}
        <div>
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#52605A] mb-1">
            Metode Pembayaran
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {PAYMENT_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = paymentMethod === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onPaymentMethodChange(opt.id)}
                  className={`p-2 border text-left flex items-center gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#18221E] text-white border-[#18221E]'
                      : 'bg-white text-[#18221E] border-[#E2E8E5] hover:border-[#3A6B5C]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <div className="min-w-0 leading-tight">
                    <span className="block text-[10.5px] font-bold uppercase truncate">
                      {opt.label}
                    </span>
                    <span
                      className={`block text-[9.5px] truncate ${
                        active ? 'text-[#BEC9C3]' : 'text-[#52605A]'
                      }`}
                    >
                      {opt.sub}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Cash Received & Change Calculator */}
        {paymentMethod === 'cash' && (
          <div className="bg-white border border-[#E2E8E5] p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="cash-received"
                className="text-[10.5px] font-semibold uppercase tracking-wider text-[#52605A]"
              >
                Uang Diterima
              </label>
              <input
                id="cash-received"
                name="cashReceived"
                type="number"
                min={0}
                value={cashReceivedInput}
                onChange={(e) => onCashReceivedChange(e.target.value)}
                placeholder="0"
                className="w-36 h-8 px-2 text-right font-mono text-sm font-bold text-[#18221E] bg-[#F8FAF9] border border-[#E2E8E5] focus:border-[#3A6B5C] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-4 gap-1">
              {quickCashOptions.map((val, idx) => (
                <button
                  key={`${val}-${idx}`}
                  type="button"
                  onClick={() => onCashReceivedChange(String(val))}
                  className="py-1 px-1 bg-[#F1F5F3] hover:bg-[#3A6B5C] hover:text-white border border-[#E2E8E5] text-[10px] font-mono font-semibold text-[#18221E] transition-colors cursor-pointer truncate"
                >
                  {idx === 0 && grandTotal > 0 ? 'Uang Pas' : formatQuickCashLabel(val)}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between pt-1.5 border-t border-[#E2E8E5] text-xs">
              <span className="text-[#52605A] font-medium">Kembalian</span>
              {isCashShort ? (
                <span className="font-mono font-semibold text-[#BA1A1A]">
                  Kurang {formatIDR(grandTotal - numericCashReceived)}
                </span>
              ) : (
                <span className="font-mono font-bold text-[#3A6B5C] flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {formatIDR(changeAmount)}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Notes (compact) */}
        <input
          id="pos-order-notes"
          name="orderNotes"
          type="text"
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="Catatan pesanan (opsional)..."
          aria-label="Catatan pesanan"
          className="w-full h-8 px-2.5 bg-white border border-[#E2E8E5] text-xs text-[#18221E] placeholder:text-[#7E8E87] focus:outline-none focus:border-[#3A6B5C]"
        />

        {/* Primary Checkout Button */}
        <button
          type="button"
          onClick={onCheckout}
          disabled={cart.length === 0 || isProcessingCheckout}
          className={`w-full h-11 font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors ${
            cart.length === 0 || isProcessingCheckout
              ? 'bg-[#E2E8E5] text-[#7E8E87] cursor-not-allowed'
              : 'bg-[#3A6B5C] hover:bg-[#2E5649] text-white cursor-pointer'
          }`}
        >
          <Printer className="w-4 h-4" />
          <span>
            {isProcessingCheckout
              ? 'Memproses Transaksi...'
              : 'Selesaikan Transaksi & Struk (F9)'}
          </span>
        </button>
      </div>
    </aside>
  );
};
