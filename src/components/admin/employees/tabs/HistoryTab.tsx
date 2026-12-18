'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { employeeService } from '@/lib/api';
import {
  DataTable,
  type ColumnDef,
  EyeViewIcon,
  StatusDot,
} from '@/components/ui';
import { ConnectionErrorState } from '@/components/shared';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import { AttendanceDetailSlidePanel } from '@/components/admin/attendance/AttendanceDetailSlidePanel';
import {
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
  const [selectedRecord, setSelectedRecord] = useState<EmployeeCheckinItem | null>(null);

  const { data: res, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-employee-checkins', employeeId, pageIndex, pageSize],
    queryFn: () =>
      employeeService.getCheckins(employeeId, {
        pageIndex,
        pageSize,
      }),
    enabled: !!employeeId,
  });

  const checkins: EmployeeCheckinItem[] = res?.data?.items ?? [];
  const totalCount = res?.data?.totalCount ?? 0;
  const totalPages = Math.max(1, res?.data?.totalPages ?? Math.ceil(totalCount / pageSize));

  const headerBar = (
    <div className="flex items-center justify-between gap-3 border-b border-[#F1F5F9] pb-2.5 min-[1680px]:pb-3">
      <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
        LỊCH SỬ CHECK-IN CHẤM CÔNG
      </h4>

      <div className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] shrink-0">
        Tổng cộng <span className="font-semibold text-[#064343]">{totalCount}</span> phiên chấm công
      </div>
    </div>
  );

  if (isError) {
    return (
      <div className="flex flex-col gap-4">
        {headerBar}
        <div className="min-h-[200px] flex flex-col justify-center">
          <ConnectionErrorState
            error={error}
            size="sm"
            resourceLabel="lịch sử chấm công"
            onRetry={() => refetch()}
          />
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
      className: 'whitespace-nowrap tabular-nums font-normal',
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
              illustration="calendar"
              size="sm"
              title="Chưa có lịch sử chấm công"
              subtitle="Các lượt chấm công check-in, check-out của nhân viên sẽ hiển thị tại đây."
            />
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={checkins}
            isLoading={isLoading}
            keyExtractor={(item) => item.id}
            onRowClick={(item) => setSelectedRecord(item)}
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
