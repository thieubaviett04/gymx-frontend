'use client';

import React from 'react';
import { Badge } from '@/components/ui';
import { EyeViewIcon, EditPencilIcon, TrashBinIcon } from '@/components/ui/icons';
import { getMediaUrl } from '@/lib/utils/media-url';
import { formatDateTime } from '@/lib/utils';
import { EmptySearchState } from '@/components/shared';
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
  onDelete: (member: MemberSummary) => void;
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
  if (isLoading) {
    return (
      <div className="w-full bg-white rounded-xl border border-[#E2E8F0] shadow-xs overflow-hidden">
        <div className="p-8 space-y-4">
          <div className="h-6 bg-slate-100 rounded-md w-1/4 animate-pulse" />
          <div className="space-y-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-12 bg-slate-50 rounded-lg animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!items || items.length === 0) {
    return <EmptySearchState onClearFilter={onClearFilter} />;
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full text-left border-separate border-spacing-y-[4px] table-fixed">
        <thead>
          <tr className="bg-white">
            <th className="py-2 px-2.5 text-[13px] font-medium leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[16px] after:bg-[#CDD5DF] w-[5%]">
              STT
            </th>
            <th className="py-2 px-2.5 text-[13px] font-medium leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[16px] after:bg-[#CDD5DF] w-[10%]">
              Mã HV
            </th>
            <th className="py-2 px-2.5 text-[13px] font-medium leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[16px] after:bg-[#CDD5DF] w-[22%]">
              Họ & Tên
            </th>
            <th className="py-2 px-2.5 text-[13px] font-medium leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[16px] after:bg-[#CDD5DF] w-[13%]">
              Số điện thoại
            </th>
            <th className="py-2 px-2.5 text-[13px] font-medium leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[16px] after:bg-[#CDD5DF] w-[18%]">
              Gói tập đang dùng
            </th>
            <th className="py-2 px-2.5 text-[13px] font-medium leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[16px] after:bg-[#CDD5DF] w-[13%]">
              Hạn dùng
            </th>
            <th className="py-2 px-2.5 text-[13px] font-medium leading-[17px] text-[#0A0A0A] relative select-none whitespace-nowrap after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[16px] after:bg-[#CDD5DF] w-[9%]">
              Trạng thái
            </th>
            <th className="py-2 pl-[15px] pr-2.5 text-[13px] font-medium leading-[17px] text-[#0A0A0A] text-left select-none whitespace-nowrap w-[10%]">
              Hành động
            </th>
          </tr>
        </thead>

        <tbody>
          {items.map((member, idx) => {
            const globalIdx = (pageIndex - 1) * pageSize + idx + 1;
            const avatarSrc = member.avatarUrl ? getMediaUrl(member.avatarUrl) : null;
            const initials = member.fullName
              .split(' ')
              .slice(-2)
              .map((w) => w[0])
              .join('')
              .toUpperCase();

            return (
              <tr
                key={member.id}
                className="bg-white hover:bg-[#F8FAFC] transition-colors group"
              >
                <td className="py-3 px-2.5 text-[13px] text-[#64748B] rounded-l-[8px]">
                  {globalIdx}
                </td>
                <td className="py-3 px-2.5 text-[13px] font-semibold text-[#064343]">
                  {member.memberCode}
                </td>
                <td className="py-3 px-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {avatarSrc ? (
                      <img
                        src={avatarSrc}
                        alt={member.fullName}
                        className="w-8 h-8 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-[#064343]/10 flex items-center justify-center shrink-0">
                        <span className="text-[11px] font-semibold text-[#064343]">{initials}</span>
                      </div>
                    )}
                    <span className="text-[13px] font-medium text-[#202939] truncate">
                      {member.fullName}
                    </span>
                  </div>
                </td>
                <td className="py-3 px-2.5 text-[13px] text-[#202939]">
                  {member.phoneNumber || '—'}
                </td>
                <td className="py-3 px-2.5 text-[13px] text-[#202939] truncate">
                  {member.activePackageName || <span className="text-[#9EA5C0]">Chưa có gói</span>}
                </td>
                <td className="py-3 px-2.5 text-[13px] text-[#202939]">
                  {member.activePackageExpiry
                    ? formatDateTime(member.activePackageExpiry)
                    : '—'}
                </td>
                <td className="py-3 px-2.5">
                  <Badge
                    variant={getMemberStatusBadgeVariant(member.status)}
                    className="text-[12px] font-normal leading-[18px] px-2.5 py-[3px] rounded-[6px]"
                  >
                    {MEMBER_STATUS_LABELS[member.status] || member.status}
                  </Badge>
                </td>
                <td className="py-3 pl-[15px] pr-2.5 rounded-r-[8px]">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      title="Xem chi tiết"
                      onClick={() => onView(member)}
                      className="w-8 h-8 rounded-[6px] bg-[#F0F4F3] hover:bg-[#064343]/10 text-[#064343] inline-flex items-center justify-center transition-colors"
                    >
                      <EyeViewIcon className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      title="Chỉnh sửa"
                      onClick={() => onEdit(member)}
                      className="w-8 h-8 rounded-[6px] bg-[#F0F4F3] hover:bg-[#064343]/10 text-[#064343] inline-flex items-center justify-center transition-colors"
                    >
                      <EditPencilIcon className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      title="Xóa"
                      onClick={() => onDelete(member)}
                      className="w-8 h-8 rounded-[6px] bg-[#FFF0F0] hover:bg-red-100 text-[#EE0033] inline-flex items-center justify-center transition-colors"
                    >
                      <TrashBinIcon className="w-4 h-4" />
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

export default MemberTable;
