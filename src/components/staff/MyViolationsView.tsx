'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import {
  Badge,
  DataPagination,
  DataTable,
  DatePicker,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  type ColumnDef,
} from '@/components/ui';
import { EyeViewIcon } from '@/components/ui/icons';
import { ConnectionErrorState } from '@/components/shared';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import { ViolationDetailSlidePanel } from '@/components/admin/violations/ViolationDetailSlidePanel';
import { staffSelfService } from '@/lib/api';
import { useDebounce } from '@/lib/hooks';
import { cn } from '@/lib/utils';
import { formatDate, formatDateTime, formatVND } from '@/lib/utils/formatters';
import type { ViolationSummaryItem } from '@/types/violation';

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'Tất cả trạng thái' },
  { value: 'ACTIVE', label: 'Đang hiệu lực' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

export function MyViolationsView() {
  const [search, setSearch] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const debouncedSearch = useDebounce(search, 350);
  const [status, setStatus] = useState('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [pageIndex, setPageIndex] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedViolation, setSelectedViolation] = useState<ViolationSummaryItem | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: [
      'staff-my-violations',
      { debouncedSearch, status, fromDate, toDate, pageIndex, pageSize },
    ],
    queryFn: async () => {
      const res = await staffSelfService.getMyViolations({
        search: debouncedSearch.trim() || undefined,
        status: status !== 'ALL' ? status : undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        pageIndex,
        pageSize,
      });
      return res.data;
    },
  });

  const items = data?.items ?? [];
  const hasFilter = Boolean(search.trim() || status !== 'ALL' || fromDate || toDate);

  const handleResetFilters = () => {
    setSearch('');
    setStatus('ALL');
    setFromDate('');
    setToDate('');
    setPageIndex(1);
  };

  const columns = useMemo<ColumnDef<ViolationSummaryItem>[]>(
    () => [
      {
        key: 'stt',
        header: 'STT',
        width: 'w-[4%]',
        render: (_item, idx) => (pageIndex - 1) * pageSize + idx + 1,
      },
      {
        key: 'violationCode',
        header: 'Mã biên bản',
        width: 'w-[11%]',
        className: 'whitespace-nowrap',
        render: (item) => (
          <button
            type="button"
            onClick={() => setSelectedViolation(item)}
            className="text-[#064343] font-normal hover:underline cursor-pointer"
          >
            {item.violationCode}
          </button>
        ),
      },
      {
        key: 'ruleCode',
        header: 'Mã quy định',
        width: 'w-[9%]',
        className: 'whitespace-nowrap text-[#475569]',
        render: (item) => item.ruleCode || '—',
      },
      {
        key: 'ruleName',
        header: 'Lỗi vi phạm',
        width: 'w-[19%]',
        truncate: true,
        pr: 'pr-3',
        render: (item) => (
          <span className="text-[#011010] truncate block" title={item.ruleName}>
            {item.ruleName}
          </span>
        ),
      },
      {
        key: 'occurredAt',
        header: 'Thời điểm vi phạm',
        width: 'w-[13%]',
        className: 'whitespace-nowrap tabular-nums',
        render: (item) => formatDateTime(item.occurredAt),
      },
      {
        key: 'createdDate',
        header: 'Ngày lập',
        width: 'w-[9%]',
        className: 'whitespace-nowrap tabular-nums text-[#64748B]',
        render: (item) => formatDate(item.createdDate),
      },
      {
        key: 'evidenceUrl',
        header: 'Minh chứng',
        width: 'w-[9%]',
        className: 'whitespace-nowrap',
        render: (item) => (
          <span className={item.evidenceUrl ? 'text-[#064343]' : 'text-[#94A3B8]'}>
            {item.evidenceUrl ? 'Có đính kèm' : 'Không có'}
          </span>
        ),
      },
      {
        key: 'fineAmount',
        header: 'Mức phạt',
        width: 'w-[10%]',
        className: 'whitespace-nowrap tabular-nums text-[#EE464C]',
        render: (item) => (item.fineAmount > 0 ? formatVND(item.fineAmount) : 'Nhắc nhở'),
      },
      {
        key: 'status',
        header: 'Trạng thái',
        width: 'w-[10%]',
        className: 'whitespace-nowrap',
        render: (item) => (
          <Badge variant={item.status === 'ACTIVE' ? 'active' : 'inactive'}>
            {item.status === 'ACTIVE' ? 'Đang hiệu lực' : 'Đã hủy'}
          </Badge>
        ),
      },
      {
        key: 'actions',
        header: 'Thao tác',
        width: 'w-[6%]',
        headerClassName: 'whitespace-nowrap',
        render: (item) => (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedViolation(item);
            }}
            title="Xem chi tiết"
            className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#FFB800]/15 transition-colors cursor-pointer"
          >
            <EyeViewIcon className="w-[18px] h-[18px]" color="#FFB800" />
          </button>
        ),
      },
    ],
    [pageIndex, pageSize]
  );

  return (
    <div className="w-full flex-1 flex flex-col space-y-4 min-[1680px]:space-y-6">
      {/* Toolbar bên ngoài giống MemberToolbar */}
      <div className="flex flex-wrap items-center gap-2.5 min-[1680px]:gap-3">
        <div className="relative w-full sm:w-[290px] min-[1680px]:w-[360px] h-[40px] min-[1680px]:h-[48px]">
          <Search
            className={cn(
              'absolute left-[14px] top-1/2 -translate-y-1/2 w-5 h-5 transition-colors pointer-events-none stroke-[2.2]',
              isSearchFocused ? 'text-[#064343]' : 'text-[#9EA5C0]'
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
            placeholder="Tìm theo mã biên bản, lỗi vi phạm..."
            className={cn(
              'w-full h-[40px] min-[1680px]:h-[48px] pl-[40px] min-[1680px]:pl-[44px] pr-9 rounded-[8px] bg-white text-[13px] min-[1680px]:text-[14px] text-[#0A0A0A] placeholder-[#9EA5C0] transition-all outline-none',
              isSearchFocused
                ? 'border border-[#064343] shadow-xs font-medium'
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
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-[6px] inline-flex items-center justify-center text-[#94A3B8] hover:bg-[#FEE2E2]/80 hover:text-[#EE0033] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5 stroke-[2.2]" />
            </button>
          )}
        </div>

        <div className="w-full sm:w-[158px]">
          <DatePicker
            value={fromDate}
            onChange={(val) => {
              setFromDate(val);
              if (val && toDate && val > toDate) setToDate(val);
              setPageIndex(1);
            }}
            placeholder="Từ ngày"
            className="h-[40px] min-[1680px]:h-[48px] bg-white border-[#E2E8F0] rounded-[8px] text-[13px] min-[1680px]:text-[14px]"
          />
        </div>

        <div className="w-full sm:w-[158px]">
          <DatePicker
            value={toDate}
            onChange={(val) => {
              setToDate(val);
              if (val && fromDate && val < fromDate) setFromDate(val);
              setPageIndex(1);
            }}
            placeholder="Đến ngày"
            className="h-[40px] min-[1680px]:h-[48px] bg-white border-[#E2E8F0] rounded-[8px] text-[13px] min-[1680px]:text-[14px]"
          />
        </div>

        <div className="w-full sm:w-[195px]">
          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v);
              setPageIndex(1);
            }}
          >
            <SelectTrigger className="w-full h-[40px] min-[1680px]:h-[48px] px-3 min-[1680px]:px-3.5 bg-white rounded-[8px] border-[#E2E8F0] text-[13px] min-[1680px]:text-[14px] text-[#2F3D50]">
              <SelectValue placeholder="Trạng thái" />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-[8px] p-3.5 sm:px-5 sm:py-4 min-[1680px]:p-[16px_24px] shadow-xs flex-1 flex flex-col justify-between">
        {isError ? (
          <ConnectionErrorState
            error={error}
            resourceLabel="lịch sử vi phạm của bạn"
            onRetry={() => refetch()}
          />
        ) : (
          <>
            <DataTable
              columns={columns}
              data={items}
              isLoading={isLoading}
              keyExtractor={(item) => item.id}
              onRowClick={(item) => setSelectedViolation(item)}
              onClearFilter={hasFilter ? handleResetFilters : undefined}
              tableClassName="w-full min-w-[760px] lg:min-w-full"
              rowHeightClass="h-[42px]"
              emptyState={
                <TicketEmptyState
                  illustration={hasFilter ? 'search' : 'clipboard'}
                  title={hasFilter ? 'Không tìm thấy biên bản vi phạm phù hợp' : 'Không có biên bản vi phạm nào'}
                  subtitle={
                    hasFilter
                      ? 'Thử thay đổi bộ lọc để tìm kiếm lại.'
                      : 'Bạn chưa có ghi nhận vi phạm nội quy nào trong hệ thống.'
                  }
                />
              }
            />

            {data && data.totalCount > 0 && (
              <DataPagination
                pageIndex={pageIndex}
                pageSize={data.pageSize}
                totalCount={data.totalCount}
                totalPages={data.totalPages}
                hasPreviousPage={data.hasPreviousPage}
                hasNextPage={data.hasNextPage}
                onPageChange={setPageIndex}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setPageIndex(1);
                }}
                totalLabel="biên bản"
              />
            )}
          </>
        )}
      </div>

      {/* Kế thừa chuẩn slide panel 3 cột ViolationDetailSlidePanel */}
      <ViolationDetailSlidePanel
        mode="self"
        isOpen={Boolean(selectedViolation)}
        onClose={() => setSelectedViolation(null)}
        violation={selectedViolation}
      />
    </div>
  );
}

export default MyViolationsView;
