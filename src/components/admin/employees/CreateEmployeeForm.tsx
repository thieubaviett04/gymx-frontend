'use client';

import React, { useEffect, useRef } from 'react';
import { Loader2 } from 'lucide-react';
import { useUiStore } from '@/lib/store/uiStore';
import { Alert } from '@/components/ui';
import { FolderOpenIcon } from '@/components/ui/icons';
import type { CreateEmployeeFormProps } from '@/types/employee';
import { SPECIALIZATION_OPTIONS } from '@/types/employee';
import { useCreateEmployeeForm } from '@/lib/hooks';
import {
  BasicInfoSection,
  ContactSalarySection,
  TrainerExpertiseSection,
} from './sections';

// Re-export for any legacy import paths
export { SPECIALIZATION_OPTIONS };

export function CreateEmployeeForm({ onSuccess, onCancel }: CreateEmployeeFormProps) {
  const setHeaderRightContent = useUiStore((s) => s.setHeaderRightContent);

  const {
    formData,
    errors,
    toast,
    isSubmitting,
    isTrainer,
    changeField,
    clearFieldError,
    clearAllErrors,
    handleCancel,
    handleSubmit,
    dismissToast,
  } = useCreateEmployeeForm({ onSuccess, onCancel });

  const handleSubmitRef = useRef(handleSubmit);
  handleSubmitRef.current = handleSubmit;

  // Header actions: Hủy bỏ & Lưu lại
  useEffect(() => {
    setHeaderRightContent(
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Nút Hủy bỏ (nút phụ, chỉ để text chuẩn UX) */}
        <button
          type="button"
          onClick={handleCancel}
          disabled={isSubmitting}
          className="h-[38px] min-[1680px]:h-[44px] px-3.5 min-[1680px]:px-5 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#2F3D50] text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] rounded-[10px] shadow-2xs transition-all cursor-pointer inline-flex items-center justify-center active:scale-[0.98] disabled:opacity-50"
        >
          <span>Hủy bỏ</span>
        </button>

        {/* Nút Lưu lại (chuẩn Figma Node 1438:11069, font regular) */}
        <button
          type="button"
          onClick={() => handleSubmitRef.current()}
          disabled={isSubmitting}
          className="h-[38px] min-[1680px]:h-[44px] px-3.5 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] text-white text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] tracking-[0.01em] rounded-[10px] shadow-2xs transition-all cursor-pointer inline-flex items-center gap-2 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-[16px] h-[16px] min-[1680px]:w-5 min-[1680px]:h-5 animate-spin text-white" />
              <span>Đang lưu...</span>
            </>
          ) : (
            <>
              <FolderOpenIcon className="w-[16px] h-[16px] min-[1680px]:w-5 min-[1680px]:h-5 text-white" />
              <span>Lưu lại</span>
            </>
          )}
        </button>
      </div>
    );

    return () => {
      setHeaderRightContent(null);
    };
  }, [isSubmitting, handleCancel, setHeaderRightContent]);

  return (
    <div className="w-full flex-1 flex flex-col min-h-full">
      {/* Toast Alert – Canh giữa chính xác theo khung nhìn nội dung */}
      {toast && (
        <div className="fixed top-3.5 md:top-4 left-1/2 lg:left-[calc(50%+130px)] -translate-x-1/2 z-[100] max-w-[calc(100vw-24px)] sm:max-w-[500px] w-auto pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200">
          <Alert
            size="sm"
            variant={toast.type === 'success' ? 'success' : 'danger'}
            onClose={dismissToast}
            className="w-auto min-w-[260px] max-w-[calc(100vw-24px)] sm:max-w-[500px] shadow-[0px_8px_24px_rgba(0,0,0,0.15)] border border-[#E5E5E5] bg-white"
          >
            <p className="text-[13px] font-normal !font-normal text-[#202939] leading-snug">
              {toast.message}
            </p>
          </Alert>
        </div>
      )}

      <div className="relative w-full flex-1 min-h-[calc(100vh-140px)] min-[1680px]:min-h-[calc(100vh-150px)] bg-white rounded-[12px] px-4 sm:px-5 min-[1680px]:px-8 pt-4 min-[1680px]:pt-6 pb-12 min-[1680px]:pb-20 border border-[#E2E8F0] shadow-xs overflow-visible flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 min-[1680px]:gap-4 mb-4 min-[1680px]:mb-5">
          <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
            <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-8 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none pointer-events-none" />
            <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
              Thêm mới nhân viên
            </h2>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          onFocusCapture={clearAllErrors}
          className="flex flex-col space-y-4 min-[1680px]:space-y-6"
        >
          <BasicInfoSection
            formData={formData}
            errors={errors}
            onChangeField={changeField}
            onClearFieldError={clearFieldError}
          />

          <ContactSalarySection
            formData={formData}
            errors={errors}
            onChangeField={changeField}
            onClearFieldError={clearFieldError}
          />

          {isTrainer && (
            <TrainerExpertiseSection
              formData={formData}
              errors={errors}
              isTrainer={isTrainer}
              onChangeField={changeField}
              onClearFieldError={clearFieldError}
            />
          )}
        </form>
      </div>
    </div>
  );
}

export default CreateEmployeeForm;
