'use client';

import React from 'react';
import { DataTable, EditPencilIcon, EyeViewIcon, TrashBinIcon } from '@/components/ui';
import { EmptySearchState } from '@/components/shared';
import type { ColumnDef } from '@/components/ui';
import { formatVND } from '@/lib/utils/formatters';
import { getMediaUrl } from '@/lib/utils/media-url';
import type { PayslipSummaryDto } from '@/types/payroll';
import type { PayrollBonusItem } from '@/types/payrollBonus';

export type RewardTableRecord = PayrollBonusItem &
  Partial<PayslipSummaryDto> & {
    kpiBonus?: number;
  };

interface RewardTableProps {
  items: RewardTableRecord[];
  isLoading: boolean;
  isPeriodLocked: boolean;
  pageIndex: number;
  pageSize: number;
  onView: (item: RewardTableRecord) => void;
  onEdit: (item: RewardTableRecord) => void;
  onRevoke: (item: RewardTableRecord) => void;
  onClearFilter?: () => void;
}

export function RewardTable({
  items,
  isLoading,
  isPeriodLocked,
  pageIndex,
  pageSize,
  onView,
  onEdit,
  onRevoke,
  onClearFilter,
}: RewardTableProps) {
  const columns: ColumnDef<RewardTableRecord>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[5%]',
      render: (_, idx) => (pageIndex - 1) * pageSize + idx + 1,
    },
    {
      key: 'employeeCode',
      header: 'Mã NV',
      width: 'w-[12%]',
      className: 'whitespace-nowrap font-normal text-[#064343]',
      render: (item) => item.employeeCode,
    },
    {
      key: 'employeeName',
      header: 'Họ và tên',
      width: 'w-[23%]',
      truncate: true,
      pr: 'pr-4',
      render: (item) => {
        const displayName = item.employeeName || item.fullName || '—';
        const avatarPath = item.avatarUrl || item.employeeAvatarUrl;
        return (
          <div className="flex items-center gap-[10px] min-w-0">
            <div className="relative w-[28px] h-[28px] rounded-full overflow-hidden bg-slate-200 shrink-0 flex items-center justify-center">
              <span className="font-semibold text-xs text-[#064343]">
                {displayName?.trim()?.charAt(0)?.toUpperCase() || 'U'}
              </span>
              {avatarPath && (
                <img
                  src={getMediaUrl(avatarPath)}
                  alt={displayName}
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
            </div>
            <button
              type="button"
              onClick={() => onView(item)}
              className="text-left font-normal text-[#202939] hover:underline cursor-pointer truncate block w-full"
            >
              {displayName}
            </button>
          </div>
        );
      },
    },
    {
      key: 'position',
      header: 'Vai trò',
      width: 'w-[16%]',
      className: 'whitespace-nowrap',
      render: (item) => (
        <span className="text-[12.5px] min-[1680px]:text-[14px] font-normal text-[#202939]">
          {item.position === 'TRAINER'
            ? 'Huấn luyện viên'
            : item.position === 'RECEPTIONIST'
            ? 'Lễ tân'
            : item.position}
        </span>
      ),
    },
    {
      key: 'bonusType',
      header: 'Hình thức thưởng',
      width: 'w-[17%]',
      className: 'whitespace-nowrap',
      render: (item) => {
        const typeText =
          item.bonusType === 'KPI'
            ? 'Thưởng KPI'
            : item.bonusType === 'HOLIDAY'
            ? 'Thưởng lễ tết'
            : item.bonusType || '—';
        return (
          <span className="font-normal text-[#202939]">
            {typeText}
          </span>
        );
      },
    },
    {
      key: 'amount',
      header: 'Tiền thưởng',
      width: 'w-[15%]',
      className: 'whitespace-nowrap',
      render: (item) => {
        const bonus = item.amount ?? item.kpiBonusAmount ?? item.kpiBonus ?? 0;
        return bonus > 0 ? (
          <span className="font-normal text-[#064343]">+{formatVND(bonus)}</span>
        ) : (
          <span className="text-[#94A3B8]">0 ₫</span>
        );
      },
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: 'w-[12%]',
      headerClassName: 'text-left pl-[15px]',
      render: (item) => {
        const bonusAmount = item.amount ?? item.kpiBonusAmount ?? item.kpiBonus ?? 0;
        const hasBonus = bonusAmount > 0;
        const itemLocked =
          isPeriodLocked ||
          item.payrollPeriodStatus === 'CONFIRMED' ||
          item.payrollPeriodStatus === 'LOCKED';

        return (
          <div className="flex items-center gap-[10px]">
            <button
              type="button"
              onClick={() => onView(item)}
              title="Xem chi tiết"
              className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#FFB800]/15 transition-colors cursor-pointer"
              aria-label="Xem chi tiết"
            >
              <EyeViewIcon className="w-[18px] h-[18px]" color="#FFB800" />
            </button>

            <button
              type="button"
              onClick={() => onEdit(item)}
              disabled={itemLocked}
              title="Chỉnh sửa khen thưởng"
              className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#064343]/10 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label="Chỉnh sửa"
            >
              <EditPencilIcon className="w-[18px] h-[18px]" color="#064343" />
            </button>

            {hasBonus && (
              <button
                type="button"
                onClick={() => onRevoke(item)}
                disabled={itemLocked}
                title="Thu hồi khen thưởng"
                className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#EE464C]/10 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                aria-label="Thu hồi"
              >
                <TrashBinIcon className="w-[18px] h-[18px]" color="#EE464C" />
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="w-full">
      <DataTable
        data={items}
        columns={columns}
        isLoading={isLoading}
        keyExtractor={(item) => item.id}
        onClearFilter={onClearFilter}
        rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
        emptyState={
          <EmptySearchState
            illustration={onClearFilter ? 'search' : 'finance'}
            title={onClearFilter ? 'Không tìm thấy khoản khen thưởng phù hợp' : 'Chưa có khoản khen thưởng nào'}
            description={
              onClearFilter
                ? 'Thử thay đổi kỳ lương, chức vụ hoặc hình thức thưởng.'
                : 'Các khoản thưởng lễ và thưởng KPI cho nhân sự sẽ hiển thị tại đây.'
            }
            onClearFilter={onClearFilter}
          />
        }
      />
    </div>
  );
}

export default RewardTable;
