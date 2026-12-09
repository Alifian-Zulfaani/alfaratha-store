import React from 'react';

export interface KpiStatCardProps {
  label: string;
  value: React.ReactNode;
  subtitle: React.ReactNode;
  headerRight?: React.ReactNode;
  valueExtra?: React.ReactNode;
  valueClassName?: string;
  subtitleClassName?: string;
  className?: string;
}

/**
 * Standardized KPI summary tile shared across Dashboard, Inventory,
 * Stock Mutations, and Transactions screens.
 */
export const KpiStatCard: React.FC<KpiStatCardProps> = ({
  label,
  value,
  subtitle,
  headerRight,
  valueExtra,
  valueClassName = 'text-[#18221E]',
  subtitleClassName = 'text-[#52605A]',
  className = '',
}) => (
  <div
    className={`bg-white border border-[#E2E8E5] p-4 shadow-[0_4px_20px_-2px_rgba(24,34,30,0.04)] flex flex-col justify-between ${className}`.trim()}
  >
    <div className="flex items-start justify-between gap-2">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#52605A]">
        {label}
      </span>
      {headerRight}
    </div>

    <div className="mt-4">
      <div className="flex flex-wrap items-baseline gap-2">
        <span className={`font-headline text-2xl font-bold ${valueClassName}`}>
          {value}
        </span>
        {valueExtra}
      </div>
      <p className={`text-[11px] mt-1 ${subtitleClassName}`}>{subtitle}</p>
    </div>
  </div>
);
