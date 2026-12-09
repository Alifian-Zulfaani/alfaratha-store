import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Package, Plus, History, FileSpreadsheet, Layers } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { NormalizedProduct, ProductCategory } from '../../types';
import { getRoleCapabilities } from '../../utils/rbac';
import {
  exportInventoryToExcel,
  exportMutationsToExcel,
} from '../../utils/excelExport';
import { StockAdjustmentModal } from '../../components/pos/StockAdjustmentModal';
import {
  ProductFormCreateMode,
  ProductFormModal,
} from '../../components/pos/ProductFormModal';
import { DeleteInventoryModal } from '../../components/pos/DeleteInventoryModal';
import {
  InventoryStockView,
  InventoryStockKpis,
} from '../../components/pos/InventoryStockView';
import {
  StockMutationsView,
  MutationFilterState,
  filterStockLogs,
} from '../../components/pos/StockMutationsView';
import { useExcelExport } from '../../hooks/useExcelExport';
import {
  FlattenedVariantRow,
  flattenProductVariants,
  getStockHealth,
} from '../../utils/stockUtils';
import { usePagination } from '../../hooks/usePagination';

const DEFAULT_MUTATION_FILTERS: MutationFilterState = {
  searchQuery: '',
  typeFilter: 'all',
  staffFilter: 'all',
  periodFilter: 'all',
};

export const InventoryPage: React.FC = () => {
  const {
    currentUser,
    products,
    stockLogs,
    siteContent,
    deleteProduct,
    deleteProductVariant,
  } = useStore();
  const roleCaps = getRoleCapabilities(currentUser?.role);
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeView: 'stock' | 'mutations' =
    searchParams.get('tab') === 'mutasi' ? 'mutations' : 'stock';
  const { isExporting, runExport } = useExcelExport();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ProductCategory>('all');
  const [statusTab, setStatusTab] = useState<'all' | 'aman' | 'menipis' | 'habis'>('all');

  const [mutationFilters, setMutationFilters] =
    useState<MutationFilterState>(DEFAULT_MUTATION_FILTERS);

  const [adjustTarget, setAdjustTarget] = useState<FlattenedVariantRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formInitialMode, setFormInitialMode] = useState<ProductFormCreateMode>('new-product');
  const [presetParentProduct, setPresetParentProduct] = useState<NormalizedProduct | null>(null);
  const [editTarget, setEditTarget] = useState<FlattenedVariantRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FlattenedVariantRow | null>(null);

  const filteredMutationLogs = useMemo(
    () => filterStockLogs(stockLogs, mutationFilters),
    [stockLogs, mutationFilters]
  );

  const {
    currentPage: mutCurrentPage,
    setCurrentPage: setMutCurrentPage,
    pageSize: mutPageSize,
    setPageSize: setMutPageSize,
    resetPage: resetMutPage,
  } = usePagination(filteredMutationLogs, 10);

  const switchView = (view: 'stock' | 'mutations') => {
    const nextParams = new URLSearchParams(searchParams);
    if (view === 'mutations') {
      nextParams.set('tab', 'mutasi');
    } else {
      nextParams.delete('tab');
    }
    setSearchParams(nextParams, { replace: true });
  };

  const handleOpenSkuMutations = (sku: string) => {
    setMutationFilters({
      ...DEFAULT_MUTATION_FILTERS,
      searchQuery: sku,
    });
    resetMutPage();
    switchView('mutations');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMutationFiltersChange = (next: Partial<MutationFilterState>) => {
    setMutationFilters((prev) => ({ ...prev, ...next }));
    resetMutPage();
  };

  const handleResetMutationFilters = () => {
    setMutationFilters(DEFAULT_MUTATION_FILTERS);
    resetMutPage();
    toast.info('Filter riwayat mutasi stok telah direset.', {
      title: 'Filter Direset',
      replaceKey: 'inv-filter',
      durationMs: 2200,
    });
  };

  const allRows = useMemo<FlattenedVariantRow[]>(
    () => flattenProductVariants(products),
    [products]
  );

  const kpis = useMemo<InventoryStockKpis>(() => {
    let totalUnits = 0;
    let totalAssetValue = 0;
    let totalRetailValue = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let safeStockCount = 0;

    for (const { variant } of allRows) {
      totalUnits += variant.stock;
      totalAssetValue += variant.stock * variant.costPrice;
      totalRetailValue += variant.stock * variant.price;
      const health = getStockHealth(variant.stock, variant.minStock);
      if (health === 'out') {
        outOfStockCount++;
      } else if (health === 'low') {
        lowStockCount++;
      } else {
        safeStockCount++;
      }
    }

    return {
      totalSkus: allRows.length,
      totalUnits,
      totalAssetValue,
      totalRetailValue,
      lowStockCount,
      outOfStockCount,
      safeStockCount,
    };
  }, [allRows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allRows.filter(({ product, variant }) => {
      if (categoryFilter !== 'all' && product.category !== categoryFilter) return false;

      if (statusTab === 'habis' && variant.stock > 0) return false;
      if (
        statusTab === 'menipis' &&
        (variant.stock <= 0 || variant.stock > variant.minStock)
      ) {
        return false;
      }
      if (statusTab === 'aman' && variant.stock <= variant.minStock) return false;

      if (
        q &&
        !product.name.toLowerCase().includes(q) &&
        !variant.sku.toLowerCase().includes(q) &&
        !variant.label.toLowerCase().includes(q)
      ) {
        return false;
      }

      return true;
    });
  }, [allRows, categoryFilter, statusTab, searchQuery]);

  const {
    totalPages,
    safeCurrentPage,
    paginatedItems: paginatedRows,
    displayStart,
    displayEnd,
    setCurrentPage,
    pageSize,
    setPageSize,
    resetPage,
  } = usePagination(filteredRows, 10);

  // Reset to page 1 when filters change
  useEffect(() => {
    resetPage();
  }, [searchQuery, categoryFilter, statusTab, resetPage]);

  const handleExportExcel = () => {
    const storeName = siteContent.general.storeName;
    const isMutations = activeView === 'mutations';
    return runExport({
      task: () =>
        isMutations
          ? exportMutationsToExcel(filteredMutationLogs, storeName, products, {
              includeFinancials: roleCaps.canViewFinancials,
            })
          : exportInventoryToExcel(filteredRows, storeName, {
              includeFinancials: roleCaps.canViewFinancials,
            }),
      successMessage: isMutations
        ? 'Laporan Excel riwayat mutasi stok (.xlsx) berhasil diunduh.'
        : 'Laporan Excel daftar stok inventori (.xlsx) berhasil diunduh.',
      fallbackErrorMessage: 'Gagal mengekspor laporan Excel inventori.',
      logLabel: 'Gagal mengekspor Excel inventori:',
    });
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 flex-1">
      {/* Page Header & Primary Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-[#3A6B5C] mb-1">
            <span className="w-1.5 h-1.5 bg-[#3A6B5C]" />
            <span>Manajemen Stok Toko</span>
          </div>
          <h1 className="font-headline text-2xl sm:text-3xl font-semibold text-[#18221E] tracking-tight">
            Stok &amp; Inventori Produk
          </h1>
          <p className="text-xs sm:text-sm text-[#52605A] mt-0.5">
            Pantau jumlah stok, tanggal kadaluarsa, harga modal, dan mutasi barang.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 w-full lg:w-auto">
          <button
            type="button"
            disabled={isExporting}
            onClick={() => void handleExportExcel()}
            className="h-10 px-3 sm:px-4 bg-white hover:bg-[#F1F5F3] disabled:opacity-60 disabled:cursor-not-allowed border border-[#E2E8E5] text-[#18221E] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#3A6B5C] shrink-0" />
            <span>{isExporting ? 'Menyiapkan Excel...' : 'Export Excel'}</span>
          </button>

          <button
            type="button"
            disabled={products.length === 0}
            onClick={() => {
              setEditTarget(null);
              setPresetParentProduct(null);
              setFormInitialMode('add-variant');
              setFormOpen(true);
            }}
            className="h-10 px-3 sm:px-4 bg-white hover:bg-[#F1F5F3] disabled:opacity-50 disabled:cursor-not-allowed border border-[#3A6B5C]/40 text-[#2C5246] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Layers className="w-4 h-4 shrink-0" />
            <span>Tambah Varian</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditTarget(null);
              setPresetParentProduct(null);
              setFormInitialMode('new-product');
              setFormOpen(true);
            }}
            className="h-10 px-4 bg-[#3A6B5C] hover:bg-[#2E5649] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Tambah Produk Baru</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher Tab Bar */}
      <div
        role="tablist"
        aria-label="Mode tampilan inventori"
        className="bg-white border border-[#E2E8E5] p-1.5 flex items-center gap-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeView === 'stock'}
          onClick={() => switchView('stock')}
          className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2 text-[11px] sm:text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
            activeView === 'stock'
              ? 'bg-[#18221E] text-white border-[#18221E]'
              : 'bg-[#F8FAF9] text-[#52605A] border-[#E2E8E5] hover:border-[#18221E] hover:text-[#18221E]'
          }`}
        >
          <Package className="w-3.5 h-3.5 shrink-0" />
          <span>Daftar Stok ({kpis.totalSkus})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeView === 'mutations'}
          onClick={() => switchView('mutations')}
          className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2 text-[11px] sm:text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
            activeView === 'mutations'
              ? 'bg-[#18221E] text-white border-[#18221E]'
              : 'bg-[#F8FAF9] text-[#52605A] border-[#E2E8E5] hover:border-[#18221E] hover:text-[#18221E]'
          }`}
        >
          <History className="w-3.5 h-3.5 shrink-0" />
          <span>Riwayat Mutasi ({stockLogs.length})</span>
        </button>
      </div>

      {activeView === 'stock' ? (
        <InventoryStockView
          kpis={kpis}
          canViewFinancials={roleCaps.canViewFinancials}
          canDeleteInventory={roleCaps.canDeleteInventory}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          categoryFilter={categoryFilter}
          onCategoryChange={setCategoryFilter}
          statusTab={statusTab}
          onStatusTabChange={setStatusTab}
          paginatedRows={paginatedRows}
          totalFilteredCount={filteredRows.length}
          currentPage={safeCurrentPage}
          totalPages={totalPages}
          displayStart={displayStart}
          displayEnd={displayEnd}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          onOpenAdjustStock={setAdjustTarget}
          onOpenAddVariant={(product) => {
            setEditTarget(null);
            setPresetParentProduct(product);
            setFormInitialMode('add-variant');
            setFormOpen(true);
          }}
          onOpenSkuMutations={handleOpenSkuMutations}
          onOpenEditVariant={(row) => {
            setPresetParentProduct(null);
            setEditTarget(row);
            setFormOpen(true);
          }}
          onOpenDeleteTarget={setDeleteTarget}
        />
      ) : (
        <StockMutationsView
          allLogs={stockLogs}
          filteredLogs={filteredMutationLogs}
          filters={mutationFilters}
          pageSize={mutPageSize}
          currentPage={mutCurrentPage}
          onFiltersChange={handleMutationFiltersChange}
          onResetFilters={handleResetMutationFilters}
          onPageChange={setMutCurrentPage}
          onPageSizeChange={setMutPageSize}
        />
      )}

      {/* Modals */}
      <StockAdjustmentModal
        target={adjustTarget}
        onClose={() => setAdjustTarget(null)}
      />

      <ProductFormModal
        isOpen={formOpen}
        editTarget={editTarget}
        presetParentProduct={presetParentProduct}
        initialMode={formInitialMode}
        onClose={() => {
          setFormOpen(false);
          setEditTarget(null);
          setPresetParentProduct(null);
        }}
      />

      {roleCaps.canDeleteInventory && (
        <DeleteInventoryModal
          target={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleteVariant={deleteProductVariant}
          onDeleteProduct={deleteProduct}
        />
      )}
    </div>
  );
};
