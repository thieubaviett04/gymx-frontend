'use client';

import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link, usePathname } from '@/i18n/routing';
import { InfoItem, LinkChainIcon } from '@/components/ui';
import { formatVND } from '@/lib/utils/formatters';
import {
  formatMemberViolationPolicyLabel,
  type MemberViolationDetail,
  type MemberViolationSummaryItem,
} from '@/types/memberViolation';

export type MemberViolationDetailTab = 'info' | 'approval';

interface MemberViolationInfoSectionsProps {
  item: MemberViolationSummaryItem | MemberViolationDetail;
  isPending: boolean;
  activeTab: MemberViolationDetailTab;
  onNavigateMember?: () => void;
}

function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour12: false,
    timeZone: 'Asia/Ho_Chi_Minh',
  });
}

function getFileName(url?: string | null): string {
  if (!url) return '';
  try {
    const parts = url.split('/');
    return decodeURIComponent((parts[parts.length - 1] || '').split('?')[0]);
  } catch {
    return url;
  }
}

export function MemberViolationInfoSections({
  item,
  isPending,
  activeTab,
  onNavigateMember,
}: MemberViolationInfoSectionsProps) {
  const pathname = usePathname() || '';
  const memberProfileHref = pathname.includes('/receptionist')
    ? `/receptionist/members/${item.memberId}`
    : `/admin/members/${item.memberId}`;
  const evidenceFileName = getFileName(item.evidenceUrl);
  const approvedCount = item.approvedViolationsCount ?? 0;

  if (activeTab === 'approval') {
    if (isPending) {
      return (
        <div className="w-full flex flex-col items-center justify-center py-8 sm:py-10 min-[1680px]:py-12">
          <img
            src="/images/empty-rating.svg"
            alt="Chưa có kết quả phê duyệt"
            className="w-[104px] h-[121px] object-contain mb-4"
          />
          <p className="text-[14px] min-[1680px]:text-[15px] text-[#202939] font-medium text-center">
            Chưa có kết quả phê duyệt
          </p>
          <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] text-center mt-1">
            Biên bản đang chờ Admin xem xét và phê duyệt.
          </p>
        </div>
      );
    }

    return (
      <div className="bg-white rounded-xl">
        <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            KẾT QUẢ PHÊ DUYỆT
          </h4>
        </div>
        <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-6">
          <InfoItem
            label="Chính sách áp dụng"
            value={formatMemberViolationPolicyLabel(item.appliedPolicy, item.suspensionDays)}
            isHighlight
          />
          <InfoItem label="Người duyệt" value={item.reviewedByName || 'Admin'} />
          <InfoItem label="Thời điểm duyệt" value={formatDateTime(item.reviewedAt)} />
        </div>
        {item.reviewNote && (
          <div className="px-2 sm:px-4 min-[1680px]:px-5 mt-4 min-[1680px]:mt-5">
            <InfoItem label="Ý kiến phê duyệt" value={item.reviewNote} />
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="bg-white rounded-xl">
        <div className="border-b border-[#F1F5F9] pb-2 mb-3 min-[1680px]:mb-4">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            THÔNG TIN HỘI VIÊN
          </h4>
        </div>
        <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-3.5 min-[1680px]:gap-y-5">
          <InfoItem label="Hội viên" value={item.memberName} />
          <InfoItem
            label="Mã hội viên"
            value={
              item.memberId ? (
                <Link
                  href={memberProfileHref}
                  onClick={onNavigateMember}
                  className="inline-flex items-center gap-1 text-[13px] min-[1680px]:text-[14px] font-semibold text-[#064343] hover:underline underline-offset-2"
                  title="Xem hồ sơ hội viên"
                >
                  <span>{item.memberCode}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                </Link>
              ) : (
                item.memberCode
              )
            }
            isHighlight
          />
          <InfoItem
            label="Số lần vi phạm"
            value={`${approvedCount} lần`}
            valueClassName={approvedCount >= 2 ? 'text-[#DC2626] font-semibold' : undefined}
          />
        </div>
      </div>

      <div className="bg-white rounded-xl">
        <div className="border-b border-[#F1F5F9] pb-2 mb-3 min-[1680px]:mb-4">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            NỘI DUNG VI PHẠM
          </h4>
        </div>
        <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-3.5 min-[1680px]:gap-y-5">
          <InfoItem label="Mã biên bản" value={item.violationCode} />
          <InfoItem
            label="Mức phạt tham chiếu"
            value={item.fineAmount > 0 ? formatVND(item.fineAmount) : 'Nhắc nhở'}
            isHighlight
            valueClassName={item.fineAmount > 0 ? 'text-[#EE0033]' : 'text-[#064343]'}
          />
          <InfoItem label="Quy định vi phạm" value={item.ruleName} />
          <InfoItem label="Thời gian xảy ra" value={formatDateTime(item.occurredAt)} />
          <InfoItem label="Người ghi nhận" value={item.recordedByName || '—'} />
          <InfoItem
            label="Bằng chứng"
            value={
              item.evidenceUrl ? (
                <a
                  href={item.evidenceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-[13px] min-[1680px]:text-[14px] text-[#064343] hover:underline font-medium break-all"
                >
                  <LinkChainIcon className="w-3.5 h-3.5 shrink-0 text-[#064343]" />
                  <span className="truncate max-w-[140px]">
                    {evidenceFileName || item.evidenceUrl}
                  </span>
                </a>
              ) : (
                '—'
              )
            }
          />
        </div>
      </div>

      <div className="bg-white rounded-xl">
        <div className="border-b border-[#F1F5F9] pb-2 mb-2.5 min-[1680px]:mb-3.5">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            GHI CHÚ GHI NHẬN
          </h4>
        </div>
        {item.note && item.note.trim() ? (
          <div className="px-2 sm:px-4 min-[1680px]:px-5">
            <p className="text-[13px] min-[1680px]:text-[14px] text-[#011010] leading-relaxed whitespace-pre-wrap break-words">
              {item.note}
            </p>
          </div>
        ) : (
          <div className="w-full flex flex-col items-center justify-center py-2 sm:py-3 min-[1680px]:py-6">
            <img
              src="/images/empty-rating.svg"
              alt="Chưa có ghi chú"
              className="w-[90px] h-[105px] object-contain mb-2.5 min-[1680px]:mb-3"
            />
            <p className="text-[13.5px] min-[1680px]:text-[15px] text-[#64748B] font-normal leading-6 text-center">
              Chưa có ghi chú
            </p>
          </div>
        )}
      </div>
    </>
  );
}
