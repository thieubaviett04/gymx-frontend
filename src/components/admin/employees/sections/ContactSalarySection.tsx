'use client';

import React from 'react';
import { DatePicker } from '@/components/ui';
import { ProvinceCombobox, WardCombobox } from '@/components/admin/members/VietnamAddressInputs';
import type { EmployeeFormData, EmployeeFormErrors } from '@/types/employee';

interface ContactSalarySectionProps {
  formData: EmployeeFormData;
  errors: EmployeeFormErrors;
  onChangeField: <K extends keyof EmployeeFormData>(field: K, value: EmployeeFormData[K]) => void;
  onClearFieldError?: (field: keyof EmployeeFormData) => void;
  isNationalIdDisabled?: boolean;
}

export function ContactSalarySection({
  formData,
  errors,
  onChangeField,
  onClearFieldError,
  isNationalIdDisabled = false,
}: ContactSalarySectionProps) {
  return (
    <div className="bg-white">
      <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 mb-3.5 min-[1680px]:mb-5 mr-1 sm:mr-3 min-[1680px]:mr-5">
        <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
          THÔNG TIN LIÊN LẠC &amp; LƯƠNG
        </h4>
      </div>

      <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
            Số điện thoại di động
          </label>
          <div
            className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 border rounded-[8px] flex items-center transition-colors ${
              errors.phoneNumber
                ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                : 'border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
            }`}
          >
            <input
              id="phoneNumber"
              name="phoneNumber"
              type="tel"
              value={formData.phoneNumber}
              onChange={(e) => {
                onChangeField('phoneNumber', e.target.value);
                onClearFieldError?.('phoneNumber');
              }}
              placeholder="Nhập số điện thoại"
              className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
            />
          </div>
          {errors.phoneNumber && (
            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
              {errors.phoneNumber}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
            Email công vụ <span className="text-[#EE0033]">*</span>
          </label>
          <div
            className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 border rounded-[8px] flex items-center transition-colors ${
              errors.email
                ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                : 'border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
            }`}
          >
            <input
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={(e) => {
                onChangeField('email', e.target.value);
                onClearFieldError?.('email');
              }}
              placeholder="Nhập email"
              className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
            />
          </div>
          {errors.email && (
            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
              {errors.email}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Tỉnh/Thành phố</label>
          <ProvinceCombobox
            id="province"
            value={formData.province}
            onChange={(val) => {
              onChangeField('province', val);
              if (val !== formData.province) {
                onChangeField('ward', '');
              }
            }}
          />
        </div>

        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Phường/Xã</label>
          <WardCombobox
            id="ward"
            province={formData.province}
            value={formData.ward}
            onChange={(val) => onChangeField('ward', val)}
          />
        </div>

        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
            Địa chỉ thường trú <span className="text-[#EE0033]">*</span>
          </label>
          <div
            className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 border rounded-[8px] flex items-center transition-colors ${
              errors.address
                ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                : 'border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
            }`}
          >
            <input
              id="address"
              name="address"
              type="text"
              value={formData.address}
              onChange={(e) => {
                onChangeField('address', e.target.value);
                onClearFieldError?.('address');
              }}
              placeholder="Nhập địa chỉ thường trú"
              className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
            />
          </div>
          {errors.address && (
            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
              {errors.address}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
            Số CCCD {isNationalIdDisabled ? '(Cố định)' : <span className="text-[#EE0033]">*</span>}
          </label>
          <div
            className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 border rounded-[8px] flex items-center transition-colors ${
              isNationalIdDisabled
                ? 'border-slate-200 bg-slate-50 cursor-not-allowed text-slate-500'
                : errors.nationalId
                ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                : 'border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
            }`}
          >
            <input
              id="nationalId"
              name="nationalId"
              type="text"
              maxLength={12}
              disabled={isNationalIdDisabled}
              value={formData.nationalId}
              onChange={(e) => {
                onChangeField('nationalId', e.target.value.replace(/\D/g, ''));
                onClearFieldError?.('nationalId');
              }}
              placeholder={isNationalIdDisabled ? '' : 'Nhập 12 chữ số CCCD'}
              className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none disabled:cursor-not-allowed"
            />
          </div>
          {errors.nationalId && !isNationalIdDisabled && (
            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
              {errors.nationalId}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
            Mức lương cơ bản <span className="text-[#EE0033]">*</span>
          </label>
          <div
            className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 border rounded-[8px] flex items-center justify-between transition-colors ${
              errors.baseSalaryRate
                ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                : 'border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
            }`}
          >
            <input
              id="baseSalaryRate"
              name="baseSalaryRate"
              type="number"
              min="0"
              step="500000"
              value={formData.baseSalaryRate}
              onChange={(e) => {
                onChangeField('baseSalaryRate', e.target.value);
                onClearFieldError?.('baseSalaryRate');
              }}
              placeholder="Nhập mức lương"
              className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
            />
            <div className="flex items-center gap-2 pl-2 select-none">
              <div className="w-[1px] h-4 bg-[#CDD5DF]" />
              <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">VND</span>
            </div>
          </div>
          {errors.baseSalaryRate && (
            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
              {errors.baseSalaryRate}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
            Ngày vào làm chính thức
          </label>
          <DatePicker
            id="hiredAt"
            value={formData.hiredAt}
            onChange={(val) => onChangeField('hiredAt', val)}
            placeholder="Chọn ngày vào làm"
            className="h-[38px] min-[1680px]:h-[42px] w-full bg-slate-50 border-slate-200 text-[13px] min-[1680px]:text-[14px]"
          />
        </div>

        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Ghi chú</label>
          <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 border border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] rounded-[8px] flex items-center transition-colors">
            <input
              id="internalNote"
              name="internalNote"
              type="text"
              value={formData.internalNote}
              onChange={(e) => onChangeField('internalNote', e.target.value)}
              placeholder="Nhập ghi chú"
              className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
