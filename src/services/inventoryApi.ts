import { supabase } from '../lib/supabase';
import { deleteStoreImageByUrl, isSupabaseStorageUrl } from './storageApi';
import { fetchAllSupabaseRange } from './supabasePagination';
import { isMissingRpcError, mapSkuConstraintError } from './supabaseErrors';
import { buildTimedSlugId } from '../utils/slug';
import {
  DbProductRow,
  FINANCIAL_VARIANT_COLUMNS,
  mapProductRow,
  PUBLIC_VARIANT_COLUMNS,
} from '../utils/catalogMappers';
import {
  NewProductInput,
  NewVariantInput,
  NormalizedProduct,
  ProductCategory,
  StockAdjustmentType,
  StockLog,
  StorageLocation,
} from '../types';

interface DbStockLogRow {
  id: string;
  created_at: string;
  product_id: string;
  variant_id: string;
  sku: string;
  product_name: string;
  variant_label: string;
  category?: Exclude<ProductCategory, 'all'> | null;
  cost_price?: number | null;
  type: StockAdjustmentType;
  delta: number;
  stock_before: number;
  stock_after: number;
  reason: string;
  staff_name: string;
}

function mapStockLogRow(row: DbStockLogRow): StockLog {
  return {
    id: row.id,
    timestamp: row.created_at,
    productId: row.product_id,
    variantId: row.variant_id,
    sku: row.sku,
    productName: row.product_name,
    variantLabel: row.variant_label,
    category: row.category ?? undefined,
    costPrice: row.cost_price ?? 0,
    type: row.type,
    delta: row.delta,
    stockBefore: row.stock_before,
    stockAfter: row.stock_after,
    reason: row.reason,
    staffName: row.staff_name,
  };
}

export async function fetchProductsFromDb(options?: {
  includeCostPrice?: boolean;
}): Promise<NormalizedProduct[]> {
  const variantSelect = options?.includeCostPrice
    ? FINANCIAL_VARIANT_COLUMNS
    : PUBLIC_VARIANT_COLUMNS;

  const rows = await fetchAllSupabaseRange<DbProductRow>(async (from, to) => {
    const { data, error } = await supabase
      .from('products')
      .select(`*, product_variants(${variantSelect})`)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, to);
    return {
      data: (data as DbProductRow[] | null) ?? null,
      error,
    };
  });

  return rows.map(mapProductRow);
}

const PUBLIC_STOCK_LOG_COLUMNS =
  'id, created_at, product_id, variant_id, sku, product_name, variant_label, category, type, delta, stock_before, stock_after, reason, staff_name';
const FINANCIAL_STOCK_LOG_COLUMNS = `${PUBLIC_STOCK_LOG_COLUMNS}, cost_price`;

export async function fetchStockLogsFromDb(options?: {
  includeCostPrice?: boolean;
}): Promise<StockLog[]> {
  const selectCols = options?.includeCostPrice
    ? FINANCIAL_STOCK_LOG_COLUMNS
    : PUBLIC_STOCK_LOG_COLUMNS;

  const rows = await fetchAllSupabaseRange<DbStockLogRow>(async (from, to) => {
    const { data, error } = await supabase
      .from('stock_logs')
      .select(selectCols)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, to);
    return {
      data: (data as DbStockLogRow[] | null) ?? null,
      error,
    };
  });

  return rows.map(mapStockLogRow);
}

export async function adjustVariantStockInDb(
  productId: string,
  variantId: string,
  delta: number,
  type: Exclude<StockAdjustmentType, 'penjualan'>,
  reason: string
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.rpc('adjust_variant_stock', {
    p_product_id: productId,
    p_variant_id: variantId,
    p_delta: delta,
    p_type: type,
    p_reason: reason,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function createProductInDb(
  input: NewProductInput
): Promise<{ ok: boolean; error?: string }> {
  const id = buildTimedSlugId('', input.name, 'produk');
  const variantId = `${id}-v1`;

  const { error } = await supabase.rpc('create_product_with_variant', {
    p_id: id,
    p_name: input.name,
    p_category: input.category,
    p_origin: input.origin,
    p_description: input.description,
    p_badge_text: input.badgeText?.trim() || 'Pilihan Toko',
    p_image_url: input.imageUrl,
    p_variant_id: variantId,
    p_sku: input.sku,
    p_variant_label: input.variantLabel,
    p_price: input.price,
    p_cost_price: input.costPrice,
    p_stock: input.stock,
    p_min_stock: input.minStock,
    p_storage_location: input.storageLocation,
    p_expired_date: input.expiredDate || '2027-08-31',
  });

  if (error) {
    return { ok: false, error: mapSkuConstraintError(error.message, input.sku) };
  }

  if (input.isGrosirFixed) {
    const { error: grosirErr } = await supabase
      .from('product_variants')
      .update({ is_grosir_fixed: true, updated_at: new Date().toISOString() })
      .eq('id', variantId)
      .eq('product_id', id);
    if (grosirErr) {
      return { ok: false, error: grosirErr.message };
    }
  }

  return { ok: true };
}

export async function updateProductVariantInDb(
  productId: string,
  variantId: string,
  updates: {
    name: string;
    category: Exclude<ProductCategory, 'all'>;
    origin: string;
    description: string;
    badgeText?: string;
    imageUrl: string;
    variantLabel: string;
    sku: string;
    price: number;
    costPrice?: number;
    minStock: number;
    storageLocation: StorageLocation;
    expiredDate: string;
    isGrosirFixed?: boolean;
  },
  options?: {
    canUpdateCostPrice?: boolean;
    cleanupUnusedImageUrl?: string;
  }
): Promise<{ ok: boolean; error?: string }> {
  const cleanSku = updates.sku.trim().toUpperCase();
  const cleanImage = updates.imageUrl.trim() || '/images/ajwa.webp';

  const { error: rpcErr } = await supabase.rpc('update_product_with_variant', {
    p_product_id: productId,
    p_variant_id: variantId,
    p_name: updates.name.trim(),
    p_category: updates.category,
    p_origin: updates.origin.trim(),
    p_description: updates.description.trim(),
    p_badge_text: updates.badgeText?.trim() || 'Pilihan Toko',
    p_image_url: cleanImage,
    p_variant_label: updates.variantLabel.trim(),
    p_sku: cleanSku,
    p_price: updates.price,
    p_cost_price:
      options?.canUpdateCostPrice && updates.costPrice !== undefined
        ? updates.costPrice
        : null,
    p_min_stock: updates.minStock,
    p_storage_location: updates.storageLocation,
    p_expired_date: updates.expiredDate,
    p_is_grosir_fixed: Boolean(updates.isGrosirFixed),
  });

  if (rpcErr) {
    if (!isMissingRpcError(rpcErr)) {
      return {
        ok: false,
        error: mapSkuConstraintError(rpcErr.message, updates.sku, ' varian lain'),
      };
    }

    // Fallback when migration 20261204000002 is not executed yet
    const now = new Date().toISOString();
    const { error: prodErr } = await supabase
      .from('products')
      .update({
        name: updates.name.trim(),
        category: updates.category,
        origin: updates.origin.trim(),
        description: updates.description.trim(),
        badge_text: updates.badgeText?.trim() || 'Pilihan Toko',
        image_url: cleanImage,
        updated_at: now,
      })
      .eq('id', productId);

    if (prodErr) {
      return { ok: false, error: prodErr.message };
    }

    const variantPayload: Record<string, string | number | boolean> = {
      label: updates.variantLabel.trim(),
      sku: cleanSku,
      price: updates.price,
      min_stock: updates.minStock,
      storage_location: updates.storageLocation,
      expired_date: updates.expiredDate,
      is_grosir_fixed: Boolean(updates.isGrosirFixed),
      updated_at: now,
    };

    if (options?.canUpdateCostPrice && updates.costPrice !== undefined) {
      variantPayload.cost_price = updates.costPrice;
    }

    const { error: varErr } = await supabase
      .from('product_variants')
      .update(variantPayload)
      .eq('id', variantId)
      .eq('product_id', productId);

    if (varErr) {
      return {
        ok: false,
        error: mapSkuConstraintError(varErr.message, updates.sku, ' varian lain'),
      };
    }
  }

  const oldUrl = options?.cleanupUnusedImageUrl;
  if (oldUrl && oldUrl !== cleanImage && isSupabaseStorageUrl(oldUrl)) {
    void deleteStoreImageByUrl(oldUrl).catch(() => {});
  }

  return { ok: true };
}

export async function addProductVariantInDb(
  input: NewVariantInput
): Promise<{ ok: boolean; error?: string }> {
  const cleanSku = input.sku.trim().toUpperCase();
  const cleanLabel = input.variantLabel.trim();
  const expiredDate = input.expiredDate || '2027-08-31';
  const cleanStock = Math.max(0, input.stock);
  const variantId = buildTimedSlugId(input.productId, cleanLabel, 'var', 24);

  const { error } = await supabase.rpc('add_product_variant', {
    p_product_id: input.productId,
    p_variant_id: variantId,
    p_sku: cleanSku,
    p_variant_label: cleanLabel,
    p_price: input.price,
    p_cost_price: input.costPrice,
    p_stock: cleanStock,
    p_min_stock: input.minStock,
    p_storage_location: input.storageLocation,
    p_expired_date: expiredDate,
    p_is_grosir_fixed: Boolean(input.isGrosirFixed),
  });

  if (!error) {
    return { ok: true };
  }

  if (isMissingRpcError(error)) {
    return {
      ok: false,
      error: 'Fungsi database add_product_variant belum tersedia. Jalankan migrasi Supabase terbaru.',
    };
  }

  return { ok: false, error: mapSkuConstraintError(error.message, cleanSku) };
}

export async function deleteProductVariantInDb(
  productId: string,
  variantId: string
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.rpc('delete_product_variant', {
    p_product_id: productId,
    p_variant_id: variantId,
  });

  if (!error) {
    return { ok: true };
  }

  if (isMissingRpcError(error)) {
    return {
      ok: false,
      error:
        'Fungsi database delete_product_variant belum tersedia. Jalankan migrasi Supabase terbaru.',
    };
  }

  return { ok: false, error: error.message };
}

export async function deleteProductInDb(
  productId: string,
  options?: { cleanupUnusedImageUrl?: string }
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.from('products').delete().eq('id', productId);
  if (error) {
    return { ok: false, error: error.message };
  }

  const oldUrl = options?.cleanupUnusedImageUrl;
  if (oldUrl && isSupabaseStorageUrl(oldUrl)) {
    void deleteStoreImageByUrl(oldUrl).catch(() => {});
  }

  return { ok: true };
}
