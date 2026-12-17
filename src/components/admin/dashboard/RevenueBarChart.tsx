'use client';

import React, { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from 'recharts';
import { Link } from '@/i18n/routing';
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  DatePicker,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  type ChartConfig,
} from '@/components/ui';
import { PopArrowUpRightIcon } from '@/components/ui/icons';
import { cn } from '@/lib/utils';
import { formatVND } from '@/lib/utils/formatters';
import type { DashboardChartPeriod, DashboardChartPointDto } from '@/types/revenue';

export type RevenueFilter = DashboardChartPeriod;

interface RevenueBarChartProps {
  activeFilter?: RevenueFilter;
  onFilterChange?: (filter: RevenueFilter) => void;
  selectedDate?: string;
  onDateChange?: (date: string) => void;
  selectedMonth?: string;
  onMonthChange?: (month: string) => void;
  selectedYear?: string;
  onYearChange?: (year: string) => void;
  totalRevenue?: number;
  slots?: DashboardChartPointDto[];
  isLoading?: boolean;
  isFetching?: boolean;
}

const MONTH_OPTIONS = Array.from({ length: 12 }, (_, i) => i + 1);

const chartConfig = {
  revenue: {
    label: 'Doanh thu',
    color: '#064343',
  },
} satisfies ChartConfig;

function formatAxisTick(value: number): string {
  if (value <= 0) return '0';
  if (value >= 1_000_000_000) {
    const b = value / 1_000_000_000;
    return `${Number.isInteger(b) ? b : b.toFixed(1)} tỷ`;
  }
  if (value >= 1_000_000) {
    const m = value / 1_000_000;
    return `${Number.isInteger(m) ? m : m.toFixed(1)} tr`;
  }
  if (value >= 1_000) {
    const k = Math.round(value / 1_000);
    return `${k}k`;
  }
  return String(Math.round(value));
}

export function RevenueBarChart({
  activeFilter: controlledFilter,
  onFilterChange,
  selectedDate = '',
  onDateChange,
  selectedMonth = '',
  onMonthChange,
  selectedYear = '',
  onYearChange,
  totalRevenue = 0,
  slots = [],
  isLoading = false,
  isFetching = false,
}: RevenueBarChartProps) {
  const [uncontrolledFilter, setUncontrolledFilter] = useState<RevenueFilter>('year');
  const [currentYearNum] = useState(() => new Date(Date.now() + 7 * 60 * 60 * 1000).getUTCFullYear());
  const yearOptions = useMemo(
    () => [currentYearNum, currentYearNum - 1, currentYearNum - 2],
    [currentYearNum]
  );
  const resolvedYear = selectedYear || String(currentYearNum);

  const activeFilter = controlledFilter ?? uncontrolledFilter;
  const handleSelectFilter = (value: RevenueFilter) => {
    if (onFilterChange) {
      onFilterChange(value);
    } else {
      setUncontrolledFilter(value);
    }
  };

  const filters: { label: string; value: RevenueFilter }[] = [
    { label: 'Ngày', value: 'day' },
    { label: 'Tuần', value: 'week' },
    { label: 'Tháng', value: 'month' },
    { label: 'Năm', value: 'year' },
  ];

  return (
    <Card className="w-full rounded-[8px] border-[#E2E8F0] bg-white shadow-xs relative overflow-hidden">
      <CardHeader className="px-0 pt-3.5 min-[1680px]:pt-5 pb-3 min-[1680px]:pb-4 border-b border-[#F1F5F9] space-y-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-5 min-[1680px]:px-6">
          <div>
            <div className="relative flex items-center gap-2.5 min-h-[24px] min-[1680px]:min-h-[28px]">
              <span
                aria-hidden="true"
                className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] pointer-events-none"
              />
              <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
                Biểu đồ doanh thu
              </h2>
              <Badge
                variant="outline"
                className="border-[#064343]/15 bg-[#064343]/[0.06] text-[#064343] px-2 py-0.5 min-[1680px]:py-0.5 text-[11px] font-medium gap-1.5 rounded-full"
              >
                <span
                  className={cn(
                    'w-1.5 h-1.5 rounded-full bg-[#10B981]',
                    isFetching ? 'animate-ping' : 'animate-pulse'
                  )}
                />
                <span>Trực tiếp</span>
              </Badge>
            </div>

            {isLoading ? (
              <Skeleton className="h-7 w-44 mt-2" />
            ) : (
              <p className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] mt-1.5 font-normal">
                Tổng doanh thu kỳ này:{' '}
                <span className="text-[15px] min-[1680px]:text-[17px] font-bold text-[#064343] font-heading tabular-nums ml-1">
                  {formatVND(totalRevenue)}
                </span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {(activeFilter === 'day' || activeFilter === 'week') && onDateChange && (
              <DatePicker
                value={selectedDate}
                onChange={onDateChange}
                placeholder="Chọn ngày"
                className="h-[34px] min-[1680px]:h-[38px] w-[148px] min-[1680px]:w-[166px] px-3 text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] bg-slate-50 border-[#E2E8F0] hover:border-[#064343] rounded-[8px] shadow-none [&_svg]:w-4 [&_svg]:h-4 min-[1680px]:[&_svg]:w-[18px] min-[1680px]:[&_svg]:h-[18px]"
              />
            )}

            {activeFilter === 'month' && onMonthChange && (
              <div className="w-[138px] min-[1680px]:w-[152px] shrink-0">
                <Select allowClear={false} value={selectedMonth} onValueChange={onMonthChange}>
                  <SelectTrigger className="h-[34px] min-[1680px]:h-[38px] w-full rounded-[8px] bg-slate-50 px-3 min-[1680px]:px-3.5 text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] border border-[#E2E8F0] shadow-none hover:border-[#064343] focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343] cursor-pointer">
                    <SelectValue placeholder="Chọn tháng" />
                  </SelectTrigger>
                  <SelectContent className="bg-white border-[#E2E8F0] shadow-lg rounded-lg min-w-[148px]">
                    {MONTH_OPTIONS.map((m) => (
                      <SelectItem
                        key={m}
                        value={String(m)}
                        className="text-[12.5px] min-[1680px]:text-[13px] py-2 cursor-pointer font-medium"
                      >
                        Tháng {m}/{resolvedYear}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {activeFilter === 'year' && onYearChange && (
              <div className="w-[116px] min-[1680px]:w-[128px] shrink-0">
                <Select allowClear={false} value={resolvedYear} onValueChange={onYearChange}>
                  <SelectTrigger className="h-[34px] min-[1680px]:h-[38px] w-full rounded-[8px] bg-slate-50 px-3 min-[1680px]:px-3.5 text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] border border-[#E2E8F0] shadow-none hover:border-[#064343] focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343] cursor-pointer">
                    <SelectValue placeholder="Chọn năm" />
                  </SelectTrigger>
                  <SelectContent className="bg-white border-[#E2E8F0] shadow-lg rounded-lg min-w-[124px]">
                    {yearOptions.map((y) => (
                      <SelectItem
                        key={y}
                        value={String(y)}
                        className="text-[12.5px] min-[1680px]:text-[13px] py-2 cursor-pointer font-medium"
                      >
                        Năm {y}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="inline-flex h-[34px] min-[1680px]:h-[38px] items-center p-0.5 rounded-[8px] bg-[#F8FAFC] border border-[#E2E8F0]">
              {filters.map((tab) => {
                const isActive = activeFilter === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => handleSelectFilter(tab.value)}
                    aria-pressed={isActive}
                    className={cn(
                      'px-3 min-[1680px]:px-3.5 h-[28px] min-[1680px]:h-[32px] rounded-[6px] text-[12px] min-[1680px]:text-[12.5px] font-medium transition-all duration-150 cursor-pointer select-none',
                      isActive
                        ? 'bg-[#064343] text-white shadow-xs'
                        : 'text-[#64748B] hover:text-[#011010] hover:bg-white'
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <Link
              href="/admin/finance/analytics"
              title="Phân tích chi tiết"
              aria-label="Phân tích chi tiết"
              className="w-[34px] h-[34px] min-[1680px]:w-[38px] min-[1680px]:h-[38px] rounded-[8px] border border-[#E2E8F0] bg-white hover:border-[#064343]/35 hover:text-[#064343] hover:bg-[#F0F5F5]/60 text-[#475569] inline-flex items-center justify-center transition-colors shrink-0"
            >
              <PopArrowUpRightIcon
                size={16}
                className="w-4 h-4 shrink-0"
              />
            </Link>
          </div>
        </div>
      </CardHeader>

      <CardContent className="px-4 sm:px-5 min-[1680px]:px-6 pt-4 min-[1680px]:pt-5 pb-4 min-[1680px]:pb-6">
        {/* Chart Area using shadcn ChartContainer */}
        <div>
          {isLoading ? (
            <Skeleton className="h-[220px] min-[1680px]:h-[280px] w-full rounded-[8px]" />
          ) : slots.length === 0 ? (
            <div className="h-[220px] min-[1680px]:h-[280px] flex items-center justify-center text-[13px] min-[1680px]:text-[14px] text-[#64748B]">
              Chưa có dữ liệu doanh thu trong kỳ này
            </div>
          ) : (
            <ChartContainer
              config={chartConfig}
              className="w-full h-[220px] sm:h-[250px] min-[1680px]:h-[300px]"
            >
              <BarChart
                data={slots}
                margin={{ top: 10, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  vertical={false}
                  strokeDasharray="3 3"
                  stroke="#F1F5F9"
                />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  fontSize={11}
                  interval={slots.length > 18 ? 2 : 0}
                  tick={{ fill: '#64748B' }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  fontSize={11}
                  tickFormatter={formatAxisTick}
                  tick={{ fill: '#64748B' }}
                  width={48}
                />
                <ChartTooltip
                  cursor={{ fill: 'rgba(6, 67, 67, 0.05)' }}
                  content={
                    <ChartTooltipContent
                      labelFormatter={(_label, payload) =>
                        payload?.[0]?.payload?.fullLabel || payload?.[0]?.payload?.label || ''
                      }
                      formatter={(value) => (
                        <span className="font-bold text-[#064343] tabular-nums">
                          {formatVND(Number(value))}
                        </span>
                      )}
                    />
                  }
                />
                <Bar dataKey="revenue" radius={[4, 4, 0, 0]} maxBarSize={36}>
                  {slots.map((entry, idx) => (
                    <Cell
                      key={`bar-${entry.label}-${idx}`}
                      fill={entry.isCurrent ? '#14907C' : '#064343'}
                      fillOpacity={entry.revenue > 0 ? (entry.isCurrent ? 1 : 0.85) : 0.15}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default RevenueBarChart;
