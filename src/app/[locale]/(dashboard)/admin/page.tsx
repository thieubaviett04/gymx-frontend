'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@/i18n/routing';
import { PopBagShoppingIcon, PopPlusIcon } from '@/components/ui/icons';
import {
  adminMemberPackageService,
  adminMemberService,
  financeService,
  workScheduleService,
} from '@/lib/api';
import {
  extractPagedTotal,
  TOP_BAR_CONTAINER_CLASS,
  TOP_BAR_PRIMARY_ACTION_CLASS,
  TOP_BAR_SECONDARY_ACTION_CLASS,
  TopTabStats,
} from '@/components/admin/member-packages/MemberPackageTopTabs';
import {
  DashboardStatCards,
  RevenueBarChart,
  RecentTransactionsCard,
} from '@/components/admin/dashboard';
import { ConnectionErrorState } from '@/components/shared';
import type {
  AnalyticsPeriod,
  DashboardChartPeriod,
  DashboardChartPointDto,
} from '@/types/revenue';

function buildCustomRangeForChart(
  period: DashboardChartPeriod,
  dateStr: string,
  monthStr: string,
  yearStr: string,
): {
  analyticsPeriod: AnalyticsPeriod;
  fromDate: string;
  toDate: string;
} {
  const fmt = (dt: Date) =>
    `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;

  if (period === 'day') {
    return { analyticsPeriod: 'today', fromDate: dateStr, toDate: dateStr };
  }
  if (period === 'week') {
    const [yStr, mStr, dStr] = dateStr.split('-');
    const end = new Date(parseInt(yStr, 10), parseInt(mStr, 10) - 1, parseInt(dStr, 10));
    const start = new Date(end);
    start.setDate(end.getDate() - 6);
    return { analyticsPeriod: '7days', fromDate: fmt(start), toDate: dateStr };
  }
  if (period === 'month') {
    const y = parseInt(yearStr, 10);
    const m = parseInt(monthStr, 10);
    const start = new Date(y, m - 1, 1);
    const end = new Date(y, m, 0);
    return { analyticsPeriod: 'this_month', fromDate: fmt(start), toDate: fmt(end) };
  }
  return {
    analyticsPeriod: 'this_year',
    fromDate: `${yearStr}-01-01`,
    toDate: `${yearStr}-12-31`,
  };
}

export default function AdminDashboardPage() {
  const [vnToday] = useState(() => {
    const d = new Date(Date.now() + 7 * 60 * 60 * 1000);
    return {
      year: String(d.getUTCFullYear()),
      month: String(d.getUTCMonth() + 1),
      dateIso: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`,
    };
  });
  const [chartPeriod, setChartPeriod] = useState<DashboardChartPeriod>('year');
  const [chartDate, setChartDate] = useState<string>('');
  const [chartMonth, setChartMonth] = useState<string>(vnToday.month);
  const [chartYear, setChartYear] = useState<string>(vnToday.year);

  const hasCustomTimeSelection =
    chartPeriod === 'day' || chartPeriod === 'week'
      ? Boolean(chartDate)
      : chartPeriod === 'month'
        ? chartMonth !== vnToday.month || chartYear !== vnToday.year
        : chartYear !== vnToday.year;

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['admin-dashboard-overview', chartPeriod],
    queryFn: async () => {
      const res = await financeService.getDashboardOverview(chartPeriod);
      return res.data;
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchInterval: 15_000,
  });

  const {
    data: dateChartData,
    isLoading: isDateChartLoading,
    isFetching: isDateChartFetching,
  } = useQuery({
    queryKey: ['admin-dashboard-revenue-by-date', chartPeriod, chartDate, chartMonth, chartYear],
    enabled: hasCustomTimeSelection,
    queryFn: async () => {
      const { analyticsPeriod, fromDate, toDate } = buildCustomRangeForChart(
        chartPeriod,
        chartDate || vnToday.dateIso,
        chartMonth,
        chartYear
      );
      const res = await financeService.getRevenueAnalytics({
        period: analyticsPeriod,
        fromDate,
        toDate,
      });
      return res.data;
    },
    staleTime: 15_000,
  });

  const resolvedChartSlots = useMemo<DashboardChartPointDto[]>(() => {
    if (!hasCustomTimeSelection) return data?.chartSlots ?? [];
    const rawSlots = dateChartData?.chartData ?? [];
    const today = new Date();
    const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    return rawSlots.map((slot) => {
      if (chartPeriod === 'day') {
        const hourPrefix = slot.label.slice(0, 2);
        return {
          label: `${hourPrefix}h`,
          fullLabel: slot.label,
          revenue: slot.revenue,
          isCurrent: chartDate === todayIso && Number(hourPrefix) === today.getHours(),
        };
      }
      if (chartPeriod === 'year') {
        const monthPart = slot.label.replace('Tháng ', '').split('/')[0];
        const mNum = parseInt(monthPart, 10);
        return {
          label: Number.isNaN(mNum) ? slot.label : `T${mNum}`,
          fullLabel: slot.label,
          revenue: slot.revenue,
          isCurrent: !Number.isNaN(mNum) && mNum === today.getMonth() + 1 && chartYear === String(today.getFullYear()),
        };
      }
      const parts = slot.label.split('-');
      if (parts.length === 3) {
        const [yy, mm, dd] = parts;
        return {
          label: chartPeriod === 'week' ? `${dd}/${mm}` : String(parseInt(dd, 10)),
          fullLabel: `${dd}/${mm}/${yy}`,
          revenue: slot.revenue,
          isCurrent: slot.label === todayIso,
        };
      }
      return {
        label: slot.label,
        fullLabel: slot.label,
        revenue: slot.revenue,
        isCurrent: false,
      };
    });
  }, [hasCustomTimeSelection, chartDate, chartYear, chartPeriod, data?.chartSlots, dateChartData?.chartData]);

  const resolvedChartTotal = hasCustomTimeSelection
    ? dateChartData?.summary?.totalRevenue ?? 0
    : data?.chartTotalRevenue ?? 0;

  const { data: operationalCounts } = useQuery({
    queryKey: ['admin-dashboard-operational-counts'],
    queryFn: async () => {
      const [
        allMembersRes,
        activeMembersRes,
        pendingSchedulesRes,
        expiringContractsRes,
        pendingPaymentContractsRes,
      ] = await Promise.all([
        adminMemberService.list({ pageIndex: 1, pageSize: 1 }),
        adminMemberService.list({ pageIndex: 1, pageSize: 1, status: 'ACTIVE' }),
        workScheduleService.weeklyRegistrations({
          status: 'REGISTERED',
          page: 1,
          pageSize: 1,
        }),
        adminMemberPackageService.getMemberPackages({
          status: 'ACTIVE',
          expiringInDays: 7,
          page: 1,
          pageSize: 1,
        }),
        adminMemberPackageService.getMemberPackages({
          status: 'PENDING_PAYMENT',
          page: 1,
          pageSize: 1,
        }),
      ]);

      return {
        totalMembers: extractPagedTotal(allMembersRes),
        activeMembers: extractPagedTotal(activeMembersRes),
        pendingSchedules: extractPagedTotal(pendingSchedulesRes),
        expiringContracts: extractPagedTotal(expiringContractsRes),
        pendingPaymentContracts: extractPagedTotal(pendingPaymentContractsRes),
      };
    },
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });

  return (
    <div className="space-y-3.5 min-[1680px]:space-y-6 animate-fade-in pb-4 min-[1680px]:pb-8">
      {/* Operational Summary & Quick Actions Bar */}
      <div className={TOP_BAR_CONTAINER_CLASS}>
        <TopTabStats
          stats={[
            {
              label: 'Ca chờ duyệt',
              value: operationalCounts?.pendingSchedules ?? '—',
              tone: 'default',
            },
            {
              label: 'HĐ sắp hết hạn',
              value: operationalCounts?.expiringContracts ?? '—',
              tone: 'default',
            },
            {
              label: 'Chờ thanh toán',
              value: operationalCounts?.pendingPaymentContracts ?? '—',
              tone: 'default',
            },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2 justify-end">
          <Link href="/admin/pos" className={TOP_BAR_SECONDARY_ACTION_CLASS}>
            <PopBagShoppingIcon size={16} className="w-4 h-4 text-[#064343] shrink-0" />
            <span>Bán vé lẻ</span>
          </Link>
          <Link href="/admin/contracts" className={TOP_BAR_PRIMARY_ACTION_CLASS}>
            <PopPlusIcon
              size={16}
              stroke="currentColor"
              strokeWidth={0.35}
              className="w-4 h-4 text-white shrink-0"
            />
            <span>Tạo hợp đồng</span>
          </Link>
        </div>
      </div>

      {isError && !data ? (
        <div className="bg-white rounded-[8px] border border-[#E2E8F0] p-4 sm:p-6 shadow-xs flex-1 flex items-center justify-center">
          <ConnectionErrorState
            error={error}
            resourceLabel="dữ liệu tổng quan hệ thống"
            onRetry={() => refetch()}
          />
        </div>
      ) : (
        <>
          {/* 4 KPI Stat Cards */}
          <DashboardStatCards
            kpiStats={data?.kpiStats}
            extraStats={{
              activeMembersCount: operationalCounts?.activeMembers,
              totalMembersCount: operationalCounts?.totalMembers,
              pendingSchedulesCount: operationalCounts?.pendingSchedules,
              expiringContractsCount: operationalCounts?.expiringContracts,
            }}
            isLoading={isLoading}
          />

          {/* Main Revenue Chart */}
          <RevenueBarChart
            activeFilter={chartPeriod}
            onFilterChange={setChartPeriod}
            selectedDate={chartDate}
            onDateChange={setChartDate}
            selectedMonth={chartMonth}
            onMonthChange={setChartMonth}
            selectedYear={chartYear}
            onYearChange={setChartYear}
            totalRevenue={resolvedChartTotal}
            slots={resolvedChartSlots}
            isLoading={hasCustomTimeSelection ? isDateChartLoading : isLoading}
            isFetching={(hasCustomTimeSelection ? isDateChartFetching : isFetching) && !isLoading}
          />

          {/* Recent Transactions Table (full width) */}
          <div className="w-full">
            <RecentTransactionsCard
              transactions={data?.recentTransactions}
              isLoading={isLoading}
            />
          </div>
        </>
      )}
    </div>
  );
}
