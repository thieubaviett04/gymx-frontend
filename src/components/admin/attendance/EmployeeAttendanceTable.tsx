'use client';

import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import { employeeService } from '@/lib/api';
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
  title?: string;
  subtitle?: string;
  onSelectRecord: (record: EmployeeCheckinItem) => void;
}

export function EmployeeAttendanceTable({
  title = 'Lịch sử chấm công',
  subtitle = 'Danh sách các phiên check-in, check-out của nhân viên trong hệ thống',
  onSelectRecord,
}: EmployeeAttendanceTableProps) {
  const [localSearch, setLocalSearch] = useState('');
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [status, setStatus] = useState('ALL');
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
    queryKey: ['admin-employee-checkins-all', queryParams],
    queryFn: () => employeeService.getAllCheckins(queryParams),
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
    <div className="bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 pt-4 min-[1680px]:pt-6 pb-4 min-[1680px]:pb-6 shadow-xs min-[1680px]:min-h-[58vh] flex flex-col space-y-4 min-[1680px]:space-y-6 relative overflow-hidden">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 min-[1680px]:gap-4 pb-0.5 min-[1680px]:pb-1">
        <div>
          <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
            <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none pointer-events-none" />
            <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
              {title}
            </h2>
          </div>
          <p className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] mt-1 min-[1680px]:mt-1.5 font-normal">
            {subtitle}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-end gap-2.5 w-full xl:w-auto">
          <div className="relative w-full sm:w-[195px] min-[1680px]:w-[215px] h-[40px] min-[1680px]:h-[48px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center transition-all focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] shrink-0">
            <Search className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5 text-[#697586] mr-2 min-[1680px]:mr-2.5 shrink-0 pointer-events-none stroke-[2.2]" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Tìm tên nhân viên, mã NV..."
              className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
            />
            {localSearch && (
              <button
                type="button"
                onClick={() => {
                  setLocalSearch('');
                  setSearch('');
                  setPage(1);
                }}
                className="text-[#697586] hover:text-[#202939] p-0.5 cursor-pointer ml-1"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="w-full sm:w-[148px] shrink-0">
            <DatePicker
              value={fromDate}
              onChange={(val) => {
                setFromDate(val);
                if (val && toDate && val > toDate) setToDate(val);
                setPage(1);
              }}
              placeholder="Từ ngày"
              className="h-[40px] min-[1680px]:h-[48px] bg-slate-50 border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[14px]"
            />
          </div>

          <div className="w-full sm:w-[148px] shrink-0">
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
              className="h-[40px] min-[1680px]:h-[48px] bg-slate-50 border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[14px]"
            />
          </div>

          <Select
            value={status}
            onValueChange={(val) => {
              setStatus(val);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full sm:w-[150px] min-[1680px]:w-[162px] h-[40px] min-[1680px]:h-[48px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[14px] font-normal text-[#2F3D50] shadow-2xs hover:border-[#CBD5E1] focus:border-[#064343] focus:ring-1 focus:ring-[#064343] cursor-pointer [&>svg]:w-4 [&>svg]:h-4 [&>svg]:text-[#064343] [&>svg]:stroke-[2.2]">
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

          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="h-[40px] min-[1680px]:h-[48px] px-3.5 min-[1680px]:px-4 min-w-[108px] min-[1680px]:min-w-[116px] bg-white border border-[#E2E8F0] active:scale-[0.98] text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] text-[#EE464C] rounded-[8px] shadow-2xs transition-transform flex items-center justify-center gap-2 cursor-pointer shrink-0"
              title="Xóa bộ lọc"
            >
              <TrashBinIcon className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5" color="#EE464C" />
              <span>Xóa bộ lọc</span>
            </button>
          )}
        </div>
      </div>

      <div className="w-full flex-1 flex flex-col">
        {!isLoading && items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center">
            <TicketEmptyState
              title={hasActiveFilter ? 'Không tìm thấy phiên chấm công phù hợp' : 'Chưa có dữ liệu chấm công'}
              subtitle={
                hasActiveFilter
                  ? 'Thử thay đổi tên nhân viên, khoảng ngày hoặc trạng thái lọc.'
                  : 'Lịch sử chấm công check-in, check-out của nhân viên sẽ hiển thị tại đây.'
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
            onClearFilter={handleResetFilters}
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
  );
}

export default EmployeeAttendanceTable;
