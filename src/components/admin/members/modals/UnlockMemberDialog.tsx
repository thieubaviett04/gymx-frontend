'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { DatePicker, Dialog } from '@/components/ui';
import type { MemberDetail } from '@/types/member';

interface UnlockMemberDialogProps {
  isOpen: boolean;
  member: MemberDetail;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (effectiveDate: string) => Promise<void>;
}

function getTodayLocalStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function UnlockMemberDialog({
  isOpen,
  member,
  isSubmitting,
  onClose,
  onConfirm,
}: UnlockMemberDialogProps) {
  const minIso =
    member.violationSuspendedFrom?.slice(0, 10) ??
    member.activePackage?.frozenFrom?.slice(0, 10) ??
    null;
  const maxIso =
    member.violationSuspendedUntil?.slice(0, 10) ??
    member.activePackage?.frozenUntil?.slice(0, 10) ??
    null;

  const [unlockDate, setUnlockDate] = useState<string>(() => {
    const today = getTodayLocalStr();
    if (minIso && today < minIso) return minIso;
    if (maxIso && today > maxIso) return maxIso;
    return today;
  });
  const [dateError, setDateError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleConfirm = async () => {
    if (!unlockDate) {
      setDateError('Vui lòng chọn ngày mở khóa.');
      return;
    }
    if (minIso && unlockDate < minIso) {
      setDateError('Ngày mở khóa không được trước ngày bắt đầu tạm khóa.');
      return;
    }
    if (maxIso && unlockDate > maxIso) {
      setDateError('Ngày mở khóa không được vượt quá ngày kết thúc tạm khóa.');
      return;
    }

    setDateError(null);
    await onConfirm(unlockDate);
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={() => !isSubmitting && onClose()}
      size="md"
      showCloseButton={false}
      className="max-w-[460px] w-full p-0 overflow-visible shadow-[0px_8px_30px_rgba(0,0,0,0.12)] border border-[#E2E8F0] rounded-[16px] bg-white"
    >
      <div className="flex items-start justify-between gap-4 px-5 py-3.5 min-[1680px]:px-6 min-[1680px]:pt-5 min-[1680px]:pb-4 border-b border-[#F1F5F9]">
        <div>
          <h3 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-tight">
            Xác nhận mở khóa
          </h3>
          <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] mt-1">
            Chọn ngày mở khóa tài khoản cho hội viên {member.fullName}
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
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
            Ngày mở khóa <span className="text-red-500">*</span>
          </label>
          <DatePicker
            value={unlockDate}
            onChange={(val) => {
              setUnlockDate(val || getTodayLocalStr());
              if (dateError) setDateError(null);
            }}
            className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px]"
            disabledDays={(date) => {
              const y = date.getFullYear();
              const m = String(date.getMonth() + 1).padStart(2, '0');
              const d = String(date.getDate()).padStart(2, '0');
              const iso = `${y}-${m}-${d}`;
              if (minIso && iso < minIso) return true;
              if (maxIso && iso > maxIso) return true;
              return false;
            }}
          />
          {dateError && (
            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] leading-none pt-1">
              {dateError}
            </p>
          )}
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
          onClick={handleConfirm}
          className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white transition-colors cursor-pointer disabled:opacity-50"
        >
          {isSubmitting ? 'Đang xử lý...' : 'Xác nhận mở khóa'}
        </button>
      </div>
    </Dialog>
  );
}
