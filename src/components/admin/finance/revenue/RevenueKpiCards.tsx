'use client';

import React from 'react';
import { formatVND } from '@/lib/utils/formatters';
import { useAuthStore } from '@/lib/store/authStore';
import type { AnalyticsPeriod, FinancialSummaryDto } from '@/types/revenue';

interface RevenueKpiCardsProps {
  summary: FinancialSummaryDto;
  period?: AnalyticsPeriod;
  selectedDate?: string;
  selectedWeekEndDate?: string;
  selectedMonth?: string;
  selectedYear?: string;
  isLoading?: boolean;
}

function formatDateDisplay(dateStr?: string) {
  if (!dateStr) return '15/11/2026';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

function formatWeekDisplay(endDateStr?: string) {
  if (!endDateStr) return '09/11 - 15/11/2026';
  const parts = endDateStr.split('-');
  if (parts.length === 3) {
    const end = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    const start = new Date(end);
    start.setDate(end.getDate() - 6);
    const startStr = `${String(start.getDate()).padStart(2, '0')}/${String(start.getMonth() + 1).padStart(2, '0')}`;
    const endStr = `${String(end.getDate()).padStart(2, '0')}/${String(end.getMonth() + 1).padStart(2, '0')}/${end.getFullYear()}`;
    return `${startStr} - ${endStr}`;
  }
  return endDateStr;
}

export function RevenueKpiCards({
  summary,
  period = 'this_month',
  selectedDate,
  selectedWeekEndDate,
  selectedMonth,
  selectedYear,
  isLoading = false,
}: RevenueKpiCardsProps) {
  const userFullName = useAuthStore((s) => s.user?.fullName);
  if (isLoading) {
    return (
      <div className="w-full bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 pt-4 sm:pt-5 min-[1680px]:pt-6 pb-4 sm:pb-5 min-[1680px]:pb-6 shadow-xs relative overflow-hidden animate-pulse space-y-5 min-[1680px]:space-y-6">
        <div className="flex items-center justify-between pb-2">
          <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
            <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none pointer-events-none" />
            <div className="h-6 w-56 bg-slate-100 rounded" />
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 sm:gap-x-10 lg:gap-x-16 gap-y-5 sm:gap-y-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-2">
              <div className="h-4 w-24 bg-slate-100 rounded" />
              <div className="h-6 w-32 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 sm:gap-x-10 lg:gap-x-16 gap-y-5 sm:gap-y-6 pt-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-2">
              <div className="h-4 w-24 bg-slate-100 rounded" />
              <div className="h-7 w-36 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const growthRate = summary?.revenueGrowthRate ?? 0;
  const isPositiveGrowth = growthRate > 0;
  const isZeroGrowth = growthRate === 0;

  const profitMargin =
    summary?.totalRevenue > 0
      ? Math.round((summary.netProfit / summary.totalRevenue) * 1000) / 10
      : 0;

  const formattedPeriod =
    period === 'today'
      ? formatDateDisplay(selectedDate)
      : period === '7days'
      ? formatWeekDisplay(selectedWeekEndDate)
      : period === 'this_year'
      ? `Năm ${selectedYear}`
      : `Tháng ${selectedMonth}/${selectedYear}`;

  return (
    <div className="w-full bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 pt-4 sm:pt-5 min-[1680px]:pt-6 pb-4 sm:pb-5 min-[1680px]:pb-6 shadow-xs relative overflow-hidden space-y-4 min-[1680px]:space-y-6">
      <div className="flex items-center justify-between pb-0.5 min-[1680px]:pb-1">
        <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
          <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none pointer-events-none" />
          <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
            Tổng quan tài chính & doanh thu
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 sm:gap-x-8 min-[1680px]:gap-x-16 gap-y-3.5 sm:gap-y-4 min-[1680px]:gap-y-6 w-full">
        <div className="space-y-1 min-[1680px]:space-y-1.5 min-w-0">
          <div className="text-[12.5px] min-[1680px]:text-[14px] font-medium text-[#697586] leading-[17px] min-[1680px]:leading-[18px]">
            Kỳ ghi nhận
          </div>
          <div className="text-[13.5px] min-[1680px]:text-[15px] font-medium text-[#202939] leading-[20px] min-[1680px]:leading-[22px] truncate">
            {formattedPeriod}
          </div>
        </div>

        <div className="space-y-1 min-[1680px]:space-y-1.5 min-w-0">
          <div className="text-[12.5px] min-[1680px]:text-[14px] font-medium text-[#697586] leading-[17px] min-[1680px]:leading-[18px]">
            Người phụ trách
          </div>
          <div className="text-[13.5px] min-[1680px]:text-[15px] font-medium text-[#202939] leading-[20px] min-[1680px]:leading-[22px] truncate">
            {userFullName || 'Quản trị viên'}
          </div>
        </div>

        <div className="space-y-1 min-[1680px]:space-y-1.5 min-w-0">
          <div className="text-[12.5px] min-[1680px]:text-[14px] font-medium text-[#697586] leading-[17px] min-[1680px]:leading-[18px]">
            Tổng giao dịch
          </div>
          <div className="text-[13.5px] min-[1680px]:text-[15px] font-medium text-[#202939] leading-[20px] min-[1680px]:leading-[22px] truncate">
            {summary?.totalTransactions ?? 0} lượt
          </div>
        </div>

        <div className="space-y-1 min-[1680px]:space-y-1.5 min-w-0">
          <div className="text-[12.5px] min-[1680px]:text-[14px] font-medium text-[#697586] leading-[17px] min-[1680px]:leading-[18px]">
            Giá trị TB / đơn
          </div>
          <div className="text-[13.5px] min-[1680px]:text-[15px] font-medium text-[#202939] leading-[20px] min-[1680px]:leading-[22px] tabular-nums truncate">
            {formatVND(summary?.averageOrderValue)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 sm:gap-x-8 min-[1680px]:gap-x-16 gap-y-3.5 sm:gap-y-4 min-[1680px]:gap-y-6 w-full pt-0.5 min-[1680px]:pt-1">
        <div className="space-y-1 min-[1680px]:space-y-1.5 min-w-0">
          <div className="text-[12.5px] min-[1680px]:text-[14px] font-medium text-[#697586] leading-[17px] min-[1680px]:leading-[18px]">
            Tổng doanh thu
          </div>
          <div className="text-[17px] sm:text-[18px] min-[1680px]:text-[22px] font-bold text-[#064343] leading-[22px] min-[1680px]:leading-[26px] tracking-tight tabular-nums truncate">
            {formatVND(summary?.totalRevenue)}
          </div>
        </div>

        <div className="space-y-1 min-[1680px]:space-y-1.5 min-w-0">
          <div className="text-[12.5px] min-[1680px]:text-[14px] font-medium text-[#697586] leading-[17px] min-[1680px]:leading-[18px]">
            Lợi nhuận ròng
          </div>
          <div className="text-[17px] sm:text-[18px] min-[1680px]:text-[22px] font-bold text-[#064343] leading-[22px] min-[1680px]:leading-[26px] tracking-tight tabular-nums truncate">
            {formatVND(summary?.netProfit)}
          </div>
        </div>

        <div className="space-y-1 min-[1680px]:space-y-1.5 min-w-0">
          <div className="text-[12.5px] min-[1680px]:text-[14px] font-medium text-[#697586] leading-[17px] min-[1680px]:leading-[18px]">
            Chi phí vận hành
          </div>
          <div className="text-[17px] sm:text-[18px] min-[1680px]:text-[22px] font-bold text-[#EF4444] leading-[22px] min-[1680px]:leading-[26px] tracking-tight tabular-nums truncate">
            {formatVND(summary?.totalExpense)}
          </div>
        </div>

        <div className="space-y-1 min-[1680px]:space-y-1.5 min-w-0">
          <div className="text-[12.5px] min-[1680px]:text-[14px] font-medium text-[#697586] leading-[17px] min-[1680px]:leading-[18px]">
            Biên lợi nhuận ròng
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[17px] sm:text-[18px] min-[1680px]:text-[22px] font-bold text-[#064343] leading-[22px] min-[1680px]:leading-[26px] tracking-tight tabular-nums">
              {profitMargin}%
            </span>
            {!isZeroGrowth && (
              <span
                className={`text-[11px] min-[1680px]:text-[12px] font-semibold px-2 py-0.5 rounded-[4px] tabular-nums ${
                  isPositiveGrowth
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {growthRate > 0 ? `+${growthRate}%` : `${growthRate}%`}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default RevenueKpiCards;
