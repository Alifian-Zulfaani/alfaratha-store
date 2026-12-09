import React from 'react';
import { formatIndonesianDate } from '../../utils/dateFormat';

interface ProductVariantFieldsProps {
  isEditing: boolean;
  isAddingVariant: boolean;
  canViewFinancials: boolean;
  variantLabel: string;
  onVariantLabelChange: (value: string) => void;
  sku: string;
  onSkuChange: (value: string) => void;
  costPrice: string;
  onCostPriceChange: (value: string) => void;
  price: string;
  onPriceChange: (value: string) => void;
  expiredDate: string;
  onExpiredDateChange: (value: string) => void;
  stock: string;
  onStockChange: (value: string) => void;
  minStock: string;
  onMinStockChange: (value: string) => void;
  isGrosirFixed: boolean;
  onIsGrosirFixedChange: (value: boolean) => void;
}

export const ProductVariantFields: React.FC<ProductVariantFieldsProps> = ({
  isEditing,
  isAddingVariant,
  canViewFinancials,
  variantLabel,
  onVariantLabelChange,
  sku,
  onSkuChange,
  costPrice,
  onCostPriceChange,
  price,
  onPriceChange,
  expiredDate,
  onExpiredDateChange,
  stock,
  onStockChange,
  minStock,
  onMinStockChange,
  isGrosirFixed,
  onIsGrosirFixedChange,
}) => (
  <div className="pt-3 border-t border-[#E2E8E5] space-y-3">
    <p className="text-[11px] font-bold uppercase tracking-wider text-[#3A6B5C]">
      {isEditing
        ? 'Spesifikasi Varian & SKU Ini'
        : isAddingVariant
        ? 'Detail Varian Kemasan Baru'
        : 'Spesifikasi Varian Kemasan Awal'}
    </p>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label
          htmlFor="prod-variant-label"
          className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
        >
          Varian Kemasan
        </label>
        <input
          id="prod-variant-label"
          name="variantLabel"
          type="text"
          required
          value={variantLabel}
          onChange={(e) => onVariantLabelChange(e.target.value)}
          placeholder="250g, 500g, 1kg, 1 Dus, Galon 5L"
          className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
        />
      </div>

      <div>
        <label
          htmlFor="prod-sku"
          className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
        >
          Kode SKU
        </label>
        <input
          id="prod-sku"
          name="sku"
          type="text"
          required
          value={sku}
          onChange={(e) => onSkuChange(e.target.value)}
          className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm font-mono text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
        />
      </div>

      {canViewFinancials && (
        <div>
          <label
            htmlFor="prod-cost-price"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
          >
            Harga Modal (IDR)
          </label>
          <input
            id="prod-cost-price"
            name="costPrice"
            type="number"
            min={0}
            required
            value={costPrice}
            onChange={(e) => onCostPriceChange(e.target.value)}
            className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm font-mono text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
          />
        </div>
      )}

      <div>
        <label
          htmlFor="prod-sell-price"
          className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
        >
          Harga Jual Retail (IDR)
        </label>
        <input
          id="prod-sell-price"
          name="price"
          type="number"
          min={0}
          required
          value={price}
          onChange={(e) => onPriceChange(e.target.value)}
          className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm font-mono text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
        />
      </div>

      <div>
        <label
          htmlFor="prod-expired-date"
          className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
        >
          Tanggal Kadaluarsa (Exp. Date)
        </label>
        <input
          id="prod-expired-date"
          name="expiredDate"
          type="date"
          required
          value={expiredDate}
          onChange={(e) => onExpiredDateChange(e.target.value)}
          className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
        />
        <p className="text-[10.5px] text-[#52605A] mt-1">
          Format tampilan:{' '}
          <span className="font-medium text-[#18221E]">{formatIndonesianDate(expiredDate)}</span>
        </p>
      </div>

      {!isEditing && (
        <div>
          <label
            htmlFor="prod-initial-stock"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
          >
            Stok Awal (Unit)
          </label>
          <input
            id="prod-initial-stock"
            name="stock"
            type="number"
            min={0}
            required
            value={stock}
            onChange={(e) => onStockChange(e.target.value)}
            className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm font-mono text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
          />
        </div>
      )}

      <div>
        <label
          htmlFor="prod-min-stock"
          className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
        >
          Ambang Peringatan Stok (Min. Stok)
        </label>
        <input
          id="prod-min-stock"
          name="minStock"
          type="number"
          min={1}
          required
          value={minStock}
          onChange={(e) => onMinStockChange(e.target.value)}
          className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm font-mono text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
        />
      </div>

      <div className="sm:col-span-2">
        <label
          htmlFor="prod-grosir-fixed"
          className="flex items-start gap-2.5 p-3 bg-[#F8FAF9] border border-[#E2E8E5] cursor-pointer hover:border-[#3A6B5C]/60 transition-colors"
        >
          <input
            id="prod-grosir-fixed"
            name="isGrosirFixed"
            type="checkbox"
            checked={isGrosirFixed}
            onChange={(e) => onIsGrosirFixedChange(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-[#3A6B5C] shrink-0"
          />
          <span className="text-xs text-[#18221E] leading-snug">
            <strong className="block font-semibold">
              Tarif Grosir / Kartonan Tetap
            </strong>
            <span className="text-[11px] text-[#52605A]">
              Centang jika varian ini sudah memakai harga grosir khusus (misal Paket Min. 20 / Kartonan) agar tidak terpotong diskon -20% lagi di Kasir POS.
            </span>
          </span>
        </label>
      </div>
    </div>
  </div>
);
