import React from 'react';
import { MapPin, Star, Eye } from 'lucide-react';
import { WhatsAppIcon } from '../ui/WhatsAppIcon';
import { NormalizedProduct } from '../../types';
import { generateWhatsAppUrl, formatIDR } from '../../utils/whatsapp';
import { getStockHealth } from '../../utils/stockUtils';

interface ProductCardProps {
  product: NormalizedProduct;
  selectedVariantIndex: number;
  whatsappNumber: string;
  onSelectVariant: (productId: string, variantIndex: number) => void;
  onOpenDetail: (productId: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = React.memo(
  ({
    product,
    selectedVariantIndex,
    whatsappNumber,
    onSelectVariant,
    onOpenDetail,
  }) => {
    const activeVariant = product.variants[selectedVariantIndex] || product.variants[0];
    const stockHealth = getStockHealth(
      activeVariant.stock,
      activeVariant.minStock,
      activeVariant.inStock
    );
    const isOutOfStock = stockHealth === 'out';
    const isLowStock = stockHealth === 'low';
    const waUrl = generateWhatsAppUrl({
      productName: product.name,
      variantLabel: activeVariant.label,
      price: activeVariant.price,
      phone: whatsappNumber,
    });

    return (
      <div
        className={`product-item self-stretch md:h-full flex flex-col bg-white border border-[#E2E8E5] transition-colors duration-200 hover:border-[#18221E] group w-[76vw] max-w-[280px] md:w-auto md:max-w-none shrink-0 snap-center ${
          isOutOfStock ? 'opacity-90' : ''
        }`}
      >
        {/* Top Status Strip */}
        <div className="p-2 sm:p-2.5 border-b border-[#E2E8E5] flex items-center justify-between text-[#52605A] text-label-code bg-white shrink-0">
          <span className="flex items-center gap-1 text-[#3A6B5C] font-semibold text-[10.5px]">
            <Star className="w-3 h-3 fill-[#3A6B5C]" />
            {product.badgeText ? product.badgeText.toUpperCase() : 'PILIHAN TOKO'}
          </span>
          {isOutOfStock ? (
            <span className="border border-[#BA1A1A]/30 px-1.5 py-0.5 bg-[#FFF5F5] text-[#93000A] font-semibold text-[9.5px] uppercase">
              Stok Habis
            </span>
          ) : isLowStock ? (
            <span className="border border-[#E8DCCF] px-1.5 py-0.5 bg-[#F5EFE6] text-[#6F5330] font-semibold text-[9.5px]">
              Sisa {activeVariant.stock} Unit
            </span>
          ) : (
            <span className="border border-[#E2E8E5] px-1.5 py-0.5 bg-[#F1F5F3] text-[9.5px]">
              Stok Tersedia
            </span>
          )}
        </div>

        {/* Product Image: Clickable to open full detail modal */}
        <div className="relative w-full h-[175px] sm:h-[190px] xl:h-[175px] bg-[#F1F5F3] overflow-hidden border-b border-[#E2E8E5] shrink-0">
          <button
            type="button"
            onClick={() => onOpenDetail(product.id)}
            aria-label={`Lihat detail lengkap ${product.name}`}
            className="w-full h-full block text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3A6B5C]"
          >
            <img
              src={product.imageUrl}
              alt={product.name}
              width={280}
              height={175}
              className="w-full h-[175px] sm:h-[190px] xl:h-[175px] object-cover transition-transform duration-300 group-hover:scale-105"
              loading="lazy"
              decoding="async"
            />
          </button>
          <div className="pointer-events-none absolute bottom-1.5 left-1.5 right-1.5 flex">
            <div className="bg-[#18221E]/90 text-white px-2 py-0.5 text-label-code flex items-center gap-1 text-[10px] max-w-full">
              <MapPin className="w-3 h-3 text-[#E6C093] shrink-0" />
              <span className="truncate">{product.origin}</span>
            </div>
          </div>
        </div>

        {/* Product Body: Uniform Spacing and Exact Alignment across cards */}
        <div className="p-3 sm:p-3.5 flex flex-col flex-grow justify-between">
          <div>
            {/* Rating Row */}
            <div className="flex items-center justify-between gap-1 mb-1">
              <div className="flex items-center gap-1 text-[#C4841D]">
                <Star className="w-3 h-3 fill-[#C4841D]" />
                <span className="text-label-code font-bold text-[#18221E] text-xs">
                  {product.rating.toFixed(1)}
                </span>
                <span className="text-label-code text-[#52605A] text-[10px]">
                  ({product.reviewsCount})
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenDetail(product.id)}
                aria-label={`Detail ${product.name}`}
                className="inline-flex items-center gap-1 min-h-[28px] px-1.5 -mr-1.5 text-[11px] font-semibold text-[#2C5246] hover:text-[#18221E] hover:underline cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Detail</span>
              </button>
            </div>

            {/* Product Name */}
            <h3 className="font-headline text-sm sm:text-[15px] text-[#18221E] font-semibold mb-1 line-clamp-1 leading-snug">
              <button
                type="button"
                onClick={() => onOpenDetail(product.id)}
                className="hover:text-[#3A6B5C] transition-colors text-left truncate max-w-full cursor-pointer"
              >
                {product.name}
              </button>
            </h3>

            {/* Description: Standardized 2-line height */}
            <p className="text-xs text-[#52605A] mb-2 line-clamp-2 h-[34px] leading-relaxed">
              {product.description}
            </p>

            {/* Variant Selector: Standardized height so all cards line up horizontally */}
            <div className="mb-2.5 min-h-[52px] flex flex-col justify-start">
              <span className="text-label-caps text-[#52605A] block uppercase mb-1 text-[9.5px]">
                Pilih Kemasan:
              </span>
              <div className="flex flex-wrap gap-1">
                {product.variants.map((v, idx) => {
                  const isSelected = idx === selectedVariantIndex;
                  const variantOut = v.stock <= 0 || !v.inStock;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => onSelectVariant(product.id, idx)}
                      aria-label={`Pilih kemasan ${v.label} seharga ${formatIDR(v.price)}${variantOut ? ' (stok habis)' : ''}`}
                      title={variantOut ? 'Stok kemasan ini sedang habis' : undefined}
                      className={`px-2 py-0.5 text-[10.5px] border transition-colors cursor-pointer min-h-[26px] flex items-center gap-1 ${
                        isSelected
                          ? 'bg-[#18221E] text-white border-[#18221E] font-semibold'
                          : variantOut
                          ? 'bg-[#FFF5F5]/60 text-[#7E8E87] border-[#E2E8E5] line-through hover:border-[#BA1A1A]/50'
                          : 'bg-[#F1F5F3] text-[#18221E] border-[#E2E8E5] hover:border-[#18221E]'
                      }`}
                    >
                      <span>{v.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Price & CTA: strictly aligned to bottom */}
          <div className="border-t border-[#E2E8E5] pt-2 mt-auto">
            <div className="flex items-baseline justify-between mb-2">
              <span className="text-label-caps text-[#52605A] uppercase text-[9px]">
                Harga ({activeVariant.label})
              </span>
              <div className="text-right">
                <span className="font-headline text-sm sm:text-base text-[#18221E] font-bold">
                  {formatIDR(activeVariant.price)}
                </span>
                {activeVariant.originalPrice && (
                  <span className="block text-[9.5px] text-[#52605A] line-through">
                    {formatIDR(activeVariant.originalPrice)}
                  </span>
                )}
              </div>
            </div>

            {isOutOfStock ? (
              <button
                type="button"
                disabled
                className="w-full inline-flex items-center justify-center gap-1.5 bg-[#E2E8E5] text-[#52605A] py-2 text-label-caps tracking-wider text-xs min-h-[36px] cursor-not-allowed"
              >
                <span>Stok Habis</span>
              </button>
            ) : (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Pesan via WA — ${product.name} (${activeVariant.label})`}
                className="w-full inline-flex items-center justify-center gap-1.5 bg-[#18221E] hover:bg-[#3A6B5C] text-white py-2 text-label-caps tracking-wider transition-colors text-xs min-h-[36px]"
              >
                <WhatsAppIcon className="w-3.5 h-3.5 text-white" />
                <span>Pesan via WA</span>
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }
);

ProductCard.displayName = 'ProductCard';
