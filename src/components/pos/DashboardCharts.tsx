import React from 'react';
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  TooltipContentProps,
  XAxis,
  YAxis,
} from 'recharts';
import { formatIDR } from '../../utils/whatsapp';
import {
  CategoryBreakdownItem,
  DailyTrendPoint,
  PaymentBreakdownItem,
} from '../../utils/financeAnalytics';

interface DashboardChartsProps {
  dailyTrend: DailyTrendPoint[];
  categoryBreakdown: CategoryBreakdownItem[];
  paymentBreakdown: PaymentBreakdownItem[];
  pricingBreakdown: {
    eceranCount: number;
    eceranTotal: number;
    jamaahCount: number;
    jamaahTotal: number;
  };
  periodLabel: string;
}

const CATEGORY_COLORS = ['#18221E', '#3A6B5C', '#8C6D46', '#6A8E7F', '#C4841D', '#7E8E87'];

function formatCompactYAxis(value: number): string {
  if (value === 0) return '0';
  const abs = Math.abs(value);
  if (abs >= 1_000_000) {
    const millions = value / 1_000_000;
    return `${Number.isInteger(millions) ? millions : millions.toFixed(1)} jt`;
  }
  if (abs >= 1_000) {
    return `${Math.round(value / 1_000)} rb`;
  }
  return String(value);
}

const TrendTooltipContent = ({
  active,
  payload,
  label,
}: TooltipContentProps): React.ReactNode => {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload as DailyTrendPoint | undefined;

  return (
    <div className="bg-white border border-[#18221E] p-3 shadow-md text-xs space-y-1.5 min-w-[195px]">
      <div className="flex items-center justify-between gap-3 border-b border-[#E2E8E5] pb-1.5">
        <span className="font-headline font-bold text-[#18221E]">{String(label || '')}</span>
        {row && (
          <span className="text-[10.5px] font-mono text-[#52605A]">
            {row.transaksi} faktur
          </span>
        )}
      </div>
      {payload.map((entry) => (
        <div
          key={String(entry.dataKey)}
          className="flex items-center justify-between gap-4 text-[11px]"
        >
          <span className="flex items-center gap-1.5 text-[#52605A]">
            <span
              className="w-2 h-2 inline-block shrink-0"
              style={{ backgroundColor: entry.color || '#18221E' }}
            />
            {entry.name}
          </span>
          <span className="font-mono font-semibold text-[#18221E]">
            {formatIDR(Number(entry.value ?? 0))}
          </span>
        </div>
      ))}
    </div>
  );
};

const CategoryTooltipContent = ({
  active,
  payload,
}: TooltipContentProps): React.ReactNode => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload as CategoryBreakdownItem | undefined;
  if (!item) return null;

  return (
    <div className="bg-white border border-[#18221E] p-2.5 shadow-md text-xs space-y-1">
      <p className="font-semibold text-[#18221E]">{item.name}</p>
      <p className="font-mono text-[11px] text-[#3A6B5C] font-bold">
        {formatIDR(item.revenue)} ({item.sharePct}%)
      </p>
      <p className="text-[10.5px] text-[#52605A]">{item.units} unit terjual</p>
    </div>
  );
};

export const DashboardCharts: React.FC<DashboardChartsProps> = ({
  dailyTrend,
  categoryBreakdown,
  paymentBreakdown,
  pricingBreakdown,
  periodLabel,
}) => {
  const activeCategories = categoryBreakdown.filter((c) => c.revenue > 0);
  const totalPricingRevenue = pricingBreakdown.eceranTotal + pricingBreakdown.jamaahTotal;
  const jamaahPct =
    totalPricingRevenue > 0
      ? Math.round((pricingBreakdown.jamaahTotal / totalPricingRevenue) * 100)
      : 0;

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Left: Daily Revenue, HPP & Profit Trend */}
      <div className="lg:col-span-7 bg-white border border-[#E2E8E5] p-4 sm:p-5 shadow-[0_4px_20px_-2px_rgba(24,34,30,0.03)] flex flex-col justify-between min-w-0 overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E2E8E5] mb-4">
          <div>
            <h2 className="font-headline text-base font-semibold text-[#18221E]">
              Tren Omzet, Modal &amp; Laba Kotor
            </h2>
            <p className="text-[11px] text-[#52605A]">
              Pergerakan nilai penjualan bersih vs HPP &amp; penyusutan ({periodLabel})
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[10.5px] font-medium text-[#52605A]">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 bg-[#18221E] inline-block" /> Omzet
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 bg-[#3A6B5C] inline-block" /> Laba Kotor
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-0.5 bg-[#8C6D46] inline-block" /> Modal (HPP)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-0.5 bg-[#BA1A1A] inline-block" /> Kerugian
            </span>
          </div>
        </div>

        <div className="w-full min-w-0 h-[270px] sm:h-[300px] overflow-hidden">
          {dailyTrend.length === 0 ? (
            <div className="h-full flex items-center justify-center bg-[#F8FAF9] border border-dashed border-[#E2E8E5] text-xs text-[#52605A]">
              Belum ada aktivitas transaksi atau mutasi kerugian pada periode ini.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <ComposedChart
                data={dailyTrend}
                margin={{ top: 12, right: 24, left: -6, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E5" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10.5, fill: '#52605A' }}
                  axisLine={{ stroke: '#E2E8E5' }}
                  tickLine={false}
                  padding={{ left: 10, right: 16 }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tickFormatter={formatCompactYAxis}
                  tick={{ fontSize: 10.5, fill: '#52605A' }}
                  axisLine={false}
                  tickLine={false}
                  width={54}
                />
                <Tooltip content={TrendTooltipContent} />
                <Bar
                  dataKey="omzet"
                  name="Omzet Bersih"
                  fill="#18221E"
                  maxBarSize={28}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="labaKotor"
                  name="Laba Kotor"
                  fill="#3A6B5C"
                  maxBarSize={28}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="hpp"
                  name="Modal (HPP)"
                  stroke="#8C6D46"
                  strokeWidth={2}
                  dot={{ r: 3.5, fill: '#8C6D46' }}
                  activeDot={{ r: 5 }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="kerugian"
                  name="Kerugian Rusak"
                  stroke="#BA1A1A"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 3, fill: '#BA1A1A' }}
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Right: Category Revenue Donut & Channel / Pricing Split */}
      <div className="lg:col-span-5 bg-white border border-[#E2E8E5] p-4 sm:p-5 shadow-[0_4px_20px_-2px_rgba(24,34,30,0.03)] flex flex-col justify-between min-w-0">
        <div>
          <div className="pb-3 border-b border-[#E2E8E5] mb-3">
            <h2 className="font-headline text-base font-semibold text-[#18221E]">
              Komposisi Omzet Kategori &amp; Pembayaran
            </h2>
            <p className="text-[11px] text-[#52605A]">
              Porsi omzet bersih per kategori serta sebaran metode bayar ({periodLabel})
            </p>
          </div>

          {activeCategories.length === 0 ? (
            <div className="h-44 flex items-center justify-center bg-[#F8FAF9] border border-dashed border-[#E2E8E5] text-xs text-[#52605A] mb-4">
              Belum ada data penjualan kategori di periode ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center mb-4">
              <div className="sm:col-span-5 h-[165px] w-full min-w-0">
                <ResponsiveContainer width="100%" height={165} minWidth={0}>
                  <PieChart>
                    <Pie
                      data={activeCategories}
                      dataKey="revenue"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={44}
                      outerRadius={68}
                      paddingAngle={2}
                      stroke="none"
                      isAnimationActive={false}
                    >
                      {activeCategories.map((entry, idx) => (
                        <Cell
                          key={entry.category}
                          fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={CategoryTooltipContent} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="sm:col-span-7 space-y-2">
                {activeCategories.map((item, idx) => (
                  <div
                    key={item.category}
                    className="flex items-center justify-between gap-2 text-[11px]"
                  >
                    <span className="flex items-center gap-1.5 text-[#18221E] font-medium truncate">
                      <span
                        className="w-2.5 h-2.5 shrink-0"
                        style={{
                          backgroundColor: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
                        }}
                      />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="font-mono text-[#52605A] shrink-0">
                      <strong className="text-[#18221E]">{item.sharePct}%</strong>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Payment Methods & Pricing Mode Breakdown */}
        <div className="pt-3 border-t border-[#E2E8E5] space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {paymentBreakdown.map((pm) => (
              <div
                key={pm.method}
                className="p-2 bg-[#F8FAF9] border border-[#E2E8E5] flex flex-col justify-between"
              >
                <div className="flex items-center justify-between text-[10.5px] text-[#52605A]">
                  <span className="font-semibold text-[#18221E]">{pm.label}</span>
                  <span>{pm.count}x</span>
                </div>
                <p className="font-mono text-xs font-bold text-[#3A6B5C] mt-0.5 truncate">
                  {formatIDR(pm.total)}
                </p>
              </div>
            ))}
          </div>

          <div className="p-2.5 bg-[#F1F5F3] border border-[#E2E8E5] text-[11px] flex items-center justify-between gap-2">
            <span className="text-[#52605A]">
              Mode Harga <strong className="text-[#18221E]">Eceran vs Jamaah</strong>
            </span>
            <span className="font-mono font-semibold text-[#18221E] shrink-0">
              {100 - jamaahPct}% Eceran • {jamaahPct}% Jamaah
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
