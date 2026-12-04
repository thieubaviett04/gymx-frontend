'use client';

import React from 'react';
import { EmptySearchState } from '@/components/shared';
import { Badge, EditPencilIcon, EyeViewIcon, Skeleton, TrashBinIcon } from '@/components/ui';
import { formatVND, formatPackageDuration } from '@/lib/utils/formatters';
import { getPackageStatusBadge, isPtPackage, type PackageSummary } from '@/types/package';

interface PackageTableProps {
  items: PackageSummary[];
  isLoading: boolean;
  pageIndex: number;
  pageSize: number;
  onView: (pkg: PackageSummary) => void;
  onEdit: (pkg: PackageSummary) => void;
  onDelete: (pkg: PackageSummary) => void;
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
  if (isLoading) {
    return (
      <div className="w-full space-y-2 py-1">
        <div className="flex items-center gap-3 px-3 py-2.5">
          {[...Array(9)].map((_, idx) => (
            <Skeleton key={idx} className={idx === 0 ? 'h-4 w-10' : 'h-4 flex-1'} />
          ))}
        </div>
        <div className="space-y-1.5">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-[43px] px-3 rounded-[6px] bg-[#F8FAFC] flex items-center gap-3">
              {[...Array(9)].map((__, j) => (
                <Skeleton key={j} className={j === 0 ? 'h-3.5 w-8' : 'h-3.5 flex-1'} />
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!items || items.length === 0) {
    return <EmptySearchState onClearFilter={onClearFilter} />;
  }

  return (
    <div className="w-full max-h-[54vh] overflow-auto [scrollbar-width:thin] [scrollbar-color:#CBD5E1_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300/80 hover:[&::-webkit-scrollbar-thumb]:bg-slate-400">
      <table className="w-full min-w-[980px] text-left border-separate border-spacing-y-[4px] table-fixed">
        <thead className="sticky top-0 z-10 bg-white">
          <tr className="bg-white">
            <th className="sticky top-0 z-10 bg-white py-2.5 px-3 text-[13px] font-medium leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[16px] after:bg-[#CDD5DF] w-[5%]">
              STT
            </th>
            <th className="sticky top-0 z-10 bg-white py-2.5 px-3 text-[13px] font-medium leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[16px] after:bg-[#CDD5DF] w-[10%]">
              Mã gói
            </th>
            <th className="sticky top-0 z-10 bg-white py-2.5 px-3 text-[13px] font-medium leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[16px] after:bg-[#CDD5DF] w-[20%]">
              Tên gói tập
            </th>
            <th className="sticky top-0 z-10 bg-white py-2.5 px-3 text-[13px] font-medium leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[16px] after:bg-[#CDD5DF] w-[12%]">
              Giá niêm yết
            </th>
            <th className="sticky top-0 z-10 bg-white py-2.5 px-3 text-[13px] font-medium leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[16px] after:bg-[#CDD5DF] w-[11%]">
              Thời hạn
            </th>
            <th className="sticky top-0 z-10 bg-white py-2.5 px-3 text-[13px] font-medium leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[16px] after:bg-[#CDD5DF] w-[11%]">
              Loại hình
            </th>
            <th className="sticky top-0 z-10 bg-white py-2.5 px-3 text-[13px] font-medium leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[16px] after:bg-[#CDD5DF] w-[10%]">
              Đang sử dụng
            </th>
            <th className="sticky top-0 z-10 bg-white py-2.5 px-3 text-[13px] font-medium leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[16px] after:bg-[#CDD5DF] w-[10%]">
              Trạng thái
            </th>
            <th className="sticky top-0 z-10 bg-white py-2.5 pl-[15px] pr-3 text-[13px] font-medium leading-[17px] text-[#0A0A0A] text-left select-none whitespace-nowrap w-[11%]">
              Hành động
            </th>
          </tr>
        </thead>
        <tbody className="text-[14px] leading-[18px]">
          {items.map((pkg, idx) => {
            const stt = (pageIndex - 1) * pageSize + idx + 1;
            const statusBadge = getPackageStatusBadge(pkg.status, pkg.effectiveStartDate);
            const rowBg = 'bg-[#F0F5F5]';

            return (
              <tr
                key={pkg.id}
                className={`${rowBg} transition-colors hover:bg-[#E3EDED] group h-[43px]`}
              >
                <td className="h-[43px] px-[10px] py-0 align-middle rounded-l-[6px] text-[#202939] font-normal">
                  {stt}
                </td>

                <td className="h-[43px] px-[10px] py-0 align-middle text-[#064343] font-normal">
                  <span>{pkg.packageCode}</span>
                  {pkg.previousPackageCode && (
                    <span className="block text-[11px] text-[#64748B]">
                      Thay {pkg.previousPackageCode}
                    </span>
                  )}
                </td>

                <td className="h-[43px] px-[10px] py-0 align-middle text-[#202939] font-normal truncate max-w-[260px]" title={pkg.name}>
                  {pkg.name}
                </td>

                <td className="h-[43px] px-[10px] py-0 align-middle text-[#064343] font-normal">
                  {isPtPackage(pkg) && pkg.totalSessions && pkg.totalSessions > 0 && pkg.price === 0 ? (
                    <span className="text-[#064343] font-medium">Theo giá HLV</span>
                  ) : (
                    formatVND(pkg.price)
                  )}
                </td>

                <td className="h-[43px] px-[10px] py-0 align-middle text-[#202939] font-normal">
                  {pkg.totalSessions && pkg.totalSessions > 0
                    ? `${pkg.totalSessions} buổi · ${formatPackageDuration(pkg.durationMonths, pkg.durationDays)}`
                    : formatPackageDuration(pkg.durationMonths, pkg.durationDays)}
                </td>

                <td className="h-[43px] px-[10px] py-0 align-middle text-[#202939] font-normal">
                  {pkg.categoryName || 'Chưa phân loại'}
                </td>

                <td className="h-[43px] px-[10px] py-0 align-middle text-[#202939] font-normal">
                  {pkg.activeMembersCount} hội viên
                </td>

                <td className="h-[43px] px-[10px] py-0 align-middle">
                  <Badge variant={statusBadge.variant}>
                    {statusBadge.label}
                  </Badge>
                </td>

                <td className="h-[43px] px-[10px] py-0 align-middle rounded-r-[6px]">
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

                    <button
                      type="button"
                      onClick={() => onEdit(pkg)}
                      title="Chỉnh sửa thông tin"
                      className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#064343]/10 transition-colors cursor-pointer"
                      aria-label="Chỉnh sửa"
                    >
                      <EditPencilIcon className="w-[18px] h-[18px]" color="#064343" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDelete(pkg)}
                      title="Xóa gói tập"
                      className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#EE464C]/10 transition-colors cursor-pointer"
                      aria-label="Xóa gói tập"
                    >
                      <TrashBinIcon className="w-[18px] h-[18px]" color="#EE464C" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default PackageTable;
