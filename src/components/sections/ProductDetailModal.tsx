import React from 'react';
import { X, Star, MapPin, CheckCircle2, Layers } from 'lucide-react';
import { NormalizedProduct } from '../../types';
import { formatIDR, generateWhatsAppUrl } from '../../utils/whatsapp';
import { WhatsAppIcon } from '../ui/WhatsAppIcon';
import { useAccessibleModal } from '../../hooks/useAccessibleModal';

interface ProductDetailModalProps {
  product: NormalizedProduct | null;
  selectedVariantIndex: number;
  whatsappNumber: string;
  onSelectVariant: (productId: string, variantIndex: number) => void;
  onClose: () => void;
}

const CATEGORY_LABEL_MAP: Record<NormalizedProduct['category'], string> = {
  kurma: 'Kurma Premium',
  'kismis-kacang': 'Kacang & Kismis',
  'cokelat-gift': 'Cokelat & Suvenir',
  'zamzam-herbal': 'Air Zamzam & Herbal',
  paket: 'Paket Oleh-Oleh',
};

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  selectedVariantIndex,
  whatsappNumber,
  onSelectVariant,
  onClose,
}) => {
  const modalRef = useAccessibleModal<HTMLDivElement>({
    isOpen: Boolean(product),
    onClose,
  });

  if (!product) return null;

  const safeIdx =
    selectedVariantIndex >= 0 && selectedVariantIndex < product.variants.length
      ? selectedVariantIndex
      : 0;
  const activeVariant = product.variants[safeIdx] || product.variants[0];
  const isOutOfStock = activeVariant.stock <= 0 || !activeVariant.inStock;
  const isLowStock = !isOutOfStock && activeVariant.stock <= activeVariant.minStock;
  const waUrl = generateWhatsAppUrl({
    productName: product.name,
    variantLabel: activeVariant.label,
    price: activeVariant.price,
    phone: whatsappNumber,
  });

  return (
    <div
      className="fixed inset-0 !mt-0 m-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#18221E]/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="bg-white border border-[#E2E8E5] shadow-[0_12px_36px_rgba(24,34,30,0.2)] w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden focus:outline-none"
      >
        {/* Header Strip */}
        <div className="px-4 sm:px-5 py-3 bg-[#F1F5F3] border-b border-[#E2E8E5] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Layers className="w-4 h-4 text-[#3A6B5C] shrink-0" />
            <span className="text-label-caps uppercase text-[#3A6B5C] truncate">
              {CATEGORY_LABEL_MAP[product.category]} • {product.badgeText || 'Pilihan Toko'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail produk"
            className="w-8 h-8 flex items-center justify-center bg-white border border-[#E2E8E5] text-[#52605A] hover:text-[#18221E] cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-4 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Left Column: Image & Origin */}
          <div className="md:col-span-5 flex flex-col gap-3">
            <div className="relative aspect-[4/3] bg-[#F1F5F3] border border-[#E2E8E5] overflow-hidden">
              <img
                src={product.imageUrl}
                alt={product.name}
                className="w-full h-full object-cover"
                onError={(ev) => {
                  ev.currentTarget.src = '/images/ajwa.webp';
                }}
              />
              <div className="absolute bottom-2 left-2 bg-[#18221E]/90 text-white px-2.5 py-1 text-[11px] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#E6C093]" />
                <span>{product.origin}</span>
              </div>
            </div>

            <div className="p-3 bg-[#F8FAF9] border border-[#E2E8E5] text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[#52605A]">Penilaian Pelanggan</span>
                <span className="flex items-center gap-1 font-semibold text-[#18221E]">
                  <Star className="w-3.5 h-3.5 fill-[#C4841D] text-[#C4841D]" />
                  {product.rating.toFixed(1)} ({product.reviewsCount})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#52605A]">Status Varian Ini</span>
                <span
                  className={`font-semibold ${
                    isOutOfStock
                      ? 'text-[#BA1A1A]'
                      : isLowStock
                      ? 'text-[#6F5330]'
                      : 'text-[#3A6B5C]'
                  }`}
                >
                  {isOutOfStock
                    ? 'Stok Habis'
                    : isLowStock
                    ? `Terbatas (${activeVariant.stock} unit)`
                    : `Ready (${activeVariant.stock} unit)`}
                </span>
              </div>
              {activeVariant.storageLocation && (
                <div className="flex items-center justify-between">
                  <span className="text-[#52605A]">Penyimpanan</span>
                  <span className="font-medium text-[#18221E]">{activeVariant.storageLocation}</span>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Info, Features & Variant Selector */}
          <div className="md:col-span-7 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div>
                <h2
                  id="product-detail-title"
                  className="font-headline text-xl sm:text-2xl font-bold text-[#18221E] leading-tight"
                >
                  {product.name}
                </h2>
                <p className="text-xs sm:text-sm text-[#52605A] leading-relaxed mt-2">
                  {product.description}
                </p>
              </div>

              {product.features && product.features.length > 0 && (
                <div className="pt-2 border-t border-[#E2E8E5]">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#3A6B5C] mb-1.5">
                    Keunggulan &amp; Standar Kemasan
                  </p>
                  <ul className="space-y-1.5">
                    {product.features.map((feat, fIdx) => (
                      <li key={fIdx} className="flex items-start gap-2 text-xs text-[#18221E]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#3A6B5C] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pt-2 border-t border-[#E2E8E5]">
                <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#52605A] mb-2">
                  Pilih Kemasan &amp; Harga ({product.variants.length} opsi):
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {product.variants.map((v, idx) => {
                    const isSelected = idx === safeIdx;
                    const varOut = v.stock <= 0 || !v.inStock;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => onSelectVariant(product.id, idx)}
                        className={`p-2 text-left border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                          isSelected
                            ? 'bg-[#18221E] text-white border-[#18221E]'
                            : 'bg-[#F8FAF9] text-[#18221E] border-[#E2E8E5] hover:border-[#18221E]'
                        } ${varOut && !isSelected ? 'opacity-70' : ''}`}
                      >
                        <div className="min-w-0">
                          <span
                            className={`block text-xs font-semibold truncate ${
                              varOut ? 'line-through' : ''
                            }`}
                          >
                            {v.label}
                          </span>
                          <span
                            className={`block text-[10px] ${
                              isSelected
                                ? varOut
                                  ? 'text-[#FCA5A5]'
                                  : 'text-[#B9EEDA]'
                                : varOut
                                ? 'text-[#BA1A1A]'
                                : 'text-[#52605A]'
                            }`}
                          >
                            {varOut ? 'Stok habis' : `${formatIDR(v.price)}`}
                          </span>
                        </div>
                        {v.isGrosirFixed && (
                          <span
                            className={`text-[9px] font-semibold uppercase px-1.5 py-0.5 shrink-0 ${
                              isSelected
                                ? 'bg-white/15 text-white'
                                : 'bg-[#F5EFE6] text-[#6F5330]'
                            }`}
                          >
                            Grosir
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bottom Price & CTA */}
            <div className="pt-3 border-t border-[#E2E8E5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[10px] uppercase tracking-wider font-semibold text-[#52605A] block">
                  Harga {activeVariant.label}
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="font-headline text-xl font-bold text-[#18221E]">
                    {formatIDR(activeVariant.price)}
                  </span>
                  {activeVariant.originalPrice && (
                    <span className="text-xs text-[#52605A] line-through">
                      {formatIDR(activeVariant.originalPrice)}
                    </span>
                  )}
                </div>
              </div>

              {isOutOfStock ? (
                <button
                  type="button"
                  disabled
                  className="h-10 px-5 bg-[#E2E8E5] text-[#52605A] text-xs font-semibold uppercase tracking-wider cursor-not-allowed"
                >
                  Stok Sedang Habis
                </button>
              ) : (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-5 bg-[#3A6B5C] hover:bg-[#2E5649] text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <WhatsAppIcon className="w-4 h-4 text-white" />
                  <span>Pesan via WhatsApp</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
