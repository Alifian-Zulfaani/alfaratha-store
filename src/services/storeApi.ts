import { supabase } from '../lib/supabase';
import {
  CartItem,
  NewProductInput,
  NewVariantInput,
  NormalizedProduct,
  NormalizedProductVariant,
  PaymentMethod,
  PricingMode,
  ProductBadgeType,
  ProductCategory,
  StaffUser,
  StockAdjustmentType,
  StockLog,
  StorageLocation,
  TransactionItemSnapshot,
  TransactionRecord,
} from '../types';

interface DbProductVariantRow {
  id: string;
  product_id: string;
  sku: string;
  label: string;
  price: number;
  cost_price: number;
  original_price: number | null;
  stock: number;
  min_stock: number;
  storage_location: StorageLocation;
  expired_date: string;
  sort_order: number;
}

interface DbProductRow {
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

interface DbTransactionItemRow {
  product_id: string;
  variant_id: string;
  sku: string;
  product_name: string;
  variant_label: string;
  unit_price: number;
  cost_price?: number | null;
  quantity: number;
  line_total: number;
}

interface DbTransactionRow {
  id: string;
  invoice_number: string;
  created_at: string;
  cashier_name: string;
  customer_name: string;
  customer_phone: string | null;
  pricing_mode: PricingMode;
  subtotal: number;
  discount: number;
  total: number;
  payment_method: PaymentMethod;
  cash_received: number;
  change_amount: number;
  notes: string | null;
  transaction_items: DbTransactionItemRow[] | null;
}

interface DbStockLogRow {
  id: string;
  created_at: string;
  product_id: string;
  variant_id: string;
  sku: string;
  product_name: string;
  variant_label: string;
  type: StockAdjustmentType;
  delta: number;
  stock_before: number;
  stock_after: number;
  reason: string;
  staff_name: string;
}

interface DbStaffProfileRow {
  id: string;
  username: string;
  email: string;
  name: string;
  role: StaffUser['role'];
  branch: string;
}

function mapVariantRow(v: DbProductVariantRow): NormalizedProductVariant {
  return {
    id: v.id,
    sku: v.sku,
    label: v.label,
    price: v.price,
    costPrice: v.cost_price,
    originalPrice: v.original_price ?? undefined,
    inStock: v.stock > 0,
    stock: v.stock,
    minStock: v.min_stock,
    storageLocation: v.storage_location,
    expiredDate: v.expired_date,
  };
}

function mapProductRow(row: DbProductRow): NormalizedProduct {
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

function mapTransactionRow(row: DbTransactionRow): TransactionRecord {
  const items: TransactionItemSnapshot[] = (row.transaction_items || []).map((item) => ({
    productId: item.product_id,
    variantId: item.variant_id,
    sku: item.sku,
    productName: item.product_name,
    variantLabel: item.variant_label,
    unitPrice: item.unit_price,
    costPrice: item.cost_price ?? 0,
    quantity: item.quantity,
    lineTotal: item.line_total,
  }));

  return {
    id: row.id,
    invoiceNumber: row.invoice_number,
    timestamp: row.created_at,
    cashierName: row.cashier_name,
    customerName: row.customer_name,
    customerPhone: row.customer_phone ?? undefined,
    pricingMode: row.pricing_mode,
    items,
    subtotal: row.subtotal,
    discount: row.discount,
    total: row.total,
    paymentMethod: row.payment_method,
    cashReceived: row.cash_received,
    changeAmount: row.change_amount,
    notes: row.notes ?? undefined,
  };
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
    type: row.type,
    delta: row.delta,
    stockBefore: row.stock_before,
    stockAfter: row.stock_after,
    reason: row.reason,
    staffName: row.staff_name,
  };
}

function mapStaffRow(row: DbStaffProfileRow): StaffUser {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    name: row.name,
    role: row.role,
    branch: row.branch,
  };
}

export function resolveStaffEmail(identifier: string): string {
  const normalized = identifier.trim().toLowerCase();
  if (!normalized) return '';
  return normalized.includes('@') ? normalized : `${normalized}@alfaratha.store`;
}

const SUPABASE_PAGE_SIZE = 1000;
const MAX_FETCH_PAGES = 100;

async function fetchAllBatched<Row extends { id: string }>(
  fetchPage: (
    from: number,
    to: number
  ) => Promise<{ data: Row[] | null; error: { message: string } | null }>
): Promise<Row[]> {
  const collected: Row[] = [];
  const seenIds = new Set<string>();

  for (let page = 0; page < MAX_FETCH_PAGES; page++) {
    const from = page * SUPABASE_PAGE_SIZE;
    const to = from + SUPABASE_PAGE_SIZE - 1;
    const { data, error } = await fetchPage(from, to);

    if (error) {
      throw new Error(error.message);
    }

    const rows = data || [];
    for (const row of rows) {
      if (!seenIds.has(row.id)) {
        seenIds.add(row.id);
        collected.push(row);
      }
    }

    if (rows.length < SUPABASE_PAGE_SIZE) {
      break;
    }
  }

  return collected;
}

export async function fetchProductsFromDb(): Promise<NormalizedProduct[]> {
  const rows = await fetchAllBatched<DbProductRow>(async (from, to) => {
    const { data, error } = await supabase
      .from('products')
      .select('*, product_variants(*)')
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

export async function fetchTransactionsFromDb(): Promise<TransactionRecord[]> {
  const rows = await fetchAllBatched<DbTransactionRow>(async (from, to) => {
    const { data, error } = await supabase
      .from('transactions')
      .select('*, transaction_items(*)')
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, to);
    return {
      data: (data as DbTransactionRow[] | null) ?? null,
      error,
    };
  });

  return rows.map(mapTransactionRow);
}

export async function fetchStockLogsFromDb(): Promise<StockLog[]> {
  const rows = await fetchAllBatched<DbStockLogRow>(async (from, to) => {
    const { data, error } = await supabase
      .from('stock_logs')
      .select('*')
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

export async function fetchStaffProfileById(userId: string): Promise<StaffUser | null> {
  const { data, error } = await supabase
    .from('staff_profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return mapStaffRow(data as DbStaffProfileRow);
}

export async function updateStaffProfileInDb(
  userId: string,
  updates: { name: string; branch: string }
): Promise<{ ok: boolean; user?: StaffUser; error?: string }> {
  const { data, error } = await supabase
    .from('staff_profiles')
    .update({
      name: updates.name.trim(),
      branch: updates.branch.trim(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)
    .select('*')
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message || 'Gagal menyimpan perubahan profil.',
    };
  }

  return { ok: true, user: mapStaffRow(data as DbStaffProfileRow) };
}

export async function processPosCheckoutInDb(payload: {
  items: CartItem[];
  customerName: string;
  customerPhone?: string;
  pricingMode: PricingMode;
  paymentMethod: PaymentMethod;
  cashReceived: number;
  notes?: string;
}): Promise<{ ok: boolean; transaction?: TransactionRecord; error?: string }> {
  const rpcItems = payload.items.map((item) => ({
    product_id: item.productId,
    variant_id: item.variantId,
    quantity: item.quantity,
  }));

  const { data, error } = await supabase.rpc('process_pos_checkout', {
    p_customer_name: payload.customerName,
    p_customer_phone: payload.customerPhone || null,
    p_pricing_mode: payload.pricingMode,
    p_payment_method: payload.paymentMethod,
    p_cash_received: payload.cashReceived,
    p_notes: payload.notes || null,
    p_items: rpcItems,
  });

  if (error || !data) {
    return {
      ok: false,
      error: error?.message || 'Gagal memproses transaksi POS di database.',
    };
  }

  return {
    ok: true,
    transaction: data as TransactionRecord,
  };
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

function isMissingRpcError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  return (
    err.code === 'PGRST202' ||
    err.code === '42883' ||
    (err.message || '').toLowerCase().includes('could not find the function')
  );
}

function mapSkuConstraintError(message: string, sku: string, suffix = ''): string {
  if (message.toLowerCase().includes('product_variants_sku_key')) {
    return `Kode SKU "${sku.trim().toUpperCase()}" sudah digunakan${suffix}.`;
  }
  return message;
}

export async function createProductInDb(
  input: NewProductInput
): Promise<{ ok: boolean; error?: string }> {
  const slug = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const id = `${slug || 'produk'}-${Date.now().toString().slice(-4)}`;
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
    costPrice: number;
    minStock: number;
    storageLocation: StorageLocation;
    expiredDate: string;
  }
): Promise<{ ok: boolean; error?: string }> {
  const now = new Date().toISOString();

  const { error: prodErr } = await supabase
    .from('products')
    .update({
      name: updates.name.trim(),
      category: updates.category,
      origin: updates.origin.trim(),
      description: updates.description.trim(),
      badge_text: updates.badgeText?.trim() || 'Pilihan Toko',
      image_url: updates.imageUrl.trim() || '/images/ajwa.webp',
      updated_at: now,
    })
    .eq('id', productId);

  if (prodErr) {
    return { ok: false, error: prodErr.message };
  }

  const { error: varErr } = await supabase
    .from('product_variants')
    .update({
      label: updates.variantLabel.trim(),
      sku: updates.sku.trim().toUpperCase(),
      price: updates.price,
      cost_price: updates.costPrice,
      min_stock: updates.minStock,
      storage_location: updates.storageLocation,
      expired_date: updates.expiredDate,
      updated_at: now,
    })
    .eq('id', variantId)
    .eq('product_id', productId);

  if (varErr) {
    return {
      ok: false,
      error: mapSkuConstraintError(varErr.message, updates.sku, ' varian lain'),
    };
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

  const labelSlug = cleanLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 24);
  const variantId = `${input.productId}-${labelSlug || 'var'}-${Date.now().toString().slice(-4)}`;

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
  });

  if (!error) {
    return { ok: true };
  }

  if (!isMissingRpcError(error)) {
    return { ok: false, error: mapSkuConstraintError(error.message, cleanSku) };
  }

  // Fallback when migration 20261130000001 has not been executed in SQL Editor yet
  const { data: existingVariants, error: listErr } = await supabase
    .from('product_variants')
    .select('sort_order')
    .eq('product_id', input.productId);

  if (listErr) {
    return { ok: false, error: listErr.message };
  }

  const maxSort = (existingVariants || []).reduce(
    (max, row) => Math.max(max, Number((row as { sort_order?: number }).sort_order ?? 0)),
    -1
  );

  const { error: insertErr } = await supabase.from('product_variants').insert({
    id: variantId,
    product_id: input.productId,
    sku: cleanSku,
    label: cleanLabel,
    price: Math.max(0, input.price),
    cost_price: Math.max(0, input.costPrice),
    stock: cleanStock,
    min_stock: Math.max(1, input.minStock),
    storage_location: input.storageLocation,
    expired_date: expiredDate,
    sort_order: maxSort + 1,
  });

  if (insertErr) {
    return { ok: false, error: mapSkuConstraintError(insertErr.message, cleanSku) };
  }

  if (cleanStock > 0) {
    const [{ data: authData }, { data: prodRow }] = await Promise.all([
      supabase.auth.getUser(),
      supabase.from('products').select('name').eq('id', input.productId).maybeSingle(),
    ]);
    const userId = authData.user?.id;
    const profile = userId ? await fetchStaffProfileById(userId) : null;
    await supabase.from('stock_logs').insert({
      product_id: input.productId,
      variant_id: variantId,
      sku: cleanSku,
      product_name: (prodRow as { name?: string } | null)?.name || input.productId,
      variant_label: cleanLabel,
      type: 'restock',
      delta: cleanStock,
      stock_before: 0,
      stock_after: cleanStock,
      reason: 'Penambahan Varian SKU Baru',
      staff_id: profile?.id ?? null,
      staff_name: profile?.name || 'Staff Alfaratha',
    });
  }

  return { ok: true };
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

  if (!isMissingRpcError(error)) {
    return { ok: false, error: error.message };
  }

  // Fallback when migration 20261130000001 has not been executed in SQL Editor yet
  const { data: siblingRows, error: countErr } = await supabase
    .from('product_variants')
    .select('id')
    .eq('product_id', productId);

  if (countErr) {
    return { ok: false, error: countErr.message };
  }

  if ((siblingRows || []).length <= 1) {
    return {
      ok: false,
      error:
        'Produk minimal harus memiliki 1 varian aktif. Gunakan Hapus Produk untuk menghapus seluruh produk.',
    };
  }

  const { error: delErr } = await supabase
    .from('product_variants')
    .delete()
    .eq('id', variantId)
    .eq('product_id', productId);

  if (delErr) {
    return { ok: false, error: delErr.message };
  }

  await supabase
    .from('products')
    .update({ default_variant_index: 0, updated_at: new Date().toISOString() })
    .eq('id', productId);

  return { ok: true };
}

export async function deleteProductInDb(
  productId: string
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.from('products').delete().eq('id', productId);
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}
