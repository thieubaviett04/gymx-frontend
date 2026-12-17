'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@/i18n/routing';
import { DataPagination, DataTable, StatusDot, type ColumnDef } from '@/components/ui';
import { ConnectionErrorState } from '@/components/shared';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import { packageService } from '@/lib/api/modules/packageService';
import { useRoleBasePath } from '@/lib/hooks';
import { formatDate } from '@/lib/utils/formatters';
import type {
  PackageActiveMemberItem,
  PackageDetail,
  PackageSummary,
} from '@/types/package';

interface PackageMembersTabProps {
  packageData: PackageDetail | PackageSummary;
}

export function PackageMembersTab({ packageData }: PackageMembersTabProps) {
  const { basePath } = useRoleBasePath();
  const [pageIndex, setPageIndex] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-package-active-members', packageData.id, pageIndex, pageSize],
    queryFn: async () => {
      const res = await packageService.activeMembers(packageData.id, { pageIndex, pageSize });
      return res.data;
    },
    enabled: Boolean(packageData.id),
    staleTime: 15000,
  });

  const items = data?.items ?? [];
  const totalCount = data?.totalCount ?? packageData.activeMembersCount ?? 0;

  const columns: ColumnDef<PackageActiveMemberItem>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[6%]',
      render: (_item, idx) => (pageIndex - 1) * pageSize + idx + 1,
    },
    {
      key: 'memberCode',
      header: 'Mã HV',
      width: 'w-[13%]',
      truncate: true,
      pr: 'pr-2',
      render: (item) => (
        <Link
          href={`${basePath}/members/${item.memberId}`}
          onClick={(e) => e.stopPropagation()}
          className="font-normal text-[#064343] hover:underline truncate block"
          title={item.memberCode}
        >
          {item.memberCode}
        </Link>
      ),
    },
    {
      key: 'memberName',
      header: 'Hội viên',
      width: 'w-[23%]',
      truncate: true,
      pr: 'pr-3',
      render: (item) => (
        <Link
          href={`${basePath}/members/${item.memberId}`}
          onClick={(e) => e.stopPropagation()}
          className="font-normal text-[#202939] hover:text-[#064343] hover:underline truncate block"
          title={item.memberName}
        >
          {item.memberName}
        </Link>
      ),
    },
    {
      key: 'contractNumber',
      header: 'Mã hợp đồng',
      width: 'w-[17%]',
      truncate: true,
      pr: 'pr-2',
      render: (item) =>
        item.contractNumber ? (
          <Link
            href={`${basePath}/contracts?tab=list&contractId=${item.memberPackageId}`}
            onClick={(e) => e.stopPropagation()}
            className="font-normal text-[#064343] hover:underline truncate block"
            title={item.contractNumber}
          >
            {item.contractNumber}
          </Link>
        ) : (
          <span className="text-[#9EA5C0]">—</span>
        ),
    },
    {
      key: 'startDate',
      header: 'Bắt đầu',
      width: 'w-[13%]',
      className: 'whitespace-nowrap tabular-nums text-[#202939]',
      render: (item) => formatDate(item.startDate),
    },
    {
      key: 'endDate',
      header: 'Kết thúc',
      width: 'w-[13%]',
      className: 'whitespace-nowrap tabular-nums text-[#202939]',
      render: (item) => formatDate(item.endDate),
    },
    {
      key: 'status',
      header: 'Tình trạng',
      width: 'w-[15%]',
      className: 'whitespace-nowrap',
      render: () => <StatusDot variant="active">Đang sử dụng</StatusDot>,
    },
  ];

  return (
    <div className="bg-white rounded-xl flex-1 flex flex-col gap-3 min-[1680px]:gap-4">
      <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 flex items-center justify-between gap-3">
        <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
          DANH SÁCH HỘI VIÊN ĐANG SỬ DỤNG
        </h4>
        <div className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B]">
          Tổng cộng <span className="font-semibold text-[#064343]">{totalCount}</span> hội viên
        </div>
      </div>

      {isError ? (
        <div className="min-h-[220px] flex flex-col justify-center">
          <ConnectionErrorState
            error={error}
            size="sm"
            resourceLabel="danh sách hội viên sử dụng gói tập"
            onRetry={() => refetch()}
          />
        </div>
      ) : (
        <>
          <DataTable
            columns={columns}
            data={items}
            isLoading={isLoading}
            keyExtractor={(item) => item.memberPackageId}
            tableClassName="min-w-[680px] lg:min-w-full"
            skeletonRowCount={4}
            emptyState={
              <TicketEmptyState
                illustration="users"
                size="sm"
                title="Chưa có hội viên nào sử dụng gói tập này"
                subtitle="Khi có hội viên đăng ký và kích hoạt thẻ, thông tin sẽ hiển thị tại đây."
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

export default PackageMembersTab;
