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
  CUSTOMER_SOURCE_LABELS,
  CUSTOMER_SOURCE_OPTIONS,
  MEMBER_GENDER_OPTIONS,
  formatMemberGender,
  type CustomerSource,
  type MemberDetail,
  type UpdateMemberProfileRequest,
} from '@/types/member';
import { ProvinceCombobox, WardCombobox } from '../VietnamAddressInputs';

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
    <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
      <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">{label}</label>
      <div
        className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[13px] min-[1680px]:text-[14px] ${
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
    <div className="flex flex-col space-y-5 min-[1680px]:space-y-8">
      <div className="bg-white">
        <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 mb-3.5 min-[1680px]:mb-5 mr-2 sm:mr-5">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            THÔNG TIN CƠ BẢN
          </h4>
        </div>
        <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
              Họ và tên hội viên {isEditing && <span className="text-[#EE0033]">*</span>}
            </label>
            {isEditing && formData && onChangeField ? (
              <div
                className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 border rounded-[8px] flex items-center transition-colors ${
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
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
              </div>
            ) : (
              <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[13px] min-[1680px]:text-[14px] font-medium text-[#202939]">
                <span className="truncate w-full" title={member.fullName || undefined}>{member.fullName || '—'}</span>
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

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Giới tính</label>
            {isEditing && formData && onChangeField ? (
              <Select
                value={formData.gender || ''}
                onValueChange={(val) => onChangeField('gender', val)}
              >
                <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px] border-slate-200 bg-slate-50 px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] shadow-none focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]">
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
                className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[13px] min-[1680px]:text-[14px] ${
                  member.gender ? 'text-[#202939] font-medium' : 'text-[#9EA5C0] font-normal'
                }`}
              >
                <span className="truncate w-full">{member.gender ? formatMemberGender(member.gender) : '—'}</span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Ngày sinh</label>
            {isEditing && formData && onChangeField ? (
              <DatePicker
                className="h-[38px] min-[1680px]:h-[42px] w-full bg-slate-50 border-slate-200 text-[13px] min-[1680px]:text-[14px]"
                value={formData.dateOfBirth ?? ''}
                onChange={(val) => onChangeField('dateOfBirth', val)}
                placeholder="Chọn ngày sinh"
              />
            ) : (
              <div
                className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[13px] min-[1680px]:text-[14px] ${
                  member.dateOfBirth ? 'text-[#202939] font-medium' : 'text-[#9EA5C0] font-normal'
                }`}
              >
                <span className="truncate w-full">{member.dateOfBirth ? formatDate(member.dateOfBirth) : '—'}</span>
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

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Số CCCD/CMND</label>
            {isEditing && formData && onChangeField ? (
              <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center transition-colors focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                <input
                  type="text"
                  value={formData.nationalId ?? ''}
                  onChange={(e) => onChangeField('nationalId', e.target.value)}
                  placeholder="Nhập số CCCD/CMND"
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
              </div>
            ) : (
              <div
                className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[13px] min-[1680px]:text-[14px] ${
                  member.nationalId ? 'text-[#202939] font-medium' : 'text-[#9EA5C0] font-normal'
                }`}
              >
                <span className="truncate w-full">{member.nationalId || '—'}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white">
        <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 mb-3.5 min-[1680px]:mb-5 mr-2 sm:mr-5">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            THÔNG TIN LIÊN LẠC
          </h4>
        </div>
        <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Số điện thoại</label>
            {isEditing && formData && onChangeField ? (
              <div
                className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 border rounded-[8px] flex items-center transition-colors ${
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
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
              </div>
            ) : (
              <div
                className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[13px] min-[1680px]:text-[14px] ${
                  member.phoneNumber ? 'text-[#202939] font-medium' : 'text-[#9EA5C0] font-normal'
                }`}
              >
                <span className="truncate w-full">{member.phoneNumber || '—'}</span>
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

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Tỉnh/Thành phố</label>
            {isEditing && formData && onChangeField ? (
              <ProvinceCombobox
                value={formData.province ?? ''}
                onChange={(val) => {
                  onChangeField('province', val);
                  if (val !== formData.province) {
                    onChangeField('ward', '');
                  }
                }}
              />
            ) : (
              <div
                className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[13px] min-[1680px]:text-[14px] ${
                  member.province ? 'text-[#202939] font-medium' : 'text-[#9EA5C0] font-normal'
                }`}
              >
                <span className="truncate w-full">{member.province || '—'}</span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Phường/Xã</label>
            {isEditing && formData && onChangeField ? (
              <WardCombobox
                province={formData.province ?? ''}
                value={formData.ward ?? ''}
                onChange={(val) => onChangeField('ward', val)}
              />
            ) : (
              <div
                className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[13px] min-[1680px]:text-[14px] ${
                  member.ward ? 'text-[#202939] font-medium' : 'text-[#9EA5C0] font-normal'
                }`}
              >
                <span className="truncate w-full">{member.ward || '—'}</span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Địa chỉ</label>
            {isEditing && formData && onChangeField ? (
              <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center transition-colors focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                <input
                  type="text"
                  value={formData.address ?? ''}
                  onChange={(e) => onChangeField('address', e.target.value)}
                  placeholder="Nhập địa chỉ"
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
              </div>
            ) : (
              <div
                className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[13px] min-[1680px]:text-[14px] ${
                  member.address ? 'text-[#202939] font-medium' : 'text-[#9EA5C0] font-normal'
                }`}
              >
                <span className="truncate w-full" title={member.address || undefined}>
                  {member.address || '—'}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Nguồn khách hàng</label>
            {isEditing && formData && onChangeField ? (
              <Select
                value={formData.customerSource ?? ''}
                onValueChange={(val) => onChangeField('customerSource', val)}
              >
                <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px] border-slate-200 bg-slate-50 px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] shadow-none focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]">
                  <SelectValue placeholder="Chọn nguồn..." />
                </SelectTrigger>
                <SelectContent>
                  {CUSTOMER_SOURCE_OPTIONS.map((src) => (
                    <SelectItem key={src.value} value={src.value}>
                      {src.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <div
                className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[13px] min-[1680px]:text-[14px] ${
                  member.customerSource ? 'text-[#202939] font-medium' : 'text-[#9EA5C0] font-normal'
                }`}
              >
                <span className="truncate w-full">
                  {member.customerSource
                    ? CUSTOMER_SOURCE_LABELS[member.customerSource as CustomerSource] || member.customerSource
                    : '—'}
                </span>
              </div>
            )}
          </div>

          <ReadOnlyField
            label="Nhân viên phụ trách"
            value={member.assignedEmployeeName}
            muted={!member.assignedEmployeeName}
            readOnlyCursor={isEditing}
          />

          <ReadOnlyField
            label="Người giới thiệu"
            value={member.referredByMemberName}
            muted={!member.referredByMemberName}
            readOnlyCursor={isEditing}
          />
        </div>
      </div>

      <div className="bg-white">
        <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 mb-3.5 min-[1680px]:mb-5 mr-2 sm:mr-5">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            THÔNG TIN KHẨN CẤP &amp; SỨC KHỎE
          </h4>
        </div>
        <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
              Người liên hệ khẩn cấp
            </label>
            {isEditing && formData && onChangeField ? (
              <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center transition-colors focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                <input
                  type="text"
                  value={formData.emergencyContactName ?? ''}
                  onChange={(e) => onChangeField('emergencyContactName', e.target.value)}
                  placeholder="Nhập họ tên người liên hệ"
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
              </div>
            ) : (
              <div
                className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[13px] min-[1680px]:text-[14px] ${
                  member.emergencyContactName
                    ? 'text-[#202939] font-medium'
                    : 'text-[#9EA5C0] font-normal'
                }`}
              >
                <span className="truncate w-full" title={member.emergencyContactName || undefined}>
                  {member.emergencyContactName || '—'}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
              SĐT liên hệ khẩn cấp
            </label>
            {isEditing && formData && onChangeField ? (
              <div
                className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 border rounded-[8px] flex items-center transition-colors ${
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
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
              </div>
            ) : (
              <div
                className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[13px] min-[1680px]:text-[14px] ${
                  member.emergencyContactPhone
                    ? 'text-[#202939] font-medium'
                    : 'text-[#9EA5C0] font-normal'
                }`}
              >
                <span className="truncate w-full">{member.emergencyContactPhone || '—'}</span>
              </div>
            )}
            {errors.emergencyContactPhone && (
              <p className="text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
                {errors.emergencyContactPhone}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
              Quan hệ với hội viên
            </label>
            {isEditing && formData && onChangeField ? (
              <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center transition-colors focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                <input
                  type="text"
                  value={formData.emergencyContactRelation ?? ''}
                  onChange={(e) => onChangeField('emergencyContactRelation', e.target.value)}
                  placeholder="VD: Vợ/Chồng, Anh/Em..."
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
              </div>
            ) : (
              <div
                className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[13px] min-[1680px]:text-[14px] ${
                  member.emergencyContactRelation ? 'text-[#202939] font-medium' : 'text-[#9EA5C0] font-normal'
                }`}
              >
                <span className="truncate w-full" title={member.emergencyContactRelation || undefined}>
                  {member.emergencyContactRelation || '—'}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
              Ghi chú sức khỏe
            </label>
            {isEditing && formData && onChangeField ? (
              <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center transition-colors focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                <input
                  type="text"
                  value={formData.healthNote ?? ''}
                  onChange={(e) => onChangeField('healthNote', e.target.value)}
                  placeholder="Tiền sử chấn thương, bệnh lý..."
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
              </div>
            ) : (
              <div
                className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[13px] min-[1680px]:text-[14px] ${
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
