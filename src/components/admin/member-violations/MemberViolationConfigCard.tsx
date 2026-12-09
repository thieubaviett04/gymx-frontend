'use client';

import React, { useMemo } from 'react';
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
import type { PenaltyRuleLookupItem } from '@/types';
import type { MemberSummary } from '@/types/member';
import { StaffPerformerSelect, useIsDeskReceptionistAccount } from '@/components/shared';
import { formatSuggestedViolationPolicy } from '@/types/memberViolation';
import { MemberViolationEvidenceInput } from './detail/MemberViolationEvidenceInput';

export interface MemberViolationFormData {
  memberId: string;
  penaltyRuleId: string;
  fineAmount: number;
  occurredAt: string;
  evidenceUrl: string;
  note: string;
  recordedBy: string;
}

interface MemberViolationConfigCardProps {
  formData: MemberViolationFormData;
  onChangeField: <K extends keyof MemberViolationFormData>(
    field: K,
    value: MemberViolationFormData[K]
  ) => void;
  members: MemberSummary[];
  penaltyRules: PenaltyRuleLookupItem[];
  errors: Record<string, string>;
  onClearError: (field: string) => void;
  onClearAllErrors?: () => void;
  statsText?: React.ReactNode;
  onSubmit: (e: React.FormEvent) => void;
  onReset: () => void;
  isSubmitting?: boolean;
  submitLabel?: string;
}

export function MemberViolationConfigCard({
  formData,
  onChangeField,
  members,
  penaltyRules,
  errors,
  onClearError,
  onClearAllErrors,
  statsText,
  onSubmit,
  onReset,
  isSubmitting = false,
  submitLabel = 'Gửi ghi nhận',
}: MemberViolationConfigCardProps) {
  const isDeskAccount = useIsDeskReceptionistAccount();
  const clearErrors = () => {
    if (onClearAllErrors) onClearAllErrors();
  };

  const selectedMember = useMemo(
    () => members.find((member) => member.id === formData.memberId),
    [members, formData.memberId]
  );

  const previousViolationCount = selectedMember ? Math.max(0, selectedMember.violationCount ?? 0) : null;
  const suggestedPolicy = selectedMember
    ? (selectedMember.suggestedViolationPolicy || '').toUpperCase()
    : null;

  const filteredRules = useMemo(() => {
    return penaltyRules.filter((rule) => {
      const raw = rule.targetAudience ?? (rule as { violationType?: string }).violationType ?? '';
      return String(raw).trim().toUpperCase() === 'MEMBER';
    });
  }, [penaltyRules]);

  const handleSelectRule = (ruleId: string) => {
    clearErrors();
    onClearError('penaltyRuleId');
    onChangeField('penaltyRuleId', ruleId);
    const matched = filteredRules.find((rule) => rule.id === ruleId);
    if (matched) {
      onChangeField('fineAmount', matched.fineAmount || 0);
    }
  };

  const countValueText = !selectedMember
    ? '—'
    : `${previousViolationCount ?? 0} lần`;

  const policyValueText =
    selectedMember && suggestedPolicy
      ? formatSuggestedViolationPolicy(suggestedPolicy)
      : '—';

  const policyTextClass = selectedMember
    ? 'text-[#202939] font-normal'
    : 'text-[#64748B] font-normal';

  return (
    <div className="bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 pt-4 min-[1680px]:pt-6 pb-5 min-[1680px]:pb-7 shadow-xs space-y-4 min-[1680px]:space-y-5 relative overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-[1680px]:gap-4 pb-2.5 min-[1680px]:pb-3 border-b border-[#F1F5F9]">
        <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
          <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none pointer-events-none" />
          <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
            Ghi nhận vi phạm hội viên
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
        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0" onClick={clearErrors}>
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
            Hội viên <span className="text-[#EE0033]">*</span>
          </label>
          <Select
            key={`member-${formData.memberId || 'empty'}`}
            value={formData.memberId || undefined}
            onValueChange={(val) => {
              clearErrors();
              onClearError('memberId');
              onChangeField('memberId', val);
            }}
          >
            <SelectTrigger
              onFocus={clearErrors}
              className={cn(
                'h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] text-[13px] min-[1680px]:text-[14px] text-[#202939] cursor-pointer transition-colors',
                errors.memberId
                  ? 'border-[#EE464C] bg-[#FFF5F5] focus:border-[#EE464C] focus:ring-1 focus:ring-[#EE464C]'
                  : 'border-slate-200 bg-slate-50 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]'
              )}
            >
              <SelectValue placeholder="Chọn hội viên" />
            </SelectTrigger>
            <SelectContent className="bg-white border-[#E2E8F0] shadow-md z-50 max-h-[300px]">
              {members.map((member) => (
                <SelectItem
                  key={member.id}
                  value={member.id}
                  className="text-[12.5px] min-[1680px]:text-[13px] cursor-pointer"
                >
                  {member.fullName} · {member.memberCode}
                  {member.phoneNumber ? ` · ${member.phoneNumber}` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.memberId && (
            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5">
              {errors.memberId}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
            Số lần đã vi phạm
          </label>
          <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center">
            <input
              type="text"
              readOnly
              value={countValueText}
              className={cn(
                'w-full bg-transparent text-[13px] min-[1680px]:text-[14px] outline-none cursor-default truncate font-normal',
                selectedMember ? 'text-[#202939]' : 'text-[#64748B]'
              )}
            />
          </div>
        </div>

        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
            Mức xử lý lần này
          </label>
          <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center">
            <input
              type="text"
              readOnly
              value={policyValueText}
              className={cn(
                'w-full bg-transparent text-[13px] min-[1680px]:text-[14px] outline-none cursor-default truncate',
                policyTextClass
              )}
            />
          </div>
        </div>

        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0" onClick={clearErrors}>
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
            Nội quy vi phạm <span className="text-[#EE0033]">*</span>
          </label>
          <Select
            key={`rule-${formData.penaltyRuleId || 'empty'}`}
            value={formData.penaltyRuleId || undefined}
            onValueChange={handleSelectRule}
          >
            <SelectTrigger
              onFocus={clearErrors}
              className={cn(
                'h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] text-[13px] min-[1680px]:text-[14px] text-[#202939] cursor-pointer transition-colors',
                errors.penaltyRuleId
                  ? 'border-[#EE464C] bg-[#FFF5F5] focus:border-[#EE464C] focus:ring-1 focus:ring-[#EE464C]'
                  : 'border-slate-200 bg-slate-50 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]'
              )}
            >
              <SelectValue placeholder="Chọn nội quy" />
            </SelectTrigger>
            <SelectContent className="bg-white border-[#E2E8F0] shadow-md z-50 max-h-[300px]">
              {filteredRules.length === 0 ? (
                <div className="px-3 py-2 text-[12.5px] text-[#64748B] select-none">
                  Chưa có nội quy nào dành cho hội viên
                </div>
              ) : (
                filteredRules.map((rule) => (
                  <SelectItem
                    key={rule.id}
                    value={rule.id}
                    className="text-[12.5px] min-[1680px]:text-[13px] cursor-pointer"
                  >
                    {rule.name}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
          {errors.penaltyRuleId && (
            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5">
              {errors.penaltyRuleId}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0" onClick={clearErrors}>
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
            Ngày vi phạm <span className="text-[#EE0033]">*</span>
          </label>
          <DatePicker
            value={formData.occurredAt}
            onChange={(val) => {
              clearErrors();
              onClearError('occurredAt');
              onChangeField('occurredAt', val);
            }}
            error={Boolean(errors.occurredAt)}
            onFocus={clearErrors}
            disabledDays={(date) => date > new Date()}
            className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px]"
          />
          {errors.occurredAt && (
            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5">
              {errors.occurredAt}
            </p>
          )}
        </div>

        <StaffPerformerSelect
          label="Người ghi nhận"
          positions="RECEPTIONIST"
          value={formData.recordedBy}
          onChange={(val) => {
            clearErrors();
            onClearError('recordedBy');
            onChangeField('recordedBy', val);
          }}
          required={isDeskAccount}
          error={errors.recordedBy}
          onFocusField={clearErrors}
        />

        <MemberViolationEvidenceInput
          value={formData.evidenceUrl}
          error={errors.evidenceUrl}
          onChange={(val) => onChangeField('evidenceUrl', val)}
          onClearError={() => onClearError('evidenceUrl')}
          onFocusField={clearErrors}
        />

        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0 md:col-span-2" onClick={clearErrors}>
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
            Ghi chú
          </label>
          <div
            className={cn(
              'h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] flex items-center transition-colors border',
              errors.note
                ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                : 'border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
            )}
          >
            <input
              type="text"
              maxLength={500}
              value={formData.note}
              onFocus={clearErrors}
              onChange={(e) => {
                clearErrors();
                onClearError('note');
                onChangeField('note', e.target.value);
              }}
              placeholder="Nhập ghi chú hoặc đề xuất xử lý..."
              className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 outline-none font-normal truncate"
            />
          </div>
          {errors.note && (
            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5">
              {errors.note}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default MemberViolationConfigCard;
