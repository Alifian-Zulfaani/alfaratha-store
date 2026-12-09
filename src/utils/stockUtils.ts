import {
  NormalizedProduct,
  NormalizedProductVariant,
  StockAdjustmentType,
  StockLog,
} from '../types';
import { getWibTodayStartMs } from './financeAnalytics';

export type StockHealth = 'out' | 'low' | 'available';

export interface FlattenedVariantRow {
  product: NormalizedProduct;
  variant: NormalizedProductVariant;
}

/**
 * Classifies a variant stock level consistently across storefront cards,
 * hero showcase badges, POS terminal tiles, and inventory tables.
 */
export function getStockHealth(
  stock: number,
  minStock: number,
  inStockFlag = true
): StockHealth {
  if (stock <= 0 || !inStockFlag) {
    return 'out';
  }
  if (stock <= minStock) {
    return 'low';
  }
  return 'available';
}

/**
 * Flattens nested product variants into sellable/manageable `(product, variant)` rows.
 */
export function flattenProductVariants(
  products: readonly NormalizedProduct[]
): FlattenedVariantRow[] {
  const rows: FlattenedVariantRow[] = [];
  for (const product of products) {
    for (const variant of product.variants) {
      rows.push({ product, variant });
    }
  }
  return rows;
}

export type MutationPeriodFilter = 'all' | 'today' | '7d' | '30d';

export interface MutationFilterState {
  searchQuery: string;
  typeFilter: 'all' | StockAdjustmentType;
  staffFilter: string;
  periodFilter: MutationPeriodFilter;
}

export const MUTATION_TYPE_LABELS: Record<StockAdjustmentType, string> = {
  penjualan: 'Penjualan POS',
  restock: 'Restock Masuk',
  rusak: 'Stok Rusak',
  retur: 'Retur / Void',
  koreksi: 'Koreksi Opname',
};

export function getPeriodStartTimestamp(period: MutationPeriodFilter): number | null {
  if (period === 'all') return null;
  const todayMs = getWibTodayStartMs();
  if (period === 'today') return todayMs;
  if (period === '7d') return todayMs - 6 * 86_400_000;
  return todayMs - 29 * 86_400_000;
}

/**
 * Pure filter helper shared by the DataTable UI and exports so both
 * stay strictly consistent with the active search query, type, staff, and period.
 */
export function filterStockLogs(logs: StockLog[], filters: MutationFilterState): StockLog[] {
  const query = filters.searchQuery.trim().toLowerCase();
  const periodStart = getPeriodStartTimestamp(filters.periodFilter);

  return logs.filter((log) => {
    if (filters.typeFilter !== 'all' && log.type !== filters.typeFilter) {
      return false;
    }
    if (filters.staffFilter !== 'all' && log.staffName !== filters.staffFilter) {
      return false;
    }
    if (periodStart !== null && new Date(log.timestamp).getTime() < periodStart) {
      return false;
    }
    if (query) {
      const haystacks = [
        log.sku,
        log.productName,
        log.variantLabel,
        log.reason,
        log.staffName,
        MUTATION_TYPE_LABELS[log.type],
      ];
      if (!haystacks.some((val) => val.toLowerCase().includes(query))) {
        return false;
      }
    }
    return true;
  });
}
