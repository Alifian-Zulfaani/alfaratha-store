import React, { RefObject, useRef } from 'react';
import { ChevronLeft, ChevronRight, Plus, Search, X } from 'lucide-react';
import { CartItem, ProductCategory } from '../../types';
import { formatIDR } from '../../utils/whatsapp';
import { getStockHealth } from '../../utils/stockUtils';
import { POS_FILTER_CATEGORIES } from '../../utils/storeLabels';

export interface FlattenedPosItem {
  productId: string;
  variantId: string;
  sku: string;
  name: string;
  variantLabel: string;
  category: Exclude<ProductCategory, 'all'>;
  origin: string;
  imageUrl: string;
  price: number;
  costPrice: number;
  stock: number;
  minStock: number;
  isGrosirFixed: boolean;
  badgeText?: string;
}

interface PosCatalogPanelProps {
  visibleOnMobile: boolean;
  searchInputRef: RefObject<HTMLInputElement | null>;
  searchQuery: string;
  onSearchChange: (next: string) => void;
  activeCategory: ProductCategory;
  onCategoryChange: (next: ProductCategory) => void;
  filteredItems: readonly FlattenedPosItem[];
  categoryCounts: Readonly<Record<string, number>>;
  cart: readonly CartItem[];
  onAddToCart: (item: FlattenedPosItem) => void;
}

export const PosCatalogPanel: React.FC<PosCatalogPanelProps> = ({
  visibleOnMobile,
  searchInputRef,
  searchQuery,
  onSearchChange,
  activeCategory,
  onCategoryChange,
  filteredItems,
  categoryCounts,
  cart,
  onAddToCart,
}) => {
  const categoryTrackRef = useRef<HTMLDivElement>(null);

  const scrollCategories = (direction: 'left' | 'right') => {
    if (!categoryTrackRef.current) return;
    const offset = direction === 'left' ? -220 : 220;
    categoryTrackRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  return (
    <section
      className={`w-full lg:w-[62%] xl:w-[64%] h-full p-3 sm:p-5 flex flex-col gap-2.5 sm:gap-3.5 min-w-0 min-h-0 ${
        visibleOnMobile ? 'flex' : 'hidden lg:flex'
      }`}
    >
      {/* Pinned Search & Category Filter Bar */}
      <div className="bg-white border border-[#E2E8E5] p-2.5 sm:p-4 flex flex-col gap-2.5 sm:gap-3 shrink-0 shadow-[0_2px_10px_-4px_rgba(24,34,30,0.06)]">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-[#7E8E87] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            ref={searchInputRef}
            id="pos-search"
            name="posSearch"
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari produk, varian, atau kode SKU..."
            aria-label="Cari produk kasir"
            className="w-full h-9 sm:h-10 pl-9 pr-9 sm:pr-16 bg-[#F8FAF9] border border-[#E2E8E5] focus:border-[#3A6B5C] focus:bg-white text-sm text-[#18221E] focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 sm:right-9 top-1/2 -translate-y-1/2 text-[#7E8E87] hover:text-[#18221E] p-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <span className="hidden sm:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 bg-[#E2E8E5] text-[#52605A] text-[10px] font-mono font-semibold">
            F2
          </span>
        </div>

        {/* Category Filter Pills with visible scroll & navigation arrows */}
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => scrollCategories('left')}
            aria-label="Geser kategori ke kiri"
            className="hidden sm:flex w-7 h-7 items-center justify-center border border-[#E2E8E5] bg-[#F8FAF9] hover:bg-[#E6EFEA] text-[#18221E] shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div
            ref={categoryTrackRef}
            className="flex items-center gap-1.5 overflow-x-auto pb-1.5 flex-1 min-w-0 scroll-smooth"
          >
            {POS_FILTER_CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => onCategoryChange(cat.key)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap transition-colors cursor-pointer shrink-0 border ${
                    isActive
                      ? 'bg-[#3A6B5C] text-white border-[#3A6B5C]'
                      : 'bg-[#F1F5F3] text-[#52605A] border-[#E2E8E5] hover:border-[#18221E] hover:text-[#18221E]'
                  }`}
                >
                  <span>{cat.label}</span>
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-mono leading-none ${
                      isActive ? 'bg-white/20 text-white' : 'bg-white text-[#52605A]'
                    }`}
                  >
                    {categoryCounts[cat.key] || 0}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => scrollCategories('right')}
            aria-label="Geser kategori ke kanan"
            className="hidden sm:flex w-7 h-7 items-center justify-center border border-[#E2E8E5] bg-[#F8FAF9] hover:bg-[#E6EFEA] text-[#18221E] shrink-0 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Product SKU Grid Container */}
      <div className="flex-1 overflow-y-auto pr-1 sm:pr-1.5 min-h-0">
        {filteredItems.length === 0 ? (
          <div className="bg-white border border-[#E2E8E5] p-8 sm:p-10 text-center text-sm text-[#52605A]">
            Tidak ada produk atau SKU yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-3.5 pb-2">
            {filteredItems.map((item) => {
              const stockHealth = getStockHealth(item.stock, item.minStock);
              const isOutOfStock = stockHealth === 'out';
              const isLowStock = stockHealth === 'low';
              const inCart = cart.find(
                (c) => c.productId === item.productId && c.variantId === item.variantId
              );

              return (
                <div
                  key={`${item.productId}-${item.variantId}`}
                  className={`bg-white border transition-colors flex flex-col justify-between p-3 sm:p-3.5 ${
                    isOutOfStock
                      ? 'border-[#E2E8E5] opacity-70'
                      : inCart
                      ? 'border-[#3A6B5C] shadow-[0_4px_20px_-2px_rgba(58,107,92,0.12)]'
                      : 'border-[#E2E8E5] hover:border-[#3A6B5C]/50 shadow-[0_4px_20px_-2px_rgba(24,34,30,0.03)]'
                  }`}
                >
                  <div>
                    <div className="relative w-full h-28 sm:h-32 bg-[#F1F5F3] border border-[#E2E8E5] overflow-hidden mb-2.5">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        width={240}
                        height={128}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-28 sm:h-32 object-cover"
                      />
                      {(item.badgeText || inCart) && (
                        <div className="absolute top-1.5 inset-x-1.5 flex items-start justify-between gap-1.5 pointer-events-none">
                          {item.badgeText ? (
                            <span className="min-w-0 truncate px-1.5 py-0.5 bg-[#18221E] text-white text-[9.5px] font-semibold uppercase tracking-wider">
                              {item.badgeText}
                            </span>
                          ) : (
                            <span />
                          )}
                          {inCart && (
                            <span className="shrink-0 px-1.5 py-0.5 bg-[#3A6B5C] text-white text-[10px] font-bold">
                              {inCart.quantity} di keranjang
                            </span>
                          )}
                        </div>
                      )}
                      <span className="absolute bottom-1.5 left-1.5 max-w-[calc(100%-0.75rem)] truncate px-1.5 py-0.5 bg-[#3A6B5C] text-white text-[10px] font-medium">
                        {item.variantLabel}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-1.5">
                      <p className="min-w-0 truncate text-[10px] font-mono font-semibold uppercase tracking-wider text-[#6F5330]">
                        {item.sku}
                      </p>
                      {item.isGrosirFixed && (
                        <span className="shrink-0 px-1.5 py-0.5 bg-[#FBF7F0] border border-[#8C6D46]/30 text-[#6F5330] text-[9px] font-bold uppercase tracking-wide">
                          Grosir Tetap
                        </span>
                      )}
                    </div>
                    <h3 className="font-headline text-sm font-semibold text-[#18221E] leading-snug line-clamp-1 mt-0.5">
                      {item.name}
                    </h3>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[#E2E8E5] flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span
                        className={`block text-[10px] font-semibold uppercase ${
                          isOutOfStock
                            ? 'text-[#BA1A1A]'
                            : isLowStock
                            ? 'text-[#6F5330]'
                            : 'text-[#3A6B5C]'
                        }`}
                      >
                        {isOutOfStock
                          ? 'STOK HABIS'
                          : isLowStock
                          ? `STOK: ${item.stock} (MENIPIS)`
                          : `STOK: ${item.stock} UNIT`}
                      </span>
                      <span className="font-headline text-sm font-bold text-[#18221E]">
                        {formatIDR(item.price)}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => onAddToCart(item)}
                      aria-label={`Tambah ${item.name} ${item.variantLabel} ke keranjang`}
                      className={`shrink-0 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1 transition-colors ${
                        isOutOfStock
                          ? 'bg-[#E2E8E5] text-[#7E8E87] cursor-not-allowed'
                          : 'bg-[#18221E] hover:bg-[#3A6B5C] text-white cursor-pointer'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isOutOfStock ? 'Habis' : 'Tambah'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
