'use client';

import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import { employeeService, staffSelfService } from '@/lib/api';
import { cn } from '@/lib/utils';
import { formatDate, formatPosition } from '@/lib/utils/formatters';
import { getMediaUrl } from '@/lib/utils/media-url';
import type { EmployeeCheckinItem, EmployeeCheckinsQueryParams } from '@/types/employee';
import {
  Badge,
  DataTable,
  type ColumnDef,
  DatePicker,
  EyeViewIcon,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  TrashBinIcon,
} from '@/components/ui';
import { ViolationPagination } from '@/components/admin/violations/ViolationPagination';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import {
  ATTENDANCE_STATUS_OPTIONS,
  AttendanceMethodBadge,
  formatClockTime,
  formatDurationMinutes,
  getAttendanceStatusMeta,
} from './attendanceUtils';

interface EmployeeAttendanceTableProps {
  mode?: 'admin' | 'self';
  title?: string;
  subtitle?: string;
  onSelectRecord: (record: EmployeeCheckinItem) => void;
}

export function EmployeeAttendanceTable({
  mode = 'admin',
  title = 'Lịch sử chấm công',
  subtitle = 'Danh sách các phiên check-in, check-out của nhân viên trong hệ thống',
  onSelectRecord,
}: EmployeeAttendanceTableProps) {
  const [localSearch, setLocalSearch] = useState('');
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [status, setStatus] = useState('ALL');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(localSearch);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [localSearch]);

  const queryParams: EmployeeCheckinsQueryParams = {
    search: search.trim() || undefined,
    status: status !== 'ALL' ? status : undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
    pageIndex: page,
    pageSize,
  };

  const { data: res, isLoading } = useQuery({
    queryKey: [
      mode === 'self' ? 'staff-my-checkins' : 'admin-employee-checkins-all',
      queryParams,
    ],
    queryFn: () =>
      mode === 'self'
        ? staffSelfService.getMyCheckins(queryParams)
        : employeeService.getAllCheckins(queryParams),
  });

  const items: EmployeeCheckinItem[] = res?.data?.items ?? [];
  const totalCount = res?.data?.totalCount ?? 0;
  const totalPages = Math.max(1, res?.data?.totalPages ?? Math.ceil(totalCount / pageSize));

  const hasActiveFilter = Boolean(localSearch.trim() || fromDate || toDate || status !== 'ALL');

  const handleResetFilters = () => {
    setLocalSearch('');
    setSearch('');
    setFromDate('');
    setToDate('');
    setStatus('ALL');
    setPage(1);
  };

  const columns: ColumnDef<EmployeeCheckinItem>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[4%]',
      render: (_item, idx) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full">
          {(page - 1) * pageSize + idx + 1}
        </span>
      ),
    },
    {
      key: 'employeeCode',
      header: 'Mã NV',
      width: 'w-[7%]',
      pr: 'pr-3',
      render: (item) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectRecord(item);
          }}
          className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#064343] hover:underline cursor-pointer truncate block w-full text-left"
          title={item.employeeCode || ''}
        >
          {item.employeeCode || '—'}
        </button>
      ),
    },
    {
      key: 'employeeName',
      header: 'Nhân viên',
      width: 'w-[13%]',
      truncate: true,
      pr: 'pr-3',
      render: (item) => (
        <div className="flex items-center gap-[8px] min-[1680px]:gap-[10px] min-w-0">
          <div className="relative w-[26px] h-[26px] min-[1680px]:w-[28px] min-[1680px]:h-[28px] rounded-full overflow-hidden bg-slate-200 shrink-0 flex items-center justify-center">
            <span className="font-semibold text-xs text-[#064343]">
              {item.employeeName?.trim()?.charAt(0)?.toUpperCase() || 'N'}
            </span>
            {item.employeeAvatarUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={getMediaUrl(item.employeeAvatarUrl)}
                alt={item.employeeName}
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectRecord(item);
            }}
            className="text-left font-normal text-[#202939] hover:underline cursor-pointer truncate block w-full text-[12.5px] min-[1680px]:text-[13.5px]"
            title={item.employeeName}
          >
            {item.employeeName || '—'}
          </button>
        </div>
      ),
    },
    {
      key: 'position',
      header: 'Chức vụ',
      width: 'w-[9%]',
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full" title={formatPosition(item.position)}>
          {formatPosition(item.position)}
        </span>
      ),
    },
    {
      key: 'workDate',
      header: 'Ngày làm',
      width: 'w-[8%]',
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] tabular-nums truncate block w-full">
          {formatDate(item.workDate)}
        </span>
      ),
    },
    {
      key: 'shiftName',
      header: 'Ca làm việc',
      width: 'w-[10%]',
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block w-full" title={item.shiftName || ''}>
          {item.shiftName || '—'}
        </span>
      ),
    },
    {
      key: 'checkInAt',
      header: 'Check-in',
      width: 'w-[7%]',
      pr: 'pr-3',
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] tabular-nums truncate block w-full">
          {formatClockTime(item.checkInAt)}
        </span>
      ),
    },
    {
      key: 'checkOutAt',
      header: 'Check-out',
      width: 'w-[8%]',
      pr: 'pr-3',
      render: (item) =>
        item.checkOutAt ? (
          <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] tabular-nums truncate block w-full">
            {formatClockTime(item.checkOutAt)}
          </span>
        ) : (
          <span className="text-[12.5px] min-[1680px]:text-[13.5px] text-[#9EA5C0] truncate block w-full">Chưa ra</span>
        ),
    },
    {
      key: 'actualWorkMinutes',
      header: 'Thời lượng',
      width: 'w-[8%]',
      pr: 'pr-3',
      render: (item) => (
        <span className="font-medium text-[12.5px] min-[1680px]:text-[13.5px] text-[#202939] tabular-nums truncate block w-full">
          {formatDurationMinutes(item.actualWorkMinutes)}
        </span>
      ),
    },
    {
      key: 'method',
      header: 'Hình thức',
      width: 'w-[9%]',
      pr: 'pr-3',
      render: (item) => (
        <AttendanceMethodBadge
          method={item.checkInMethod}
          checkOutMethod={item.checkOutMethod}
        />
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: 'w-[11%]',
      pr: 'pr-3',
      render: (item) => {
        const meta = getAttendanceStatusMeta(item);
        return (
          <Badge
            variant={meta.variant}
            className="text-[12px] min-[1680px]:text-[13px] font-normal px-2.5 py-0.5 rounded-[6px] whitespace-nowrap"
          >
            {meta.label}
          </Badge>
        );
      },
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: 'w-[6%]',
      headerClassName: 'text-left pl-[10px]',
      render: (item) => (
        <div className="flex items-center gap-[10px]" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => onSelectRecord(item)}
            title="Xem chi tiết"
            className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#FFB800]/15 transition-colors cursor-pointer"
            aria-label="Xem chi tiết"
          >
            <EyeViewIcon className="w-[18px] h-[18px]" color="#FFB800" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="w-full flex-1 flex flex-col space-y-4 min-[1680px]:space-y-6">
      {/* Toolbar bên ngoài giống MemberToolbar */}
      <div className="flex flex-wrap items-center gap-2.5 min-[1680px]:gap-3">
        <div className="relative w-full sm:w-[270px] min-[1680px]:w-[340px] h-[40px] min-[1680px]:h-[48px]">
          <Search
            className={cn(
              'absolute left-[14px] top-1/2 -translate-y-1/2 w-5 h-5 transition-colors pointer-events-none stroke-[2.2]',
              isSearchFocused || localSearch ? 'text-[#064343]' : 'text-[#9EA5C0]'
            )}
          />
          <input
            type="text"
            value={localSearch}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder={
              mode === 'self'
                ? 'Tìm tên ca, ghi chú...'
                : 'Tìm tên nhân viên, mã NV...'
            }
            className={cn(
              'w-full h-[40px] min-[1680px]:h-[48px] pl-[40px] min-[1680px]:pl-[44px] pr-9 rounded-[8px] bg-white text-[13px] min-[1680px]:text-[14px] text-[#0A0A0A] placeholder-[#9EA5C0] transition-all outline-none',
              isSearchFocused || localSearch
                ? 'border-2 border-[#064343] ring-4 ring-[#064343]/20 shadow-md font-medium'
                : 'border border-[#E2E8F0] hover:border-[#CBD5E1] shadow-2xs'
            )}
          />
          {localSearch && (
            <button
              type="button"
              onClick={() => {
                setLocalSearch('');
                setSearch('');
                setPage(1);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9EA5C0] hover:text-[#064343] p-0.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="w-full sm:w-[158px] shrink-0">
          <DatePicker
            value={fromDate}
            onChange={(val) => {
              setFromDate(val);
              if (val && toDate && val > toDate) setToDate(val);
              setPage(1);
            }}
            placeholder="Từ ngày"
            className="h-[40px] min-[1680px]:h-[48px] bg-white border-[#E2E8F0] rounded-[8px] text-[13px] min-[1680px]:text-[14px]"
          />
        </div>

        <div className="w-full sm:w-[158px] shrink-0">
          <DatePicker
            value={toDate}
            onChange={(val) => {
              setToDate(val);
              if (val && fromDate && val < fromDate) setFromDate(val);
              setPage(1);
            }}
            disabledDays={(date) => {
              if (!fromDate) return false;
              const y = date.getFullYear();
              const m = String(date.getMonth() + 1).padStart(2, '0');
              const d = String(date.getDate()).padStart(2, '0');
              return `${y}-${m}-${d}` < fromDate;
            }}
            placeholder="Đến ngày"
            className="h-[40px] min-[1680px]:h-[48px] bg-white border-[#E2E8F0] rounded-[8px] text-[13px] min-[1680px]:text-[14px]"
          />
        </div>

        <div className="w-full sm:w-[175px] shrink-0">
          <Select
            value={status}
            onValueChange={(val) => {
              setStatus(val);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full h-[40px] min-[1680px]:h-[48px] px-3 min-[1680px]:px-3.5 bg-white border border-[#E2E8F0] rounded-[8px] text-[13px] min-[1680px]:text-[14px] font-normal text-[#2F3D50] shadow-2xs hover:border-[#CBD5E1] focus:border-[#064343] focus:ring-1 focus:ring-[#064343] cursor-pointer [&>svg]:w-4 [&>svg]:h-4 [&>svg]:text-[#064343] [&>svg]:stroke-[2.2]">
              <SelectValue placeholder="Tất cả trạng thái" />
            </SelectTrigger>
            <SelectContent>
              {ATTENDANCE_STATUS_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {hasActiveFilter && (
          <button
            type="button"
            onClick={handleResetFilters}
            className="h-[40px] min-[1680px]:h-[48px] px-4 min-[1680px]:px-5 min-w-[118px] min-[1680px]:min-w-[130px] bg-white border border-[#E2E8F0] active:scale-[0.98] text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] text-[#EE464C] rounded-[8px] shadow-2xs transition-transform flex items-center justify-center gap-2 cursor-pointer shrink-0"
            title="Xóa bộ lọc"
          >
            <TrashBinIcon className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5" color="#EE464C" />
            <span>Xóa bộ lọc</span>
          </button>
        )}
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-[8px] p-3.5 sm:px-5 sm:py-4 min-[1680px]:p-[16px_24px] shadow-xs flex-1 flex flex-col justify-between">
        <div className="w-full flex-1 flex flex-col">
          {!isLoading && items.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center">
              <TicketEmptyState
                title={hasActiveFilter ? 'Không tìm thấy phiên chấm công phù hợp' : 'Chưa có dữ liệu chấm công'}
                subtitle={
                  hasActiveFilter
                    ? 'Thử thay đổi từ khóa, khoảng ngày hoặc trạng thái lọc.'
                    : 'Lịch sử chấm công check-in, check-out sẽ hiển thị tại đây.'
                }
              />
            </div>
          ) : (
            <DataTable
              data={items}
              columns={columns}
              isLoading={isLoading}
              keyExtractor={(item) => item.id}
              onRowClick={(item) => onSelectRecord(item)}
              onClearFilter={hasActiveFilter ? handleResetFilters : undefined}
              rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
              tableClassName="w-full min-w-[780px] lg:min-w-full"
            />
          )}
        </div>

        <div className="mt-auto pt-2">
          <ViolationPagination
            pageIndex={page}
            pageSize={pageSize}
            totalCount={totalCount}
            totalPages={totalPages}
            hasPreviousPage={page > 1}
            hasNextPage={page < totalPages}
            onPageChange={(p) => setPage(p)}
            onPageSizeChange={(sz) => {
              setPageSize(sz);
              setPage(1);
            }}
          />
        </div>
      </div>
    </div>
  );
}

export default EmployeeAttendanceTable;
