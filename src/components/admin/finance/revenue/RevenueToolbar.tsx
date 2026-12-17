'use client';

import React, { useMemo } from 'react';
import Image from 'next/image';
import { Loader2 } from 'lucide-react';
import { PopReloadIcon } from '@/components/ui/icons';
import {
  getTopTabButtonClass,
  TOP_BAR_SECONDARY_ACTION_CLASS,
} from '@/components/admin/member-packages/MemberPackageTopTabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { AnalyticsPeriod, AnalyticsViewMode } from '@/types/revenue';

interface RevenueToolbarProps {
  period: AnalyticsPeriod;
  onPeriodChange: (period: AnalyticsPeriod) => void;
  selectedDate: string;
  onDateChange: (date: string) => void;
  selectedWeekEndDate: string;
  onWeekEndDateChange: (date: string) => void;
  selectedMonth: string;
  onMonthChange: (month: string) => void;
  selectedYear: string;
  onYearChange: (year: string) => void;
  viewMode: AnalyticsViewMode;
  onViewModeChange: (mode: AnalyticsViewMode) => void;
  onExportExcel: () => void;
  isExporting?: boolean;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  lastUpdatedAt?: number;
}

const PERIOD_TABS: { id: AnalyticsPeriod; label: string }[] = [
  { id: 'today', label: 'Theo ngày' },
  { id: '7days', label: 'Theo tuần' },
  { id: 'this_month', label: 'Theo tháng' },
  { id: 'this_year', label: 'Theo năm' },
];

const MONTH_OPTIONS = Array.from({ length: 12 }, (_, i) => i + 1);

function formatDateDisplay(dateStr?: string) {
  if (!dateStr) return '--/--/----';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

function formatWeekDisplay(endDateStr?: string) {
  if (!endDateStr) return '--/-- - --/--/----';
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

function buildRecentDayOptions(anchorIso: string) {
  const parts = anchorIso.split('-').map((n) => parseInt(n, 10));
  const anchor = new Date(parts[0], parts[1] - 1, parts[2]);
  return Array.from({ length: 30 }, (_, i) => {
    const d = new Date(anchor);
    d.setDate(anchor.getDate() - i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    return {
      value: iso,
      label,
    };
  });
}

function buildRecentWeekOptions(anchorIso: string) {
  const parts = anchorIso.split('-').map((n) => parseInt(n, 10));
  const anchor = new Date(parts[0], parts[1] - 1, parts[2]);
  return Array.from({ length: 8 }, (_, i) => {
    const end = new Date(anchor);
    end.setDate(anchor.getDate() - i * 7);
    const iso = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`;
    return {
      value: iso,
      label: formatWeekDisplay(iso),
    };
  });
}

const VIEW_MODE_TABS: { id: AnalyticsViewMode; label: string }[] = [
  { id: 'visual', label: 'Biểu đồ' },
  { id: 'table', label: 'Dạng bảng' },
];

export function RevenueToolbar({
  period,
  onPeriodChange,
  selectedDate,
  onDateChange,
  selectedWeekEndDate,
  onWeekEndDateChange,
  selectedMonth,
  onMonthChange,
  selectedYear,
  onYearChange,
  viewMode,
  onViewModeChange,
  onExportExcel,
  isExporting = false,
  onRefresh,
  isRefreshing = false,
  lastUpdatedAt,
}: RevenueToolbarProps) {
  const [vnTodayIso] = React.useState(() => {
    const d = new Date(Date.now() + 7 * 60 * 60 * 1000);
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  });

  const currentYearNum = parseInt(vnTodayIso.slice(0, 4), 10);
  const yearOptions = useMemo(
    () => [currentYearNum, currentYearNum - 1, currentYearNum - 2],
    [currentYearNum]
  );

  const dayOptions = useMemo(() => {
    const base = buildRecentDayOptions(vnTodayIso);
    if (base.some((o) => o.value === selectedDate)) return base;
    return [{ value: selectedDate, label: formatDateDisplay(selectedDate) }, ...base];
  }, [vnTodayIso, selectedDate]);

  const weekOptions = useMemo(() => {
    const base = buildRecentWeekOptions(vnTodayIso);
    if (base.some((o) => o.value === selectedWeekEndDate)) return base;
    return [{ value: selectedWeekEndDate, label: formatWeekDisplay(selectedWeekEndDate) }, ...base];
  }, [vnTodayIso, selectedWeekEndDate]);

  const formattedUpdatedTime = useMemo(() => {
    if (!lastUpdatedAt) return null;
    const d = new Date(lastUpdatedAt);
    return d.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }, [lastUpdatedAt]);

  return (
    <div className="w-full flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 sm:gap-3 min-[1680px]:gap-4">
      <div className="flex items-center gap-2 flex-wrap select-none">
        {PERIOD_TABS.map((tab) => {
          const isActive = period === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onPeriodChange(tab.id)}
              aria-pressed={isActive}
              className={getTopTabButtonClass(isActive)}
            >
              <span>{tab.label}</span>
            </button>
          );
        })}

        {period === 'today' && (
          <div className="shrink-0 min-w-[140px] min-[1680px]:min-w-[152px]">
            <Select allowClear={false} value={selectedDate} onValueChange={onDateChange}>
              <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] bg-white text-[12.5px] min-[1680px]:text-[13.5px] text-[#202939] border border-[#DDE5EC] shadow-none hover:border-[#064343]/40 focus:border-[#064343] focus:ring-1 focus:ring-[#064343] cursor-pointer flex items-center justify-between font-medium">
                <SelectValue placeholder="Chọn ngày" />
              </SelectTrigger>
              <SelectContent className="bg-white border-[#E2E8F0] shadow-lg rounded-lg max-h-[280px] min-w-[152px]">
                {dayOptions.map((d) => (
                  <SelectItem
                    key={d.value}
                    value={d.value}
                    className="text-[12.5px] min-[1680px]:text-[13px] py-2 cursor-pointer font-medium"
                  >
                    {d.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {period === '7days' && (
          <div className="shrink-0 min-w-[180px] min-[1680px]:min-w-[195px]">
            <Select allowClear={false} value={selectedWeekEndDate} onValueChange={onWeekEndDateChange}>
              <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] bg-white text-[12.5px] min-[1680px]:text-[13.5px] text-[#202939] border border-[#DDE5EC] shadow-none hover:border-[#064343]/40 focus:border-[#064343] focus:ring-1 focus:ring-[#064343] cursor-pointer flex items-center justify-between font-medium">
                <SelectValue placeholder="Chọn tuần" />
              </SelectTrigger>
              <SelectContent className="bg-white border-[#E2E8F0] shadow-lg rounded-lg max-h-[280px] min-w-[195px]">
                {weekOptions.map((w) => (
                  <SelectItem
                    key={w.value}
                    value={w.value}
                    className="text-[12.5px] min-[1680px]:text-[13px] py-2 cursor-pointer font-medium"
                  >
                    {w.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {period === 'this_month' && (
          <div className="shrink-0 min-w-[140px] min-[1680px]:min-w-[155px]">
            <Select allowClear={false} value={selectedMonth} onValueChange={onMonthChange}>
              <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] bg-white text-[12.5px] min-[1680px]:text-[13.5px] text-[#202939] border border-[#DDE5EC] shadow-none hover:border-[#064343]/40 focus:border-[#064343] focus:ring-1 focus:ring-[#064343] cursor-pointer flex items-center justify-between font-medium">
                <SelectValue placeholder="Chọn tháng" />
              </SelectTrigger>
              <SelectContent className="bg-white border-[#E2E8F0] shadow-lg rounded-lg min-w-[155px]">
                {MONTH_OPTIONS.map((m) => (
                  <SelectItem
                    key={m}
                    value={String(m)}
                    className="text-[12.5px] min-[1680px]:text-[13px] py-2 cursor-pointer font-medium"
                  >
                    Tháng {m}/{selectedYear}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {period === 'this_year' && (
          <div className="shrink-0 min-w-[120px] min-[1680px]:min-w-[130px]">
            <Select allowClear={false} value={selectedYear} onValueChange={onYearChange}>
              <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] bg-white text-[12.5px] min-[1680px]:text-[13.5px] text-[#202939] border border-[#DDE5EC] shadow-none hover:border-[#064343]/40 focus:border-[#064343] focus:ring-1 focus:ring-[#064343] cursor-pointer flex items-center justify-between font-medium">
                <SelectValue placeholder="Chọn năm" />
              </SelectTrigger>
              <SelectContent className="bg-white border-[#E2E8F0] shadow-lg rounded-lg min-w-[130px]">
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
      </div>

      <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end select-none">
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            title={formattedUpdatedTime ? `Cập nhật lúc ${formattedUpdatedTime} — Nhấn để làm mới ngay` : 'Làm mới dữ liệu'}
            className="h-[38px] min-[1680px]:h-[42px] px-2.5 min-[1680px]:px-3 rounded-[8px] bg-white border border-[#DDE5EC] hover:border-[#064343]/40 transition-colors inline-flex items-center gap-2 text-[12px] min-[1680px]:text-[12.5px] text-[#475569] cursor-pointer disabled:opacity-60"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981]/60 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10B981]" />
            </span>
            <span className="hidden min-[1680px]:inline tabular-nums">
              {formattedUpdatedTime ? `Trực tiếp · ${formattedUpdatedTime}` : 'Trực tiếp'}
            </span>
            <PopReloadIcon
              size={14}
              stroke="currentColor"
              strokeWidth={0.3}
              className={cn('w-3.5 h-3.5 text-[#064343]', isRefreshing && 'animate-spin')}
            />
          </button>
        )}

        <div className="flex items-center gap-2 shrink-0">
          {VIEW_MODE_TABS.map((tab) => {
            const isActive = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onViewModeChange(tab.id)}
                aria-pressed={isActive}
                className={getTopTabButtonClass(isActive)}
              >
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onExportExcel}
          disabled={isExporting}
          className={TOP_BAR_SECONDARY_ACTION_CLASS}
        >
          {isExporting ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />
          ) : (
            <Image
              src="/icons/excel-icon.svg"
              alt="Excel"
              width={22}
              height={22}
              className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5 shrink-0"
            />
          )}
          <span>Xuất Excel</span>
        </button>
      </div>
    </div>
  );
}

export default RevenueToolbar;
