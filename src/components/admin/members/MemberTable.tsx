'use client';

import React from 'react';
import { Badge, DataTable, type ColumnDef } from '@/components/ui';
import { EyeViewIcon, EditPencilIcon, TrashBinIcon } from '@/components/ui/icons';
import { getMediaUrl } from '@/lib/utils/media-url';
import { formatDate, formatVND } from '@/lib/utils';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import {
  MEMBER_STATUS_LABELS,
  getMemberStatusBadgeVariant,
  type MemberSummary,
} from '@/types/member';

interface MemberTableProps {
  items: MemberSummary[];
  isLoading: boolean;
  pageIndex: number;
  pageSize: number;
  onView: (member: MemberSummary) => void;
  onEdit: (member: MemberSummary) => void;
  onDelete?: (member: MemberSummary) => void;
  onClearFilter?: () => void;
}

export function MemberTable({
  items,
  isLoading,
  pageIndex,
  pageSize,
  onView,
  onEdit,
  onDelete,
  onClearFilter,
}: MemberTableProps) {
  const columns: ColumnDef<MemberSummary>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[4%]',
      render: (_item, idx) => (pageIndex - 1) * pageSize + idx + 1,
    },
    {
      key: 'memberCode',
      header: 'Mã HV',
      width: 'w-[9%]',
      render: (member) => (
        <span className="text-[#064343] font-normal truncate block w-full" title={member.memberCode}>
          {member.memberCode}
        </span>
      ),
    },
    {
      key: 'fullName',
      header: 'Họ & Tên',
      width: 'w-[17%]',
      pr: 'pr-3',
      render: (member) => {
        const avatarSrc = member.avatarUrl ? getMediaUrl(member.avatarUrl) : null;
        const initial = member.fullName?.trim()?.charAt(0)?.toUpperCase() || 'H';

        return (
          <div className="flex items-center gap-[8px] min-[1680px]:gap-[10px] min-w-0">
            <div className="relative w-[26px] h-[26px] min-[1680px]:w-[28px] min-[1680px]:h-[28px] rounded-full overflow-hidden bg-slate-200 shrink-0 flex items-center justify-center">
              <span className="font-semibold text-xs text-[#064343]">{initial}</span>
              {avatarSrc && (
                <img
                  src={avatarSrc}
                  alt={member.fullName}
                  className="absolute inset-0 w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              )}
            </div>
            <button
              type="button"
              onClick={() => onView(member)}
              className="text-left font-normal text-[#202939] hover:underline cursor-pointer truncate block w-full"
              title={member.fullName}
            >
              {member.fullName}
            </button>
          </div>
        );
      },
    },
    {
      key: 'phoneNumber',
      header: 'Số điện thoại',
      width: 'w-[10%]',
      render: (member) => (
        <span className="truncate block w-full" title={member.phoneNumber || ''}>
          {member.phoneNumber || '—'}
        </span>
      ),
    },
    {
      key: 'activePackageName',
      header: 'Gói tập đang dùng',
      width: 'w-[15%]',
      truncate: true,
      render: (member) =>
        member.activePackageName ? (
          <span title={member.activePackageName} className="truncate block w-full">{member.activePackageName}</span>
        ) : (
          <span className="truncate block w-full">Chưa có gói</span>
        ),
    },
    {
      key: 'activePackageExpiry',
      header: 'Hạn dùng',
      width: 'w-[9%]',
      render: (member) => (
        <span className="truncate block w-full">
          {member.activePackageExpiry ? formatDate(member.activePackageExpiry) : '—'}
        </span>
      ),
    },
    {
      key: 'remainingDebt',
      header: 'Còn nợ',
      width: 'w-[9%]',
      render: (member) => {
        const debt = member.remainingDebt ?? 0;
        return (
          <span className={debt > 0 ? 'text-[#EE464C] truncate block w-full' : 'text-[#202939] truncate block w-full'}>
            {formatVND(debt)}
          </span>
        );
      },
    },
    {
      key: 'daysSinceLastCheckin',
      header: 'Chưa đi tập',
      width: 'w-[8%]',
      render: (member) => (
        <span className="truncate block w-full">
          {typeof member.daysSinceLastCheckin === 'number'
            ? `${member.daysSinceLastCheckin} ngày`
            : 'Chưa đi'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: 'w-[10%]',
      render: (member) => (
        <Badge variant={getMemberStatusBadgeVariant(member.status)} className="whitespace-nowrap">
          {MEMBER_STATUS_LABELS[member.status] || member.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Hành động',
      width: 'w-[9%]',
      headerClassName: 'pl-[12px]',
      render: (member) => (
        <div className="flex items-center gap-[10px]">
          <button
            type="button"
            onClick={() => onView(member)}
            title="Xem chi tiết"
            className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#FFB800]/15 transition-colors cursor-pointer"
            aria-label="Xem chi tiết"
          >
            <EyeViewIcon className="w-[18px] h-[18px]" color="#FFB800" />
          </button>

          <button
            type="button"
            onClick={() => onEdit(member)}
            title="Chỉnh sửa thông tin"
            className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#064343]/10 transition-colors cursor-pointer"
            aria-label="Chỉnh sửa"
          >
            <EditPencilIcon className="w-[18px] h-[18px]" color="#064343" />
          </button>

          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(member)}
              title="Xóa hội viên"
              className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#EE464C]/10 transition-colors cursor-pointer"
              aria-label="Xóa hội viên"
            >
              <TrashBinIcon className="w-[18px] h-[18px]" color="#EE464C" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="w-full overflow-x-auto">
      <DataTable
        columns={columns}
        data={items}
        isLoading={isLoading}
        keyExtractor={(member) => member.id}
        onClearFilter={onClearFilter}
        tableClassName="w-full min-w-[780px] lg:min-w-full"
        emptyState={
          <TicketEmptyState
            illustration="users"
            title="Chưa có hội viên nào"
            subtitle="Danh sách hội viên sẽ hiển thị tại đây sau khi được tạo."
          />
        }
      />
    </div>
  );
}

export default MemberTable;
