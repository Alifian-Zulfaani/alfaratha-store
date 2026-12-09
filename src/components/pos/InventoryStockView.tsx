import React from 'react';
import {
  Package,
  AlertTriangle,
  Wallet,
  TrendingUp,
  Search,
  History,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  Layers,
} from 'lucide-react';
import { NormalizedProduct, ProductCategory } from '../../types';
import { formatIDR } from '../../utils/whatsapp';
import { formatIndonesianDate, getWibDaysRemaining } from '../../utils/dateFormat';
import { FlattenedVariantRow, getStockHealth } from '../../utils/stockUtils';
import { PRODUCT_CATEGORY_LABELS, PRODUCT_CATEGORY_OPTIONS } from '../../utils/storeLabels';
import { KpiStatCard } from '../ui/KpiStatCard';
import { TablePagination } from '../ui/TablePagination';

export interface InventoryStockKpis {
  totalSkus: number;
  totalUnits: number;
  totalAssetValue: number;
  totalRetailValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  safeStockCount: number;
}

interface InventoryStockViewProps {
  kpis: InventoryStockKpis;
  canViewFinancials: boolean;
  canDeleteInventory: boolean;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  categoryFilter: ProductCategory;
  onCategoryChange: (value: ProductCategory) => void;
  statusTab: 'all' | 'aman' | 'menipis' | 'habis';
  onStatusTabChange: (tab: 'all' | 'aman' | 'menipis' | 'habis') => void;
  paginatedRows: readonly FlattenedVariantRow[];
  totalFilteredCount: number;
  currentPage: number;
  totalPages: number;
  displayStart: number;
  displayEnd: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  onOpenAdjustStock: (row: FlattenedVariantRow) => void;
  onOpenAddVariant: (product: NormalizedProduct) => void;
  onOpenSkuMutations: (sku: string) => void;
  onOpenEditVariant: (row: FlattenedVariantRow) => void;
  onOpenDeleteTarget: (row: FlattenedVariantRow) => void;
}

export const InventoryStockView: React.FC<InventoryStockViewProps> = ({
  kpis,
  canViewFinancials,
  canDeleteInventory,
  searchQuery,
  onSearchChange,
  categoryFilter,
  onCategoryChange,
  statusTab,
  onStatusTabChange,
  paginatedRows,
  totalFilteredCount,
  currentPage,
  totalPages,
  displayStart,
  displayEnd,
  pageSize,
  onPageChange,
  onPageSizeChange,
  onOpenAdjustStock,
  onOpenAddVariant,
  onOpenSkuMutations,
  onOpenEditVariant,
  onOpenDeleteTarget,
}) => (
  <>
    {/* 3 or 4 KPI Summary Tiles (HPP hidden from non-Supervisor) */}
    <section
      className={`grid grid-cols-1 sm:grid-cols-2 ${
        canViewFinancials ? 'xl:grid-cols-4' : 'xl:grid-cols-3'
      } gap-4`}
    >
      <KpiStatCard
        label="Total SKU & Unit"
        headerRight={
          <div className="w-8 h-8 bg-[#F1F5F3] flex items-center justify-center text-[#18221E] shrink-0">
            <Package className="w-4 h-4" />
          </div>
        }
        value={kpis.totalSkus}
        valueExtra={
          <span className="text-xs text-[#3A6B5C] font-semibold">
            SKU ({kpis.totalUnits.toLocaleString('id-ID')} Unit)
          </span>
        }
        subtitle="Terhubung dengan kasir POS & katalog toko"
      />

      {canViewFinancials && (
        <KpiStatCard
          label="Nilai Modal Stok"
          headerRight={
            <div className="w-8 h-8 bg-[#E6EFEA] flex items-center justify-center text-[#3A6B5C] shrink-0">
              <Wallet className="w-4 h-4" />
            </div>
          }
          value={formatIDR(kpis.totalAssetValue)}
          subtitle="Total nilai pembelian stok aktif saat ini"
        />
      )}

      <KpiStatCard
        label="Potensi Nilai Jual"
        headerRight={
          <div className="w-8 h-8 bg-[#E6EFEA] flex items-center justify-center text-[#3A6B5C] shrink-0">
            <TrendingUp className="w-4 h-4" />
          </div>
        }
        value={formatIDR(kpis.totalRetailValue)}
        valueClassName="text-[#3A6B5C]"
        subtitle="Estimasi total omzet retail dari sisa stok"
      />

      <KpiStatCard
        label="Peringatan Stok Menipis"
        headerRight={
          <span className="px-2 py-0.5 bg-[#F5EFE6] text-[#6F5330] text-[10px] font-semibold uppercase shrink-0">
            Perlu Restock
          </span>
        }
        value={`${kpis.lowStockCount + kpis.outOfStockCount} SKU`}
        valueExtra={
          kpis.outOfStockCount > 0 && (
            <span className="text-xs font-semibold text-[#BA1A1A] flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              {kpis.outOfStockCount} Habis
            </span>
          )
        }
        subtitle="Varian dengan stok ≤ batas aman minimum"
      />
    </section>

    {/* Filters & Segment Tabs */}
    <section className="bg-white border border-[#E2E8E5] p-4 space-y-3">
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#7E8E87] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="inv-search"
            name="inventorySearch"
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari nama produk, SKU, atau kemasan..."
            aria-label="Cari produk, SKU, atau kemasan"
            className="w-full h-10 pl-9 pr-9 bg-[#F8FAF9] border border-[#E2E8E5] focus:border-[#3A6B5C] focus:bg-white text-sm text-[#18221E] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7E8E87] hover:text-[#18221E] p-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex items-center gap-2">
          <select
            id="inv-category-filter"
            name="categoryFilter"
            value={categoryFilter}
            onChange={(e) => onCategoryChange(e.target.value as ProductCategory)}
            aria-label="Filter kategori"
            className="w-full lg:w-auto h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-xs font-medium text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
          >
            <option value="all">Semua Kategori</option>
            {PRODUCT_CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Status Segment Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {[
          { key: 'all' as const, label: `Semua (${kpis.totalSkus})` },
          { key: 'aman' as const, label: `Stok Aman (${kpis.safeStockCount})` },
          { key: 'menipis' as const, label: `Menipis (${kpis.lowStockCount})` },
          { key: 'habis' as const, label: `Habis (${kpis.outOfStockCount})` },
        ].map((tab) => {
          const active = statusTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onStatusTabChange(tab.key)}
              className={`px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#18221E] text-white border-[#18221E]'
                  : 'bg-[#F1F5F3] text-[#52605A] border-[#E2E8E5] hover:border-[#18221E]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </section>

    {/* Inventory DataTable: Max height <= 100vh with internal scroll, sticky thead & pagination */}
    <section className="bg-white border border-[#E2E8E5] shadow-[0_4px_20px_-2px_rgba(24,34,30,0.03)] flex flex-col max-h-[calc(100vh-8rem)]">
      <div className="overflow-auto flex-1 relative">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 z-10 bg-[#F1F5F3] shadow-[inset_0_-1px_0_#E2E8E5]">
            <tr className="text-[10.5px] font-semibold uppercase tracking-wider text-[#52605A]">
              <th className="py-3 px-3 min-w-[205px]">Item &amp; Varian Spesifikasi</th>
              <th className="py-3 px-2 min-w-[105px]">Kategori</th>
              <th className="py-3 px-2 min-w-[128px]">Expired</th>
              {canViewFinancials && (
                <th className="py-3 px-2 text-right min-w-[88px]">Harga Modal</th>
              )}
              <th className="py-3 px-2 text-right min-w-[88px]">Harga Jual</th>
              <th className="py-3 px-2.5 min-w-[125px]">Ketersediaan Stok</th>
              <th className="py-3 px-2 text-center min-w-[186px]">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8E5] text-xs text-[#18221E]">
            {paginatedRows.length === 0 ? (
              <tr>
                <td
                  colSpan={canViewFinancials ? 7 : 6}
                  className="py-10 text-center text-[#52605A]"
                >
                  Tidak ada item inventori yang sesuai filter.
                </td>
              </tr>
            ) : (
              paginatedRows.map(({ product, variant }) => {
                const stockHealth = getStockHealth(variant.stock, variant.minStock);
                const isOut = stockHealth === 'out';
                const isLow = stockHealth === 'low';
                const ratio = Math.min(
                  100,
                  Math.round((variant.stock / Math.max(1, variant.minStock * 3)) * 100)
                );
                const daysLeft = getWibDaysRemaining(variant.expiredDate);
                const formattedExpiry = formatIndonesianDate(variant.expiredDate);

                return (
                  <tr
                    key={`${product.id}-${variant.id}`}
                    className="hover:bg-[#F8FAF9] transition-colors"
                  >
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          width={40}
                          height={40}
                          decoding="async"
                          className="w-10 h-10 object-cover border border-[#E2E8E5] shrink-0 bg-[#F1F5F3]"
                        />
                        <div className="min-w-0 max-w-[175px]">
                          <div className="flex items-center gap-1.5">
                            <p
                              title={product.name}
                              className="font-semibold text-[#18221E] truncate"
                            >
                              {product.name}
                            </p>
                            {product.variants.length > 1 && (
                              <span className="px-1.5 py-0.5 bg-[#E6EFEA] text-[#2C5246] text-[9.5px] font-semibold shrink-0">
                                {product.variants.length} Varian
                              </span>
                            )}
                          </div>
                          <p
                            title={`${variant.sku} • ${variant.label}`}
                            className="text-[11px] text-[#52605A] font-mono truncate"
                          >
                            <span className="text-[#3A6B5C] font-semibold">
                              {variant.sku}
                            </span>{' '}
                            • {variant.label}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-2">
                      <span className="inline-block whitespace-nowrap px-1.5 py-0.5 bg-[#F1F5F3] border border-[#E2E8E5] text-[10px] font-semibold uppercase tracking-wider text-[#52605A]">
                        {PRODUCT_CATEGORY_LABELS[product.category]}
                      </span>
                    </td>

                    <td className="py-3 px-2 text-[11px] whitespace-nowrap">
                      {daysLeft !== null && daysLeft <= 0 ? (
                        <span className="text-[#BA1A1A] font-semibold">
                          {formattedExpiry}
                          <span className="block text-[9.5px] uppercase">Kedaluwarsa</span>
                        </span>
                      ) : daysLeft !== null && daysLeft <= 90 ? (
                        <span className="text-[#6F5330] font-semibold">
                          {formattedExpiry}
                          <span className="block text-[9.5px]">{daysLeft} hr lagi</span>
                        </span>
                      ) : (
                        <span className="text-[#52605A] font-medium">{formattedExpiry}</span>
                      )}
                    </td>

                    {canViewFinancials && (
                      <td className="py-3 px-2 text-right font-mono text-[#52605A] whitespace-nowrap">
                        {formatIDR(variant.costPrice)}
                      </td>
                    )}

                    <td className="py-3 px-2 text-right font-mono font-semibold text-[#18221E] whitespace-nowrap">
                      <span>{formatIDR(variant.price)}</span>
                      {variant.isGrosirFixed && (
                        <span className="block text-[9.5px] font-sans font-semibold text-[#6F5330] uppercase">
                          Grosir Tetap
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-2">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold font-mono">{variant.stock} unit</span>
                          <span
                            className={`font-semibold ${
                              isOut
                                ? 'text-[#BA1A1A]'
                                : isLow
                                ? 'text-[#6F5330]'
                                : 'text-[#3A6B5C]'
                            }`}
                          >
                            {isOut ? 'Habis' : isLow ? 'Menipis' : 'Aman'}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-[#E2E8E5] overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              isOut
                                ? 'bg-[#BA1A1A]'
                                : isLow
                                ? 'bg-[#E6C093]'
                                : 'bg-[#3A6B5C]'
                            }`}
                            style={{ width: `${ratio}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-[#7E8E87]">
                          Min. batas: {variant.minStock} unit
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-2">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenAdjustStock({ product, variant })}
                          title="Sesuaikan Stok Masuk/Keluar"
                          aria-label={`Sesuaikan stok ${product.name} ${variant.label}`}
                          className="h-8 px-2 bg-[#F1F5F3] hover:bg-[#3A6B5C] hover:text-white border border-[#E2E8E5] text-[#18221E] text-[10.5px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Stok</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenAddVariant(product)}
                          title={`Tambah varian baru untuk ${product.name}`}
                          aria-label={`Tambah varian baru untuk ${product.name}`}
                          className="w-7 h-8 flex items-center justify-center bg-[#F1F5F3] hover:bg-[#3A6B5C] hover:text-white border border-[#E2E8E5] text-[#2C5246] transition-colors cursor-pointer"
                        >
                          <Layers className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenSkuMutations(variant.sku)}
                          title={`Lihat riwayat mutasi ${variant.sku}`}
                          aria-label={`Lihat riwayat mutasi ${product.name} ${variant.label}`}
                          className="w-7 h-8 flex items-center justify-center bg-[#F1F5F3] hover:bg-[#3A6B5C] hover:text-white border border-[#E2E8E5] text-[#3A6B5C] transition-colors cursor-pointer"
                        >
                          <History className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenEditVariant({ product, variant })}
                          title="Edit Spesifikasi Produk"
                          aria-label={`Edit ${product.name}`}
                          className="w-7 h-8 flex items-center justify-center bg-[#F1F5F3] hover:bg-[#18221E] hover:text-white border border-[#E2E8E5] text-[#52605A] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>

                        {canDeleteInventory && (
                          <button
                            type="button"
                            onClick={() => onOpenDeleteTarget({ product, variant })}
                            title={`Hapus ${product.variants.length > 1 ? 'Varian atau Produk' : 'Produk'}`}
                            aria-label={`Hapus ${product.name} ${variant.label}`}
                            className="w-7 h-8 flex items-center justify-center bg-[#F1F5F3] hover:bg-[#BA1A1A] hover:text-white border border-[#E2E8E5] text-[#52605A] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Bar */}
      <TablePagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalFilteredCount}
        itemLabel="SKU"
        displayStart={displayStart}
        displayEnd={displayEnd}
        pageSize={pageSize}
        pageSizeSelectId="inv-page-size"
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </section>
  </>
);
