'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ConnectionErrorState, EmptySearchState } from '@/components/shared';
import { TOP_BAR_CONTAINER_CLASS } from '@/components/admin/member-packages/MemberPackageTopTabs';
import { financeService } from '@/lib/api';
import { getErrorMessage } from '@/lib/utils/error-helper';
import { RevenueCategoryBreakdown } from './RevenueCategoryBreakdown';
import { RevenueDataTable } from './RevenueDataTable';
import { RevenueKpiCards } from './RevenueKpiCards';
import { RevenueToolbar } from './RevenueToolbar';
import { RevenueTrendChart } from './RevenueTrendChart';
import type { AnalyticsPeriod, AnalyticsViewMode } from '@/types/revenue';

interface RevenueAnalyticsViewProps {
  onShowToast: (type: 'success' | 'error' | 'warning', message: string) => void;
}

export function getVnTodayParts() {
  const d = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const year = d.getUTCFullYear();
  const month = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  const dateIso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return {
    yearNum: year,
    year: String(year),
    month: String(month),
    dateIso,
  };
}

function getMonthDateRange(monthStr: string, yearStr: string) {
  const m = parseInt(monthStr, 10);
  const y = parseInt(yearStr, 10);
  const formattedMonth = String(m).padStart(2, '0');
  const fromDate = `${y}-${formattedMonth}-01`;
  const lastDay = new Date(y, m, 0).getDate();
  const toDate = `${y}-${formattedMonth}-${String(lastDay).padStart(2, '0')}`;
  return { fromDate, toDate };
}

export function RevenueAnalyticsView({ onShowToast }: RevenueAnalyticsViewProps) {
  const [initialToday] = useState(() => getVnTodayParts());
  const [period, setPeriod] = useState<AnalyticsPeriod>('this_month');
  const [selectedDate, setSelectedDate] = useState<string>(initialToday.dateIso);
  const [selectedWeekEndDate, setSelectedWeekEndDate] = useState<string>(initialToday.dateIso);
  const [selectedMonth, setSelectedMonth] = useState<string>(initialToday.month);
  const [selectedYear, setSelectedYear] = useState<string>(initialToday.year);
  const [viewMode, setViewMode] = useState<AnalyticsViewMode>('visual');
  const [isExporting, setIsExporting] = useState(false);

  const { effectivePeriod, fromDate, toDate } = useMemo(() => {
    if (period === 'today') {
      if (selectedDate === initialToday.dateIso) {
        return { effectivePeriod: 'today' as AnalyticsPeriod, fromDate: undefined, toDate: undefined };
      }
      return { effectivePeriod: 'custom' as AnalyticsPeriod, fromDate: selectedDate, toDate: selectedDate };
    }

    if (period === '7days') {
      if (selectedWeekEndDate === initialToday.dateIso) {
        return { effectivePeriod: '7days' as AnalyticsPeriod, fromDate: undefined, toDate: undefined };
      }
      const parts = selectedWeekEndDate.split('-');
      const end = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
      const start = new Date(end);
      start.setDate(end.getDate() - 6);
      const startStr = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
      return { effectivePeriod: 'custom' as AnalyticsPeriod, fromDate: startStr, toDate: selectedWeekEndDate };
    }

    if (period === 'this_month') {
      if (selectedMonth === initialToday.month && selectedYear === initialToday.year) {
        return { effectivePeriod: 'this_month' as AnalyticsPeriod, fromDate: undefined, toDate: undefined };
      }
      const range = getMonthDateRange(selectedMonth, selectedYear);
      return { effectivePeriod: 'custom' as AnalyticsPeriod, fromDate: range.fromDate, toDate: range.toDate };
    }

    if (period === 'this_year') {
      if (selectedYear === initialToday.year) {
        return { effectivePeriod: 'this_year' as AnalyticsPeriod, fromDate: undefined, toDate: undefined };
      }
      return {
        effectivePeriod: 'custom' as AnalyticsPeriod,
        fromDate: `${selectedYear}-01-01`,
        toDate: `${selectedYear}-12-31`,
      };
    }

    return { effectivePeriod: period, fromDate: undefined, toDate: undefined };
  }, [period, selectedDate, selectedWeekEndDate, selectedMonth, selectedYear, initialToday]);

  const {
    data: analyticsData,
    isLoading,
    isFetching,
    isError,
    error,
    dataUpdatedAt,
    refetch,
  } = useQuery({
    queryKey: [
      'admin-finance-revenue-analytics',
      { period: effectivePeriod, fromDate, toDate },
    ],
    queryFn: async () => {
      const res = await financeService.getRevenueAnalytics({
        period: effectivePeriod,
        fromDate,
        toDate,
      });
      return res.data;
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchInterval: 15_000,
  });

  const handleExportExcel = async () => {
    try {
      setIsExporting(true);
      await financeService.downloadRevenueReport({
        period: effectivePeriod,
        fromDate,
        toDate,
        format: 'excel',
      });
      onShowToast('success', 'Đã xuất báo cáo doanh thu thành công.');
    } catch (err) {
      onShowToast('error', getErrorMessage(err));
    } finally {
      setIsExporting(false);
    }
  };

  const handleResetFilters = () => {
    const todayNow = getVnTodayParts();
    setPeriod('this_month');
    setSelectedDate(todayNow.dateIso);
    setSelectedWeekEndDate(todayNow.dateIso);
    setSelectedMonth(todayNow.month);
    setSelectedYear(todayNow.year);
  };

  if (isError) {
    return (
      <div className="w-full flex-1 flex flex-col bg-white rounded-[8px] border border-[#E2E8F0] p-4 sm:p-6 shadow-xs justify-center">
        <ConnectionErrorState
          error={error}
          resourceLabel="báo cáo doanh thu"
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const summary = analyticsData?.summary ?? {
    totalRevenue: 0,
    totalExpense: 0,
    netProfit: 0,
    totalTransactions: 0,
    revenueGrowthRate: 0,
    averageOrderValue: 0,
  };

  const chartSlots = analyticsData?.chartData ?? [];
  const categoryBreakdown = analyticsData?.categoryBreakdown ?? [];
  const hasData = analyticsData?.hasData ?? false;

  return (
    <div className="w-full flex-1 flex flex-col space-y-3.5 min-[1680px]:space-y-6">
      <div className={TOP_BAR_CONTAINER_CLASS}>
        <RevenueToolbar
          period={period}
          onPeriodChange={setPeriod}
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          selectedWeekEndDate={selectedWeekEndDate}
          onWeekEndDateChange={setSelectedWeekEndDate}
          selectedMonth={selectedMonth}
          onMonthChange={setSelectedMonth}
          selectedYear={selectedYear}
          onYearChange={setSelectedYear}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          onExportExcel={handleExportExcel}
          isExporting={isExporting}
          onRefresh={() => void refetch()}
          isRefreshing={isFetching && !isLoading}
          lastUpdatedAt={dataUpdatedAt}
        />
      </div>

      <RevenueKpiCards
        summary={summary}
        period={period}
        selectedDate={selectedDate}
        selectedWeekEndDate={selectedWeekEndDate}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        isLoading={isLoading}
      />

      {!isLoading && !hasData && chartSlots.length === 0 ? (
        <div className="flex-1 flex flex-col justify-center bg-white rounded-[8px] border border-[#E2E8F0] p-6 min-[1680px]:p-8 shadow-xs">
          <EmptySearchState
            illustration="finance"
            title="Chưa có dữ liệu doanh thu"
            description="Không tìm thấy giao dịch thanh toán hoặc khoản chi nào trong khoảng thời gian đã chọn."
            onClearFilter={handleResetFilters}
            clearLabel="Xem dữ liệu tháng này"
          />
        </div>
      ) : viewMode === 'table' ? (
        <RevenueDataTable
          slots={chartSlots}
          isLoading={isLoading}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-[1680px]:gap-6 items-stretch">
          <div className="lg:col-span-8 flex flex-col">
            <RevenueTrendChart
              slots={chartSlots}
              period={period}
              isLoading={isLoading}
            />
          </div>

          <div className="lg:col-span-4 flex flex-col">
            <RevenueCategoryBreakdown
              categories={categoryBreakdown}
              totalRevenue={summary.totalRevenue}
              isLoading={isLoading}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default RevenueAnalyticsView;
