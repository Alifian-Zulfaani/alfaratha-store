import React, { Suspense, lazy, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  CalendarClock,
  Package,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatIDR } from '../../utils/whatsapp';
import { formatIndonesianDate } from '../../utils/dateFormat';
import {
  ANALYTICS_PERIOD_OPTIONS,
  AnalyticsPeriod,
  buildDashboardAnalytics,
} from '../../utils/financeAnalytics';

const DashboardCharts = lazy(() =>
  import('../../components/pos/DashboardCharts').then((m) => ({ default: m.DashboardCharts }))
);

const ChartsLoadingFallback: React.FC = () => (
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
    <div className="lg:col-span-8 bg-white border border-[#E2E8E5] h-[340px] flex items-center justify-center text-xs text-[#52605A]">
      Memuat grafik tren keuangan...
    </div>
    <div className="lg:col-span-4 bg-white border border-[#E2E8E5] h-[340px] flex items-center justify-center text-xs text-[#52605A]">
      Memuat rincian kategori...
    </div>
  </div>
);

export const DashboardPage: React.FC = () => {
  const { products, transactions, stockLogs } = useStore();
  const [period, setPeriod] = useState<AnalyticsPeriod>('30d');

  const analytics = useMemo(
    () => buildDashboardAnalytics(products, transactions, stockLogs, period),
    [products, transactions, stockLogs, period]
  );

  const periodLabel =
    ANALYTICS_PERIOD_OPTIONS.find((p) => p.key === period)?.label || '30 Hari';

  const { kpis } = analytics;
  const isNetNegative = kpis.netProfit < 0;

  return (
    <div className="p-4 sm:p-6 space-y-5 flex-1">
      {/* Header & Period Switcher */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-[#3A6B5C] mb-1">
            <span className="w-1.5 h-1.5 bg-[#3A6B5C]" />
            <span>Ringkasan Keuangan &amp; Operasional</span>
          </div>
          <h1 className="font-headline text-2xl sm:text-3xl font-semibold text-[#18221E] tracking-tight">
            Dashboard Alfaratha Store
          </h1>
          <p className="text-xs sm:text-sm text-[#52605A] mt-0.5">
            Pantau omzet bersih, laba kotor, kerugian stok rusak, dan kesehatan inventori secara realtime.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full xl:w-auto">
          <div
            role="group"
            aria-label="Filter periode dashboard"
            className="bg-white border border-[#E2E8E5] p-1 flex items-center gap-1 overflow-x-auto"
          >
            {ANALYTICS_PERIOD_OPTIONS.map((opt) => {
              const active = period === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setPeriod(opt.key)}
                  className={`px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                    active
                      ? 'bg-[#18221E] text-white'
                      : 'text-[#52605A] hover:bg-[#F1F5F3] hover:text-[#18221E]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <Link
            to="/admin/pos"
            className="h-10 px-4 bg-[#3A6B5C] hover:bg-[#2E5649] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span>Buka Kasir POS</span>
          </Link>
        </div>
      </div>

      {/* Row 1: 4 Primary Financial KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E8E5] p-4 shadow-[0_4px_20px_-2px_rgba(24,34,30,0.04)] flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#52605A]">
              Omzet Penjualan Bersih
            </span>
            <div className="w-8 h-8 bg-[#F1F5F3] flex items-center justify-center text-[#18221E] shrink-0">
              <Banknote className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-headline text-2xl font-bold text-[#18221E]">
                {formatIDR(kpis.revenue)}
              </span>
              <span className="px-1.5 py-0.5 bg-[#F1F5F3] text-[10.5px] font-semibold text-[#18221E]">
                {kpis.invoiceCount} Faktur
              </span>
            </div>
            <p className="text-[11px] text-[#52605A] mt-1">
              {kpis.totalDiscount > 0
                ? `Setelah diskon Jamaah -${formatIDR(kpis.totalDiscount)}`
                : `Rata-rata ${formatIDR(kpis.avgOrder)} / transaksi`}
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8E5] p-4 shadow-[0_4px_20px_-2px_rgba(24,34,30,0.04)] flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#52605A]">
              Keuntungan Kotor
            </span>
            <div className="w-8 h-8 bg-[#E6EFEA] flex items-center justify-center text-[#3A6B5C] shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-headline text-2xl font-bold text-[#3A6B5C]">
                {formatIDR(kpis.grossProfit)}
              </span>
              <span className="px-1.5 py-0.5 bg-[#E6EFEA] text-[10.5px] font-semibold text-[#2C5246]">
                Margin {kpis.marginPercent}%
              </span>
            </div>
            <p className="text-[11px] text-[#52605A] mt-1">
              Total HPP (Modal Terjual): {formatIDR(kpis.cogs)}
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8E5] p-4 shadow-[0_4px_20px_-2px_rgba(24,34,30,0.04)] flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#52605A]">
              Kerugian Penyusutan Stok
            </span>
            <div className="w-8 h-8 bg-[#FFF5F5] border border-[#BA1A1A]/20 flex items-center justify-center text-[#BA1A1A] shrink-0">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex flex-wrap items-baseline gap-2">
              <span
                className={`font-headline text-2xl font-bold ${
                  kpis.totalLoss > 0 ? 'text-[#BA1A1A]' : 'text-[#18221E]'
                }`}
              >
                {kpis.totalLoss > 0 ? `-${formatIDR(kpis.totalLoss)}` : formatIDR(0)}
              </span>
              <span className="px-1.5 py-0.5 bg-[#FFF5F5] text-[10.5px] font-semibold text-[#93000A]">
                {kpis.damagedUnits + kpis.opnameMinusUnits} Unit
              </span>
            </div>
            <p className="text-[11px] text-[#52605A] mt-1">
              Rusak: {formatIDR(kpis.damagedLoss)} • Koreksi (-): {formatIDR(kpis.opnameLoss)}
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8E5] p-4 shadow-[0_4px_20px_-2px_rgba(24,34,30,0.04)] flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#52605A]">
              Laba Bersih Barang
            </span>
            <div
              className={`w-8 h-8 flex items-center justify-center shrink-0 ${
                isNetNegative
                  ? 'bg-[#FFF5F5] text-[#BA1A1A]'
                  : 'bg-[#E6EFEA] text-[#2C5246]'
              }`}
            >
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex flex-wrap items-baseline gap-2">
              <span
                className={`font-headline text-2xl font-bold ${
                  isNetNegative ? 'text-[#BA1A1A]' : 'text-[#18221E]'
                }`}
              >
                {formatIDR(kpis.netProfit)}
              </span>
            </div>
            <p className="text-[11px] text-[#52605A] mt-1">
              Laba kotor − penyusutan stok (di luar biaya operasional tetap)
            </p>
          </div>
        </div>
      </section>

      {/* Row 2: Recharts Analytics Section */}
      <Suspense fallback={<ChartsLoadingFallback />}>
        <DashboardCharts
          dailyTrend={analytics.dailyTrend}
          categoryBreakdown={analytics.categoryBreakdown}
          paymentBreakdown={analytics.paymentBreakdown}
          pricingBreakdown={analytics.pricingBreakdown}
          periodLabel={periodLabel}
        />
      </Suspense>

      {/* Row 3: Top Products & Warehouse Action Center */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Top 5 Products Table */}
        <div className="lg:col-span-7 min-w-0 bg-white border border-[#E2E8E5] shadow-[0_4px_20px_-2px_rgba(24,34,30,0.03)] flex flex-col">
          <div className="px-4 sm:px-5 py-3.5 bg-[#F1F5F3] border-b border-[#E2E8E5] flex items-center justify-between gap-2">
            <div>
              <h2 className="font-headline text-base font-semibold text-[#18221E]">
                Top 5 Produk Margin Tertinggi ({periodLabel})
              </h2>
              <p className="text-[11px] text-[#52605A]">
                Diurutkan berdasar kontribusi margin item bruto (sebelum diskon faktur)
              </p>
            </div>
            <Link
              to="/admin/transactions"
              className="text-[11px] font-semibold text-[#3A6B5C] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              <span>Lihat Faktur</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#F8FAF9] border-b border-[#E2E8E5]">
                <tr className="text-[10.5px] font-semibold uppercase tracking-wider text-[#52605A]">
                  <th className="py-2.5 px-2.5 sm:px-4">Produk &amp; SKU</th>
                  <th className="py-2.5 px-2 sm:px-3 text-right whitespace-nowrap">Terjual</th>
                  <th className="hidden sm:table-cell py-2.5 px-3 text-right whitespace-nowrap">
                    Jual Bruto
                  </th>
                  <th className="py-2.5 px-2.5 sm:px-4 text-right whitespace-nowrap">
                    <span className="sm:hidden">Est. Laba</span>
                    <span className="hidden sm:inline">Est. Laba Item</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8E5] text-xs text-[#18221E]">
                {analytics.topProducts.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 px-4 text-center text-[#52605A]">
                      Belum ada produk terjual pada rentang waktu ini.
                    </td>
                  </tr>
                ) : (
                  analytics.topProducts.map((item) => (
                    <tr key={item.sku} className="hover:bg-[#F8FAF9] transition-colors">
                      <td className="py-3 px-2.5 sm:px-4">
                        <p className="font-semibold text-[#18221E] truncate max-w-[130px] sm:max-w-[240px]">
                          {item.productName}
                        </p>
                        <p className="text-[11px] text-[#52605A] font-mono">
                          <span className="text-[#3A6B5C] font-semibold">{item.sku}</span> •{' '}
                          {item.variantLabel}
                        </p>
                        <p className="sm:hidden text-[10.5px] text-[#52605A] font-mono mt-0.5">
                          Bruto: {formatIDR(item.revenueBruto)}
                        </p>
                      </td>
                      <td className="py-3 px-2 sm:px-3 text-right font-mono font-semibold whitespace-nowrap">
                        {item.unitsSold} unit
                      </td>
                      <td className="hidden sm:table-cell py-3 px-3 text-right font-mono text-[#52605A] whitespace-nowrap">
                        {formatIDR(item.revenueBruto)}
                      </td>
                      <td className="py-3 px-2.5 sm:px-4 text-right font-mono font-bold text-[#3A6B5C] whitespace-nowrap">
                        {formatIDR(item.estMarginBeforeDiscount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Warehouse Health, Stock Alerts & Shrinkage */}
        <div className="lg:col-span-5 min-w-0 space-y-4">
          {/* Asset Valuation Strip */}
          <div className="bg-white border border-[#E2E8E5] p-4 shadow-[0_4px_20px_-2px_rgba(24,34,30,0.03)]">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#E2E8E5] mb-3">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-[#3A6B5C]" />
                <h2 className="font-headline text-sm font-semibold text-[#18221E]">
                  Ringkasan Nilai Stok Saat Ini
                </h2>
              </div>
              <span className="text-[11px] font-mono text-[#52605A]">
                {kpis.totalSkus} SKU • {kpis.totalUnits.toLocaleString('id-ID')} Unit
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 bg-[#F8FAF9] border border-[#E2E8E5]">
                <span className="text-[10.5px] text-[#52605A] uppercase font-semibold">
                  Nilai Modal Stok
                </span>
                <p className="font-headline text-base font-bold text-[#18221E] mt-1">
                  {formatIDR(kpis.inventoryCostValue)}
                </p>
              </div>
              <div className="p-2.5 bg-[#E6EFEA] border border-[#3A6B5C]/25">
                <span className="text-[10.5px] text-[#2C5246] uppercase font-semibold">
                  Potensi Jual Retail
                </span>
                <p className="font-headline text-base font-bold text-[#3A6B5C] mt-1">
                  {formatIDR(kpis.inventoryRetailValue)}
                </p>
              </div>
            </div>
          </div>

          {/* Low Stock & Expiry Alerts */}
          <div className="bg-white border border-[#E2E8E5] shadow-[0_4px_20px_-2px_rgba(24,34,30,0.03)]">
            <div className="px-4 py-3 bg-[#F1F5F3] border-b border-[#E2E8E5] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#6F5330]" />
                <h3 className="font-headline text-sm font-semibold text-[#18221E]">
                  Perhatian Stok &amp; Kadaluarsa
                </h3>
              </div>
              <Link
                to="/admin/inventory"
                className="text-[11px] font-semibold text-[#3A6B5C] hover:underline inline-flex items-center gap-1"
              >
                <span>Kelola Stok</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="divide-y divide-[#E2E8E5] text-xs">
              {analytics.lowStockAlerts.length === 0 &&
              analytics.expiringSoonAlerts.length === 0 ? (
                <p className="p-4 text-center text-[#3A6B5C] font-medium">
                  Seluruh stok aman &amp; belum ada varian mendekati kadaluarsa (&le; 90 hari).
                </p>
              ) : (
                <>
                  {analytics.lowStockAlerts.map((item) => (
                    <div
                      key={`low-${item.variantId}`}
                      className="px-4 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#18221E] truncate">
                          {item.productName} ({item.variantLabel})
                        </p>
                        <p className="text-[10.5px] font-mono text-[#52605A]">{item.sku}</p>
                      </div>
                      <span
                        className={`px-2 py-0.5 text-[10.5px] font-mono font-bold shrink-0 ${
                          item.stock <= 0
                            ? 'bg-[#FFF5F5] text-[#BA1A1A]'
                            : 'bg-[#F5EFE6] text-[#6F5330]'
                        }`}
                      >
                        {item.stock <= 0 ? 'HABIS' : `Sisa ${item.stock}/${item.minStock}`}
                      </span>
                    </div>
                  ))}

                  {analytics.expiringSoonAlerts.map((item) => (
                    <div
                      key={`exp-${item.variantId}`}
                      className="px-4 py-2.5 flex items-center justify-between gap-2 bg-[#FFFDF9]"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#18221E] truncate">
                          {item.productName} ({item.variantLabel})
                        </p>
                        <p className="text-[10.5px] text-[#52605A] flex items-center gap-1">
                          <CalendarClock className="w-3 h-3 text-[#6F5330]" />
                          Exp: <span className="font-medium text-[#18221E]">{formatIndonesianDate(item.expiredDate)}</span>
                        </p>
                      </div>
                      <span className="px-2 py-0.5 bg-[#FFF5F5] text-[#93000A] text-[10.5px] font-semibold shrink-0">
                        {item.daysRemaining <= 0
                          ? 'Kadaluarsa'
                          : `${item.daysRemaining} hari lagi`}
                      </span>
                    </div>
                  ))}
                </>
              )}
            </div>

            {analytics.kpis.lossLogCount > 0 && (
              <div className="px-4 py-2.5 bg-[#F8FAF9] border-t border-[#E2E8E5] flex items-center justify-between text-[11px]">
                <span className="text-[#52605A]">
                  Tercatat{' '}
                  <strong className="text-[#BA1A1A]">
                    {analytics.kpis.lossLogCount} log penyusutan
                  </strong>{' '}
                  pada periode ini
                </span>
                <Link
                  to="/admin/inventory?tab=mutasi"
                  className="font-semibold text-[#3A6B5C] hover:underline"
                >
                  Cek Mutasi &rarr;
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
