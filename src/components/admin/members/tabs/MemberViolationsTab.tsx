'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { memberViolationService } from '@/lib/api';
import { DataTable, EyeViewIcon, StatusDot, type ColumnDef } from '@/components/ui';
import { ConnectionErrorState } from '@/components/shared';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import { MemberViolationDetailSlidePanel } from '@/components/admin/member-violations/MemberViolationDetailSlidePanel';
import { formatDateTime } from '@/lib/utils';
import { formatVND } from '@/lib/utils/formatters';
import {
  formatMemberViolationPolicyLabel,
  MEMBER_VIOLATION_STATUS_META,
  type MemberViolationSummaryItem,
} from '@/types/memberViolation';
import { MemberPagination } from '../MemberPagination';

interface MemberViolationsTabProps {
  memberId: string;
  canReview?: boolean;
  onSuccessFeedback?: (msg: string) => void;
  onErrorFeedback?: (msg: string) => void;
}

export function MemberViolationsTab({
  memberId,
  canReview = false,
  onSuccessFeedback,
  onErrorFeedback,
}: MemberViolationsTabProps) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedViolation, setSelectedViolation] = useState<MemberViolationSummaryItem | null>(
    null
  );

  const { data: res, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-member-violations', memberId, page, pageSize],
    queryFn: () =>
      memberViolationService.getMemberViolations({
        memberId,
        pageIndex: page,
        pageSize,
      }),
    enabled: !!memberId,
  });

  const violations: MemberViolationSummaryItem[] = res?.data?.items ?? [];
  const total = res?.data?.totalCount ?? 0;
  const totalPages = Math.max(1, res?.data?.totalPages ?? Math.ceil(total / pageSize));

  if (isError) {
    return (
      <div className="flex flex-col gap-3 min-[1680px]:gap-4">
        <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            LỊCH SỬ VI PHẠM
          </h4>
        </div>
        <div className="min-h-[200px] flex flex-col justify-center">
          <ConnectionErrorState
            error={error}
            size="sm"
            resourceLabel="lịch sử vi phạm"
            onRetry={() => refetch()}
          />
        </div>
      </div>
    );
  }

  if (!isLoading && violations.length === 0) {
    return (
      <div className="flex-1 flex flex-col gap-3 min-[1680px]:gap-4">
        <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            LỊCH SỬ VI PHẠM
          </h4>
          <div className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B]">
            Tổng cộng <span className="font-semibold text-[#064343]">{total}</span> biên bản vi phạm
          </div>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center">
          <TicketEmptyState
            illustration="clipboard"
            size="sm"
            title="Chưa có ghi nhận vi phạm"
            subtitle="Lịch sử vi phạm hoặc cảnh báo của hội viên sẽ hiển thị tại đây."
          />
        </div>
      </div>
    );
  }

  const columns: ColumnDef<MemberViolationSummaryItem>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[5%]',
      render: (_item, idx) => (page - 1) * pageSize + idx + 1,
    },
    {
      key: 'violationCode',
      header: 'Mã biên bản',
      width: 'w-[14%]',
      className: 'whitespace-nowrap',
      render: (item) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedViolation(item);
          }}
          className="font-normal text-[#064343] hover:underline cursor-pointer"
        >
          {item.violationCode}
        </button>
      ),
    },
    {
      key: 'ruleName',
      header: 'Quy định vi phạm',
      width: 'w-[24%]',
      truncate: true,
      pr: 'pr-3',
      render: (item) => (
        <span className="font-normal text-[#202939] truncate block" title={item.ruleName}>
          {item.ruleName}
        </span>
      ),
    },
    {
      key: 'fineAmount',
      header: 'Mức phạt',
      width: 'w-[12%]',
      className: 'whitespace-nowrap tabular-nums',
      render: (item) => (
        <span className="font-normal text-[#064343]">
          {item.fineAmount > 0 ? formatVND(item.fineAmount) : 'Nhắc nhở'}
        </span>
      ),
    },
    {
      key: 'occurredAt',
      header: 'Thời điểm xảy ra',
      width: 'w-[15%]',
      className: 'whitespace-nowrap tabular-nums text-[#475569]',
      render: (item) => formatDateTime(item.occurredAt),
    },
    {
      key: 'appliedPolicy',
      header: 'Chính sách áp dụng',
      width: 'w-[14%]',
      className: 'whitespace-nowrap',
      render: (item) => (
        <span className="font-normal text-[#202939]">
          {formatMemberViolationPolicyLabel(item.appliedPolicy, item.suspensionDays)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Tình trạng',
      width: 'w-[10%]',
      pr: 'pr-2',
      render: (item) => {
        const meta = MEMBER_VIOLATION_STATUS_META[(item.status || '').toUpperCase()] ?? {
          label: item.status,
          variant: 'warning' as const,
        };
        return <StatusDot variant={meta.variant}>{meta.label}</StatusDot>;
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
            setSelectedViolation(item);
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
    <div className="flex-1 flex flex-col gap-3 min-[1680px]:gap-4">
      <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5">
        <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
          LỊCH SỬ VI PHẠM
        </h4>
        <div className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B]">
          Tổng cộng <span className="font-semibold text-[#064343]">{total}</span> biên bản vi phạm
        </div>
      </div>

      <div className="flex-1 flex flex-col">
        <DataTable
          columns={columns}
          data={violations}
          isLoading={isLoading}
          keyExtractor={(item) => item.id}
          onRowClick={(item) => setSelectedViolation(item)}
          skeletonRowCount={5}
        />
      </div>

      <div className="mt-auto pt-2">
        <MemberPagination
          pageIndex={page}
          pageSize={pageSize}
          totalCount={total}
          totalPages={totalPages}
          hasPreviousPage={page > 1}
          hasNextPage={page < totalPages}
          onPageChange={(nextPage) => setPage(nextPage)}
          onPageSizeChange={(nextSize) => {
            setPageSize(nextSize);
            setPage(1);
          }}
        />
      </div>

      <MemberViolationDetailSlidePanel
        isOpen={Boolean(selectedViolation)}
        onClose={() => setSelectedViolation(null)}
        violation={selectedViolation}
        canReview={canReview}
        onSuccessFeedback={(msg) => {
          void queryClient.invalidateQueries({ queryKey: ['admin-member-violations', memberId] });
          void queryClient.invalidateQueries({ queryKey: ['admin-member', memberId] });
          onSuccessFeedback?.(msg);
        }}
        onErrorFeedback={onErrorFeedback}
      />
    </div>
  );
}

export default MemberViolationsTab;
