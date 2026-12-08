import { NormalizedProduct, NormalizedProductVariant } from '../types';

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
