'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { ConnectionErrorState } from '@/components/shared';
import {
  EmployeeKpiDetailSlidePanel,
  KpiPagination,
  KpiProgressTable,
} from '@/components/admin/kpi';
import { staffSelfService } from '@/lib/api';
import type { EmployeeKpiProgressSummary, KpiStatus } from '@/types/kpi';

export function MyKpiView() {
  const [{ currentMonth, currentYear }] = useState(() => {
    const vnNow = new Date(Date.now() + 7 * 60 * 60 * 1000);
    return {
      currentMonth: vnNow.getUTCMonth() + 1,
      currentYear: vnNow.getUTCFullYear(),
    };
  });

  const defaultPeriodValue = `${currentMonth}-${currentYear}`;
  const [periodValue, setPeriodValue] = useState<string>(defaultPeriodValue);
  const [status, setStatus] = useState<'ALL' | KpiStatus>('ALL');
  const [pageIndex, setPageIndex] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedKpiId, setSelectedKpiId] = useState<string | null>(null);

  const parsedPeriod = useMemo(() => {
    if (periodValue === 'ALL') return { month: undefined, year: undefined };
    const [mStr, yStr] = periodValue.split('-');
    const m = Number(mStr);
    const y = Number(yStr);
    if (Number.isNaN(m) || Number.isNaN(y)) return { month: undefined, year: undefined };
    return { month: m, year: y };
  }, [periodValue]);

  const periodOptions = useMemo(() => {
    const formatMonthLabel = (monthNum: number, yearNum: number) =>
      `Tháng ${monthNum < 10 ? `0${monthNum}` : monthNum}/${yearNum}`;

    const opts: Array<{ value: string; label: string }> = [
      {
        value: `${currentMonth}-${currentYear}`,
        label: formatMonthLabel(currentMonth, currentYear),
      },
      { value: 'ALL', label: 'Tất cả các kỳ' },
    ];

    for (let y = currentYear; y >= currentYear - 1; y--) {
      const startMonth = y === currentYear ? currentMonth - 1 : 12;
      for (let m = startMonth; m >= 1; m--) {
        opts.push({
          value: `${m}-${y}`,
          label: formatMonthLabel(m, y),
        });
      }
    }
    return opts;
  }, [currentMonth, currentYear]);

  const { data: pagedData, isLoading, isError, error, refetch } = useQuery({
    queryKey: [
      'staff-my-kpis-paged',
      periodValue,
      parsedPeriod.month,
      parsedPeriod.year,
      status,
      pageIndex,
      pageSize,
    ],
    queryFn: async () => {
      const res = await staffSelfService.getMyKpisPaged({
        month: parsedPeriod.month,
        year: parsedPeriod.year,
        all: periodValue === 'ALL' ? true : undefined,
        status: status !== 'ALL' ? status : undefined,
        pageIndex,
        pageSize,
      });
      return res.data;
    },
  });

  const items: EmployeeKpiProgressSummary[] = pagedData?.items ?? [];
  const totalCount = pagedData?.totalCount ?? 0;
  const totalPages = Math.max(1, pagedData?.totalPages ?? Math.ceil(totalCount / pageSize));

  const hasFilter = Boolean(status !== 'ALL' || periodValue !== defaultPeriodValue);

  const handleResetFilters = () => {
    setStatus('ALL');
    setPeriodValue(defaultPeriodValue);
    setPageIndex(1);
  };

  return (
    <div className="w-full flex-1 flex flex-col space-y-4 min-[1680px]:space-y-6">
      <div className="flex flex-wrap items-center gap-2.5 min-[1680px]:gap-3">
        <div className="w-full sm:w-[225px]">
          <Select
            value={periodValue}
            onValueChange={(val) => {
              setPeriodValue(val);
              setPageIndex(1);
            }}
          >
            <SelectTrigger className="w-full h-[40px] min-[1680px]:h-[48px] px-3 min-[1680px]:px-3.5 bg-white rounded-[8px] border-[#E2E8F0] text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] shadow-2xs">
              <SelectValue placeholder="Chọn kỳ KPI" />
            </SelectTrigger>
            <SelectContent className="max-h-[280px]">
              {periodOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="w-full sm:w-[175px]">
          <Select
            value={status}
            onValueChange={(val) => {
              setStatus(val as 'ALL' | KpiStatus);
              setPageIndex(1);
            }}
          >
            <SelectTrigger className="w-full h-[40px] min-[1680px]:h-[48px] px-3 min-[1680px]:px-3.5 bg-white rounded-[8px] border-[#E2E8F0] text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] shadow-2xs">
              <SelectValue placeholder="Trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
              <SelectItem value="IN_PROGRESS">Đang áp dụng</SelectItem>
              <SelectItem value="ACHIEVED">Đạt chỉ tiêu</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-[8px] p-3.5 sm:px-5 sm:py-4 min-[1680px]:p-[16px_24px] shadow-xs flex-1 flex flex-col justify-between">
        <div className="w-full flex-1 flex flex-col">
          {isError ? (
            <ConnectionErrorState
              error={error}
              resourceLabel="tiến độ KPI của bạn"
              onRetry={() => refetch()}
            />
          ) : (
            <KpiProgressTable
              items={items}
              isLoading={isLoading}
              pageIndex={pageIndex}
              pageSize={pageSize}
              month={parsedPeriod.month}
              year={parsedPeriod.year}
              onClearFilter={hasFilter ? handleResetFilters : undefined}
              onView={(kpi) => setSelectedKpiId(kpi.id)}
            />
          )}
        </div>

        <div className="mt-auto pt-2">
          <KpiPagination
            pageIndex={pageIndex}
            pageSize={pageSize}
            totalCount={totalCount}
            totalPages={totalPages}
            hasPreviousPage={pageIndex > 1}
            hasNextPage={pageIndex < totalPages}
            onPageChange={(p) => setPageIndex(p)}
            onPageSizeChange={(sz) => {
              setPageSize(sz);
              setPageIndex(1);
            }}
          />
        </div>
      </div>

      {/* Slide panel chi tiết KPI chuẩn hệ thống (3 cột) */}
      <EmployeeKpiDetailSlidePanel
        isOpen={Boolean(selectedKpiId)}
        onClose={() => setSelectedKpiId(null)}
        kpiId={selectedKpiId}
        queryKeyPrefix="staff-my-kpi-detail"
        fetchDetailFn={async (id) => {
          const res = await staffSelfService.getMyKpiById(id);
          return res.data ?? null;
        }}
        hideRewardAction
      />
    </div>
  );
}

export default MyKpiView;
