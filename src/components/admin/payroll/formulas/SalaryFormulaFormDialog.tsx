'use client';

import React, { useState, useEffect } from 'react';
import { X, Loader2, AlertCircle, Calendar, ShieldAlert } from 'lucide-react';
import {
  NumberStepper,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { FolderOpenIcon } from '@/components/ui/icons';
import { cn } from '@/lib/utils';
import type {
  CreateSalaryFormulaRequest,
  SalaryFormulaDto,
  TargetRole,
} from '@/types/payroll';
import {
  TARGET_ROLE_LABELS,
} from '@/types/payroll';
import { parseSalaryFormulaBackendError } from '@/lib/utils/error-helper';

interface SalaryFormulaFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: SalaryFormulaDto | null;
  isSubmitting?: boolean;
  onSubmit: (payload: CreateSalaryFormulaRequest) => Promise<void> | void;
}

export function SalaryFormulaFormDialog({
  isOpen,
  onClose,
  initialData,
  isSubmitting = false,
  onSubmit,
}: SalaryFormulaFormDialogProps) {
  const isEdit = Boolean(initialData);

  const getTodayString = () => new Date().toISOString().split('T')[0];

  const [formData, setFormData] = useState<CreateSalaryFormulaRequest>({
    name: '',
    targetRole: 'TRAINER',
    baseRateType: 'PER_SHIFT',
    baseRate: 250000,
    standardWorkDays: 26,
    pricePerPtSession: 50,
    salesCommissionPercent: 5,
    effectiveDate: getTodayString(),
    description: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [lockedInUse, setLockedInUse] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setFormData({
          name: initialData.name,
          targetRole: initialData.targetRole,
          baseRateType: 'PER_SHIFT',
          baseRate: initialData.baseRate,
          standardWorkDays: initialData.standardWorkDays || 26,
          pricePerPtSession: initialData.pricePerPtSession,
          salesCommissionPercent: initialData.salesCommissionPercent,
          effectiveDate: initialData.effectiveDate?.split('T')[0] || getTodayString(),
          description: initialData.description || '',
        });
        setLockedInUse(Boolean(initialData.inUse));
      } else {
        setFormData({
          name: '',
          targetRole: 'TRAINER',
          baseRateType: 'PER_SHIFT',
          baseRate: 250000,
          standardWorkDays: 26,
          pricePerPtSession: 50,
          salesCommissionPercent: 5,
          effectiveDate: getTodayString(),
          description: '',
        });
        setLockedInUse(false);
      }
      setErrors({});
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const clearError = (field: string) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleRoleChange = (role: TargetRole) => {
    clearError('targetRole');
    setFormData((prev) => ({
      ...prev,
      targetRole: role,
      pricePerPtSession: role === 'RECEPTIONIST' ? 0 : prev.pricePerPtSession,
    }));
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Vui lòng nhập tên công thức tính lương.';
    }

    if (!formData.effectiveDate) {
      newErrors.effectiveDate = 'Vui lòng chọn ngày hiệu lực.';
    }

    if (formData.baseRate < 0) {
      newErrors.baseRate = 'Mức lương cơ bản không được âm.';
    }

    if (formData.standardWorkDays < 1 || formData.standardWorkDays > 60) {
      newErrors.standardWorkDays = 'Số ca chuẩn phải từ 1 đến 60 ca.';
    }

    if (
      formData.targetRole !== 'RECEPTIONIST' &&
      (formData.pricePerPtSession < 0 || formData.pricePerPtSession > 70)
    ) {
      newErrors.pricePerPtSession = 'Tỷ lệ thù lao dạy PT phải từ 0% đến 70%.';
    }

    if (formData.salesCommissionPercent < 0 || formData.salesCommissionPercent > 20) {
      newErrors.salesCommissionPercent = 'Hoa hồng bán gói phải từ 0% đến 20%.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || lockedInUse) return;

    if (!validate()) return;

    try {
      await onSubmit({
        ...formData,
        name: formData.name.trim(),
        description: formData.description?.trim() || undefined,
      });
    } catch (err: unknown) {
      const { fieldErrors, isCannotModifyInUse } = parseSalaryFormulaBackendError(err);
      if (isCannotModifyInUse) {
        setLockedInUse(true);
      }
      if (Object.keys(fieldErrors).length > 0) {
        setErrors((prev) => ({ ...prev, ...fieldErrors }));
      }
    }
  };

  const isTrainerDisabled = formData.targetRole === 'RECEPTIONIST';
  const isReadOnly = lockedInUse || isSubmitting;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? 'Chỉnh sửa công thức tính lương' : 'Thêm mới công thức tính lương'}
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[620px] min-[1680px]:w-[680px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
      >
        <div className="pt-4 pb-3 min-[1680px]:pt-6 min-[1680px]:pb-4 pr-4 sm:pr-6 pl-0 flex items-center justify-between shrink-0 bg-white border-b border-[#F1F5F9]">
          <div className="flex items-center min-h-[24px] min-[1680px]:min-h-[28px] border-l-[4px] border-[#064343] pl-4 min-[1680px]:pl-5 min-w-0">
            <h2 className="text-[17px] min-[1680px]:text-[22px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
              {isEdit ? 'Chỉnh sửa công thức tính lương' : 'Thêm mới công thức tính lương'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#E5E5E5] text-[#525252] flex items-center justify-center transition-colors cursor-pointer ml-1 disabled:opacity-50"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {lockedInUse && (
          <div className="mx-4 sm:mx-6 mt-3 min-[1680px]:mt-4 p-3 min-[1680px]:p-3.5 bg-amber-50 border border-amber-200 rounded-[8px] flex items-start gap-2.5">
            <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-[12px] min-[1680px]:text-[13px] text-amber-800 leading-snug">
              <strong className="font-semibold">Công thức đang được áp dụng:</strong> Công thức này đã được sử dụng trong kỳ tính lương đã chốt. Để đảm bảo tính toàn vẹn dữ liệu kế toán, nội dung công thức đã bị khóa chỉnh sửa.
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="flex flex-col flex-1 overflow-hidden">
          <div className="p-4 sm:p-5 min-[1680px]:p-6 overflow-y-auto space-y-5 min-[1680px]:space-y-7 flex-1">
            <div className="space-y-3 min-[1680px]:space-y-4">
              <h3 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase border-b border-[#F1F5F9] pb-2">
                1. Thông tin chung
              </h3>

              <div className="space-y-1 min-[1680px]:space-y-1.5">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                  Tên công thức tính lương <span className="text-[#EE464C]">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  disabled={isReadOnly}
                  onFocus={() => clearError('name')}
                  onChange={(e) => {
                    clearError('name');
                    setFormData((prev) => ({ ...prev, name: e.target.value }));
                  }}
                  placeholder="Nhập"
                  className={cn(
                    'w-full h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] border text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder-[#9EA5C0] outline-none transition-colors',
                    isReadOnly && 'bg-slate-100 cursor-not-allowed text-[#64748B]',
                    errors.name
                      ? 'border-[#EE464C] bg-[#FFF5F5] focus:border-[#EE464C]'
                      : 'border-[#E2E8F0] bg-white focus:border-[#064343]'
                  )}
                />
                {errors.name && (
                  <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1">
                    {errors.name}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-[1680px]:gap-4">
                <div className="space-y-1 min-[1680px]:space-y-1.5">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                    Đối tượng áp dụng <span className="text-[#EE464C]">*</span>
                  </label>
                  <Select
                    value={formData.targetRole}
                    disabled={isReadOnly}
                    onValueChange={(val) => handleRoleChange(val as TargetRole)}
                  >
                    <SelectTrigger
                      className={cn(
                        'w-full h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-white border border-[#E2E8F0] rounded-[8px] text-[13px] min-[1680px]:text-[14px] text-[#202939] focus:border-[#064343]',
                        isReadOnly && 'bg-slate-100 cursor-not-allowed'
                      )}
                    >
                      <SelectValue placeholder="Chọn" />
                    </SelectTrigger>
                    <SelectContent className="bg-white border-[#E2E8F0] shadow-lg rounded-lg">
                      <SelectItem value="TRAINER" className="text-[13px] min-[1680px]:text-[14px] py-2 cursor-pointer">
                        {TARGET_ROLE_LABELS.TRAINER}
                      </SelectItem>
                      <SelectItem value="RECEPTIONIST" className="text-[13px] min-[1680px]:text-[14px] py-2 cursor-pointer">
                        {TARGET_ROLE_LABELS.RECEPTIONIST}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1 min-[1680px]:space-y-1.5">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                    Ngày hiệu lực <span className="text-[#EE464C]">*</span>
                  </label>
                  <div
                    className={cn(
                      'h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] border transition-colors flex items-center justify-between',
                      isReadOnly && 'bg-slate-100 cursor-not-allowed',
                      errors.effectiveDate
                        ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                        : 'border-[#E2E8F0] bg-white focus-within:border-[#064343]'
                    )}
                  >
                    <input
                      type="date"
                      value={formData.effectiveDate}
                      disabled={isReadOnly}
                      onFocus={() => clearError('effectiveDate')}
                      onChange={(e) => {
                        clearError('effectiveDate');
                        setFormData((prev) => ({ ...prev, effectiveDate: e.target.value }));
                      }}
                      className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] outline-none cursor-pointer disabled:cursor-not-allowed"
                    />
                    <Calendar className="w-4 h-4 text-[#64748B] pointer-events-none shrink-0" />
                  </div>
                  {errors.effectiveDate && (
                    <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1">
                      {errors.effectiveDate}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-3 min-[1680px]:space-y-4">
              <h3 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase border-b border-[#F1F5F9] pb-2">
                2. Lương cơ bản &amp; Ca chuẩn
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-[1680px]:gap-4">
                <div className="space-y-1 min-[1680px]:space-y-1.5">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                    Lương cơ bản / ca (VNĐ) <span className="text-[#EE464C]">*</span>
                  </label>
                  <div
                    className={cn(
                      'h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] border transition-colors flex items-center justify-between',
                      isReadOnly && 'bg-slate-100 cursor-not-allowed',
                      errors.baseRate
                        ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                        : 'border-[#E2E8F0] bg-white focus-within:border-[#064343]'
                    )}
                  >
                    <input
                      type="number"
                      min={0}
                      step={50000}
                      value={formData.baseRate}
                      disabled={isReadOnly}
                      onFocus={() => clearError('baseRate')}
                      onChange={(e) => {
                        clearError('baseRate');
                        setFormData((prev) => ({
                          ...prev,
                          baseRate: Number(e.target.value) || 0,
                        }));
                      }}
                      className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] outline-none disabled:cursor-not-allowed font-medium"
                    />
                    <div className="flex items-center gap-2 pl-2 select-none shrink-0">
                      <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                      <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">
                        VND
                      </span>
                    </div>
                  </div>
                  {errors.baseRate && (
                    <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1">
                      {errors.baseRate}
                    </p>
                  )}
                </div>

                <div className="space-y-1 min-[1680px]:space-y-1.5">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                    Số ca chuẩn trong tháng (ca) <span className="text-[#EE464C]">*</span>
                  </label>
                  <div
                    className={cn(
                      'w-full h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] border flex items-center justify-between transition-colors',
                      isReadOnly && 'bg-slate-100 cursor-not-allowed',
                      errors.standardWorkDays
                        ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                        : 'border-[#E2E8F0] bg-white focus-within:border-[#064343]'
                    )}
                  >
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={formData.standardWorkDays}
                      disabled={isReadOnly}
                      onFocus={() => clearError('standardWorkDays')}
                      onChange={(e) => {
                        clearError('standardWorkDays');
                        setFormData((prev) => ({
                          ...prev,
                          standardWorkDays: Number(e.target.value) || 0,
                        }));
                      }}
                      className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] outline-none disabled:cursor-not-allowed disabled:text-[#64748B]"
                    />
                    <NumberStepper disabled={isReadOnly} className="ml-1.5" />
                  </div>
                  <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] mt-1">
                    Mặc định 26 ca/tháng; các ca được phân công bổ sung cộng thẳng theo đơn giá ca.
                  </p>
                  {errors.standardWorkDays && (
                    <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1">
                      {errors.standardWorkDays}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-3 min-[1680px]:space-y-4">
              <h3 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase border-b border-[#F1F5F9] pb-2">
                3. Thù lao dạy PT & Hoa hồng
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-[1680px]:gap-4">
                <div className="space-y-1 min-[1680px]:space-y-1.5">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                    % Thù lao mỗi buổi dạy PT
                  </label>
                  <div
                    className={cn(
                      'h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] border transition-colors flex items-center justify-between',
                      (isReadOnly || isTrainerDisabled) && 'bg-slate-100 cursor-not-allowed',
                      errors.pricePerPtSession
                        ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                        : 'border-[#E2E8F0] bg-white focus-within:border-[#064343]'
                    )}
                  >
                    <input
                      type="number"
                      min={0}
                      max={70}
                      step={5}
                      value={formData.pricePerPtSession}
                      disabled={isReadOnly || isTrainerDisabled}
                      onFocus={() => clearError('pricePerPtSession')}
                      onChange={(e) => {
                        clearError('pricePerPtSession');
                        setFormData((prev) => ({
                          ...prev,
                          pricePerPtSession: Number(e.target.value) || 0,
                        }));
                      }}
                      className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] outline-none disabled:cursor-not-allowed font-medium"
                    />
                    <NumberStepper disabled={isReadOnly || isTrainerDisabled} className="ml-1.5" />
                    <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#064343] shrink-0 ml-2">
                      %
                    </span>
                  </div>
                  <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] mt-1">
                    {isTrainerDisabled
                      ? 'Không áp dụng cho vị trí Lễ tân.'
                      : 'Tỷ lệ trích trả cho HLV theo giá thực tế mỗi buổi dạy PT.'}
                  </p>
                  {errors.pricePerPtSession && (
                    <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1">
                      {errors.pricePerPtSession}
                    </p>
                  )}
                </div>

                <div className="space-y-1 min-[1680px]:space-y-1.5">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                    % Hoa hồng bán gói tập
                  </label>
                  <div
                    className={cn(
                      'h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] border transition-colors flex items-center justify-between',
                      isReadOnly && 'bg-slate-100 cursor-not-allowed',
                      errors.salesCommissionPercent
                        ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                        : 'border-[#E2E8F0] bg-white focus-within:border-[#064343]'
                    )}
                  >
                    <input
                      type="number"
                      min={0}
                      max={20}
                      step={0.5}
                      value={formData.salesCommissionPercent}
                      disabled={isReadOnly}
                      onFocus={() => clearError('salesCommissionPercent')}
                      onChange={(e) => {
                        clearError('salesCommissionPercent');
                        setFormData((prev) => ({
                          ...prev,
                          salesCommissionPercent: Number(e.target.value) || 0,
                        }));
                      }}
                      className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] outline-none disabled:cursor-not-allowed font-medium"
                    />
                    <NumberStepper disabled={isReadOnly} className="ml-1.5" />
                    <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#064343] shrink-0 ml-2">
                      %
                    </span>
                  </div>
                  <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] mt-1">
                    Tỷ lệ trích thưởng trực tiếp từ giá trị hợp đồng gói tập nhân viên bán được.
                  </p>
                  {errors.salesCommissionPercent && (
                    <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1">
                      {errors.salesCommissionPercent}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 min-w-[76px] min-[1680px]:min-w-[80px] bg-white border border-[#E2E8F0] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center disabled:opacity-50"
            >
              <span>{lockedInUse ? 'Đóng' : 'Hủy'}</span>
            </button>

            {!lockedInUse && (
              <button
                type="submit"
                disabled={isSubmitting}
                className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 min-w-[110px] min-[1680px]:min-w-[120px] bg-[#064343] hover:bg-[#053737] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] text-white transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <FolderOpenIcon className="w-4 h-4 text-white" />
                    <span>{isEdit ? 'Lưu thay đổi' : 'Tạo công thức'}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

export default SalaryFormulaFormDialog;

