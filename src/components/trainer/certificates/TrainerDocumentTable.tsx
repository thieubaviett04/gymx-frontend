'use client';

import React from 'react';
import { Badge, DataTable, EyeViewIcon, StatusDot, TrashBinIcon, type ColumnDef } from '@/components/ui';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import {
  TRAINER_DOCUMENT_STATUS_META,
  type TrainerDocumentItem,
} from '@/types/trainer';

interface TrainerDocumentTableProps {
  mode: 'trainer' | 'admin';
  hideTrainerColumn?: boolean;
  inDetailTab?: boolean;
  items: TrainerDocumentItem[];
  isLoading?: boolean;
  pageIndex?: number;
  pageSize?: number;
  hasFilter?: boolean;
  onClearFilter?: () => void;
  onView: (item: TrainerDocumentItem) => void;
  onDelete: (item: TrainerDocumentItem) => void;
}

function formatDateOnly(dateStr?: string | null): string {
  if (!dateStr) return 'Vô thời hạn';
  const clean = dateStr.includes('T') ? dateStr.split('T')[0] : dateStr;
  const parts = clean.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function TrainerDocumentTable({
  mode,
  hideTrainerColumn = false,
  inDetailTab = false,
  items,
  isLoading = false,
  pageIndex = 1,
  pageSize = 10,
  hasFilter = false,
  onClearFilter,
  onView,
  onDelete,
}: TrainerDocumentTableProps) {
  const showTrainerColumn = mode === 'admin' && !hideTrainerColumn;

  const columns: ColumnDef<TrainerDocumentItem>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[4%]',
      render: (_item, idx) => (pageIndex - 1) * pageSize + idx + 1,
    },
    ...(showTrainerColumn
      ? [
          {
            key: 'trainerName',
            header: 'Huấn luyện viên',
            width: 'w-[13%]',
            pr: 'pr-3',
            render: (item: TrainerDocumentItem) => (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onView(item);
                }}
                className="text-left font-normal text-[#202939] hover:underline cursor-pointer truncate block w-full"
                title={item.trainerName}
              >
                {item.trainerName}
              </button>
            ),
          } satisfies ColumnDef<TrainerDocumentItem>,
        ]
      : []),
    {
      key: 'documentName',
      header: 'Tên chứng chỉ',
      width: showTrainerColumn ? 'w-[16%]' : 'w-[19%]',
      truncate: true,
      pr: 'pr-3',
      render: (item) => (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onView(item);
          }}
          className="font-normal text-[#064343] hover:underline cursor-pointer truncate block w-full text-left"
          title={item.documentName}
        >
          {item.documentName}
        </button>
      ),
    },
    {
      key: 'documentTypeLabel',
      header: 'Loại chứng chỉ',
      width: showTrainerColumn ? 'w-[13%]' : 'w-[15%]',
      truncate: true,
      pr: 'pr-3',
      render: (item) => (
        <span className="font-normal text-[#202939] truncate block" title={item.documentTypeLabel}>
          {item.documentTypeLabel}
        </span>
      ),
    },
    {
      key: 'documentNumber',
      header: 'Số chứng chỉ',
      width: showTrainerColumn ? 'w-[10%]' : 'w-[12%]',
      truncate: true,
      pr: 'pr-3',
      render: (item) => (
        <span
          className="font-normal text-[#475569] tabular-nums truncate block"
          title={item.documentNumber || undefined}
        >
          {item.documentNumber || '—'}
        </span>
      ),
    },
    {
      key: 'issuingOrganization',
      header: 'Tổ chức cấp',
      width: showTrainerColumn ? 'w-[12%]' : 'w-[14%]',
      truncate: true,
      pr: 'pr-3',
      render: (item) => (
        <span
          className="font-normal text-[#202939] truncate block"
          title={item.issuingOrganization || undefined}
        >
          {item.issuingOrganization || '—'}
        </span>
      ),
    },
    {
      key: 'issuedDate',
      header: 'Ngày cấp',
      width: showTrainerColumn ? 'w-[9%]' : 'w-[10%]',
      className: 'whitespace-nowrap tabular-nums text-[#202939]',
      render: (item) => (
        <span className="font-normal text-[#202939]">
          {item.issuedDate ? formatDateOnly(item.issuedDate) : '—'}
        </span>
      ),
    },
    {
      key: 'expiryDate',
      header: 'Ngày hết hạn',
      width: showTrainerColumn ? 'w-[9%]' : 'w-[10%]',
      className: 'whitespace-nowrap tabular-nums text-[#202939]',
      render: (item) => (
        <span className="font-normal text-[#202939]">{formatDateOnly(item.expiryDate)}</span>
      ),
    },
    {
      key: 'verificationStatus',
      header: inDetailTab ? 'Tình trạng' : 'Trạng thái',
      width: showTrainerColumn ? 'w-[8%]' : 'w-[9%]',
      className: 'whitespace-nowrap',
      render: (item) => {
        const meta = TRAINER_DOCUMENT_STATUS_META[(item.verificationStatus || '').toUpperCase()] ?? {
          label: item.verificationStatus,
          badgeVariant: 'warning' as const,
        };
        if (inDetailTab) {
          return <StatusDot variant={meta.badgeVariant}>{meta.label}</StatusDot>;
        }
        return <Badge variant={meta.badgeVariant}>{meta.label}</Badge>;
      },
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: showTrainerColumn ? 'w-[6%]' : 'w-[7%]',
      headerClassName: 'whitespace-nowrap',
      render: (item) => {
        const normalizedStatus = (item.verificationStatus || '').toUpperCase();
        const canDelete =
          mode === 'admin' || normalizedStatus === 'PENDING' || normalizedStatus === 'REJECTED';

        return (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onView(item);
              }}
              title="Xem chi tiết chứng chỉ"
              className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#FFB800]/15 transition-colors cursor-pointer"
            >
              <EyeViewIcon className="w-[18px] h-[18px]" color="#FFB800" />
            </button>

            {canDelete && (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onDelete(item);
                }}
                title="Xóa chứng chỉ"
                className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-rose-50 transition-colors cursor-pointer"
              >
                <TrashBinIcon className="w-[16px] h-[16px]" color="#EE464C" />
              </button>
            )}
          </div>
        );
      },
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
      tableClassName="w-full min-w-[900px] lg:min-w-full"
      emptyState={
        <TicketEmptyState
          illustration={hasFilter ? 'search' : 'clipboard'}
          title={hasFilter ? 'Không tìm thấy chứng chỉ phù hợp' : 'Chưa có chứng chỉ nào'}
          subtitle={
            hasFilter
              ? 'Thử thay đổi từ khóa tìm kiếm, loại chứng chỉ hoặc trạng thái duyệt.'
              : mode === 'admin'
              ? 'Khi huấn luyện viên gửi chứng chỉ hoặc Quản trị viên thêm mới, hồ sơ sẽ hiển thị tại đây.'
              : 'Bạn có thể tải lên chứng chỉ hành nghề ở biểu mẫu phía trên để gửi phê duyệt.'
          }
        />
      }
    />
  );
}
