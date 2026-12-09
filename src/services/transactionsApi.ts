import { supabase } from '../lib/supabase';
import { fetchAllSupabaseRange } from './supabasePagination';
import { isMissingRpcError } from './supabaseErrors';
import {
  CartItem,
  PaymentMethod,
  PricingMode,
  ProductCategory,
  TransactionItemSnapshot,
  TransactionRecord,
  TransactionStatus,
} from '../types';

interface DbTransactionItemRow {
  product_id: string;
  variant_id: string;
  sku: string;
  product_name: string;
  variant_label: string;
  category?: Exclude<ProductCategory, 'all'> | null;
  unit_price: number;
  cost_price?: number | null;
  quantity: number;
  line_total: number;
}

interface DbTransactionRow {
  id: string;
  invoice_number: string;
  created_at: string;
  cashier_id?: string | null;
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
  status?: TransactionStatus | null;
  voided_at?: string | null;
  voided_by_name?: string | null;
  void_reason?: string | null;
  transaction_items: DbTransactionItemRow[] | null;
}

function mapTransactionRow(row: DbTransactionRow): TransactionRecord {
  const items: TransactionItemSnapshot[] = (row.transaction_items || []).map((item) => ({
    productId: item.product_id,
    variantId: item.variant_id,
    sku: item.sku,
    productName: item.product_name,
    variantLabel: item.variant_label,
    category: item.category ?? undefined,
    unitPrice: item.unit_price,
    costPrice: item.cost_price ?? 0,
    quantity: item.quantity,
    lineTotal: item.line_total,
  }));

  return {
    id: row.id,
    invoiceNumber: row.invoice_number,
    timestamp: row.created_at,
    cashierId: row.cashier_id ?? undefined,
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
    status: row.status === 'voided' ? 'voided' : 'completed',
    voidedAt: row.voided_at ?? undefined,
    voidedByName: row.voided_by_name ?? undefined,
    voidReason: row.void_reason ?? undefined,
  };
}

export async function fetchTransactionsFromDb(options?: {
  includeCostPrice?: boolean;
}): Promise<TransactionRecord[]> {
  const itemSelect = options?.includeCostPrice
    ? 'id, transaction_id, product_id, variant_id, sku, product_name, variant_label, category, unit_price, cost_price, quantity, line_total'
    : 'id, transaction_id, product_id, variant_id, sku, product_name, variant_label, category, unit_price, quantity, line_total';

  const rows = await fetchAllSupabaseRange<DbTransactionRow>(async (from, to) => {
    const { data, error } = await supabase
      .from('transactions')
      .select(`*, transaction_items(${itemSelect})`)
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

export async function voidPosTransactionInDb(
  transactionId: string,
  reason: string
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.rpc('void_pos_transaction', {
    p_transaction_id: transactionId,
    p_reason: reason.trim(),
  });

  if (error) {
    if (isMissingRpcError(error)) {
      return {
        ok: false,
        error:
          'Fungsi void_pos_transaction belum tersedia. Jalankan migrasi Supabase Prioritas 2 terlebih dahulu.',
      };
    }
    return { ok: false, error: error.message };
  }

  return { ok: true };
}
