'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import {
  Badge,
  DataTable,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  type ColumnDef,
} from '@/components/ui';
import { EyeViewIcon, TrashBinIcon } from '@/components/ui/icons';
import { ConnectionErrorState } from '@/components/shared';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import {
  PayrollPagination,
  PayslipDetailModal,
} from '@/components/admin/payroll/periods';
import staffSelfService, {
  type StaffPayslipSummary,
} from '@/lib/api/modules/staffSelfService';
import { cn } from '@/lib/utils';
import { formatDate, formatVND } from '@/lib/utils/formatters';
import type { PayslipStatus, PayslipSummaryDto } from '@/types/payroll';

const PAYSLIP_STATUS_MAP: Record<
  string,
  { label: string; variant: 'active' | 'inactive' | 'warning' }
> = {
  PAID: { label: 'Đã chi trả', variant: 'active' },
  APPROVED: { label: 'Đã khóa', variant: 'active' },
  FINALIZED: { label: 'Đã khóa', variant: 'active' },
  CONFIRMED: { label: 'Đã chốt', variant: 'active' },
  DRAFT: { label: 'Bản nháp', variant: 'warning' },
  PENDING: { label: 'Chờ chi trả', variant: 'warning' },
  CALCULATED: { label: 'Đã tính', variant: 'warning' },
};

function resolveMonthYear(item: StaffPayslipSummary): { month: number; year: number } {
  if (item.periodMonth > 0 && item.periodYear > 0) {
    return { month: item.periodMonth, year: item.periodYear };
  }
  const dt = new Date(item.generatedAt);
  return {
    month: Number.isNaN(dt.getTime()) ? new Date().getMonth() + 1 : dt.getMonth() + 1,
    year: Number.isNaN(dt.getTime()) ? new Date().getFullYear() : dt.getFullYear(),
  };
}

function toModalPayslip(
  item: StaffPayslipSummary & { note?: string | null; lateCount?: number; earlyLeaveCount?: number }
): PayslipSummaryDto {
  const { month, year } = resolveMonthYear(item);
  return {
    id: item.id,
    payrollPeriodId: item.payrollPeriodId,
    employeeId: item.employeeId,
    employeeCode: item.employeeCode,
    employeeName: item.employeeName,
    position: (item.position === 'TRAINER' ? 'TRAINER' : 'RECEPTIONIST') as PayslipSummaryDto['position'],
    workedShifts: item.workedShifts,
    baseSalary: item.baseSalary,
    ptTeachingAmount: item.ptTeachingAmount,
    commissionAmount: item.commissionAmount,
    kpiBonusAmount: item.kpiBonusAmount,
    bonusAmount: item.bonusAmount,
    penaltyAmount: item.penaltyAmount,
    totalSalary: item.totalSalary,
    status: item.status as PayslipStatus,
    generatedAt: item.generatedAt,
    note: item.note ?? null,
    ptSessions: item.ptSessionsCount,
    salesAmount: item.salesRevenue,
    ptSessionsCount: item.ptSessionsCount,
    salesRevenue: item.salesRevenue,
    periodMonth: month,
    periodYear: year,
    lateCount: item.lateCount ?? 0,
    earlyLeaveCount: item.earlyLeaveCount ?? 0,
  };
}

export function MyPayrollView() {
  const currentYear = new Date().getFullYear();
  const [search, setSearch] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [yearFilter, setYearFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [pageIndex, setPageIndex] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedSummary, setSelectedSummary] = useState<StaffPayslipSummary | null>(null);

  const { data: payslips = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['staff-my-payslips'],
    queryFn: async () => {
      const res = await staffSelfService.getMyPayslips();
      return res.data ?? [];
    },
  });

  const { data: detail } = useQuery({
    queryKey: ['staff-my-payslip-detail', selectedSummary?.id],
    queryFn: async () => {
      if (!selectedSummary?.id) return null;
      const res = await staffSelfService.getMyPayslipById(selectedSummary.id);
      return res.data ?? null;
    },
    enabled: Boolean(selectedSummary?.id),
  });

  const yearOptions = useMemo(() => {
    const years = new Set<number>([currentYear - 1, currentYear, currentYear + 1]);
    for (const p of payslips) {
      const { year } = resolveMonthYear(p);
      if (year > 0) years.add(year);
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [currentYear, payslips]);

  const filteredPayslips = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return payslips
      .filter((item) => {
        const { month, year } = resolveMonthYear(item);
        const periodLabel = `tháng ${month}/${year}`;
        const shortLabel = `${month < 10 ? `0${month}` : month}/${year}`;
        if (kw && !periodLabel.includes(kw) && !shortLabel.includes(kw)) {
          return false;
        }
        if (yearFilter !== 'ALL' && String(year) !== yearFilter) {
          return false;
        }
        if (statusFilter !== 'ALL' && (item.status || '').toUpperCase() !== statusFilter) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const pa = resolveMonthYear(a);
        const pb = resolveMonthYear(b);
        if (pb.year !== pa.year) return pb.year - pa.year;
        return pb.month - pa.month;
      });
  }, [payslips, search, yearFilter, statusFilter]);

  const totalCount = filteredPayslips.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePageIndex = Math.min(pageIndex, totalPages);
  const pagedItems = useMemo(
    () =>
      filteredPayslips.slice(
        (safePageIndex - 1) * pageSize,
        safePageIndex * pageSize
      ),
    [filteredPayslips, pageSize, safePageIndex]
  );

  const hasFilter = Boolean(search.trim() || yearFilter !== 'ALL' || statusFilter !== 'ALL');

  const handleResetFilters = () => {
    setSearch('');
    setYearFilter('ALL');
    setStatusFilter('ALL');
    setPageIndex(1);
  };

  const modalPayslip = useMemo(() => {
    if (!selectedSummary) return null;
    const merged = detail ? { ...selectedSummary, ...detail } : selectedSummary;
    return toModalPayslip(merged);
  }, [detail, selectedSummary]);

  const columns = useMemo<ColumnDef<StaffPayslipSummary>[]>(
    () => [
      {
        key: 'stt',
        header: 'STT',
        width: 'w-[5%]',
        render: (_item, idx) => (safePageIndex - 1) * pageSize + idx + 1,
      },
      {
        key: 'period',
        header: 'Kỳ lương',
        width: 'w-[12%]',
        className: 'whitespace-nowrap',
        render: (item) => {
          const { month, year } = resolveMonthYear(item);
          return (
            <button
              type="button"
              onClick={() => setSelectedSummary(item)}
              className="text-left font-medium text-[#064343] hover:underline cursor-pointer tabular-nums"
            >
              Tháng {month < 10 ? `0${month}` : month}/{year}
            </button>
          );
        },
      },
      {
        key: 'generatedAt',
        header: 'Ngày lập phiếu',
        width: 'w-[12%]',
        className: 'whitespace-nowrap tabular-nums text-[#475569]',
        render: (item) => formatDate(item.generatedAt),
      },
      {
        key: 'workedShifts',
        header: 'Số ca làm',
        width: 'w-[9%]',
        className: 'whitespace-nowrap tabular-nums',
        render: (item) => `${item.workedShifts} ca`,
      },
      {
        key: 'baseSalary',
        header: 'Lương cơ bản',
        width: 'w-[14%]',
        className: 'whitespace-nowrap tabular-nums',
        render: (item) => formatVND(item.baseSalary),
      },
      {
        key: 'bonus',
        header: 'Thưởng & HH',
        width: 'w-[14%]',
        className: 'whitespace-nowrap tabular-nums',
        render: (item) =>
          formatVND(
            (item.bonusAmount ?? 0) +
              (item.commissionAmount ?? 0) +
              (item.kpiBonusAmount ?? 0) +
              (item.ptTeachingAmount ?? 0)
          ),
      },
      {
        key: 'penalty',
        header: 'Khấu trừ',
        width: 'w-[12%]',
        className: 'whitespace-nowrap tabular-nums text-[#EE464C]',
        render: (item) => (item.penaltyAmount > 0 ? `-${formatVND(item.penaltyAmount)}` : '0 ₫'),
      },
      {
        key: 'total',
        header: 'Thực lĩnh',
        width: 'w-[13%]',
        className: 'whitespace-nowrap tabular-nums font-semibold text-[#064343]',
        render: (item) => formatVND(item.totalSalary),
      },
      {
        key: 'status',
        header: 'Trạng thái',
        width: 'w-[9%]',
        className: 'whitespace-nowrap',
        render: (item) => {
          const meta = PAYSLIP_STATUS_MAP[(item.status || '').toUpperCase()] ?? {
            label: item.status,
            variant: 'warning' as const,
          };
          return <Badge variant={meta.variant}>{meta.label}</Badge>;
        },
      },
      {
        key: 'actions',
        header: 'Thao tác',
        width: 'w-[6%]',
        render: (item) => (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedSummary(item);
            }}
            title="Xem chi tiết phiếu lương"
            className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#FFB800]/15 transition-colors cursor-pointer"
          >
            <EyeViewIcon className="w-[18px] h-[18px]" color="#FFB800" />
          </button>
        ),
      },
    ],
    [pageSize, safePageIndex]
  );

  return (
    <div className="w-full flex-1 flex flex-col space-y-4 min-[1680px]:space-y-6">
      {/* Toolbar bên ngoài giống MemberToolbar */}
      <div className="flex flex-wrap items-center gap-2.5 min-[1680px]:gap-3">
        <div className="relative w-full sm:w-[290px] min-[1680px]:w-[360px] h-[40px] min-[1680px]:h-[48px]">
          <Search
            className={cn(
              'absolute left-[14px] top-1/2 -translate-y-1/2 w-5 h-5 transition-colors pointer-events-none stroke-[2.2]',
              isSearchFocused || search ? 'text-[#064343]' : 'text-[#9EA5C0]'
            )}
          />
          <input
            type="text"
            value={search}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            onChange={(e) => {
              setSearch(e.target.value);
              setPageIndex(1);
            }}
            placeholder="Tìm theo kỳ lương (vd: 12/2026)..."
            className={cn(
              'w-full h-[40px] min-[1680px]:h-[48px] pl-[40px] min-[1680px]:pl-[44px] pr-9 rounded-[8px] bg-white text-[13px] min-[1680px]:text-[14px] text-[#0A0A0A] placeholder-[#9EA5C0] transition-all outline-none',
              isSearchFocused || search
                ? 'border-2 border-[#064343] ring-4 ring-[#064343]/20 shadow-md font-medium'
                : 'border border-[#E2E8F0] hover:border-[#CBD5E1] shadow-2xs'
            )}
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setPageIndex(1);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9EA5C0] hover:text-[#064343] p-0.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="w-full sm:w-[155px]">
          <Select
            value={yearFilter}
            onValueChange={(val) => {
              setYearFilter(val);
              setPageIndex(1);
            }}
          >
            <SelectTrigger className="w-full h-[40px] min-[1680px]:h-[48px] px-3 min-[1680px]:px-3.5 bg-white rounded-[8px] border-[#E2E8F0] text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] shadow-2xs">
              <SelectValue placeholder="Tất cả năm" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả năm</SelectItem>
              {yearOptions.map((y) => (
                <SelectItem key={y} value={String(y)}>
                  Năm {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="w-full sm:w-[185px]">
          <Select
            value={statusFilter}
            onValueChange={(val) => {
              setStatusFilter(val);
              setPageIndex(1);
            }}
          >
            <SelectTrigger className="w-full h-[40px] min-[1680px]:h-[48px] px-3 min-[1680px]:px-3.5 bg-white rounded-[8px] border-[#E2E8F0] text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] shadow-2xs">
              <SelectValue placeholder="Trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
              <SelectItem value="PAID">Đã chi trả</SelectItem>
              <SelectItem value="APPROVED">Đã khóa</SelectItem>
              <SelectItem value="CONFIRMED">Đã chốt</SelectItem>
              <SelectItem value="CALCULATED">Đã tính</SelectItem>
              <SelectItem value="DRAFT">Bản nháp</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {hasFilter && (
          <button
            type="button"
            onClick={handleResetFilters}
            className="h-[40px] min-[1680px]:h-[48px] px-4 min-[1680px]:px-5 bg-white border border-[#E2E8F0] active:scale-[0.98] text-[13px] min-[1680px]:text-[14px] font-normal text-[#EE464C] rounded-[8px] shadow-2xs transition-transform flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <TrashBinIcon className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5" color="#EE464C" />
            <span>Xóa bộ lọc</span>
          </button>
        )}
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-[8px] p-3.5 sm:px-5 sm:py-4 min-[1680px]:p-[16px_24px] shadow-xs flex-1 flex flex-col justify-between">
        <div className="w-full flex-1 flex flex-col">
          {isError ? (
            <ConnectionErrorState onRetry={() => refetch()} />
          ) : !isLoading && pagedItems.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center">
              <TicketEmptyState
                title={hasFilter ? 'Không tìm thấy phiếu lương phù hợp' : 'Chưa có phiếu lương nào'}
                subtitle={
                  hasFilter
                    ? 'Hãy thử thay đổi kỳ lương, năm hoặc trạng thái lọc.'
                    : 'Phiếu lương sẽ hiển thị tại đây sau khi Admin chốt kỳ lương hàng tháng.'
                }
              />
            </div>
          ) : (
            <DataTable
              data={pagedItems}
              columns={columns}
              isLoading={isLoading}
              keyExtractor={(item) => item.id}
              onRowClick={(item) => setSelectedSummary(item)}
              onClearFilter={hasFilter ? handleResetFilters : undefined}
              tableClassName="w-full min-w-[820px]"
            />
          )}
        </div>

        <div className="mt-auto pt-2">
          <PayrollPagination
            pageIndex={safePageIndex}
            pageSize={pageSize}
            totalCount={totalCount}
            totalPages={totalPages}
            hasPreviousPage={safePageIndex > 1}
            hasNextPage={safePageIndex < totalPages}
            onPageChange={(p) => setPageIndex(p)}
            onPageSizeChange={(sz) => {
              setPageSize(sz);
              setPageIndex(1);
            }}
          />
        </div>
      </div>

      {/* Slide panel chi tiết phiếu lương chuẩn hệ thống (3 cột) */}
      <PayslipDetailModal
        isOpen={Boolean(selectedSummary)}
        onClose={() => setSelectedSummary(null)}
        payslip={modalPayslip}
        periodMonth={modalPayslip?.periodMonth}
        periodYear={modalPayslip?.periodYear}
      />
    </div>
  );
}

export default MyPayrollView;
