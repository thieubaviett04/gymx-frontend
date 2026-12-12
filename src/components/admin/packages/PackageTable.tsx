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
    <div className="w-full max-h-[68vh] min-[1680px]:max-h-[58vh] overflow-auto [scrollbar-width:thin] [scrollbar-color:#CBD5E1_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300/80 hover:[&::-webkit-scrollbar-thumb]:bg-slate-400">
      <table className="w-full min-w-[780px] lg:min-w-full text-left border-separate border-spacing-y-[3px] min-[1680px]:border-spacing-y-[4px] table-fixed">
        <thead className="sticky top-0 z-10 bg-white">
          <tr className="bg-white">
            <th title="STT" className="sticky top-0 z-10 bg-white py-2 min-[1680px]:py-2.5 px-2 min-[1680px]:px-3 text-[12px] min-[1680px]:text-[13px] font-medium leading-[16px] min-[1680px]:leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap overflow-hidden after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[14px] min-[1680px]:after:h-[16px] after:bg-[#CDD5DF] w-[5%]">
              <span className="truncate block w-full">STT</span>
            </th>
            <th title="Mã gói" className="sticky top-0 z-10 bg-white py-2 min-[1680px]:py-2.5 px-2 min-[1680px]:px-3 text-[12px] min-[1680px]:text-[13px] font-medium leading-[16px] min-[1680px]:leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap overflow-hidden after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[14px] min-[1680px]:after:h-[16px] after:bg-[#CDD5DF] w-[10%]">
              <span className="truncate block w-full">Mã gói</span>
            </th>
            <th title="Tên gói tập" className="sticky top-0 z-10 bg-white py-2 min-[1680px]:py-2.5 px-2 min-[1680px]:px-3 text-[12px] min-[1680px]:text-[13px] font-medium leading-[16px] min-[1680px]:leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap overflow-hidden after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[14px] min-[1680px]:after:h-[16px] after:bg-[#CDD5DF] w-[20%]">
              <span className="truncate block w-full">Tên gói tập</span>
            </th>
            <th title="Giá niêm yết" className="sticky top-0 z-10 bg-white py-2 min-[1680px]:py-2.5 px-2 min-[1680px]:px-3 text-[12px] min-[1680px]:text-[13px] font-medium leading-[16px] min-[1680px]:leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap overflow-hidden after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[14px] min-[1680px]:after:h-[16px] after:bg-[#CDD5DF] w-[12%]">
              <span className="truncate block w-full">Giá niêm yết</span>
            </th>
            <th title="Thời hạn" className="sticky top-0 z-10 bg-white py-2 min-[1680px]:py-2.5 px-2 min-[1680px]:px-3 text-[12px] min-[1680px]:text-[13px] font-medium leading-[16px] min-[1680px]:leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap overflow-hidden after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[14px] min-[1680px]:after:h-[16px] after:bg-[#CDD5DF] w-[11%]">
              <span className="truncate block w-full">Thời hạn</span>
            </th>
            <th title="Loại hình" className="sticky top-0 z-10 bg-white py-2 min-[1680px]:py-2.5 px-2 min-[1680px]:px-3 text-[12px] min-[1680px]:text-[13px] font-medium leading-[16px] min-[1680px]:leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap overflow-hidden after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[14px] min-[1680px]:after:h-[16px] after:bg-[#CDD5DF] w-[11%]">
              <span className="truncate block w-full">Loại hình</span>
            </th>
            <th title="Đang sử dụng" className="sticky top-0 z-10 bg-white py-2 min-[1680px]:py-2.5 px-2 min-[1680px]:px-3 text-[12px] min-[1680px]:text-[13px] font-medium leading-[16px] min-[1680px]:leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap overflow-hidden after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[14px] min-[1680px]:after:h-[16px] after:bg-[#CDD5DF] w-[10%]">
              <span className="truncate block w-full">Đang sử dụng</span>
            </th>
            <th title="Trạng thái" className="sticky top-0 z-10 bg-white py-2 min-[1680px]:py-2.5 px-2 min-[1680px]:px-3 text-[12px] min-[1680px]:text-[13px] font-medium leading-[16px] min-[1680px]:leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap overflow-hidden after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[14px] min-[1680px]:after:h-[16px] after:bg-[#CDD5DF] w-[10%]">
              <span className="truncate block w-full">Trạng thái</span>
            </th>
            <th title="Hành động" className="sticky top-0 z-10 bg-white py-2 min-[1680px]:py-2.5 pl-3 min-[1680px]:pl-[15px] pr-3 text-[12px] min-[1680px]:text-[13px] font-medium leading-[16px] min-[1680px]:leading-[17px] text-[#0A0A0A] text-left select-none whitespace-nowrap overflow-hidden w-[11%]">
              <span className="truncate block w-full">Hành động</span>
            </th>
          </tr>
        </thead>
        <tbody className="text-[12.5px] min-[1680px]:text-[14px] leading-[17px] min-[1680px]:leading-[18px]">
          {items.map((pkg, idx) => {
            const stt = (pageIndex - 1) * pageSize + idx + 1;
            const statusBadge = getPackageStatusBadge(pkg.status, pkg.effectiveStartDate);
            const rowBg = 'bg-[#F0F5F5]';

            return (
              <tr
                key={pkg.id}
                className={`${rowBg} transition-colors hover:bg-[#E3EDED] group h-[37px] min-[1680px]:h-[43px]`}
              >
                <td className="h-[37px] min-[1680px]:h-[43px] px-2 min-[1680px]:px-[10px] py-0 align-middle rounded-l-[6px] text-[#202939] font-normal overflow-hidden truncate">
                  {stt}
                </td>

                <td className="h-[37px] min-[1680px]:h-[43px] px-2 min-[1680px]:px-[10px] py-0 align-middle text-[#064343] font-normal overflow-hidden" title={pkg.packageCode}>
                  <span className="block w-full truncate">{pkg.packageCode}</span>
                  {pkg.previousPackageCode && (
                    <span className="block w-full truncate text-[11px] text-[#64748B]">
                      Thay {pkg.previousPackageCode}
                    </span>
                  )}
                </td>

                <td className="h-[37px] min-[1680px]:h-[43px] px-2 min-[1680px]:px-[10px] py-0 align-middle text-[#202939] font-normal overflow-hidden truncate" title={pkg.name}>
                  {pkg.name}
                </td>

                <td className="h-[37px] min-[1680px]:h-[43px] px-2 min-[1680px]:px-[10px] py-0 align-middle text-[#064343] font-normal overflow-hidden truncate">
                  {isPtPackage(pkg) && pkg.totalSessions && pkg.totalSessions > 0 && pkg.price === 0 ? (
                    <span className="text-[#064343] font-medium block w-full truncate">Theo giá HLV</span>
                  ) : (
                    formatVND(pkg.price)
                  )}
                </td>

                <td className="h-[37px] min-[1680px]:h-[43px] px-2 min-[1680px]:px-[10px] py-0 align-middle text-[#202939] font-normal overflow-hidden truncate">
                  {pkg.totalSessions && pkg.totalSessions > 0
                    ? `${pkg.totalSessions} buổi · ${formatPackageDuration(pkg.durationMonths, pkg.durationDays)}`
                    : formatPackageDuration(pkg.durationMonths, pkg.durationDays)}
                </td>

                <td className="h-[37px] min-[1680px]:h-[43px] px-2 min-[1680px]:px-[10px] py-0 align-middle text-[#202939] font-normal overflow-hidden truncate" title={pkg.categoryName || ''}>
                  {pkg.categoryName || 'Chưa phân loại'}
                </td>

                <td className="h-[37px] min-[1680px]:h-[43px] px-2 min-[1680px]:px-[10px] py-0 align-middle text-[#202939] font-normal overflow-hidden truncate">
                  {pkg.activeMembersCount} hội viên
                </td>

                <td className="h-[37px] min-[1680px]:h-[43px] px-2 min-[1680px]:px-[10px] py-0 align-middle overflow-hidden">
                  <Badge variant={statusBadge.variant}>
                    {statusBadge.label}
                  </Badge>
                </td>

                <td className="h-[37px] min-[1680px]:h-[43px] px-2 min-[1680px]:px-[10px] py-0 align-middle rounded-r-[6px]">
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
