'use client';

import React from 'react';
import { Badge, DataTable, EyeViewIcon, TrashBinIcon } from '@/components/ui';
import type { ColumnDef } from '@/components/ui';
import { EmptySearchState } from '@/components/shared';
import { formatDate, formatVND } from '@/lib/utils/formatters';
import { getMediaUrl } from '@/lib/utils/media-url';
import type { ExpenseSummaryDto } from '@/types/finance';
import { EXPENSE_CATEGORY_LABELS } from './ExpensesToolbar';

interface ExpensesTableProps {
  items: ExpenseSummaryDto[];
  isLoading: boolean;
  pageIndex: number;
  pageSize: number;
  onClearFilter?: () => void;
  onView: (expense: ExpenseSummaryDto) => void;
  onCancel: (expense: ExpenseSummaryDto) => void;
}

export function ExpensesTable({
  items,
  isLoading,
  pageIndex,
  pageSize,
  onClearFilter,
  onView,
  onCancel,
}: ExpensesTableProps) {
  const columns: ColumnDef<ExpenseSummaryDto>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[4%]',
      render: (_: unknown, idx: number) => (
        <span className="text-[12.5px] min-[1680px]:text-[14px] font-normal text-[#202939] truncate block w-full">
          {(pageIndex - 1) * pageSize + idx + 1}
        </span>
      ),
    },
    {
      key: 'expenseCode',
      header: 'Số phiếu chi',
      width: 'w-[12%]',
      render: (item: ExpenseSummaryDto) => (
        <button
          type="button"
          onClick={() => onView(item)}
          className="text-left font-normal text-[#064343] hover:underline cursor-pointer text-[12.5px] min-[1680px]:text-[14px] truncate block w-full"
          title={item.expenseCode}
        >
          {item.expenseCode}
        </button>
      ),
    },
    {
      key: 'expenseDate',
      header: 'Ngày chi',
      width: 'w-[9%]',
      render: (item: ExpenseSummaryDto) => (
        <span className="text-[12.5px] min-[1680px]:text-[14px] font-normal text-[#202939] truncate block w-full">
          {formatDate(item.expenseDate)}
        </span>
      ),
    },
    {
      key: 'recordedByName',
      header: 'Người lập',
      width: 'w-[14%]',
      truncate: true,
      pr: 'pr-3',
      render: (item: ExpenseSummaryDto) => (
        <div className="flex items-center gap-[8px] min-[1680px]:gap-[10px] min-w-0">
          <div className="relative w-[26px] h-[26px] min-[1680px]:w-[28px] min-[1680px]:h-[28px] rounded-full overflow-hidden bg-slate-200 shrink-0 flex items-center justify-center">
            <span className="font-normal text-xs text-[#064343]">
              {item.recordedByName?.charAt(0)?.toUpperCase() || 'H'}
            </span>
            {item.recordedByAvatarUrl && (
              <img
                src={getMediaUrl(item.recordedByAvatarUrl)}
                alt={item.recordedByName || 'Người lập'}
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}
          </div>
          <span className="text-[12.5px] min-[1680px]:text-[14px] font-normal text-[#202939] truncate min-w-0 flex-1" title={item.recordedByName || 'Hệ thống'}>
            {item.recordedByName || 'Hệ thống'}
          </span>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Danh mục chi',
      width: 'w-[13%]',
      render: (item: ExpenseSummaryDto) => (
        <span className="text-[12.5px] min-[1680px]:text-[14px] font-normal text-[#202939] truncate block w-full" title={EXPENSE_CATEGORY_LABELS[item.category] || item.category}>
          {EXPENSE_CATEGORY_LABELS[item.category] || item.category}
        </span>
      ),
    },
    {
      key: 'description',
      header: 'Nội dung chi',
      width: 'w-[18%]',
      truncate: true,
      pr: 'pr-3',
      render: (item: ExpenseSummaryDto) => (
        <span
          className="text-[12.5px] min-[1680px]:text-[14px] font-normal text-[#64748B] truncate block w-full"
          title={item.description}
        >
          {item.description}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Số tiền chi',
      width: 'w-[12%]',
      render: (item: ExpenseSummaryDto) => (
        <span className="font-normal text-[#EE464C] text-[12.5px] min-[1680px]:text-[14px] truncate block w-full" title={`-${formatVND(item.amount)}`}>
          -{formatVND(item.amount)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: 'w-[10%]',
      render: (item: ExpenseSummaryDto) => {
        if (item.status === 'CONFIRMED') {
          return <Badge variant="active">Đã chi</Badge>;
        }
        return <Badge variant="discontinued">Đã hủy</Badge>;
      },
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: 'w-[8%]',
      headerClassName: 'text-left pl-[10px]',
      render: (item: ExpenseSummaryDto) => (
        <div className="flex items-center gap-[10px]">
          <button
            type="button"
            onClick={() => onView(item)}
            className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#FFB800]/15 transition-colors cursor-pointer"
            title="Xem chi tiết phiếu chi"
            aria-label="Xem chi tiết"
          >
            <EyeViewIcon className="w-[18px] h-[18px]" color="#FFB800" />
          </button>

          {item.status === 'CONFIRMED' && (
            <button
              type="button"
              onClick={() => onCancel(item)}
              className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#EE464C]/10 transition-colors cursor-pointer"
              title="Hủy phiếu chi"
              aria-label="Hủy phiếu chi"
            >
              <TrashBinIcon className="w-[18px] h-[18px]" color="#EE464C" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="w-full">
      <DataTable
        columns={columns}
        data={items}
        isLoading={isLoading}
        skeletonRowCount={pageSize}
        rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
        keyExtractor={(item) => item.id}
        emptyState={
          <EmptySearchState
            illustration={onClearFilter ? 'search' : 'finance'}
            title={onClearFilter ? 'Không tìm thấy phiếu chi phù hợp' : 'Chưa có phiếu chi nào'}
            description={
              onClearFilter
                ? 'Thử thay đổi từ khóa, khoảng ngày hoặc danh mục chi.'
                : 'Toàn bộ phiếu chi vận hành phòng tập sẽ hiển thị tại đây.'
            }
            onClearFilter={onClearFilter}
          />
        }
      />
    </div>
  );
}

export default ExpensesTable;
