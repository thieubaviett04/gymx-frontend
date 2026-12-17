'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { QrCode, Camera, UserCheck } from 'lucide-react';
import { adminMemberService } from '@/lib/api';
import { DataTable, type ColumnDef } from '@/components/ui';
import { ConnectionErrorState } from '@/components/shared';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import { formatDateTime } from '@/lib/utils';
import type { MemberCheckin } from '@/types/member';
import { MemberPagination } from '../MemberPagination';

interface CheckinHistoryTabProps {
  memberId: string;
}

function CheckinMethodIcon({ method }: { method: string }) {
  switch ((method || '').toUpperCase()) {
    case 'QR':
      return <QrCode className="w-3.5 h-3.5" />;
    case 'FACE':
      return <Camera className="w-3.5 h-3.5" />;
    default:
      return <UserCheck className="w-3.5 h-3.5" />;
  }
}

function methodLabel(method: string): string {
  switch ((method || '').toUpperCase()) {
    case 'QR':
      return 'QR Code';
    case 'FACE':
      return 'Nhận diện khuôn mặt';
    case 'MANUAL':
      return 'Thủ công';
    default:
      return method;
  }
}

export function CheckinHistoryTab({ memberId }: CheckinHistoryTabProps) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data: res, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-member-checkins', memberId, page, pageSize],
    queryFn: () => adminMemberService.checkins(memberId, { page, pageSize }),
    enabled: !!memberId,
  });

  const checkins: MemberCheckin[] = res?.data?.items ?? [];
  const total = res?.data?.totalCount ?? 0;
  const totalPages = Math.ceil(total / pageSize);

  if (isError) {
    return (
      <div className="min-h-[200px] flex flex-col justify-center">
        <ConnectionErrorState
          error={error}
          size="sm"
          resourceLabel="lịch sử check-in"
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  if (!isLoading && checkins.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center">
        <TicketEmptyState
          illustration="calendar"
          size="sm"
          title="Chưa có lịch sử check-in"
          subtitle="Các lượt check-in tập luyện của hội viên sẽ hiển thị tại đây."
        />
      </div>
    );
  }

  const columns: ColumnDef<MemberCheckin>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[6%]',
      render: (_item, idx) => (page - 1) * pageSize + idx + 1,
    },
    {
      key: 'checkinAt',
      header: 'Thời gian vào',
      width: 'w-[18%]',
      className: 'whitespace-nowrap',
      render: (item) => formatDateTime(item.checkinAt),
    },
    {
      key: 'checkoutAt',
      header: 'Thời gian ra',
      width: 'w-[18%]',
      className: 'whitespace-nowrap',
      render: (item) =>
        item.checkoutAt ? (
          formatDateTime(item.checkoutAt)
        ) : (
          <span className="text-[#9EA5C0]">Chưa ra</span>
        ),
    },
    {
      key: 'method',
      header: 'Phương thức',
      width: 'w-[20%]',
      render: (item) => {
        const label = methodLabel(item.method);
        return (
          <span
            title={label}
            className="inline-flex items-center gap-1.5 max-w-full overflow-hidden text-[12px] text-[#525252] bg-white border border-[#E2E8F0] px-2.5 py-0.5 min-[1680px]:py-1 rounded-[6px] whitespace-nowrap"
          >
            <span className="shrink-0">
              <CheckinMethodIcon method={item.method} />
            </span>
            <span className="truncate min-w-0 flex-1">{label}</span>
          </span>
        );
      },
    },
    {
      key: 'staffName',
      header: 'Nhân viên',
      width: 'w-[16%]',
      truncate: true,
      render: (item) =>
        item.staffName || <span className="text-[#9EA5C0]">—</span>,
    },
    {
      key: 'note',
      header: 'Ghi chú',
      width: 'w-[22%]',
      truncate: true,
      render: (item) => item.note || <span className="text-[#9EA5C0]">—</span>,
    },
  ];

  return (
    <div className="flex-1 flex flex-col gap-3 min-[1680px]:gap-4">
      <div className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B]">Tổng cộng {total} lần check-in</div>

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
        <MemberPagination
          pageIndex={page}
          pageSize={pageSize}
          totalCount={total}
          totalPages={Math.max(1, totalPages)}
          hasPreviousPage={page > 1}
          hasNextPage={page < totalPages}
          onPageChange={(nextPage) => setPage(nextPage)}
          onPageSizeChange={(nextSize) => {
            setPageSize(nextSize);
            setPage(1);
          }}
        />
      </div>
    </div>
  );
}

export default CheckinHistoryTab;
