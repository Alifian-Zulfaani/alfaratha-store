// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NormalizedProduct, StockLog, TransactionRecord } from '../../types';
import {
  buildDashboardAnalytics,
  buildVariantCostMap,
  computeMutationCostImpact,
  computeTransactionFinancials,
  getWibDateKey,
  isShrinkageLossLog,
} from '../financeAnalytics';

const SAMPLE_PRODUCTS: NormalizedProduct[] = [
  {
    id: 'prod-ajwa',
    name: 'Kurma Ajwa',
    category: 'kurma',
    origin: 'Madinah',
    description: 'Ajwa premium',
    imageUrl: '/images/ajwa.webp',
    defaultVariantIndex: 0,
    features: [],
    rating: 4.9,
    reviewsCount: 50,
    variants: [
      {
        id: 'var-ajwa-500',
        sku: 'AJW-500',
        label: '500g',
        price: 180_000,
        costPrice: 120_000,
        inStock: true,
        stock: 3,
        minStock: 5,
        storageLocation: 'Etalase Toko',
        expiredDate: '2026-12-20',
        isGrosirFixed: false,
      },
    ],
  },
];

describe('financeAnalytics utilities', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('groups timestamps by WIB (UTC+7) calendar date across UTC midnight', () => {
    expect(getWibDateKey('2026-12-06T17:15:00Z')).toBe('2026-12-07');
    expect(getWibDateKey('2026-12-06T16:59:59Z')).toBe('2026-12-06');
  });

  it('prefers historical item.costPrice snapshot and falls back to variantCostMap when zero', () => {
    const costMap = buildVariantCostMap(SAMPLE_PRODUCTS);
    const trx: TransactionRecord = {
      id: 'trx-1',
      invoiceNumber: 'INV-261207-00001',
      timestamp: '2026-12-07T03:00:00Z',
      cashierName: 'Kasir Satu',
      customerName: 'Pelanggan Walk-In',
      pricingMode: 'eceran',
      subtotal: 280_000,
      discount: 0,
      total: 280_000,
      paymentMethod: 'cash',
      cashReceived: 300_000,
      changeAmount: 20_000,
      status: 'completed',
      items: [
        {
          productId: 'prod-ajwa',
          variantId: 'var-ajwa-500',
          sku: 'AJW-500',
          productName: 'Kurma Ajwa',
          variantLabel: '500g',
          category: 'kurma',
          unitPrice: 180_000,
          costPrice: 110_000, // historical snapshot differs from live 120_000
          quantity: 1,
          lineTotal: 180_000,
        },
        {
          productId: 'prod-ajwa',
          variantId: 'var-ajwa-500',
          sku: 'AJW-500',
          productName: 'Kurma Ajwa',
          variantLabel: '500g',
          unitPrice: 100_000,
          costPrice: 0, // triggers live variantCostMap fallback (120_000)
          quantity: 1,
          lineTotal: 100_000,
        },
      ],
    };

    const fin = computeTransactionFinancials(trx, costMap);
    expect(fin.hpp).toBe(230_000);
    expect(fin.grossProfit).toBe(50_000);
    expect(fin.marginPct).toBe(17.9);
  });

  it('identifies shrinkage loss mutations and computes cost impact', () => {
    const costMap = buildVariantCostMap(SAMPLE_PRODUCTS);
    const rusakLog: StockLog = {
      id: 'log-1',
      timestamp: '2026-12-07T04:00:00Z',
      productId: 'prod-ajwa',
      variantId: 'var-ajwa-500',
      sku: 'AJW-500',
      productName: 'Kurma Ajwa',
      variantLabel: '500g',
      costPrice: 100_000,
      type: 'rusak',
      delta: -2,
      stockBefore: 5,
      stockAfter: 3,
      reason: 'Kemasan penyok',
      staffName: 'Gudang',
    };
    const opnamePlusLog: StockLog = {
      ...rusakLog,
      id: 'log-2',
      type: 'koreksi',
      delta: 1,
    };

    expect(isShrinkageLossLog(rusakLog)).toBe(true);
    expect(isShrinkageLossLog(opnamePlusLog)).toBe(false);
    expect(computeMutationCostImpact(rusakLog, costMap)).toBe(-200_000);
  });

  it('builds dashboard analytics excluding voided invoices and tracking losses & alerts', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-07T05:00:00.000Z')); // 12:00 WIB on 2026-12-07

    const transactions: TransactionRecord[] = [
      {
        id: 'trx-ok',
        invoiceNumber: 'INV-1',
        timestamp: '2026-12-07T02:00:00Z',
        cashierName: 'Supervisor',
        customerName: 'Rombongan A',
        pricingMode: 'jamaah',
        subtotal: 500_000,
        discount: 100_000,
        total: 400_000,
        paymentMethod: 'qris',
        cashReceived: 400_000,
        changeAmount: 0,
        status: 'completed',
        items: [
          {
            productId: 'prod-ajwa',
            variantId: 'var-ajwa-500',
            sku: 'AJW-500',
            productName: 'Kurma Ajwa',
            variantLabel: '500g',
            category: 'kurma',
            unitPrice: 150_000,
            costPrice: 100_000,
            quantity: 2,
            lineTotal: 300_000,
          },
          {
            productId: 'deleted-prod',
            variantId: 'deleted-var',
            sku: 'ARC-1',
            productName: 'Produk Arsip',
            variantLabel: '1kg',
            unitPrice: 200_000,
            costPrice: 100_000,
            quantity: 1,
            lineTotal: 200_000,
          },
        ],
      },
      {
        id: 'trx-void',
        invoiceNumber: 'INV-2',
        timestamp: '2026-12-07T03:00:00Z',
        cashierName: 'Supervisor',
        customerName: 'Batal',
        pricingMode: 'eceran',
        subtotal: 900_000,
        discount: 0,
        total: 900_000,
        paymentMethod: 'cash',
        cashReceived: 900_000,
        changeAmount: 0,
        status: 'voided',
        items: [],
      },
    ];

    const stockLogs: StockLog[] = [
      {
        id: 'log-loss',
        timestamp: '2026-12-07T04:00:00Z',
        productId: 'prod-ajwa',
        variantId: 'var-ajwa-500',
        sku: 'AJW-500',
        productName: 'Kurma Ajwa',
        variantLabel: '500g',
        costPrice: 50_000,
        type: 'rusak',
        delta: -1,
        stockBefore: 4,
        stockAfter: 3,
        reason: 'Rusak',
        staffName: 'Gudang',
      },
    ];

    const result = buildDashboardAnalytics(SAMPLE_PRODUCTS, transactions, stockLogs, 'today');

    expect(result.kpis.invoiceCount).toBe(1);
    expect(result.kpis.revenue).toBe(400_000);
    expect(result.kpis.cogs).toBe(300_000);
    expect(result.kpis.grossProfit).toBe(100_000);
    expect(result.kpis.damagedLoss).toBe(50_000);
    expect(result.kpis.netProfit).toBe(50_000);

    expect(result.lowStockAlerts).toHaveLength(1);
    expect(result.expiringSoonAlerts).toHaveLength(1);
    expect(result.expiringSoonAlerts[0].daysRemaining).toBe(13);

    const catMap = Object.fromEntries(
      result.categoryBreakdown.map((c) => [c.category, c.revenue])
    );
    expect(catMap.kurma).toBe(240_000); // 300k * (400k / 500k)
    expect(catMap.lainnya).toBe(160_000); // 200k * (400k / 500k)
  });
});
