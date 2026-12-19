export type AnalyticsPeriod = 'today' | '7days' | 'this_month' | 'this_year' | 'custom';
export type AnalyticsMetric = 'revenue' | 'expense' | 'profit' | 'transactions';
export type ChartDisplayType = 'bar' | 'area';
export type AnalyticsViewMode = 'visual' | 'table';

export interface FinancialSummaryDto {
  totalRevenue: number;
  totalExpense: number;
  netProfit: number;
  totalTransactions: number;
  revenueGrowthRate: number;
  averageOrderValue: number;
}

export interface RevenueSlotDto {
  label: string;
  revenue: number;
  expense: number;
  profit: number;
  transactions: number;
  percentage: number;
}

export interface CategoryBreakdownDto {
  categoryName: string;
  revenue: number;
  percentage: number;
}

export interface RevenueAnalyticsDto {
  hasData: boolean;
  summary: FinancialSummaryDto;
  chartData: RevenueSlotDto[];
  categoryBreakdown: CategoryBreakdownDto[];
}

export interface RevenueFilterParams {
  period?: AnalyticsPeriod;
  fromDate?: string;
  toDate?: string;
  metric?: AnalyticsMetric;
  branchId?: string;
  year?: number;
  periodType?: string;
}

export interface RevenueExportParams {
  period?: AnalyticsPeriod;
  fromDate?: string;
  toDate?: string;
  format?: 'excel' | 'csv';
  branchId?: string;
}

export type DashboardChartPeriod = 'day' | 'week' | 'month' | 'year';

export interface DashboardKpiStatsDto {
  monthlyRevenue: number;
  monthlyRevenueGrowthRate: number;
  activeEmployeesCount: number;
  activePackagesCount: number;
  monthlyViolationsCount: number;
  violationDeltaFromLastMonth: number;
}

export interface DashboardChartPointDto {
  label: string;
  fullLabel: string;
  revenue: number;
  isCurrent: boolean;
}

export interface DashboardTopPackageDto {
  rank: number;
  name: string;
  count: number;
  revenue: number;
  percentage: number;
  isSpecial: boolean;
}

export interface DashboardRecentTransactionDto {
  id: string;
  customerName: string;
  customerPhone?: string | null;
  code: string;
  packageName: string;
  paymentMethod?: string | null;
  time: string;
  amount: number;
  status: 'completed' | 'pending' | 'failed';
  statusText: string;
}

export interface DashboardOverviewDto {
  kpiStats: DashboardKpiStatsDto;
  chartTotalRevenue: number;
  chartSlots: DashboardChartPointDto[];
  topPackages: DashboardTopPackageDto[];
  recentTransactions: DashboardRecentTransactionDto[];
  generatedAtUtc: string;
}


