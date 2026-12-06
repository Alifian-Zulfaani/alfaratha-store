import {
  NormalizedProduct,
  NormalizedProductVariant,
  ProductBadgeType,
  ProductCategory,
  StorageLocation,
} from '../types';

export interface DbProductVariantRow {
  id: string;
  product_id: string;
  sku: string;
  label: string;
  price: number;
  cost_price?: number | null;
  original_price: number | null;
  stock: number;
  min_stock: number;
  storage_location: StorageLocation;
  expired_date: string;
  is_grosir_fixed?: boolean | null;
  sort_order: number;
}

export interface DbProductRow {
  id: string;
  name: string;
  category: Exclude<ProductCategory, 'all'>;
  origin: string;
  description: string;
  badge: ProductBadgeType | null;
  badge_text: string | null;
  image_url: string;
  default_variant_index: number;
  features: string[] | null;
  rating: number | string;
  reviews_count: number;
  sort_order: number;
  product_variants: DbProductVariantRow[] | null;
}

export const PUBLIC_VARIANT_COLUMNS =
  'id, product_id, sku, label, price, original_price, stock, min_stock, storage_location, expired_date, is_grosir_fixed, sort_order, created_at, updated_at';

export const FINANCIAL_VARIANT_COLUMNS = `${PUBLIC_VARIANT_COLUMNS}, cost_price`;

export function mapVariantRow(v: DbProductVariantRow): NormalizedProductVariant {
  return {
    id: v.id,
    sku: v.sku,
    label: v.label,
    price: v.price,
    costPrice: v.cost_price ?? 0,
    originalPrice: v.original_price ?? undefined,
    inStock: v.stock > 0,
    stock: v.stock,
    minStock: v.min_stock,
    storageLocation: v.storage_location,
    expiredDate: v.expired_date,
    isGrosirFixed: Boolean(v.is_grosir_fixed),
  };
}

export function mapProductRow(row: DbProductRow): NormalizedProduct {
  const sortedVariants = [...(row.product_variants || [])].sort(
    (a, b) => a.sort_order - b.sort_order
  );
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    origin: row.origin,
    description: row.description,
    badge: row.badge ?? undefined,
    badgeText: row.badge_text ?? undefined,
    imageUrl: row.image_url,
    defaultVariantIndex: row.default_variant_index,
    features: row.features ?? [],
    rating: Number(row.rating),
    reviewsCount: row.reviews_count,
    variants: sortedVariants.map(mapVariantRow),
  };
}
