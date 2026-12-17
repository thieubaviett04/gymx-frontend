'use client';

import React from 'react';
import { EmptySearchState } from '@/components/shared';
import {
  Badge,
  DataTable,
  EditPencilIcon,
  EyeViewIcon,
  TrashBinIcon,
  type ColumnDef,
} from '@/components/ui';
import { formatVND, formatPackageDuration } from '@/lib/utils/formatters';
import { getPackageStatusBadge, isPtPackage, type PackageSummary } from '@/types/package';

interface PackageTableProps {
  items: PackageSummary[];
  isLoading: boolean;
  pageIndex: number;
  pageSize: number;
  onView: (pkg: PackageSummary) => void;
  onEdit?: (pkg: PackageSummary) => void;
  onDelete?: (pkg: PackageSummary) => void;
  onClearFilter?: () => void;
}

export function PackageTable({
  items,
  isLoading,
  pageIndex,
  pageSize,
  onView,
  onEdit,
  onDelete,
  onClearFilter,
}: PackageTableProps) {
  const columns: ColumnDef<PackageSummary>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[5%]',
      render: (_, idx) => (pageIndex - 1) * pageSize + idx + 1,
    },
    {
      key: 'packageCode',
      header: 'Mã gói',
      width: 'w-[10%]',
      render: (pkg) => (
        <div className="min-w-0" title={pkg.packageCode}>
          <span className="block w-full truncate text-[#064343]">{pkg.packageCode}</span>
          {pkg.previousPackageCode && (
            <span className="block w-full truncate text-[11px] text-[#64748B]">
              Thay {pkg.previousPackageCode}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'name',
      header: 'Tên gói tập',
      width: 'w-[20%]',
      truncate: true,
      render: (pkg) => pkg.name,
    },
    {
      key: 'price',
      header: 'Giá niêm yết',
      width: 'w-[12%]',
      render: (pkg) => (
        <span className="text-[#064343] block w-full truncate">
          {isPtPackage(pkg) && pkg.totalSessions && pkg.totalSessions > 0 && pkg.price === 0
            ? 'Theo giá huấn luyện viên'
            : formatVND(pkg.price)}
        </span>
      ),
    },
    {
      key: 'duration',
      header: 'Thời hạn',
      width: 'w-[11%]',
      truncate: true,
      render: (pkg) =>
        pkg.totalSessions && pkg.totalSessions > 0
          ? `${pkg.totalSessions} buổi · ${formatPackageDuration(pkg.durationMonths, pkg.durationDays)}`
          : formatPackageDuration(pkg.durationMonths, pkg.durationDays),
    },
    {
      key: 'categoryName',
      header: 'Loại hình',
      width: 'w-[11%]',
      truncate: true,
      render: (pkg) => pkg.categoryName || 'Chưa phân loại',
    },
    {
      key: 'activeMembersCount',
      header: 'Đang sử dụng',
      width: 'w-[10%]',
      truncate: true,
      render: (pkg) => `${pkg.activeMembersCount} hội viên`,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: 'w-[10%]',
      render: (pkg) => {
        const statusBadge = getPackageStatusBadge(pkg.status, pkg.effectiveStartDate);
        return <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>;
      },
    },
    {
      key: 'actions',
      header: 'Hành động',
      width: 'w-[11%]',
      headerClassName: 'text-left pl-[15px]',
      render: (pkg) => (
        <div className="flex items-center gap-[10px]">
          <button
            type="button"
            onClick={() => onView(pkg)}
            title="Xem chi tiết"
            className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#FFB800]/15 transition-colors cursor-pointer"
            aria-label="Xem chi tiết"
          >
            <EyeViewIcon className="w-[18px] h-[18px]" color="#FFB800" />
          </button>

          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(pkg)}
              title="Chỉnh sửa thông tin"
              className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#064343]/10 transition-colors cursor-pointer"
              aria-label="Chỉnh sửa"
            >
              <EditPencilIcon className="w-[18px] h-[18px]" color="#064343" />
            </button>
          )}

          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(pkg)}
              title="Xóa gói tập"
              className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#EE464C]/10 transition-colors cursor-pointer"
              aria-label="Xóa gói tập"
            >
              <TrashBinIcon className="w-[18px] h-[18px]" color="#EE464C" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={items}
      isLoading={isLoading}
      keyExtractor={(pkg) => pkg.id}
      onClearFilter={onClearFilter}
      emptyState={
        <EmptySearchState
          illustration={onClearFilter ? 'search' : 'box'}
          title={onClearFilter ? 'Không tìm thấy gói tập phù hợp' : 'Chưa có gói tập nào'}
          description={
            onClearFilter
              ? 'Thử thay đổi từ khóa, danh mục hoặc trạng thái lọc.'
              : 'Danh sách gói tập sẽ hiển thị tại đây sau khi được tạo.'
          }
          onClearFilter={onClearFilter}
        />
      }
    />
  );
}

export default PackageTable;
