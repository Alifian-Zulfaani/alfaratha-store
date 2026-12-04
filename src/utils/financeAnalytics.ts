import {
  NormalizedProduct,
  PaymentMethod,
  ProductCategory,
  StockLog,
  TransactionRecord,
} from '../types';

export type AnalyticsPeriod = 'today' | '7d' | '30d' | 'month' | 'all';
export type AnalyticsCategoryKey = Exclude<ProductCategory, 'all'> | 'lainnya';

const WIB_OFFSET_MS = 7 * 3_600_000;

export const ANALYTICS_PERIOD_OPTIONS: { key: AnalyticsPeriod; label: string }[] = [
  { key: 'today', label: 'Hari Ini' },
  { key: '7d', label: '7 Hari' },
  { key: '30d', label: '30 Hari' },
  { key: 'month', label: 'Bulan Ini' },
  { key: 'all', label: 'Semua' },
];

const CATEGORY_TITLES: Record<AnalyticsCategoryKey, string> = {
  kurma: 'Kurma Premium',
  'kismis-kacang': 'Kacang & Kismis',
  'cokelat-gift': 'Cokelat & Suvenir',
  'zamzam-herbal': 'Air Zamzam & Herbal',
  paket: 'Paket Oleh-Oleh',
  lainnya: 'Produk Lainnya / Arsip',
};

const PAYMENT_TITLES: Record<PaymentMethod, string> = {
  cash: 'Tunai / Cash',
  qris: 'QRIS',
  transfer: 'Transfer Bank',
  edc: 'Debit EDC',
};

export function getWibDateKey(input: string | Date = new Date()): string {
  const d = typeof input === 'string' ? new Date(input) : input;
  const shifted = new Date(d.getTime() + WIB_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** @deprecated Use getWibDateKey for deterministic WIB (UTC+7) day grouping */
export const getLocalDateKey = getWibDateKey;

export function getWibTodayStartMs(): number {
  const shifted = new Date(Date.now() + WIB_OFFSET_MS);
  return (
    Date.UTC(
      shifted.getUTCFullYear(),
      shifted.getUTCMonth(),
      shifted.getUTCDate(),
      0,
      0,
      0,
      0
    ) - WIB_OFFSET_MS
  );
}

export function getWibMonthStartMs(): number {
  const shifted = new Date(Date.now() + WIB_OFFSET_MS);
  return (
    Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), 1, 0, 0, 0, 0) -
    WIB_OFFSET_MS
  );
}

export function getAnalyticsPeriodStartMs(period: AnalyticsPeriod): number | null {
  if (period === 'all') return null;
  if (period === 'month') return getWibMonthStartMs();
  const startOfToday = getWibTodayStartMs();
  if (period === 'today') return startOfToday;
  if (period === '7d') return startOfToday - 6 * 86_400_000;
  return startOfToday - 29 * 86_400_000;
}

export function buildVariantCostMap(products: NormalizedProduct[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const product of products) {
    for (const variant of product.variants) {
      map.set(variant.id, variant.costPrice);
    }
  }
  return map;
}

function buildCategoryLookups(products: NormalizedProduct[]) {
  const byVariantId = new Map<string, Exclude<ProductCategory, 'all'>>();
  const byProductId = new Map<string, Exclude<ProductCategory, 'all'>>();
  for (const product of products) {
    byProductId.set(product.id, product.category);
    for (const variant of product.variants) {
      byVariantId.set(variant.id, product.category);
    }
  }
  return { byVariantId, byProductId };
}

export function computeTransactionFinancials(
  trx: TransactionRecord,
  variantCostMap: Map<string, number>
): { hpp: number; grossProfit: number; marginPct: number } {
  let hpp = 0;
  for (const item of trx.items) {
    const unitCost =
      item.costPrice > 0 ? item.costPrice : variantCostMap.get(item.variantId) ?? 0;
    hpp += unitCost * item.quantity;
  }
  const grossProfit = trx.total - hpp;
  const marginPct = trx.total > 0 ? Math.round((grossProfit / trx.total) * 1000) / 10 : 0;
  return { hpp, grossProfit, marginPct };
}

export function computeMutationCostImpact(
  log: StockLog,
  variantCostMap: Map<string, number>
): number {
  const unitCost =
    typeof log.costPrice === 'number' && log.costPrice > 0
      ? log.costPrice
      : variantCostMap.get(log.variantId) ?? 0;
  return log.delta * unitCost;
}

export function isShrinkageLossLog(log: StockLog): boolean {
  return (log.type === 'rusak' || log.type === 'koreksi') && log.delta < 0;
}

export interface DailyTrendPoint {
  dateKey: string;
  label: string;
  omzet: number;
  hpp: number;
  labaKotor: number;
  kerugian: number;
  transaksi: number;
}

export interface CategoryBreakdownItem {
  category: AnalyticsCategoryKey;
  name: string;
  revenue: number;
  units: number;
  sharePct: number;
}

export interface PaymentBreakdownItem {
  method: PaymentMethod;
  label: string;
  count: number;
  total: number;
  sharePct: number;
}

export interface TopProductPerformance {
  sku: string;
  productName: string;
  variantLabel: string;
  unitsSold: number;
  revenueBruto: number;
  hpp: number;
  estMarginBeforeDiscount: number;
}

export interface ExpiringVariantAlert {
  productId: string;
  productName: string;
  variantId: string;
  sku: string;
  variantLabel: string;
  stock: number;
  expiredDate: string;
  daysRemaining: number;
}

export interface RecentLossEntry {
  id: string;
  timestamp: string;
  sku: string;
  productName: string;
  variantLabel: string;
  type: StockLog['type'];
  unitsLost: number;
  lossAmount: number;
  reason: string;
  staffName: string;
}

export interface DashboardAnalyticsResult {
  kpis: {
    revenue: number;
    subtotalBeforeDiscount: number;
    totalDiscount: number;
    invoiceCount: number;
    avgOrder: number;
    cogs: number;
    grossProfit: number;
    marginPercent: number;
    damagedLoss: number;
    damagedUnits: number;
    opnameLoss: number;
    opnameMinusUnits: number;
    totalLoss: number;
    lossLogCount: number;
    netProfit: number;
    inventoryCostValue: number;
    inventoryRetailValue: number;
    totalSkus: number;
    totalUnits: number;
  };
  dailyTrend: DailyTrendPoint[];
  categoryBreakdown: CategoryBreakdownItem[];
  paymentBreakdown: PaymentBreakdownItem[];
  pricingBreakdown: {
    eceranCount: number;
    eceranTotal: number;
    jamaahCount: number;
    jamaahTotal: number;
  };
  topProducts: TopProductPerformance[];
  lowStockAlerts: {
    productId: string;
    productName: string;
    variantId: string;
    sku: string;
    variantLabel: string;
    stock: number;
    minStock: number;
  }[];
  expiringSoonAlerts: ExpiringVariantAlert[];
  recentLossLogs: RecentLossEntry[];
}

export function buildDashboardAnalytics(
  products: NormalizedProduct[],
  transactions: TransactionRecord[],
  stockLogs: StockLog[],
  period: AnalyticsPeriod
): DashboardAnalyticsResult {
  const variantCostMap = buildVariantCostMap(products);
  const { byVariantId, byProductId } = buildCategoryLookups(products);
  const startMs = getAnalyticsPeriodStartMs(period);

  const activeTrx = transactions.filter((t) => t.status !== 'voided');

  const filteredTrx =
    startMs === null
      ? activeTrx
      : activeTrx.filter((t) => new Date(t.timestamp).getTime() >= startMs);

  const filteredLogs =
    startMs === null
      ? stockLogs
      : stockLogs.filter((l) => new Date(l.timestamp).getTime() >= startMs);

  let revenue = 0;
  let subtotalBeforeDiscount = 0;
  let totalDiscount = 0;
  let cogs = 0;
  let eceranCount = 0;
  let eceranTotal = 0;
  let jamaahCount = 0;
  let jamaahTotal = 0;

  const dailyMap = new Map<
    string,
    { omzet: number; hpp: number; labaKotor: number; kerugian: number; transaksi: number }
  >();

  const ensureDay = (key: string) => {
    let bucket = dailyMap.get(key);
    if (!bucket) {
      bucket = { omzet: 0, hpp: 0, labaKotor: 0, kerugian: 0, transaksi: 0 };
      dailyMap.set(key, bucket);
    }
    return bucket;
  };

  // Pre-seed continuous calendar days in WIB when using a bounded period
  if (startMs !== null) {
    const todayWibStart = getWibTodayStartMs();
    for (let cursorMs = startMs; cursorMs <= todayWibStart; cursorMs += 86_400_000) {
      ensureDay(getWibDateKey(new Date(cursorMs)));
    }
  }

  const paymentAcc: Record<PaymentMethod, { count: number; total: number }> = {
    cash: { count: 0, total: 0 },
    qris: { count: 0, total: 0 },
    transfer: { count: 0, total: 0 },
    edc: { count: 0, total: 0 },
  };

  const categoryAcc: Record<AnalyticsCategoryKey, { revenue: number; units: number }> = {
    kurma: { revenue: 0, units: 0 },
    'kismis-kacang': { revenue: 0, units: 0 },
    'cokelat-gift': { revenue: 0, units: 0 },
    'zamzam-herbal': { revenue: 0, units: 0 },
    paket: { revenue: 0, units: 0 },
    lainnya: { revenue: 0, units: 0 },
  };

  const productPerfMap = new Map<string, TopProductPerformance>();

  for (const trx of filteredTrx) {
    const fin = computeTransactionFinancials(trx, variantCostMap);
    revenue += trx.total;
    subtotalBeforeDiscount += trx.subtotal;
    totalDiscount += trx.discount;
    cogs += fin.hpp;

    if (trx.pricingMode === 'jamaah') {
      jamaahCount++;
      jamaahTotal += trx.total;
    } else {
      eceranCount++;
      eceranTotal += trx.total;
    }

    paymentAcc[trx.paymentMethod].count++;
    paymentAcc[trx.paymentMethod].total += trx.total;

    const dayKey = getLocalDateKey(trx.timestamp);
    const dayBucket = ensureDay(dayKey);
    dayBucket.omzet += trx.total;
    dayBucket.hpp += fin.hpp;
    dayBucket.labaKotor += fin.grossProfit;
    dayBucket.transaksi += 1;

    // Proportional net factor so category revenue reflects net invoice total after discount
    const netFactor = trx.subtotal > 0 ? trx.total / trx.subtotal : 1;

    for (const item of trx.items) {
      const cat: AnalyticsCategoryKey =
        item.category ??
        byVariantId.get(item.variantId) ??
        byProductId.get(item.productId) ??
        'lainnya';
      categoryAcc[cat].revenue += Math.round(item.lineTotal * netFactor);
      categoryAcc[cat].units += item.quantity;

      const unitCost =
        item.costPrice > 0 ? item.costPrice : variantCostMap.get(item.variantId) ?? 0;
      const itemCostTotal = unitCost * item.quantity;
      const key = item.variantId || item.sku;
      const existing = productPerfMap.get(key);
      if (existing) {
        existing.unitsSold += item.quantity;
        existing.revenueBruto += item.lineTotal;
        existing.hpp += itemCostTotal;
        existing.estMarginBeforeDiscount = existing.revenueBruto - existing.hpp;
      } else {
        productPerfMap.set(key, {
          sku: item.sku,
          productName: item.productName,
          variantLabel: item.variantLabel,
          unitsSold: item.quantity,
          revenueBruto: item.lineTotal,
          hpp: itemCostTotal,
          estMarginBeforeDiscount: item.lineTotal - itemCostTotal,
        });
      }
    }
  }

  let damagedLoss = 0;
  let damagedUnits = 0;
  let opnameLoss = 0;
  let opnameMinusUnits = 0;
  let lossLogCount = 0;
  const recentLossLogs: RecentLossEntry[] = [];

  for (const log of filteredLogs) {
    if (!isShrinkageLossLog(log)) continue;
    lossLogCount++;
    const unitsLost = Math.abs(log.delta);
    const lossAmount = Math.abs(computeMutationCostImpact(log, variantCostMap));

    if (log.type === 'rusak') {
      damagedUnits += unitsLost;
      damagedLoss += lossAmount;
    } else {
      opnameMinusUnits += unitsLost;
      opnameLoss += lossAmount;
    }

    const dayKey = getLocalDateKey(log.timestamp);
    const dayBucket = ensureDay(dayKey);
    dayBucket.kerugian += lossAmount;

    if (recentLossLogs.length < 5) {
      recentLossLogs.push({
        id: log.id,
        timestamp: log.timestamp,
        sku: log.sku,
        productName: log.productName,
        variantLabel: log.variantLabel,
        type: log.type,
        unitsLost,
        lossAmount,
        reason: log.reason,
        staffName: log.staffName,
      });
    }
  }

  const grossProfit = revenue - cogs;
  const marginPercent = revenue > 0 ? Math.round((grossProfit / revenue) * 1000) / 10 : 0;
  const totalLoss = damagedLoss + opnameLoss;
  const netProfit = grossProfit - totalLoss;

  // Live Inventory Assets & Operational Alerts
  let inventoryCostValue = 0;
  let inventoryRetailValue = 0;
  let totalSkus = 0;
  let totalUnits = 0;

  const lowStockAlerts: DashboardAnalyticsResult['lowStockAlerts'] = [];
  const expiringSoonAlerts: ExpiringVariantAlert[] = [];

  const todayMidnightMs = getWibTodayStartMs();

  for (const product of products) {
    for (const variant of product.variants) {
      totalSkus++;
      totalUnits += variant.stock;
      inventoryCostValue += variant.stock * variant.costPrice;
      inventoryRetailValue += variant.stock * variant.price;

      if (variant.stock <= variant.minStock) {
        lowStockAlerts.push({
          productId: product.id,
          productName: product.name,
          variantId: variant.id,
          sku: variant.sku,
          variantLabel: variant.label,
          stock: variant.stock,
          minStock: variant.minStock,
        });
      }

      if (variant.expiredDate) {
        const expMs = new Date(`${variant.expiredDate}T00:00:00+07:00`).getTime();
        if (!Number.isNaN(expMs)) {
          const daysRemaining = Math.ceil((expMs - todayMidnightMs) / 86_400_000);
          if (daysRemaining <= 90) {
            expiringSoonAlerts.push({
              productId: product.id,
              productName: product.name,
              variantId: variant.id,
              sku: variant.sku,
              variantLabel: variant.label,
              stock: variant.stock,
              expiredDate: variant.expiredDate,
              daysRemaining,
            });
          }
        }
      }
    }
  }

  lowStockAlerts.sort((a, b) => a.stock - b.stock);
  expiringSoonAlerts.sort((a, b) => a.daysRemaining - b.daysRemaining);

  const dailyTrend: DailyTrendPoint[] = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateKey, vals]) => {
      const label = new Date(`${dateKey}T00:00:00+07:00`).toLocaleDateString('id-ID', {
        timeZone: 'Asia/Jakarta',
        day: 'numeric',
        month: 'short',
      });
      return {
        dateKey,
        label,
        ...vals,
      };
    });

  const totalCatRev = Object.values(categoryAcc).reduce((sum, c) => sum + c.revenue, 0);
  const categoryBreakdown: CategoryBreakdownItem[] = (
    Object.keys(categoryAcc) as AnalyticsCategoryKey[]
  )
    .filter((cat) => cat !== 'lainnya' || categoryAcc[cat].revenue > 0 || categoryAcc[cat].units > 0)
    .map((cat) => ({
      category: cat,
      name: CATEGORY_TITLES[cat],
      revenue: categoryAcc[cat].revenue,
      units: categoryAcc[cat].units,
      sharePct:
        totalCatRev > 0 ? Math.round((categoryAcc[cat].revenue / totalCatRev) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  const paymentBreakdown: PaymentBreakdownItem[] = (
    Object.keys(paymentAcc) as PaymentMethod[]
  ).map((method) => ({
    method,
    label: PAYMENT_TITLES[method],
    count: paymentAcc[method].count,
    total: paymentAcc[method].total,
    sharePct: revenue > 0 ? Math.round((paymentAcc[method].total / revenue) * 1000) / 10 : 0,
  }));

  const topProducts = Array.from(productPerfMap.values())
    .sort((a, b) => b.estMarginBeforeDiscount - a.estMarginBeforeDiscount || b.unitsSold - a.unitsSold)
    .slice(0, 5);

  return {
    kpis: {
      revenue,
      subtotalBeforeDiscount,
      totalDiscount,
      invoiceCount: filteredTrx.length,
      avgOrder: filteredTrx.length > 0 ? Math.round(revenue / filteredTrx.length) : 0,
      cogs,
      grossProfit,
      marginPercent,
      damagedLoss,
      damagedUnits,
      opnameLoss,
      opnameMinusUnits,
      totalLoss,
      lossLogCount,
      netProfit,
      inventoryCostValue,
      inventoryRetailValue,
      totalSkus,
      totalUnits,
    },
    dailyTrend,
    categoryBreakdown,
    paymentBreakdown,
    pricingBreakdown: {
      eceranCount,
      eceranTotal,
      jamaahCount,
      jamaahTotal,
    },
    topProducts,
    lowStockAlerts: lowStockAlerts.slice(0, 6),
    expiringSoonAlerts: expiringSoonAlerts.slice(0, 6),
    recentLossLogs,
  };
}
