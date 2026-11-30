'use client';

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertCircle, Loader2 } from 'lucide-react';

interface RejectModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  isLoading: boolean;
  employeeName?: string;
  shiftName?: string;
  workDate?: string;
}

export function RejectModal({
  open,
  onClose,
  onConfirm,
  isLoading,
  employeeName,
  shiftName,
  workDate,
}: RejectModalProps) {
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (open) {
      setReason('');
      setTouched(false);
    }
  }, [open]);

  const isValid = reason.trim().length > 0;
  const showError = touched && !isValid;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!isValid) return;
    onConfirm(reason.trim());
  };

  return (
    <Dialog isOpen={open} onClose={onClose} size="sm">
      <form onSubmit={handleSubmit} className="w-full">
        <DialogHeader className="text-left px-6 pt-5 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <DialogTitle className="text-[17px] font-bold text-[#0A0A0A]">
                Từ chối đăng ký ca
              </DialogTitle>
              <p className="text-[12px] text-[#64748B] mt-0.5">
                Nhân viên sẽ nhận thông báo kèm lý do từ chối.
              </p>
            </div>
          </div>
        </DialogHeader>

        <DialogContent className="px-6 py-3 w-full text-left items-stretch">
          {(employeeName || shiftName || workDate) && (
            <div className="p-3 rounded-[8px] bg-slate-50 border border-slate-200/80 mb-3 text-[12px] space-y-1">
              {employeeName && (
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Nhân viên:</span>
                  <span className="font-bold text-[#0A0A0A]">{employeeName}</span>
                </div>
              )}
              {shiftName && (
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Ca làm:</span>
                  <span className="font-semibold text-[#0A0A0A]">{shiftName}</span>
                </div>
              )}
              {workDate && (
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Ngày làm:</span>
                  <span className="font-semibold text-[#0A0A0A]">{workDate}</span>
                </div>
              )}
            </div>
          )}

          <div className="space-y-1.5 w-full">
            <label className="text-[12px] font-semibold text-[#0A0A0A]">
              Lý do từ chối <span className="text-red-500">*</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              onBlur={() => setTouched(true)}
              placeholder="Ví dụ: Ca này đã đủ người, vui lòng chọn ca khác..."
              rows={3}
              className={`w-full rounded-[8px] border px-3 py-2 text-[13px] text-[#0A0A0A] placeholder:text-slate-400 focus:outline-none transition-colors resize-none ${
                showError
                  ? 'border-red-400 focus:border-red-500 bg-red-50/20'
                  : 'border-[#E2E8F0] focus:border-[#064343] bg-white'
              }`}
            />
            {showError && (
              <p className="text-[11px] font-medium text-red-600">
                Vui lòng nhập lý do từ chối.
              </p>
            )}
          </div>
        </DialogContent>

        <DialogFooter className="px-6 pt-3 pb-5 flex justify-end gap-2.5">
          <button
            type="button"
            disabled={isLoading}
            onClick={onClose}
            className="h-[38px] px-4 rounded-[8px] border border-[#E2E8F0] bg-white text-[#525252] hover:bg-slate-50 text-[13px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            Hủy bỏ
          </button>
          <button
            type="submit"
            disabled={isLoading || (touched && !isValid)}
            className="h-[38px] px-4 rounded-[8px] bg-red-600 hover:bg-red-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white text-[13px] font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin text-white" />}
            <span>Xác nhận từ chối</span>
          </button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
