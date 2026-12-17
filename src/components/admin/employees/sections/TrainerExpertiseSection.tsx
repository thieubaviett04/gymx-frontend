'use client';

import React from 'react';
import {
  NumberStepper,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import type { EmployeeFormData, EmployeeFormErrors } from '@/types/employee';
import { SPECIALIZATION_OPTIONS } from '@/types/employee';

interface TrainerExpertiseSectionProps {
  formData: EmployeeFormData;
  errors: EmployeeFormErrors;
  isTrainer: boolean;
  onChangeField: <K extends keyof EmployeeFormData>(field: K, value: EmployeeFormData[K]) => void;
  onClearFieldError?: (field: keyof EmployeeFormData) => void;
}

export function TrainerExpertiseSection({
  formData,
  errors,
  isTrainer,
  onChangeField,
  onClearFieldError,
}: TrainerExpertiseSectionProps) {
  return (
    <div className="bg-white pb-2">
      <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 mb-3.5 min-[1680px]:mb-5 mr-1 sm:mr-3 min-[1680px]:mr-5 flex items-center justify-between">
        <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
          THÔNG TIN CHUYÊN MÔN HUẤN LUYỆN VIÊN
        </h4>
      </div>

      <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
        {/* 1. Chuyên môn (*) */}
        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
            Chuyên môn {isTrainer && <span className="text-[#EE0033]">*</span>}
          </label>
          <Select
            value={formData.specializationId}
            onValueChange={(val) => {
              onChangeField('specializationId', val);
              onClearFieldError?.('specializationId');
            }}
            disabled={!isTrainer}
          >
            <SelectTrigger
              id="specializationId"
              className={`h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px] border px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] shadow-none transition-colors disabled:opacity-100 disabled:cursor-not-allowed ${
                errors.specializationId
                  ? 'border-[#EE464C] bg-[#FFF5F5] focus:border-[#EE464C] focus:ring-1 focus:ring-[#EE464C]'
                  : 'bg-slate-50 border-slate-200 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]'
              }`}
            >
              <SelectValue placeholder="Chọn chuyên môn" />
            </SelectTrigger>
            <SelectContent>
              {SPECIALIZATION_OPTIONS.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.specializationId && isTrainer && (
            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
              {errors.specializationId}
            </p>
          )}
        </div>

        {/* 2. Số năm kinh nghiệm (*) */}
        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
            Số năm kinh nghiệm {isTrainer && <span className="text-[#EE0033]">*</span>}
          </label>
          <div
            className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 rounded-[8px] border flex items-center transition-colors ${
              errors.experienceYears
                ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                : 'bg-slate-50 border-slate-200 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
            }`}
          >
            <input
              id="experienceYears"
              name="experienceYears"
              type="number"
              min="1"
              disabled={!isTrainer}
              placeholder="Nhập số năm"
              value={formData.experienceYears}
              onChange={(e) => {
                onChangeField('experienceYears', e.target.value);
                onClearFieldError?.('experienceYears');
              }}
              className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none disabled:cursor-not-allowed"
            />
            <NumberStepper disabled={!isTrainer} className="ml-1.5" />
            <span className="text-[12px] min-[1680px]:text-[13px] text-[#064343] font-semibold pl-2 select-none">
              năm
            </span>
          </div>
          {errors.experienceYears && isTrainer && (
            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
              {errors.experienceYears}
            </p>
          )}
        </div>

        {/* 3. Giá buổi tập (*) */}
        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
            Giá buổi tập {isTrainer && <span className="text-[#EE0033]">*</span>}
          </label>
          <div
            className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 rounded-[8px] border flex items-center justify-between transition-colors ${
              errors.pricePerSession
                ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                : 'bg-slate-50 border-slate-200 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
            }`}
          >
            <input
              id="pricePerSession"
              name="pricePerSession"
              type="number"
              step="10000"
              min="0"
              disabled={!isTrainer}
              placeholder="Nhập giá buổi tập"
              value={formData.pricePerSession}
              onChange={(e) => {
                onChangeField('pricePerSession', e.target.value);
                onClearFieldError?.('pricePerSession');
              }}
              className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none disabled:cursor-not-allowed"
            />
            <div className="flex items-center gap-2 pl-2 select-none">
              <div className="w-[1px] h-4 bg-[#CDD5DF]" />
              <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">VND</span>
            </div>
          </div>
          {errors.pricePerSession && isTrainer && (
            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
              {errors.pricePerSession}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Ghi chú</label>
          <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 rounded-[8px] border bg-slate-50 border-slate-200 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] flex items-center transition-colors">
            <input
              id="description"
              name="description"
              type="text"
              disabled={!isTrainer}
              placeholder="Nhập ghi chú chuyên môn"
              value={formData.description}
              onChange={(e) => onChangeField('description', e.target.value)}
              className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none disabled:cursor-not-allowed"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

