'use client';

import React, { useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { ConfirmDialog, Dialog, EditPencilIcon, Input } from '@/components/ui';
import type { MemberViolationPolicy } from '@/types/memberViolation';

export type ReviewDialogAction = 'approve' | 'reject' | null;

interface MemberViolationReviewDialogProps {
  action: ReviewDialogAction;
  item: {
    violationCode?: string;
    memberName: string;
  };
  recommendedPolicy: MemberViolationPolicy;
  offenseNumber: number;
  isSubmitting: boolean;
  approveButtonLabel?: string;
  onClose: () => void;
  onConfirmApprove: (suspensionDays: number | null) => void;
  onConfirmReject: () => void;
}

export function MemberViolationReviewDialog({
  action,
  item,
  recommendedPolicy,
  offenseNumber,
  isSubmitting,
  approveButtonLabel = 'Phê duyệt',
  onClose,
  onConfirmApprove,
  onConfirmReject,
}: MemberViolationReviewDialogProps) {
  const [suspensionDays, setSuspensionDays] = useState<string>('7');
  const [daysError, setDaysError] = useState<string>('');

  if (!action) return null;

  if (action === 'reject') {
    return (
      <ConfirmDialog
        isOpen
        onClose={onClose}
        onConfirm={onConfirmReject}
        type="danger"
        size="sm"
        title="Từ chối biên bản"
        description={
          <span>
            Bạn có chắc muốn từ chối biên bản{' '}
            <strong className="font-semibold text-[#064343]">{item.violationCode}</strong> của hội viên{' '}
            <strong className="font-semibold text-[#064343]">{item.memberName}</strong>?
          </span>
        }
        cancelText="Không"
        confirmText="Từ chối"
        isLoading={isSubmitting}
      />
    );
  }

  if (recommendedPolicy === 'BAN') {
    return (
      <ConfirmDialog
        isOpen
        onClose={onClose}
        onConfirm={() => onConfirmApprove(null)}
        type="danger"
        size="sm"
        title="Khóa tài khoản hội viên"
        description={
          <span>
            Hội viên <strong className="font-semibold text-[#064343]">{item.memberName}</strong> đã vi phạm lần{' '}
            {offenseNumber}. Thao tác này sẽ khóa tài khoản và toàn bộ hợp đồng hiện có.
          </span>
        }
        cancelText="Hủy"
        confirmText={approveButtonLabel}
        isLoading={isSubmitting}
      />
    );
  }

  if (recommendedPolicy !== 'SUSPEND') {
    return (
      <ConfirmDialog
        isOpen
        onClose={onClose}
        onConfirm={() => onConfirmApprove(null)}
        type="primary"
        size="sm"
        title="Phê duyệt biên bản"
        description={
          <span>
            Phê duyệt biên bản{' '}
            <strong className="font-semibold text-[#064343]">{item.violationCode}</strong> ở mức nhắc nhở vi phạm cho hội viên{' '}
            <strong className="font-semibold text-[#064343]">{item.memberName}</strong>?
          </span>
        }
        cancelText="Hủy"
        confirmText={approveButtonLabel}
        isLoading={isSubmitting}
      />
    );
  }

  const handleConfirmSuspend = () => {
    const parsedDays = Number(suspensionDays);
    if (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > 365) {
      setDaysError('Số ngày ngưng dịch vụ phải từ 1 đến 365 ngày.');
      return;
    }
    setDaysError('');
    onConfirmApprove(parsedDays);
  };

  return (
    <Dialog
      isOpen
      onClose={() => !isSubmitting && onClose()}
      size="md"
      showCloseButton={false}
      className="max-w-[460px] w-full p-0 overflow-visible shadow-[0px_8px_30px_rgba(0,0,0,0.12)] border border-[#E2E8F0] rounded-[16px] bg-white"
    >
      <div className="flex items-start justify-between gap-4 px-5 py-3.5 min-[1680px]:px-6 min-[1680px]:pt-5 min-[1680px]:pb-4 border-b border-[#F1F5F9]">
        <div>
          <h3 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-tight">
            Xác nhận ngưng dịch vụ
          </h3>
          <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] mt-1">
            Tạm ngưng dịch vụ cho hội viên{' '}
            <span className="font-semibold text-[#064343]">{item.memberName}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer disabled:opacity-50"
          aria-label="Đóng"
        >
          <X className="w-5 h-5 text-[#64748B]" />
        </button>
      </div>

      <div className="p-5 min-[1680px]:p-6 space-y-3 min-[1680px]:space-y-4">
        <div className="space-y-1.5">
          <Input
            type="number"
            min={1}
            max={365}
            step={1}
            required
            placeholder="Nhập số ngày"
            label="Số ngày ngưng dịch vụ"
            labelClassName="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50]"
            value={suspensionDays}
            onChange={(event) => {
              setSuspensionDays(event.target.value);
              if (daysError) setDaysError('');
            }}
            error={daysError || undefined}
            className="h-[38px] min-[1680px]:h-[42px] bg-slate-50 focus:bg-white text-[13px] min-[1680px]:text-[14px] tabular-nums"
          />
        </div>
      </div>

      <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-5 min-[1680px]:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 rounded-b-[16px]">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-white border border-[#E2E8F0] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
        >
          Đóng
        </button>
        <button
          type="button"
          disabled={isSubmitting}
          onClick={handleConfirmSuspend}
          className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
        >
          {isSubmitting ? (
            <Loader2 className="w-4 h-4 animate-spin text-white shrink-0" />
          ) : (
            <EditPencilIcon className="w-4 h-4 shrink-0" color="#FFFFFF" />
          )}
          <span>{isSubmitting ? 'Đang xử lý...' : approveButtonLabel}</span>
        </button>
      </div>
    </Dialog>
  );
}
