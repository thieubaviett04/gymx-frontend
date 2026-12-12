'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { employeeService } from '@/lib/api';
import {
  DataTable,
  type ColumnDef,
  DatePicker,
  EyeViewIcon,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  StatusDot,
  TrashBinIcon,
} from '@/components/ui';
import { ConnectionErrorState } from '@/components/shared';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import { AttendanceDetailSlidePanel } from '@/components/admin/attendance/AttendanceDetailSlidePanel';
import {
  ATTENDANCE_STATUS_OPTIONS,
  AttendanceMethodBadge,
  formatClockTime,
  formatDurationMinutes,
  getAttendanceStatusMeta,
} from '@/components/admin/attendance/attendanceUtils';
import { formatDate } from '@/lib/utils';
import type { EmployeeCheckinItem } from '@/types/employee';
import { EmployeePagination } from '../EmployeePagination';

interface HistoryTabProps {
  employeeId: string;
}

export function HistoryTab({ employeeId }: HistoryTabProps) {
  const [pageIndex, setPageIndex] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [status, setStatus] = useState('ALL');
  const [selectedRecord, setSelectedRecord] = useState<EmployeeCheckinItem | null>(null);

  const { data: res, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-employee-checkins', employeeId, pageIndex, pageSize, fromDate, toDate, status],
    queryFn: () =>
      employeeService.getCheckins(employeeId, {
        pageIndex,
        pageSize,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        status: status !== 'ALL' ? status : undefined,
      }),
    enabled: !!employeeId,
  });

  const checkins: EmployeeCheckinItem[] = res?.data?.items ?? [];
  const totalCount = res?.data?.totalCount ?? 0;
  const totalPages = Math.max(1, res?.data?.totalPages ?? Math.ceil(totalCount / pageSize));
  const hasActiveFilter = Boolean(fromDate || toDate || status !== 'ALL');

  const handleResetFilters = () => {
    setFromDate('');
    setToDate('');
    setStatus('ALL');
    setPageIndex(1);
  };

  const headerBar = (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 min-[1680px]:gap-3 border-b border-[#F1F5F9] pb-2.5 min-[1680px]:pb-3">
      <div>
        <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
          LỊCH SỬ CHECK-IN CHẤM CÔNG
        </h4>
        <div className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] mt-0.5">
          Tổng cộng <span className="font-semibold text-[#064343]">{totalCount}</span> phiên chấm công
        </div>
      </div>

      <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 min-[1680px]:gap-2.5">
        <div className="w-full sm:w-[145px] min-[1680px]:w-[155px]">
          <DatePicker
            value={fromDate}
            onChange={(val) => {
              setFromDate(val);
              if (val && toDate && val > toDate) setToDate(val);
              setPageIndex(1);
            }}
            placeholder="Từ ngày"
            className="h-[36px] min-[1680px]:h-[40px] bg-slate-50 border-slate-200 rounded-[8px] text-[12.5px] min-[1680px]:text-[13.5px]"
          />
        </div>

        <div className="w-full sm:w-[145px] min-[1680px]:w-[155px]">
          <DatePicker
            value={toDate}
            onChange={(val) => {
              setToDate(val);
              if (val && fromDate && val < fromDate) setFromDate(val);
              setPageIndex(1);
            }}
            disabledDays={(date) => {
              if (!fromDate) return false;
              const y = date.getFullYear();
              const m = String(date.getMonth() + 1).padStart(2, '0');
              const d = String(date.getDate()).padStart(2, '0');
              return `${y}-${m}-${d}` < fromDate;
            }}
            placeholder="Đến ngày"
            className="h-[36px] min-[1680px]:h-[40px] bg-slate-50 border-slate-200 rounded-[8px] text-[12.5px] min-[1680px]:text-[13.5px]"
          />
        </div>

        <Select
          value={status}
          onValueChange={(val) => {
            setStatus(val);
            setPageIndex(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-[155px] min-[1680px]:w-[168px] h-[36px] min-[1680px]:h-[40px] px-3 bg-slate-50 border border-slate-200 rounded-[8px] text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#2F3D50] shadow-2xs hover:border-[#CBD5E1] focus:border-[#064343] focus:ring-1 focus:ring-[#064343] cursor-pointer">
            <SelectValue placeholder="Trạng thái" />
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
            className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-white border border-[#E2E8F0] active:scale-[0.98] text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#EE464C] rounded-[8px] shadow-2xs transition-transform flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            title="Xóa bộ lọc"
          >
            <TrashBinIcon className="w-4 h-4" color="#EE464C" />
            <span>Xóa bộ lọc</span>
          </button>
        )}
      </div>
    </div>
  );

  if (isError) {
    return (
      <div className="flex flex-col gap-4">
        {headerBar}
        <div className="min-h-[200px] flex flex-col justify-center">
          <ConnectionErrorState onRetry={() => refetch()} />
        </div>
      </div>
    );
  }

  const columns: ColumnDef<EmployeeCheckinItem>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[5%]',
      render: (_item, idx) => (pageIndex - 1) * pageSize + idx + 1,
    },
    {
      key: 'workDate',
      header: 'Ngày làm việc',
      width: 'w-[12%]',
      className: 'whitespace-nowrap tabular-nums',
      render: (item) => formatDate(item.workDate),
    },
    {
      key: 'shiftName',
      header: 'Ca làm việc',
      width: 'w-[15%]',
      truncate: true,
      render: (item) =>
        item.shiftName ? (
          <span className="truncate block" title={item.shiftName}>{item.shiftName}</span>
        ) : (
          <span className="text-[#9EA5C0]">—</span>
        ),
    },
    {
      key: 'checkInAt',
      header: 'Check-in',
      width: 'w-[10%]',
      className: 'whitespace-nowrap tabular-nums',
      render: (item) => formatClockTime(item.checkInAt),
    },
    {
      key: 'checkOutAt',
      header: 'Check-out',
      width: 'w-[10%]',
      className: 'whitespace-nowrap tabular-nums',
      render: (item) =>
        item.checkOutAt ? (
          formatClockTime(item.checkOutAt)
        ) : (
          <span className="text-[#9EA5C0]">Chưa ra</span>
        ),
    },
    {
      key: 'actualWorkMinutes',
      header: 'Thời lượng',
      width: 'w-[11%]',
      className: 'whitespace-nowrap tabular-nums font-medium',
      render: (item) => formatDurationMinutes(item.actualWorkMinutes),
    },
    {
      key: 'method',
      header: 'Phương thức',
      width: 'w-[15%]',
      render: (item) => (
        <AttendanceMethodBadge
          method={item.checkInMethod}
          checkOutMethod={item.checkOutMethod}
        />
      ),
    },
    {
      key: 'status',
      header: 'Tình trạng',
      width: 'w-[15%]',
      pr: 'pr-2',
      render: (item) => {
        const meta = getAttendanceStatusMeta(item);
        return <StatusDot variant={meta.variant}>{meta.label}</StatusDot>;
      },
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: 'w-[7%]',
      headerClassName: 'text-left pl-[10px]',
      render: (item) => (
        <div className="flex items-center" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setSelectedRecord(item)}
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
    <div className="flex-1 flex flex-col gap-4">
      {headerBar}

      <div className="flex-1 flex flex-col">
        {!isLoading && checkins.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-8">
            <TicketEmptyState
              title={hasActiveFilter ? 'Không tìm thấy phiên chấm công phù hợp' : 'Chưa có lịch sử chấm công'}
              subtitle={
                hasActiveFilter
                  ? 'Thử thay đổi khoảng ngày hoặc trạng thái lọc.'
                  : 'Các lượt chấm công check-in, check-out của nhân viên sẽ hiển thị tại đây.'
              }
            />
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={checkins}
            isLoading={isLoading}
            keyExtractor={(item) => item.id}
            onRowClick={(item) => setSelectedRecord(item)}
            onClearFilter={handleResetFilters}
            rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
            skeletonRowCount={5}
          />
        )}
      </div>

      <div className="mt-auto pt-2">
        <EmployeePagination
          pageIndex={pageIndex}
          pageSize={pageSize}
          totalCount={totalCount}
          totalPages={totalPages}
          hasPreviousPage={pageIndex > 1}
          hasNextPage={pageIndex < totalPages}
          onPageChange={(nextPage) => setPageIndex(nextPage)}
          onPageSizeChange={(nextSize) => {
            setPageSize(nextSize);
            setPageIndex(1);
          }}
        />
      </div>

      <AttendanceDetailSlidePanel
        attendanceId={selectedRecord?.id ?? null}
        initialItem={selectedRecord}
        isOpen={Boolean(selectedRecord)}
        onClose={() => setSelectedRecord(null)}
      />
    </div>
  );
}

export default HistoryTab;
