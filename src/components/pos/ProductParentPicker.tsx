import React from 'react';
import { NormalizedProduct } from '../../types';
import { formatIDR } from '../../utils/whatsapp';

interface ProductParentPickerProps {
  sortedProducts: NormalizedProduct[];
  selectedParent: NormalizedProduct | undefined;
  onSelectParent: (parentId: string) => void;
}

export const ProductParentPicker: React.FC<ProductParentPickerProps> = ({
  sortedProducts,
  selectedParent,
  onSelectParent,
}) => {
  if (sortedProducts.length === 0) {
    return (
      <div className="p-4 bg-[#FFF5F5] border border-[#BA1A1A]/30 text-[#93000A]">
        Belum ada produk induk di inventori. Gunakan tab &ldquo;Produk Induk Baru&rdquo; terlebih dahulu.
      </div>
    );
  }

  return (
    <div className="space-y-3 p-3.5 bg-[#F8FAF9] border border-[#E2E8E5]">
      <div>
        <label
          htmlFor="parent-product-select"
          className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
        >
          Pilih Produk Induk
        </label>
        <select
          id="parent-product-select"
          name="parentProductId"
          value={selectedParent?.id || ''}
          onChange={(e) => onSelectParent(e.target.value)}
          className="w-full h-10 px-3 bg-white border border-[#E2E8E5] text-sm font-medium text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
        >
          {sortedProducts.map((prod) => (
            <option key={prod.id} value={prod.id}>
              {prod.name} ({prod.variants.length} varian)
            </option>
          ))}
        </select>
      </div>

      {selectedParent && (
        <div className="pt-2 border-t border-[#E2E8E5] space-y-2">
          <div className="flex items-center gap-3">
            <img
              src={selectedParent.imageUrl}
              alt={selectedParent.name}
              width={44}
              height={44}
              decoding="async"
              className="w-11 h-11 object-cover border border-[#E2E8E5] bg-[#F1F5F3] shrink-0"
            />
            <div className="min-w-0">
              <p className="font-semibold text-[#18221E] truncate">
                {selectedParent.name}
              </p>
              <p className="text-[11px] text-[#52605A] truncate">
                Asal: {selectedParent.origin}
              </p>
            </div>
          </div>

          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#52605A] mb-1.5">
              Varian SKU yang Sudah Terdaftar ({selectedParent.variants.length}):
            </p>
            <div className="flex flex-wrap gap-1.5">
              {selectedParent.variants.map((v) => (
                <span
                  key={v.id}
                  className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-[#E2E8E5] text-[10.5px] text-[#18221E]"
                >
                  <span className="font-mono font-semibold text-[#3A6B5C]">{v.sku}</span>
                  <span>•</span>
                  <span>{v.label}</span>
                  <span className="text-[#52605A]">({formatIDR(v.price)})</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
