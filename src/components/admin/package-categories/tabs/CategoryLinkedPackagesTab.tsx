'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DataPagination, DataTable, StatusDot, type ColumnDef } from '@/components/ui';
import { ConnectionErrorState } from '@/components/shared';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import { packageService } from '@/lib/api/modules/packageService';
import { formatPackageDuration, formatVND } from '@/lib/utils/formatters';
import {
  getPackageStatusBadge,
  isPtPackage,
  type PackageSummary,
} from '@/types/package';
import type { PackageCategoryDetail, PackageCategorySummary } from '@/types/packageCategory';

interface CategoryLinkedPackagesTabProps {
  category: PackageCategoryDetail | PackageCategorySummary;
}

export function CategoryLinkedPackagesTab({ category }: CategoryLinkedPackagesTabProps) {
  const [pageIndex, setPageIndex] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-category-linked-packages', category.id, pageIndex, pageSize],
    queryFn: async () => {
      const res = await packageService.adminList({
        categoryId: category.id,
        pageIndex,
        pageSize,
      });
      return res.data;
    },
    enabled: Boolean(category.id),
    staleTime: 15000,
  });

  const items = data?.items ?? [];
  const totalCount = data?.totalCount ?? category.packagesCount ?? 0;

  const columns: ColumnDef<PackageSummary>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[6%]',
      render: (_item, idx) => (pageIndex - 1) * pageSize + idx + 1,
    },
    {
      key: 'packageCode',
      header: 'Mã gói',
      width: 'w-[14%]',
      truncate: true,
      pr: 'pr-2',
      render: (pkg) => (
        <span className="font-normal text-[#064343] truncate block" title={pkg.packageCode}>
          {pkg.packageCode}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Tên gói tập',
      width: 'w-[25%]',
      truncate: true,
      pr: 'pr-3',
      render: (pkg) => (
        <span className="font-normal text-[#202939] truncate block" title={pkg.name}>
          {pkg.name}
        </span>
      ),
    },
    {
      key: 'price',
      header: 'Giá niêm yết',
      width: 'w-[15%]',
      className: 'whitespace-nowrap tabular-nums',
      render: (pkg) =>
        isPtPackage(pkg) && pkg.totalSessions && pkg.totalSessions > 0 && pkg.price === 0 ? (
          <span className="text-[#064343] font-normal">Theo giá huấn luyện viên</span>
        ) : (
          <span className="text-[#064343] font-normal">{formatVND(pkg.price)}</span>
        ),
    },
    {
      key: 'duration',
      header: 'Thời hạn',
      width: 'w-[16%]',
      truncate: true,
      pr: 'pr-2',
      render: (pkg) => {
        const text =
          pkg.totalSessions && pkg.totalSessions > 0
            ? `${pkg.totalSessions} buổi · ${formatPackageDuration(pkg.durationMonths, pkg.durationDays)}`
            : formatPackageDuration(pkg.durationMonths, pkg.durationDays);
        return (
          <span className="text-[#202939] truncate block" title={text}>
            {text}
          </span>
        );
      },
    },
    {
      key: 'activeMembersCount',
      header: 'Đang dùng',
      width: 'w-[10%]',
      className: 'whitespace-nowrap tabular-nums text-[#202939]',
      render: (pkg) => `${pkg.activeMembersCount ?? 0} HV`,
    },
    {
      key: 'status',
      header: 'Tình trạng',
      width: 'w-[14%]',
      className: 'whitespace-nowrap',
      render: (pkg) => {
        const badge = getPackageStatusBadge(pkg.status, pkg.effectiveStartDate);
        return <StatusDot variant={badge.variant}>{badge.label}</StatusDot>;
      },
    },
  ];

  return (
    <div className="bg-white rounded-xl flex-1 flex flex-col gap-3 min-[1680px]:gap-4">
      <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 flex items-center justify-between gap-3">
        <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
          DANH SÁCH GÓI TẬP LIÊN KẾT
        </h4>
        <div className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B]">
          Tổng cộng <span className="font-semibold text-[#064343]">{totalCount}</span> gói tập
        </div>
      </div>

      {isError ? (
        <div className="min-h-[220px] flex flex-col justify-center">
          <ConnectionErrorState
            error={error}
            size="sm"
            resourceLabel="danh sách gói tập liên kết"
            onRetry={() => refetch()}
          />
        </div>
      ) : (
        <>
          <DataTable
            columns={columns}
            data={items}
            isLoading={isLoading}
            keyExtractor={(pkg) => pkg.id}
            tableClassName="min-w-[680px] lg:min-w-full"
            skeletonRowCount={4}
            emptyState={
              <TicketEmptyState
                illustration="box"
                size="sm"
                title="Chưa có gói tập liên kết"
                subtitle="Chưa có gói tập nào được phân loại vào danh mục này."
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

export default CategoryLinkedPackagesTab;
