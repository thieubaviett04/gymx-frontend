'use client';

import React from 'react';
import { Badge, DataTable, EyeViewIcon, type ColumnDef } from '@/components/ui';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import { getMediaUrl } from '@/lib/utils';
import {
  formatMemberViolationPolicyLabel,
  MEMBER_VIOLATION_STATUS_META,
  type MemberViolationSummaryItem,
} from '@/types/memberViolation';

interface MemberViolationTableProps {
  items: MemberViolationSummaryItem[];
  isLoading?: boolean;
  pageIndex?: number;
  pageSize?: number;
  hasFilter?: boolean;
  onClearFilter?: () => void;
  onView: (item: MemberViolationSummaryItem) => void;
}

function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour12: false,
    timeZone: 'Asia/Ho_Chi_Minh',
  });
}

export function MemberViolationTable({
  items,
  isLoading = false,
  pageIndex = 1,
  pageSize = 10,
  hasFilter = false,
  onClearFilter,
  onView,
}: MemberViolationTableProps) {
  const columns: ColumnDef<MemberViolationSummaryItem>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[4%]',
      render: (_item, idx) => (pageIndex - 1) * pageSize + idx + 1,
    },
    {
      key: 'violationCode',
      header: 'Mã biên bản',
      width: 'w-[12%]',
      className: 'whitespace-nowrap',
      render: (item) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onView(item);
          }}
          className="font-normal text-[#064343] hover:underline cursor-pointer truncate block w-full text-left"
          title={item.violationCode}
        >
          {item.violationCode}
        </button>
      ),
    },
    {
      key: 'memberName',
      header: 'Hội viên',
      width: 'w-[17%]',
      pr: 'pr-3',
      render: (item) => {
        const avatarSrc = item.memberAvatarUrl ? getMediaUrl(item.memberAvatarUrl) : null;
        const initial = item.memberName?.trim()?.charAt(0)?.toUpperCase() || 'H';

        return (
          <div className="flex items-center gap-[8px] min-[1680px]:gap-[10px] min-w-0">
            <div className="relative w-[26px] h-[26px] min-[1680px]:w-[28px] min-[1680px]:h-[28px] rounded-full overflow-hidden bg-slate-200 shrink-0 flex items-center justify-center">
              <span className="font-semibold text-xs text-[#064343]">{initial}</span>
              {avatarSrc && (
                <img
                  src={avatarSrc}
                  alt={item.memberName}
                  className="absolute inset-0 w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              )}
            </div>
            <button
              type="button"
              onClick={() => onView(item)}
              className="text-left font-normal text-[#202939] hover:underline cursor-pointer truncate block w-full"
              title={`${item.memberName} (${item.memberCode})`}
            >
              {item.memberName}
            </button>
          </div>
        );
      },
    },
    {
      key: 'ruleName',
      header: 'Quy định vi phạm',
      width: 'w-[18%]',
      truncate: true,
      pr: 'pr-3',
      render: (item) => (
        <span className="font-normal text-[#202939] truncate block" title={item.ruleName}>
          {item.ruleName}
        </span>
      ),
    },
    {
      key: 'approvedViolationsCount',
      header: 'Số lần VP',
      width: 'w-[9%]',
      className: 'whitespace-nowrap tabular-nums',
      render: (item) => (
        <span className="font-normal text-[#202939]">
          {item.approvedViolationsCount ?? 0} lần
        </span>
      ),
    },
    {
      key: 'occurredAt',
      header: 'Thời gian vi phạm',
      width: 'w-[13%]',
      className: 'whitespace-nowrap tabular-nums text-[#475569]',
      render: (item) => (
        <span className="font-normal text-[#475569]">{formatDateTime(item.occurredAt)}</span>
      ),
    },
    {
      key: 'appliedPolicy',
      header: 'Mức xử lý',
      width: 'w-[11%]',
      className: 'whitespace-nowrap',
      render: (item) => (
        <span className="font-normal text-[#202939]">
          {formatMemberViolationPolicyLabel(item.appliedPolicy, item.suspensionDays)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: 'w-[8%]',
      className: 'whitespace-nowrap',
      render: (item) => {
        const meta = MEMBER_VIOLATION_STATUS_META[(item.status || '').toUpperCase()] ?? {
          label: item.status,
          variant: 'warning' as const,
        };
        return <Badge variant={meta.variant}>{meta.label}</Badge>;
      },
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: 'w-[8%]',
      render: (item) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onView(item);
          }}
          title="Xem chi tiết biên bản"
          className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#FFB800]/15 transition-colors cursor-pointer"
        >
          <EyeViewIcon className="w-[18px] h-[18px]" color="#FFB800" />
        </button>
      ),
    },
  ];

  return (
    <DataTable
      data={items}
      columns={columns}
      isLoading={isLoading}
      keyExtractor={(item) => item.id}
      onRowClick={(item) => onView(item)}
      onClearFilter={onClearFilter}
      emptyState={
        <TicketEmptyState
          illustration={hasFilter ? 'search' : 'clipboard'}
          title={hasFilter ? 'Không tìm thấy biên bản vi phạm phù hợp' : 'Chưa có biên bản vi phạm hội viên nào'}
          subtitle={
            hasFilter
              ? 'Thử thay đổi từ khóa tìm kiếm, khoảng ngày hoặc trạng thái duyệt.'
              : 'Khi lễ tân ghi nhận vi phạm hội viên, biên bản sẽ hiển thị tại đây để Quản trị viên xem xét.'
          }
        />
      }
    />
  );
}

export default MemberViolationTable;
