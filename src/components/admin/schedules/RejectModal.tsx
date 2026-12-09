'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Dialog, Textarea } from '@/components/ui';
import { cn } from '@/lib/utils';

interface RejectModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  isLoading: boolean;
  isRevoke?: boolean;
  employeeName?: string;
  shiftName?: string;
  workDate?: string;
}

function formatDdMmYyyy(dateStr?: string): string {
  if (!dateStr || !dateStr.includes('-')) return dateStr || '—';
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

export function RejectModal({
  open,
  onClose,
  onConfirm,
  isLoading,
  isRevoke = false,
  employeeName,
  shiftName,
  workDate,
}: RejectModalProps) {
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setReason('');
      setReasonError(null);
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setReasonError('Vui lòng nhập lý do.');
      return;
    }
    setReasonError(null);
    onConfirm(reason.trim());
  };

  const subtitleParts = [
    employeeName,
    shiftName,
    workDate ? formatDdMmYyyy(workDate) : undefined,
  ].filter(Boolean);

  return (
    <Dialog
      isOpen={open}
      onClose={() => !isLoading && onClose()}
      size="md"
      showCloseButton={false}
      className="max-w-[460px] w-full p-0 overflow-hidden shadow-[0px_8px_30px_rgba(0,0,0,0.12)] border border-[#E2E8F0] rounded-[16px] bg-white"
    >
      <form onSubmit={handleSubmit} className="w-full">
        <div className="flex items-start justify-between gap-4 px-5 min-[1680px]:px-6 pt-4 min-[1680px]:pt-5 pb-3.5 min-[1680px]:pb-4 border-b border-[#F1F5F9]">
          <div>
            <h3 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-tight">
              {isRevoke ? 'Xác nhận hủy duyệt ca làm' : 'Xác nhận từ chối ca làm'}
            </h3>
            <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] mt-1">
              {subtitleParts.length > 0
                ? subtitleParts.join(' — ')
                : 'Nhập lý do để lưu lịch sử phản hồi cho nhân viên.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5 text-[#64748B]" />
          </button>
        </div>

        <div className="p-5 min-[1680px]:p-6 space-y-1.5">
          <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
            {isRevoke ? 'Lý do hủy duyệt' : 'Lý do từ chối'}{' '}
            <span className="text-[#EE0033]">*</span>
          </label>
          <Textarea
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (reasonError) setReasonError(null);
            }}
            placeholder={
              isRevoke
                ? 'Nhập lý do hủy duyệt ca làm...'
                : 'Nhập lý do từ chối ca đăng ký...'
            }
            rows={3}
            className={cn(
              'transition-colors text-[13px] min-[1680px]:text-[14px]',
              reasonError
                ? 'bg-[#FFF5F5] border-[#EE464C] focus:border-[#EE464C]'
                : 'bg-slate-50 border-slate-200 focus:bg-white focus:border-[#064343]'
            )}
          />
          {reasonError && (
            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] leading-none pt-1">{reasonError}</p>
          )}
        </div>

        <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-nowrap items-center justify-end gap-2.5 min-[1680px]:gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-white border border-[#E2E8F0] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            Đóng
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-[#EE464C] hover:bg-[#dc353b] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium text-white transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            {isLoading
              ? 'Đang xử lý...'
              : isRevoke
                ? 'Xác nhận hủy duyệt'
                : 'Xác nhận từ chối'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
