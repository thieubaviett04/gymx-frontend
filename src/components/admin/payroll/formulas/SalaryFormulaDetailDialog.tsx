'use client';

import React, { useState, useEffect } from 'react';
import { X, ShieldAlert, Loader2, Power } from 'lucide-react';
import {
  Badge,
  DatePicker,
  EditPencilIcon,
  FolderOpenIcon,
  InfoItem,
  NumberStepper,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tabs,
  TrashBinIcon,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import { formatDate, formatDateTime, formatVND } from '@/lib/utils/formatters';
import { parseSalaryFormulaBackendError } from '@/lib/utils/error-helper';
import type {
  SalaryFormulaDto,
  TargetRole,
  UpdateSalaryFormulaRequest,
} from '@/types/payroll';
import {
  TARGET_ROLE_LABELS,
} from '@/types/payroll';

interface SalaryFormulaDetailDialogProps {
  isOpen: boolean;
  onClose: () => void;
  formula: SalaryFormulaDto | null;
  initialIsEditing?: boolean;
  onSave?: (id: string, payload: UpdateSalaryFormulaRequest) => Promise<void> | void;
  onDeactivate?: (formula: SalaryFormulaDto) => void;
  onDelete?: (formula: SalaryFormulaDto) => void;
  isSubmitting?: boolean;
}

const DETAIL_TABS = [{ id: 'general', label: 'Thông tin chung' }];

export function SalaryFormulaDetailDialog({
  isOpen,
  onClose,
  formula,
  initialIsEditing = false,
  onSave,
  onDeactivate,
  onDelete,
  isSubmitting = false,
}: SalaryFormulaDetailDialogProps) {
  const [isEditing, setIsEditing] = useState(initialIsEditing);

  const [formData, setFormData] = useState<UpdateSalaryFormulaRequest>({
    name: '',
    targetRole: 'TRAINER',
    baseRateType: 'PER_SHIFT',
    baseRate: 0,
    standardWorkDays: 26,
    pricePerPtSession: 0,
    salesCommissionPercent: 10,
    effectiveDate: '',
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (formula) {
      setFormData({
        name: formula.name,
        targetRole: formula.targetRole,
        baseRateType: 'PER_SHIFT',
        baseRate: formula.baseRate,
        standardWorkDays: formula.standardWorkDays || 26,
        pricePerPtSession: formula.pricePerPtSession,
        salesCommissionPercent: formula.salesCommissionPercent,
        effectiveDate: formula.effectiveDate?.split('T')[0] || '',
      });
      setFormErrors({});
    }
  }, [formula]);

  useEffect(() => {
    if (isOpen) {
      setIsEditing(initialIsEditing && formula?.status === 'ACTIVE');
    }
  }, [isOpen, initialIsEditing, formula?.status]);

  if (!isOpen || !formula) return null;

  const isActive = formula.status === 'ACTIVE';

  const clearError = (field: string) => {
    if (formErrors[field]) {
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Vui lòng nhập tên công thức tính lương.';
    }
    if (!formData.effectiveDate) {
      newErrors.effectiveDate = 'Vui lòng chọn ngày hiệu lực.';
    }
    if (formData.baseRate < 0) {
      newErrors.baseRate = 'Mức lương cơ bản mỗi ca không được âm.';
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

    setFormErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formula || !onSave || isSubmitting) return;
    if (!validateForm()) return;
    try {
      await onSave(formula.id, {
        ...formData,
        name: formData.name.trim(),
        baseRateType: 'PER_SHIFT',
        pricePerPtSession: formData.targetRole === 'RECEPTIONIST' ? 0 : formData.pricePerPtSession,
      });
    } catch (err: unknown) {
      const { fieldErrors } = parseSalaryFormulaBackendError(err);
      if (Object.keys(fieldErrors).length > 0) {
        setFormErrors((prev) => ({ ...prev, ...fieldErrors }));
      }
    }
  };

  const handleCancelEdit = () => {
    if (isSubmitting) return;
    if (formula) {
      setFormData({
        name: formula.name,
        targetRole: formula.targetRole,
        baseRateType: 'PER_SHIFT',
        baseRate: formula.baseRate,
        standardWorkDays: formula.standardWorkDays || 26,
        pricePerPtSession: formula.pricePerPtSession,
        salesCommissionPercent: formula.salesCommissionPercent,
        effectiveDate: formula.effectiveDate?.split('T')[0] || '',
      });
    }
    setFormErrors({});
    if (initialIsEditing) {
      onClose();
    } else {
      setIsEditing(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Chỉnh sửa chính sách lương' : 'Chi tiết chính sách lương'}
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[620px] min-[1680px]:w-[680px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
      >
        <div className="pt-4 pb-3 min-[1680px]:pt-6 min-[1680px]:pb-4 pr-4 sm:pr-6 pl-0 flex items-center justify-between shrink-0 bg-white border-b border-[#F1F5F9]">
          <div className="flex items-center min-h-[24px] min-[1680px]:min-h-[28px] border-l-[4px] border-[#064343] pl-4 min-[1680px]:pl-5 min-w-0">
            <h2 className="text-[17px] min-[1680px]:text-[22px] font-bold text-[#011010] leading-tight tracking-[-0.025em] py-0.5">
              {isEditing ? 'Chỉnh sửa chính sách lương' : 'Chi tiết chính sách lương'}
            </h2>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] hidden sm:inline">Trạng thái:</span>
              <Badge variant={isActive ? 'active' : 'inactive'}>
                {isActive ? 'Đang áp dụng' : 'Ngừng áp dụng'}
              </Badge>
            </div>

            <div className="hidden sm:block w-[1px] h-4 bg-[#E2E8F0]" />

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
        </div>

        <div className="px-4 sm:px-5 min-[1680px]:px-6 py-3 min-[1680px]:py-5 shrink-0 bg-white">
          <Tabs
            tabs={DETAIL_TABS}
            activeTab="general"
            onChange={() => {}}
            className="gap-1.5 min-[1680px]:gap-2"
          />
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-5 min-[1680px]:px-6 pt-1 pb-6 min-[1680px]:pb-8 space-y-5 min-[1680px]:space-y-8">
          {formula.inUse && (
            <div className="p-3 min-[1680px]:p-3.5 bg-amber-50 border border-amber-200 rounded-[8px] flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-[12px] min-[1680px]:text-[13px] text-amber-800 leading-snug">
                <strong className="font-semibold">Công thức đang được áp dụng:</strong> Công thức này đã được sử dụng trong kỳ tính lương đã chốt và bị khóa chỉnh sửa để bảo đảm tính nhất quán dữ liệu kế toán.
              </div>
            </div>
          )}

          {!isEditing ? (
            <>
              <div className="bg-white rounded-xl">
                <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
                  <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    THÔNG TIN CÔNG THỨC LƯƠNG
                  </h4>
                </div>

                <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-7">
                  <InfoItem
                    label="Tên công thức"
                    value={formula.name}
                    className="sm:col-span-3"
                  />

                  <InfoItem
                    label="Đối tượng áp dụng"
                    value={TARGET_ROLE_LABELS[formula.targetRole] || formula.targetRole}
                  />

                  <InfoItem
                    label="Hình thức lương"
                    value="Lương theo ca"
                  />

                  <InfoItem
                    label="Mức lương cơ bản"
                    value={`${formatVND(formula.baseRate)} /ca`}
                    isHighlight
                  />

                  <InfoItem
                    label="Số ca chuẩn"
                    value={`${formula.standardWorkDays} ca/tháng`}
                  />

                  <InfoItem
                    label="Thù lao dạy PT"
                    value={
                      formula.targetRole === 'RECEPTIONIST'
                        ? 'Không áp dụng'
                        : `${formula.pricePerPtSession}% / buổi`
                    }
                  />

                  <InfoItem
                    label="Hoa hồng bán gói"
                    value={`${formula.salesCommissionPercent}%`}
                  />

                  <InfoItem
                    label="Ngày hiệu lực"
                    value={formatDate(formula.effectiveDate)}
                  />

                  <InfoItem
                    label="Người tạo"
                    value={formula.creatorName || 'Admin GymX Master'}
                  />

                  {formula.createdAt && (
                    <InfoItem
                      label="Thời gian tạo"
                      value={formatDateTime(formula.createdAt)}
                    />
                  )}
                </div>
              </div>
            </>
          ) : (
            <form onSubmit={handleSave} noValidate className="space-y-5 min-[1680px]:space-y-8">
              <div className="bg-white rounded-xl">
                <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
                  <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    THÔNG TIN CHÍNH SÁCH
                  </h4>
                </div>

                <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 gap-x-4 min-[1680px]:gap-x-6 gap-y-3.5 min-[1680px]:gap-y-5">
                  <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                    <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                      Tên công thức tính lương <span className="text-[#EE0033]">*</span>
                    </label>
                    <div
                      className={cn(
                        'h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border rounded-[8px] flex items-center transition-all',
                        formErrors.name
                          ? 'border-red-400 bg-red-50/20'
                          : 'border-slate-200 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]',
                        formula.inUse && 'bg-slate-100 cursor-not-allowed select-none'
                      )}
                    >
                      <input
                        type="text"
                        value={formData.name}
                        disabled={formula.inUse || isSubmitting}
                        onFocus={() => clearError('name')}
                        onChange={(e) => {
                          clearError('name');
                          setFormData((prev) => ({ ...prev, name: e.target.value }));
                        }}
                        placeholder="Nhập tên công thức"
                        className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 outline-none disabled:cursor-not-allowed disabled:text-[#94A3B8]"
                      />
                    </div>
                    {formErrors.name && (
                      <p className="text-xs text-red-500 mt-0.5 animate-in fade-in duration-200">
                        {formErrors.name}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                    <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                      Đối tượng áp dụng <span className="text-[#EE0033]">*</span>
                    </label>
                    <Select
                      value={formData.targetRole}
                      disabled={formula.inUse || isSubmitting}
                      onValueChange={(val) => {
                        clearError('targetRole');
                        setFormData((prev) => ({
                          ...prev,
                          targetRole: val as TargetRole,
                          pricePerPtSession: val === 'RECEPTIONIST' ? 0 : prev.pricePerPtSession,
                        }));
                      }}
                    >
                      <SelectTrigger
                        disabled={formula.inUse || isSubmitting}
                        className={cn(
                          'h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px] bg-slate-50 px-3 min-[1680px]:px-3.5 text-[13px] min-[1680px]:text-[14px] text-[#202939] shadow-none data-[placeholder]:text-slate-400 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]',
                          formErrors.targetRole ? 'border-red-400 bg-red-50/20' : 'border-slate-200',
                          formula.inUse && 'cursor-not-allowed opacity-60 bg-slate-100'
                        )}
                      >
                        <SelectValue placeholder="Chọn đối tượng" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="TRAINER">{TARGET_ROLE_LABELS.TRAINER}</SelectItem>
                        <SelectItem value="RECEPTIONIST">{TARGET_ROLE_LABELS.RECEPTIONIST}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                    <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                      Hình thức lương
                    </label>
                    <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-100 border border-slate-200 rounded-[8px] flex items-center cursor-not-allowed select-none">
                      <span className="text-[13px] min-[1680px]:text-[14px] text-[#64748B] truncate">
                        Lương theo ca
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                    <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                      Lương cơ bản / ca <span className="text-[#EE0033]">*</span>
                    </label>
                    <div
                      className={cn(
                        'h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border rounded-[8px] flex items-center justify-between transition-all',
                        formErrors.baseRate
                          ? 'border-red-400 bg-red-50/20'
                          : 'border-slate-200 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]',
                        formula.inUse && 'bg-slate-100 cursor-not-allowed select-none'
                      )}
                    >
                      <input
                        type="number"
                        min={0}
                        step={50000}
                        value={formData.baseRate ? formData.baseRate : ''}
                        disabled={formula.inUse || isSubmitting}
                        onFocus={() => clearError('baseRate')}
                        onChange={(e) => {
                          clearError('baseRate');
                          const rawVal = e.target.value;
                          setFormData((prev) => ({ ...prev, baseRate: rawVal === '' ? 0 : Number(rawVal) }));
                        }}
                        placeholder="Nhập đơn giá mỗi ca"
                        className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 outline-none disabled:cursor-not-allowed disabled:text-[#94A3B8] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <div className="flex items-center gap-2 pl-2 select-none shrink-0">
                        <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                        <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">VND</span>
                      </div>
                    </div>
                    {formErrors.baseRate && (
                      <p className="text-xs text-red-500 mt-0.5 animate-in fade-in duration-200">
                        {formErrors.baseRate}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                    <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                      Số ca chuẩn <span className="text-[#EE0033]">*</span>
                    </label>
                    <div
                      className={cn(
                        'h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 border rounded-[8px] flex items-center justify-between transition-all',
                        formula.inUse
                          ? 'bg-slate-100 border-slate-200 cursor-not-allowed select-none'
                          : formErrors.standardWorkDays
                            ? 'border-red-400 bg-red-50/20'
                            : 'bg-slate-50 border-slate-200 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                      )}
                    >
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={formData.standardWorkDays ? formData.standardWorkDays : ''}
                        disabled={formula.inUse || isSubmitting}
                        onFocus={() => clearError('standardWorkDays')}
                        onChange={(e) => {
                          clearError('standardWorkDays');
                          const rawVal = e.target.value;
                          setFormData((prev) => ({
                            ...prev,
                            standardWorkDays: rawVal === '' ? 0 : Number(rawVal),
                          }));
                        }}
                        placeholder="Nhập số ca chuẩn"
                        className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 outline-none disabled:cursor-not-allowed disabled:text-[#94A3B8] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <div className="flex items-center gap-2 pl-2 shrink-0">
                        <NumberStepper disabled={formula.inUse || isSubmitting} />
                        <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                        <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#064343]">Ca</span>
                      </div>
                    </div>
                    {formErrors.standardWorkDays && (
                      <p className="text-xs text-red-500 mt-0.5 animate-in fade-in duration-200">
                        {formErrors.standardWorkDays}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                    <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                      Thù lao dạy PT {formData.targetRole !== 'RECEPTIONIST' && <span className="text-[#EE0033]">*</span>}
                    </label>
                    <div
                      className={cn(
                        'h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 border rounded-[8px] flex items-center justify-between transition-all',
                        formula.inUse || formData.targetRole === 'RECEPTIONIST'
                          ? 'bg-slate-100 border-slate-200 cursor-not-allowed select-none'
                          : formErrors.pricePerPtSession
                            ? 'border-red-400 bg-red-50/20'
                            : 'bg-slate-50 border-slate-200 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                      )}
                    >
                      {formData.targetRole === 'RECEPTIONIST' ? (
                        <span className="text-[13px] min-[1680px]:text-[14px] text-[#64748B] truncate select-none">
                          Không áp dụng cho Lễ tân
                        </span>
                      ) : (
                        <>
                          <input
                            type="number"
                            min={0}
                            max={70}
                            step={5}
                            value={formData.pricePerPtSession ? formData.pricePerPtSession : ''}
                            disabled={formula.inUse || isSubmitting}
                            onFocus={() => clearError('pricePerPtSession')}
                            onChange={(e) => {
                              clearError('pricePerPtSession');
                              const rawVal = e.target.value;
                              setFormData((prev) => ({
                                ...prev,
                                pricePerPtSession: rawVal === '' ? 0 : Number(rawVal),
                              }));
                            }}
                            placeholder="Nhập từ 0 đến 70"
                            className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 outline-none disabled:cursor-not-allowed disabled:text-[#94A3B8] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          />
                          <div className="flex items-center gap-2 pl-2 shrink-0">
                            <NumberStepper disabled={formula.inUse || isSubmitting} />
                            <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                            <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">%</span>
                          </div>
                        </>
                      )}
                    </div>
                    {formData.targetRole !== 'RECEPTIONIST' && formErrors.pricePerPtSession && (
                      <p className="text-xs text-red-500 mt-0.5 animate-in fade-in duration-200">
                        {formErrors.pricePerPtSession}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                    <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                      Ngày hiệu lực <span className="text-[#EE0033]">*</span>
                    </label>
                    <DatePicker
                      value={formData.effectiveDate}
                      onChange={(val) => {
                        clearError('effectiveDate');
                        setFormData((prev) => ({ ...prev, effectiveDate: val }));
                      }}
                      disabled={formula.inUse || isSubmitting}
                      placeholder="Chọn ngày hiệu lực"
                      error={formErrors.effectiveDate}
                      className="h-[38px] min-[1680px]:h-[42px] rounded-[8px] bg-slate-50 border-slate-200 text-[13px] min-[1680px]:text-[14px]"
                    />
                    {formErrors.effectiveDate && (
                      <p className="text-xs text-red-500 mt-0.5 animate-in fade-in duration-200">
                        {formErrors.effectiveDate}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                    <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                      Hoa hồng bán gói
                    </label>
                    <div
                      className={cn(
                        'h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 border rounded-[8px] flex items-center justify-between transition-all',
                        formula.inUse
                          ? 'bg-slate-100 border-slate-200 cursor-not-allowed select-none'
                          : formErrors.salesCommissionPercent
                            ? 'border-red-400 bg-red-50/20'
                            : 'bg-slate-50 border-slate-200 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                      )}
                    >
                      <input
                        type="number"
                        min={0}
                        max={20}
                        step={0.5}
                        value={formData.salesCommissionPercent ? formData.salesCommissionPercent : ''}
                        disabled={formula.inUse || isSubmitting}
                        onFocus={() => clearError('salesCommissionPercent')}
                        onChange={(e) => {
                          clearError('salesCommissionPercent');
                          const rawVal = e.target.value;
                          setFormData((prev) => ({
                            ...prev,
                            salesCommissionPercent: rawVal === '' ? 0 : Number(rawVal),
                          }));
                        }}
                        placeholder="Nhập từ 0 đến 20"
                        className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 outline-none disabled:cursor-not-allowed disabled:text-[#94A3B8] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <div className="flex items-center gap-2 pl-2 shrink-0">
                        <NumberStepper disabled={formula.inUse || isSubmitting} />
                        <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                        <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">%</span>
                      </div>
                    </div>
                    {formErrors.salesCommissionPercent && (
                      <p className="text-xs text-red-500 mt-0.5 animate-in fade-in duration-200">
                        {formErrors.salesCommissionPercent}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>

        <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 shrink-0">
          {!isEditing ? (
            <>
              <button
                type="button"
                onClick={onClose}
                className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 min-w-[76px] min-[1680px]:min-w-[80px] bg-white border border-[#E2E8F0] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center"
              >
                <span>Đóng</span>
              </button>

              {isActive ? (
                <>
                  {onDeactivate && (
                    <button
                      type="button"
                      onClick={() => onDeactivate(formula)}
                      className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-white border border-[#FECACA] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] text-[#DC2626] hover:bg-red-50 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Power className="w-4 h-4 stroke-[2.2]" />
                      <span>Ngừng áp dụng</span>
                    </button>
                  )}

                  {!formula.inUse && (
                    <button
                      type="button"
                      onClick={() => setIsEditing(true)}
                      className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 min-w-[110px] min-[1680px]:min-w-[120px] bg-[#064343] hover:bg-[#053737] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] text-white transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <EditPencilIcon className="w-4 h-4" color="#FFFFFF" />
                      <span>Chỉnh sửa</span>
                    </button>
                  )}
                </>
              ) : (
                onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(formula)}
                    className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-white border border-red-200 hover:bg-red-50 hover:border-red-300 rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] text-[#EE464C] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <TrashBinIcon className="w-4 h-4 shrink-0" color="#EE464C" />
                    <span>Xóa công thức</span>
                  </button>
                )
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={isSubmitting}
                className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 min-w-[76px] min-[1680px]:min-w-[80px] bg-white border border-[#E2E8F0] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center disabled:opacity-50"
              >
                <span>Hủy</span>
              </button>

              {!formula.inUse && (
                <button
                  type="button"
                  onClick={handleSave}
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
                      <span>Lưu thay đổi</span>
                    </>
                  )}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default SalaryFormulaDetailDialog;
