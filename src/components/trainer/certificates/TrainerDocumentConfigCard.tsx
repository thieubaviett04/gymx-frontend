'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';
import {
  DatePicker,
  FolderOpenIcon,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import {
  TRAINER_DOCUMENT_TYPE_OPTIONS,
  type TrainerPublicListItem,
} from '@/types/trainer';
import { TrainerDocumentFileInput } from './TrainerDocumentFileInput';

export interface TrainerDocumentFormData {
  trainerId: string;
  documentType: string;
  documentName: string;
  issuingOrganization: string;
  issuedDate: string;
  expiryDate: string;
  fileUrl: string;
}

interface TrainerDocumentConfigCardProps {
  mode: 'trainer' | 'admin';
  formData: TrainerDocumentFormData;
  onChangeField: <K extends keyof TrainerDocumentFormData>(
    field: K,
    value: TrainerDocumentFormData[K]
  ) => void;
  trainers?: TrainerPublicListItem[];
  errors: Record<string, string>;
  onClearError: (field: string) => void;
  onClearAllErrors?: () => void;
  statsText?: React.ReactNode;
  onSubmit: (event: React.FormEvent) => void;
  onReset: () => void;
  isSubmitting?: boolean;
}

export function TrainerDocumentConfigCard({
  mode,
  formData,
  onChangeField,
  trainers = [],
  errors,
  onClearError,
  onClearAllErrors,
  statsText,
  onSubmit,
  onReset,
  isSubmitting = false,
}: TrainerDocumentConfigCardProps) {
  const clearErrors = () => {
    if (onClearAllErrors) onClearAllErrors();
  };

  const title =
    mode === 'admin' ? 'Thêm chứng chỉ huấn luyện viên' : 'Gửi chứng chỉ hành nghề';
  const submitLabel = mode === 'admin' ? 'Thêm chứng chỉ' : 'Gửi phê duyệt';

  return (
    <div className="bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 pt-4 min-[1680px]:pt-6 pb-5 min-[1680px]:pb-7 shadow-xs space-y-4 min-[1680px]:space-y-5 relative overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-[1680px]:gap-4 pb-2.5 min-[1680px]:pb-3 border-b border-[#F1F5F9]">
        <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
          <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none pointer-events-none" />
          <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
            {title}
          </h2>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 ml-auto sm:ml-0 flex-wrap">
          {statsText && (
            <>
              <div className="flex items-center gap-3 sm:gap-4">{statsText}</div>
              <div className="hidden sm:block w-[1px] h-4 bg-[#E2E8F0]" />
            </>
          )}

          <div className="flex items-center gap-2 min-[1680px]:gap-2.5 ml-auto sm:ml-0">
            <button
              type="button"
              onClick={onReset}
              disabled={isSubmitting}
              className="h-[34px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 min-w-[76px] min-[1680px]:min-w-[80px] bg-white border border-[#E2E8F0] rounded-[8px] font-sans text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] tracking-[0.01em] text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center disabled:opacity-50"
            >
              <span>Đặt lại</span>
            </button>

            <button
              type="button"
              onClick={onSubmit}
              disabled={isSubmitting}
              className="h-[34px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 min-w-[136px] bg-[#064343] hover:bg-[#053737] rounded-[8px] font-sans text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] tracking-[0.01em] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Đang xử lý...</span>
                </>
              ) : (
                <>
                  <FolderOpenIcon className="w-4 h-4 text-white" />
                  <span>{submitLabel}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 min-[1680px]:gap-x-6 gap-y-4 min-[1680px]:gap-y-5">
        {mode === 'admin' && (
          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0" onClick={clearErrors}>
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
              Huấn luyện viên <span className="text-[#EE0033]">*</span>
            </label>
            <Select
              key={`trainer-${formData.trainerId || 'empty'}`}
              value={formData.trainerId || undefined}
              onValueChange={(value) => {
                clearErrors();
                onClearError('trainerId');
                onChangeField('trainerId', value);
              }}
            >
              <SelectTrigger
                onFocus={clearErrors}
                className={cn(
                  'h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] text-[13px] min-[1680px]:text-[14px] text-[#202939] cursor-pointer transition-colors',
                  errors.trainerId
                    ? 'border-[#EE464C] bg-[#FFF5F5] focus:border-[#EE464C] focus:ring-1 focus:ring-[#EE464C]'
                    : 'border-slate-200 bg-slate-50 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]'
                )}
              >
                <SelectValue placeholder="Chọn huấn luyện viên" />
              </SelectTrigger>
              <SelectContent className="bg-white border-[#E2E8F0] shadow-md z-50 max-h-[300px]">
                {trainers.map((trainer) => (
                  <SelectItem
                    key={trainer.id}
                    value={trainer.id}
                    className="text-[12.5px] min-[1680px]:text-[13px] cursor-pointer"
                  >
                    {trainer.fullName} · {trainer.specializationName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.trainerId && (
              <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5">
                {errors.trainerId}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0" onClick={clearErrors}>
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
            Loại chứng chỉ <span className="text-[#EE0033]">*</span>
          </label>
          <Select
            key={`doc-type-${formData.documentType || 'empty'}`}
            value={formData.documentType || undefined}
            onValueChange={(value) => {
              clearErrors();
              onClearError('documentType');
              onChangeField('documentType', value);
            }}
          >
            <SelectTrigger
              onFocus={clearErrors}
              className={cn(
                'h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] text-[13px] min-[1680px]:text-[14px] text-[#202939] cursor-pointer transition-colors',
                errors.documentType
                  ? 'border-[#EE464C] bg-[#FFF5F5] focus:border-[#EE464C] focus:ring-1 focus:ring-[#EE464C]'
                  : 'border-slate-200 bg-slate-50 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]'
              )}
            >
              <SelectValue placeholder="Chọn loại chứng chỉ" />
            </SelectTrigger>
            <SelectContent className="bg-white border-[#E2E8F0] shadow-md z-50 max-h-[300px]">
              {TRAINER_DOCUMENT_TYPE_OPTIONS.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className="text-[12.5px] min-[1680px]:text-[13px] cursor-pointer"
                >
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.documentType && (
            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5">
              {errors.documentType}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0" onClick={clearErrors}>
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
            Tên chứng chỉ <span className="text-[#EE0033]">*</span>
          </label>
          <div
            className={cn(
              'h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] flex items-center transition-colors border',
              errors.documentName
                ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                : 'border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
            )}
          >
            <input
              type="text"
              maxLength={150}
              value={formData.documentName}
              onFocus={clearErrors}
              onChange={(event) => {
                clearErrors();
                onClearError('documentName');
                onChangeField('documentName', event.target.value);
              }}
              placeholder="Ví dụ: NASM Certified Personal Trainer"
              className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 outline-none font-normal truncate"
            />
          </div>
          {errors.documentName && (
            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5">
              {errors.documentName}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0" onClick={clearErrors}>
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
            Tổ chức cấp <span className="text-[#EE0033]">*</span>
          </label>
          <div
            className={cn(
              'h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] flex items-center transition-colors border',
              errors.issuingOrganization
                ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                : 'border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
            )}
          >
            <input
              type="text"
              maxLength={150}
              value={formData.issuingOrganization}
              onFocus={clearErrors}
              onChange={(event) => {
                clearErrors();
                onClearError('issuingOrganization');
                onChangeField('issuingOrganization', event.target.value);
              }}
              placeholder="Ví dụ: NASM, ACE, Liên đoàn Thể hình"
              className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 outline-none font-normal truncate"
            />
          </div>
          {errors.issuingOrganization && (
            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5">
              {errors.issuingOrganization}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0" onClick={clearErrors}>
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
            Ngày cấp
          </label>
          <DatePicker
            value={formData.issuedDate}
            onChange={(value) => {
              clearErrors();
              onClearError('issuedDate');
              onChangeField('issuedDate', value);
            }}
            placeholder="Chọn ngày cấp"
            error={Boolean(errors.issuedDate)}
            onFocus={clearErrors}
            disabledDays={(date) => date > new Date()}
            className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px]"
          />
          {errors.issuedDate && (
            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5">
              {errors.issuedDate}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0" onClick={clearErrors}>
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
            Ngày hết hạn
          </label>
          <DatePicker
            value={formData.expiryDate}
            onChange={(value) => {
              clearErrors();
              onClearError('expiryDate');
              onChangeField('expiryDate', value);
            }}
            placeholder="Để trống nếu vô thời hạn"
            error={Boolean(errors.expiryDate)}
            onFocus={clearErrors}
            className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px]"
          />
          {errors.expiryDate && (
            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5">
              {errors.expiryDate}
            </p>
          )}
        </div>

        <TrainerDocumentFileInput
          value={formData.fileUrl}
          error={errors.fileUrl}
          onChange={(value) => onChangeField('fileUrl', value)}
          onClearError={() => onClearError('fileUrl')}
          onFocusField={clearErrors}
        />
      </div>
    </div>
  );
}
