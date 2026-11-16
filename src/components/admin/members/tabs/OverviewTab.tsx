'use client';

import React from 'react';
import { formatDateTime, formatDate, formatSalaryNumber } from '@/lib/utils';
import { formatMemberGender, type MemberDetail } from '@/types/member';
import { Badge } from '@/components/ui';

interface OverviewTabProps {
  member: MemberDetail;
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 min-w-0">
      <span className="text-[12px] font-medium text-[#64748B] uppercase tracking-[0.04em]">{label}</span>
      <span className="text-[14px] text-[#202939] font-medium">{value || <span className="text-[#9EA5C0]">—</span>}</span>
    </div>
  );
}

export function OverviewTab({ member }: OverviewTabProps) {
  return (
    <div className="flex flex-col space-y-8">
      <div className="bg-white">
        <div className="border-b border-[#F1F5F9] pb-2.5 mb-5">
          <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            THÔNG TIN CƠ BẢN
          </h4>
        </div>
        <div className="px-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-5">
          <InfoRow label="Họ và tên" value={member.fullName} />
          <InfoRow label="Email" value={member.email} />
          <InfoRow label="Số điện thoại" value={member.phoneNumber} />
          <InfoRow label="Giới tính" value={formatMemberGender(member.gender)} />
          <InfoRow label="Ngày sinh" value={member.dateOfBirth ? formatDate(member.dateOfBirth) : null} />
          <InfoRow label="Địa chỉ" value={member.address} />
        </div>
      </div>

      <div className="bg-white">
        <div className="border-b border-[#F1F5F9] pb-2.5 mb-5">
          <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            THÔNG TIN KHẨN CẤP & SỨC KHỎE
          </h4>
        </div>
        <div className="px-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-5">
          <InfoRow label="Người liên hệ khẩn cấp" value={member.emergencyContactName} />
          <InfoRow label="SĐT liên hệ khẩn cấp" value={member.emergencyContactPhone} />
          <div className="col-span-full flex flex-col gap-1 min-w-0">
            <span className="text-[12px] font-medium text-[#64748B] uppercase tracking-[0.04em]">Ghi chú sức khỏe</span>
            <p className="text-[14px] text-[#202939] font-medium whitespace-pre-wrap">
              {member.healthNote || <span className="text-[#9EA5C0]">—</span>}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white">
        <div className="border-b border-[#F1F5F9] pb-2.5 mb-5">
          <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            THỐNG KÊ HOẠT ĐỘNG
          </h4>
        </div>
        <div className="px-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-5">
          <InfoRow label="Ngày tham gia" value={member.joinedAt ? formatDate(member.joinedAt) : null} />
          <InfoRow label="Tổng lần check-in" value={member.totalCheckins.toString()} />
          <InfoRow label="Check-in gần nhất" value={member.lastCheckinAt ? formatDateTime(member.lastCheckinAt) : null} />
          {member.activePackage && (
            <>
              <InfoRow label="Gói tập hiện tại" value={member.activePackage.packageName} />
              <InfoRow label="Hạn dùng" value={formatDate(member.activePackage.endDate)} />
              {member.activePackage.totalSessions !== null && member.activePackage.totalSessions !== undefined && (
                <InfoRow
                  label="Buổi tập còn lại"
                  value={`${member.activePackage.remainingSessions ?? 0} / ${member.activePackage.totalSessions} buổi`}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default OverviewTab;
