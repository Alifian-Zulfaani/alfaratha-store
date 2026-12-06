import React, { Suspense, lazy, useMemo, useState } from 'react';
import { MapPin, Star, Layers, Download, ChevronRight, Search, X, ArrowUpDown, Eye } from 'lucide-react';
import { WhatsAppIcon } from '../ui/WhatsAppIcon';
import { useStore } from '../../context/StoreContext';
import { ProductCategory, NormalizedProduct } from '../../types';
import { generateWhatsAppUrl, formatIDR } from '../../utils/whatsapp';

const ProductDetailModal = lazy(() =>
  import('./ProductDetailModal').then((m) => ({ default: m.ProductDetailModal }))
);

type CatalogSortOption = 'default' | 'price-asc' | 'price-desc' | 'rating-desc';

const INITIAL_VISIBLE_PRODUCTS = 12;

export const ProductCatalog: React.FC = () => {
  const { products, siteContent, isUsingFallbackCatalog } = useStore();
  const { catalogHeaders, general } = siteContent;
  const [activeCategory, setActiveCategory] = useState<ProductCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<CatalogSortOption>('default');
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, number>>({});
  const [detailProductId, setDetailProductId] = useState<string | null>(null);

  const categories: { key: ProductCategory; label: string }[] = [
    { key: 'all', label: 'Semua Produk' },
    { key: 'kurma', label: 'Kurma Premium' },
    { key: 'kismis-kacang', label: 'Kacang & Kismis' },
    { key: 'cokelat-gift', label: 'Cokelat & Suvenir' },
    { key: 'zamzam-herbal', label: 'Air Zamzam & Herbal' },
  ];

  const getActiveVariant = (product: NormalizedProduct) => {
    const idx = selectedVariants[product.id] ?? product.defaultVariantIndex ?? 0;
    return product.variants[idx] || product.variants[0];
  };

  const retailProducts = useMemo(
    () => products.filter((item) => item.category !== 'paket' && item.variants.length > 0),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = retailProducts.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.origin.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.variants.some((v) => v.label.toLowerCase().includes(q))
      );
    });

    if (sortBy === 'default') return matched;

    return [...matched].sort((a, b) => {
      const idxA = selectedVariants[a.id] ?? a.defaultVariantIndex ?? 0;
      const idxB = selectedVariants[b.id] ?? b.defaultVariantIndex ?? 0;
      const priceA = (a.variants[idxA] || a.variants[0]).price;
      const priceB = (b.variants[idxB] || b.variants[0]).price;

      if (sortBy === 'price-asc') return priceA - priceB;
      if (sortBy === 'price-desc') return priceB - priceA;
      return b.rating - a.rating || b.reviewsCount - a.reviewsCount;
    });
  }, [retailProducts, activeCategory, searchQuery, sortBy, selectedVariants]);

  const isDefaultBrowseView =
    activeCategory === 'all' && searchQuery.trim() === '' && sortBy === 'default';

  const displayedProducts = useMemo(() => {
    if (!isDefaultBrowseView || showAllProducts) return filteredProducts;
    return filteredProducts.slice(0, INITIAL_VISIBLE_PRODUCTS);
  }, [filteredProducts, isDefaultBrowseView, showAllProducts]);

  const hasHiddenProducts =
    isDefaultBrowseView && !showAllProducts && filteredProducts.length > INITIAL_VISIBLE_PRODUCTS;

  const detailProduct = useMemo(
    () =>
      detailProductId
        ? retailProducts.find((p) => p.id === detailProductId) || null
        : null,
    [retailProducts, detailProductId]
  );

  const handleSelectVariant = (productId: string, variantIndex: number) => {
    setSelectedVariants((prev) => ({
      ...prev,
      [productId]: variantIndex,
    }));
  };

  const resetCatalogFilters = () => {
    setActiveCategory('all');
    setSearchQuery('');
    setSortBy('default');
    setShowAllProducts(false);
  };

  return (
    <section
      className="w-full border-b border-[#E2E8E5] bg-[#F8FAF9] py-8 lg:py-12 scroll-mt-16 lg:scroll-mt-20"
      id="katalog-produk"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {isUsingFallbackCatalog && (
          <div
            role="status"
            className="mb-4 px-3.5 py-2 bg-[#FBF7F0] border border-[#8C6D46]/30 text-[#6F5330] text-xs font-medium"
          >
            Menampilkan katalog cadangan karena koneksi database sedang terganggu. Konfirmasi stok langsung via WhatsApp sebelum transfer.
          </div>
        )}
        {/* Catalog Header & Filter Control */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E2E8E5] mb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[#3A6B5C] text-label-caps uppercase tracking-widest mb-1 font-semibold">
              <span className="w-1.5 h-1.5 bg-[#3A6B5C]" />
              <span>{catalogHeaders.productEyebrow}</span>
            </div>
            <h2 className="font-headline text-xl sm:text-2xl lg:text-3xl text-[#18221E] font-semibold tracking-tight">
              {catalogHeaders.productHeading}
            </h2>
            <p className="text-xs sm:text-sm text-[#52605A] mt-0.5">
              {catalogHeaders.productSubtitle}
            </p>
          </div>

          {/* Clean Filter Track */}
          <div className="flex items-center gap-1.5 overflow-x-auto md:overflow-visible md:flex-wrap md:justify-end scrollbar-none py-1 -mx-4 px-4 sm:mx-0 sm:px-0 max-w-full">
            {categories.map((cat) => {
              const isActive = activeCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveCategory(cat.key)}
                  aria-label={`Filter kategori ${cat.label}`}
                  className={`px-2.5 lg:px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-wide transition-colors cursor-pointer shrink-0 whitespace-nowrap min-h-[34px] ${
                    isActive
                      ? 'bg-[#18221E] text-white font-semibold border border-[#18221E]'
                      : 'bg-[#F1F5F3] text-[#52605A] hover:text-[#18221E] border border-[#E2E8E5]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Sort Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 mb-5">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="w-4 h-4 text-[#7E8E87] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="catalog-search-input"
              name="catalogSearch"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kurma Ajwa, Sukkari, Madu, Zamzam..."
              aria-label="Cari produk di katalog Alfaratha"
              className="w-full h-9 pl-9 pr-8 bg-white border border-[#E2E8E5] focus:border-[#3A6B5C] text-xs text-[#18221E] placeholder:text-[#7E8E87] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Bersihkan pencarian produk"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#7E8E87] hover:text-[#18221E] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2">
            <span className="text-[11px] text-[#52605A] hidden md:inline">
              Menampilkan {displayedProducts.length} dari {filteredProducts.length} produk
            </span>
            <label htmlFor="catalog-sort-select" className="sr-only">
              Urutkan katalog produk
            </label>
            <div className="relative flex items-center w-full sm:w-auto">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#52605A] absolute left-2.5 pointer-events-none" />
              <select
                id="catalog-sort-select"
                name="catalogSort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as CatalogSortOption)}
                className="w-full sm:w-auto h-9 pl-8 pr-3 bg-white border border-[#E2E8E5] focus:border-[#3A6B5C] text-xs font-medium text-[#18221E] focus:outline-none cursor-pointer"
              >
                <option value="default">Urutan Pilihan Toko</option>
                <option value="price-asc">Harga Termurah</option>
                <option value="price-desc">Harga Termahal</option>
                <option value="rating-desc">Rating Tertinggi</option>
              </select>
            </div>
          </div>
        </div>

        {/* Mobile Swipe Cue Banner */}
        <div className="flex md:hidden items-center justify-between text-label-code text-[#52605A] mb-3 px-1">
          <span>{filteredProducts.length} produk pilihan</span>
          <span className="text-[#264A3F] font-semibold flex items-center gap-1 text-[11px]">
            <span>Geser produk</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </div>

        {/* Products Layout: Swipe Carousel on Mobile, 4-Col Grid on Desktop for Perfect Proportions */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white border border-[#E2E8E5] p-8 text-center flex flex-col items-center gap-2.5 mb-5">
            <Search className="w-6 h-6 text-[#7E8E87]" />
            <p className="font-headline text-base font-semibold text-[#18221E]">
              Produk Tidak Ditemukan
            </p>
            <p className="text-xs text-[#52605A] max-w-md">
              Belum ada produk yang cocok dengan kata kunci atau kategori yang dipilih.
            </p>
            <button
              type="button"
              onClick={resetCatalogFilters}
              className="mt-1 px-4 py-2 bg-[#18221E] hover:bg-[#3A6B5C] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Tampilkan Semua Produk
            </button>
          </div>
        ) : (
        <div className="flex md:grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4 lg:gap-5 overflow-x-auto snap-x snap-mandatory scrollbar-none pb-5 -mx-4 px-4 sm:mx-0 sm:px-0 items-stretch">
          {displayedProducts.map((product) => {
            const activeVariant = getActiveVariant(product);
            const isOutOfStock = activeVariant.stock <= 0 || !activeVariant.inStock;
            const isLowStock =
              !isOutOfStock && activeVariant.stock <= activeVariant.minStock;
            const waUrl = generateWhatsAppUrl({
              productName: product.name,
              variantLabel: activeVariant.label,
              price: activeVariant.price,
              phone: general.whatsappNumber,
            });

            return (
              <div
                key={product.id}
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
                    onClick={() => setDetailProductId(product.id)}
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
                        onClick={() => setDetailProductId(product.id)}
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
                        onClick={() => setDetailProductId(product.id)}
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
                          const isSelected =
                            idx ===
                            (selectedVariants[product.id] ??
                              product.defaultVariantIndex ??
                              0);
                          const variantOut = v.stock <= 0 || !v.inStock;
                          return (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => handleSelectVariant(product.id, idx)}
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
          })}
        </div>
        )}

        {hasHiddenProducts && (
          <div className="mt-1 mb-5 flex justify-center">
            <button
              type="button"
              onClick={() => setShowAllProducts(true)}
              className="px-5 py-2.5 bg-white hover:bg-[#18221E] text-[#18221E] hover:text-white border border-[#18221E] text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer min-h-[38px]"
            >
              Tampilkan Semua {filteredProducts.length} Produk (+
              {filteredProducts.length - displayedProducts.length} Lainnya)
            </button>
          </div>
        )}

        {/* Wholesale Strip */}
        <div className="mt-5 sm:mt-6 bg-[#F1F5F3] border border-[#E2E8E5] p-3.5 sm:p-5 flex flex-col md:flex-row items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 bg-[#3A6B5C]/15 flex items-center justify-center text-[#3A6B5C] shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-headline text-sm sm:text-base text-[#18221E] font-semibold">
                {catalogHeaders.wholesaleTitle}
              </h3>
              <p className="text-xs text-[#52605A]">
                {catalogHeaders.wholesaleSubtitle}
              </p>
            </div>
          </div>

          <a
            href={generateWhatsAppUrl({
              phone: general.whatsappNumber,
              customMessage: catalogHeaders.wholesaleWaMessage,
            })}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 w-full md:w-auto inline-flex items-center justify-center gap-2 bg-[#18221E] hover:bg-[#3A6B5C] text-white px-4 py-2 text-label-caps tracking-wider transition-colors min-h-[38px] text-xs"
          >
            <WhatsAppIcon className="w-3.5 h-3.5 text-white" />
            <span>{catalogHeaders.wholesaleBtnLabel}</span>
            <Download className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {detailProduct && (
        <Suspense fallback={null}>
          <ProductDetailModal
            product={detailProduct}
            selectedVariantIndex={
              selectedVariants[detailProduct.id] ?? detailProduct.defaultVariantIndex ?? 0
            }
            whatsappNumber={general.whatsappNumber}
            onSelectVariant={handleSelectVariant}
            onClose={() => setDetailProductId(null)}
          />
        </Suspense>
      )}
    </section>
  );
};
