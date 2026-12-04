'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { QrCode, Camera, UserCheck } from 'lucide-react';
import { employeeService } from '@/lib/api';
import { DataTable, type ColumnDef } from '@/components/ui';
import { ConnectionErrorState } from '@/components/shared';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import { formatDate, formatDateTime } from '@/lib/utils';
import type { EmployeeCheckinItem } from '@/types/employee';
import { EmployeePagination } from '../EmployeePagination';

interface HistoryTabProps {
  employeeId: string;
}

function CheckinMethodIcon({ method }: { method?: string | null }) {
  switch ((method || '').toUpperCase()) {
    case 'QR':
      return <QrCode className="w-3.5 h-3.5" />;
    case 'FACE':
      return <Camera className="w-3.5 h-3.5" />;
    default:
      return <UserCheck className="w-3.5 h-3.5" />;
  }
}

function methodLabel(method?: string | null): string {
  switch ((method || '').toUpperCase()) {
    case 'QR':
      return 'QR Code';
    case 'FACE':
      return 'Nhận diện khuôn mặt';
    case 'MANUAL':
      return 'Thủ công';
    default:
      return method || '—';
  }
}

function getAttendanceStatusDisplay(item: EmployeeCheckinItem): { label: string; isLateOrMissing: boolean } {
  const s = (item.status || '').toUpperCase();
  if (item.lateMinutes > 0) {
    return { label: `Đi muộn ${item.lateMinutes} phút`, isLateOrMissing: true };
  }
  if (s === 'ABSENT') {
    return { label: 'Vắng mặt', isLateOrMissing: true };
  }
  if (s === 'CHECKED_IN') {
    return { label: 'Đang trong ca', isLateOrMissing: false };
  }
  if (s === 'PRESENT' || s === 'COMPLETED' || s === 'CHECKED_OUT' || item.checkOutAt) {
    return { label: 'Đúng giờ', isLateOrMissing: false };
  }
  return { label: item.status || '—', isLateOrMissing: false };
}

export function HistoryTab({ employeeId }: HistoryTabProps) {
  const [pageIndex, setPageIndex] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data: res, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-employee-checkins', employeeId, pageIndex, pageSize],
    queryFn: () => employeeService.getCheckins(employeeId, { pageIndex, pageSize }),
    enabled: !!employeeId,
  });

  const checkins: EmployeeCheckinItem[] = res?.data?.items ?? [];
  const totalCount = res?.data?.totalCount ?? 0;
  const totalPages = Math.max(1, res?.data?.totalPages ?? Math.ceil(totalCount / pageSize));

  const headerBar = (
    <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2.5">
      <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
        LỊCH SỬ CHECK-IN
      </h4>
      <div className="text-[13px] text-[#64748B]">
        Tổng cộng <span className="font-semibold text-[#064343]">{totalCount}</span> lượt check-in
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

  if (!isLoading && checkins.length === 0) {
    return (
      <div className="flex-1 flex flex-col gap-4">
        {headerBar}
        <div className="flex-1 flex flex-col items-center justify-center">
          <TicketEmptyState
            title="Chưa có lịch sử check-in"
            subtitle="Các lượt chấm công check-in của nhân viên sẽ hiển thị tại đây."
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
      className: 'whitespace-nowrap',
      render: (item) => formatDate(item.workDate),
    },
    {
      key: 'shiftName',
      header: 'Ca làm việc',
      width: 'w-[14%]',
      truncate: true,
      render: (item) => item.shiftName || <span className="text-[#9EA5C0]">—</span>,
    },
    {
      key: 'checkInAt',
      header: 'Giờ vào',
      width: 'w-[14%]',
      className: 'whitespace-nowrap',
      render: (item) => (item.checkInAt ? formatDateTime(item.checkInAt) : '—'),
    },
    {
      key: 'checkOutAt',
      header: 'Giờ ra',
      width: 'w-[14%]',
      className: 'whitespace-nowrap',
      render: (item) =>
        item.checkOutAt ? (
          formatDateTime(item.checkOutAt)
        ) : (
          <span className="text-[#9EA5C0]">Chưa ra</span>
        ),
    },
    {
      key: 'method',
      header: 'Phương thức',
      width: 'w-[15%]',
      render: (item) => (
        <span className="inline-flex items-center gap-1.5 text-[12px] text-[#525252] bg-white border border-[#E2E8F0] px-2.5 py-1 rounded-[6px]">
          <CheckinMethodIcon method={item.checkInMethod} />
          {methodLabel(item.checkInMethod)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Tình trạng',
      width: 'w-[14%]',
      render: (item) => {
        const { label, isLateOrMissing } = getAttendanceStatusDisplay(item);
        return (
          <span
            className={`inline-flex items-center gap-2 text-[13.5px] font-medium whitespace-nowrap ${
              isLateOrMissing ? 'text-[#F97316]' : 'text-[#064343]'
            }`}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                isLateOrMissing ? 'bg-[#F97316]' : 'bg-[#064343]'
              }`}
            />
            <span>{label}</span>
          </span>
        );
      },
    },
    {
      key: 'note',
      header: 'Ghi chú',
      width: 'w-[12%]',
      truncate: true,
      render: (item) => item.note || <span className="text-[#9EA5C0]">—</span>,
    },
  ];

  return (
    <div className="flex-1 flex flex-col gap-4">
      {headerBar}

      <div className="flex-1 flex flex-col">
        <DataTable
          columns={columns}
          data={checkins}
          isLoading={isLoading}
          keyExtractor={(item) => item.id}
          skeletonRowCount={5}
        />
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
    </div>
  );
}

export default HistoryTab;
