'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@/i18n/routing';
import { DataPagination, DataTable, StatusDot, type ColumnDef } from '@/components/ui';
import { ConnectionErrorState } from '@/components/shared';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import { penaltyRuleService, staffSelfService } from '@/lib/api';
import { useRoleBasePath } from '@/lib/hooks';
import { formatDateTime, formatVND } from '@/lib/utils/formatters';
import type {
  PenaltyRuleDetail,
  PenaltyRuleSummary,
  PenaltyRuleViolatorItem,
} from '@/types/penaltyRule';

interface RuleViolatorsTabProps {
  rule: PenaltyRuleSummary | PenaltyRuleDetail;
}

const VIOLATOR_TYPE_LABELS: Record<string, string> = {
  MEMBER: 'Hội viên',
  STAFF: 'Nhân viên',
};

const VIOLATOR_STATUS_META: Record<
  string,
  { label: string; variant: 'active' | 'warning' | 'destructive' | 'muted' }
> = {
  APPROVED: { label: 'Đã duyệt', variant: 'active' },
  CONFIRMED: { label: 'Đã xác nhận', variant: 'active' },
  PENDING: { label: 'Chờ duyệt', variant: 'warning' },
};

export function RuleViolatorsTab({ rule }: RuleViolatorsTabProps) {
  const { isAdmin, basePath } = useRoleBasePath();
  const [pageIndex, setPageIndex] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['penalty-rule-violators', isAdmin ? 'admin' : 'staff', rule.id, pageIndex, pageSize],
    queryFn: async () => {
      const res = isAdmin
        ? await penaltyRuleService.violators(rule.id, { pageIndex, pageSize })
        : await staffSelfService.getPenaltyRuleViolators(rule.id, { pageIndex, pageSize });
      return res.data;
    },
    enabled: Boolean(rule.id),
    staleTime: 15000,
  });

  const items = data?.items ?? [];
  const totalCount = data?.totalCount ?? rule.violationsCount ?? 0;

  const columns: ColumnDef<PenaltyRuleViolatorItem>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[5%]',
      render: (_item, idx) => (pageIndex - 1) * pageSize + idx + 1,
    },
    {
      key: 'violationCode',
      header: 'Mã biên bản',
      width: 'w-[15%]',
      truncate: true,
      pr: 'pr-2',
      render: (item) => (
        <span className="font-normal text-[#064343] truncate block" title={item.violationCode}>
          {item.violationCode}
        </span>
      ),
    },
    {
      key: 'violatorType',
      header: 'Đối tượng',
      width: 'w-[11%]',
      className: 'whitespace-nowrap text-[#202939]',
      render: (item) =>
        VIOLATOR_TYPE_LABELS[(item.violatorType || '').toUpperCase()] || item.violatorType,
    },
    {
      key: 'subjectName',
      header: 'Người vi phạm',
      width: 'w-[24%]',
      truncate: true,
      pr: 'pr-3',
      render: (item) => {
        const type = (item.violatorType || '').toUpperCase();
        const title = `${item.subjectName} - ${item.subjectCode}`;

        if (type === 'MEMBER') {
          return (
            <Link
              href={`${basePath}/members/${item.subjectId}`}
              onClick={(e) => e.stopPropagation()}
              className="font-normal text-[#064343] hover:underline truncate block"
              title={title}
            >
              {item.subjectName}
            </Link>
          );
        }

        if (type === 'STAFF' && isAdmin) {
          return (
            <Link
              href={`/admin/employees/${item.subjectId}`}
              onClick={(e) => e.stopPropagation()}
              className="font-normal text-[#064343] hover:underline truncate block"
              title={title}
            >
              {item.subjectName}
            </Link>
          );
        }

        return (
          <span className="font-normal text-[#202939] truncate block" title={title}>
            {item.subjectName}
          </span>
        );
      },
    },
    {
      key: 'fineAmount',
      header: 'Mức phạt',
      width: 'w-[14%]',
      className: 'whitespace-nowrap tabular-nums',
      render: (item) => (
        <span className="text-[#064343] font-normal">
          {item.fineAmount > 0 ? formatVND(item.fineAmount) : 'Nhắc nhở'}
        </span>
      ),
    },
    {
      key: 'occurredAt',
      header: 'Thời điểm',
      width: 'w-[16%]',
      className: 'whitespace-nowrap tabular-nums text-[#202939]',
      render: (item) => formatDateTime(item.occurredAt),
    },
    {
      key: 'status',
      header: 'Tình trạng',
      width: 'w-[15%]',
      className: 'whitespace-nowrap',
      render: (item) => {
        const meta = VIOLATOR_STATUS_META[(item.status || '').toUpperCase()] ?? {
          label: item.status,
          variant: 'active' as const,
        };
        return <StatusDot variant={meta.variant}>{meta.label}</StatusDot>;
      },
    },
  ];

  return (
    <div className="bg-white rounded-xl flex-1 flex flex-col gap-3 min-[1680px]:gap-4">
      <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 flex items-center justify-between gap-3">
        <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
          DANH SÁCH NGƯỜI VI PHẠM
        </h4>
        <div className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B]">
          Tổng cộng <span className="font-semibold text-[#064343]">{totalCount}</span> người vi phạm
        </div>
      </div>

      {isError ? (
        <div className="min-h-[220px] flex flex-col justify-center">
          <ConnectionErrorState
            error={error}
            size="sm"
            resourceLabel="danh sách người vi phạm"
            onRetry={() => refetch()}
          />
        </div>
      ) : (
        <>
          <DataTable
            columns={columns}
            data={items}
            isLoading={isLoading}
            keyExtractor={(item) => `${item.violatorType}-${item.violationId}`}
            tableClassName="min-w-[680px] lg:min-w-full"
            skeletonRowCount={4}
            emptyState={
              <TicketEmptyState
                illustration="clipboard"
                size="sm"
                title="Chưa có người vi phạm quy định này"
                subtitle="Khi phát sinh biên bản vi phạm áp dụng quy định này, danh sách sẽ hiển thị tại đây."
              />
            }
          />

          {data && data.totalPages > 1 && (
            <div className="pt-1">
              <DataPagination
                pageIndex={data.pageIndex}
                pageSize={data.pageSize}
                totalCount={data.totalCount}
                totalPages={data.totalPages}
                hasPreviousPage={data.hasPreviousPage}
                hasNextPage={data.hasNextPage}
                onPageChange={(next) => setPageIndex(next)}
                onPageSizeChange={(nextSize) => {
                  setPageSize(nextSize);
                  setPageIndex(1);
                }}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default RuleViolatorsTab;
