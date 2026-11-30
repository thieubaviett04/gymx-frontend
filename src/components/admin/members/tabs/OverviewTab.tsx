'use client';

import React from 'react';
import {
  DatePicker,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { formatDateTime, formatDate } from '@/lib/utils';
import {
  MEMBER_GENDER_OPTIONS,
  formatMemberGender,
  type MemberDetail,
  type UpdateMemberProfileRequest,
} from '@/types/member';

export type MemberOverviewErrors = Partial<Record<keyof UpdateMemberProfileRequest, string>>;

interface OverviewTabProps {
  member: MemberDetail;
  isEditing?: boolean;
  formData?: UpdateMemberProfileRequest;
  errors?: MemberOverviewErrors;
  onChangeField?: <K extends keyof UpdateMemberProfileRequest>(
    field: K,
    value: UpdateMemberProfileRequest[K]
  ) => void;
}

function ReadOnlyField({
  label,
  value,
  muted,
  readOnlyCursor,
}: {
  label: string;
  value?: React.ReactNode;
  muted?: boolean;
  readOnlyCursor?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5 min-w-0">
      <label className="text-[13px] font-medium text-[#202939]">{label}</label>
      <div
        className={`h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[14px] ${
          muted ? 'text-[#9EA5C0] font-normal' : 'text-[#202939] font-medium'
        } ${readOnlyCursor ? 'cursor-not-allowed' : ''}`}
      >
        <span className="truncate w-full" title={typeof value === 'string' ? value : undefined}>
          {value || '—'}
        </span>
      </div>
    </div>
  );
}

export function OverviewTab({
  member,
  isEditing = false,
  formData,
  errors = {},
  onChangeField,
}: OverviewTabProps) {
  return (
    <div className="flex flex-col space-y-8">
      <div className="bg-white">
        <div className="border-b border-[#F1F5F9] pb-2.5 mb-5">
          <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            THÔNG TIN CƠ BẢN
          </h4>
        </div>
        <div className="px-2 sm:px-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 2xl:gap-x-8 gap-y-5">
          <div className="flex flex-col gap-1.5 min-w-0">
            <label className="text-[13px] font-medium text-[#202939] flex items-center gap-1">
              Họ và tên hội viên {isEditing && <span className="text-[#EE0033]">*</span>}
            </label>
            {isEditing && formData && onChangeField ? (
              <div
                className={`h-[42px] px-3.5 py-2 border rounded-[8px] flex items-center transition-colors ${
                  errors.fullName
                    ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                    : 'border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                }`}
              >
                <input
                  type="text"
                  value={formData.fullName ?? ''}
                  onChange={(e) => onChangeField('fullName', e.target.value)}
                  placeholder="Nhập họ và tên"
                  className="w-full bg-transparent text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
              </div>
            ) : (
              <div className="h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[14px] font-medium text-[#202939]">
                <span className="truncate w-full">{member.fullName || '—'}</span>
              </div>
            )}
            {errors.fullName && (
              <p className="text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
                {errors.fullName}
              </p>
            )}
          </div>

          <ReadOnlyField
            label="Mã hội viên (Hệ thống)"
            value={member.memberCode}
            readOnlyCursor
          />

          <div className="flex flex-col gap-1.5 min-w-0">
            <label className="text-[13px] font-medium text-[#202939]">Giới tính</label>
            {isEditing && formData && onChangeField ? (
              <Select
                value={formData.gender || ''}
                onValueChange={(val) => onChangeField('gender', val)}
              >
                <SelectTrigger className="h-[42px] w-full rounded-[8px] border-slate-200 bg-slate-50 px-3.5 py-2 text-[14px] text-[#2F3D50] shadow-none focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]">
                  <SelectValue placeholder="Chọn giới tính" />
                </SelectTrigger>
                <SelectContent>
                  {MEMBER_GENDER_OPTIONS.map((g) => (
                    <SelectItem key={g.value} value={g.value}>
                      {g.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <div
                className={`h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[14px] ${
                  member.gender ? 'text-[#202939] font-medium' : 'text-[#9EA5C0] font-normal'
                }`}
              >
                {member.gender ? formatMemberGender(member.gender) : '—'}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.5 min-w-0">
            <label className="text-[13px] font-medium text-[#202939]">Ngày sinh</label>
            {isEditing && formData && onChangeField ? (
              <DatePicker
                className="h-[42px] w-full bg-slate-50 border-slate-200"
                value={formData.dateOfBirth ?? ''}
                onChange={(val) => onChangeField('dateOfBirth', val)}
                placeholder="Chọn ngày sinh"
              />
            ) : (
              <div
                className={`h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[14px] ${
                  member.dateOfBirth ? 'text-[#202939] font-medium' : 'text-[#9EA5C0] font-normal'
                }`}
              >
                {member.dateOfBirth ? formatDate(member.dateOfBirth) : '—'}
              </div>
            )}
          </div>

          <ReadOnlyField
            label="Tổng lần check-in"
            value={String(member.totalCheckins ?? 0)}
            readOnlyCursor={isEditing}
          />

          <ReadOnlyField
            label="Check-in gần nhất"
            value={member.lastCheckinAt ? formatDateTime(member.lastCheckinAt) : null}
            muted={!member.lastCheckinAt}
            readOnlyCursor={isEditing}
          />
        </div>
      </div>

      <div className="bg-white">
        <div className="border-b border-[#F1F5F9] pb-2.5 mb-5">
          <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            THÔNG TIN LIÊN LẠC
          </h4>
        </div>
        <div className="px-2 sm:px-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 2xl:gap-x-8 gap-y-5">
          <div className="flex flex-col gap-1.5 min-w-0">
            <label className="text-[13px] font-medium text-[#202939]">Số điện thoại</label>
            {isEditing && formData && onChangeField ? (
              <div
                className={`h-[42px] px-3.5 py-2 border rounded-[8px] flex items-center transition-colors ${
                  errors.phoneNumber
                    ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                    : 'border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                }`}
              >
                <input
                  type="tel"
                  value={formData.phoneNumber ?? ''}
                  onChange={(e) => onChangeField('phoneNumber', e.target.value)}
                  placeholder="Nhập số điện thoại"
                  className="w-full bg-transparent text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
              </div>
            ) : (
              <div
                className={`h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[14px] ${
                  member.phoneNumber ? 'text-[#202939] font-medium' : 'text-[#9EA5C0] font-normal'
                }`}
              >
                {member.phoneNumber || '—'}
              </div>
            )}
            {errors.phoneNumber && (
              <p className="text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
                {errors.phoneNumber}
              </p>
            )}
          </div>

          <ReadOnlyField
            label="Email"
            value={member.email}
            muted={!member.email}
            readOnlyCursor={isEditing}
          />

          <div className="flex flex-col gap-1.5 min-w-0">
            <label className="text-[13px] font-medium text-[#202939]">Địa chỉ</label>
            {isEditing && formData && onChangeField ? (
              <div className="h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center transition-colors focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                <input
                  type="text"
                  value={formData.address ?? ''}
                  onChange={(e) => onChangeField('address', e.target.value)}
                  placeholder="Nhập địa chỉ"
                  className="w-full bg-transparent text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
              </div>
            ) : (
              <div
                className={`h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[14px] ${
                  member.address ? 'text-[#202939] font-medium' : 'text-[#9EA5C0] font-normal'
                }`}
              >
                <span className="truncate w-full" title={member.address || undefined}>
                  {member.address || '—'}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white">
        <div className="border-b border-[#F1F5F9] pb-2.5 mb-5">
          <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            THÔNG TIN KHẨN CẤP &amp; SỨC KHỎE
          </h4>
        </div>
        <div className="px-2 sm:px-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 2xl:gap-x-8 gap-y-5">
          <div className="flex flex-col gap-1.5 min-w-0">
            <label className="text-[13px] font-medium text-[#202939]">
              Người liên hệ khẩn cấp
            </label>
            {isEditing && formData && onChangeField ? (
              <div className="h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center transition-colors focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                <input
                  type="text"
                  value={formData.emergencyContactName ?? ''}
                  onChange={(e) => onChangeField('emergencyContactName', e.target.value)}
                  placeholder="Nhập họ tên người liên hệ"
                  className="w-full bg-transparent text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
              </div>
            ) : (
              <div
                className={`h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[14px] ${
                  member.emergencyContactName
                    ? 'text-[#202939] font-medium'
                    : 'text-[#9EA5C0] font-normal'
                }`}
              >
                <span className="truncate w-full">
                  {member.emergencyContactName || '—'}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.5 min-w-0">
            <label className="text-[13px] font-medium text-[#202939]">
              SĐT liên hệ khẩn cấp
            </label>
            {isEditing && formData && onChangeField ? (
              <div
                className={`h-[42px] px-3.5 py-2 border rounded-[8px] flex items-center transition-colors ${
                  errors.emergencyContactPhone
                    ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                    : 'border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                }`}
              >
                <input
                  type="tel"
                  value={formData.emergencyContactPhone ?? ''}
                  onChange={(e) => onChangeField('emergencyContactPhone', e.target.value)}
                  placeholder="Nhập số điện thoại liên hệ"
                  className="w-full bg-transparent text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
              </div>
            ) : (
              <div
                className={`h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[14px] ${
                  member.emergencyContactPhone
                    ? 'text-[#202939] font-medium'
                    : 'text-[#9EA5C0] font-normal'
                }`}
              >
                {member.emergencyContactPhone || '—'}
              </div>
            )}
            {errors.emergencyContactPhone && (
              <p className="text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
                {errors.emergencyContactPhone}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5 min-w-0">
            <label className="text-[13px] font-medium text-[#202939]">
              Ghi chú sức khỏe
            </label>
            {isEditing && formData && onChangeField ? (
              <div className="h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center transition-colors focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                <input
                  type="text"
                  value={formData.healthNote ?? ''}
                  onChange={(e) => onChangeField('healthNote', e.target.value)}
                  placeholder="Tiền sử chấn thương, bệnh lý..."
                  className="w-full bg-transparent text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
              </div>
            ) : (
              <div
                className={`h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[14px] ${
                  member.healthNote ? 'text-[#202939] font-medium' : 'text-[#9EA5C0] font-normal'
                }`}
              >
                <span className="truncate w-full" title={member.healthNote || undefined}>
                  {member.healthNote || '—'}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default OverviewTab;
