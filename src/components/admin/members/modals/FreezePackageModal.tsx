'use client';

import React, { useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { NumberStepper } from '@/components/ui';
import type { FreezePackageRequest, MemberPackageDetail } from '@/types/member';
import { formatDate } from '@/lib/utils';

interface FreezePackageModalProps {
  open: boolean;
  pkg: MemberPackageDetail | null;
  onClose: () => void;
  onSubmit: (payload: FreezePackageRequest) => Promise<void>;
  isLoading?: boolean;
}

export function FreezePackageModal({ open, pkg, onClose, onSubmit, isLoading }: FreezePackageModalProps) {
  const [form, setForm] = useState<FreezePackageRequest>({ freezeDays: 0, reason: '' });
  const [errors, setErrors] = useState<{ freezeDays?: string; reason?: string }>({});

  if (!open || !pkg) return null;

  const handleSubmit = async () => {
    const errs: typeof errors = {};
    if (!form.freezeDays || form.freezeDays <= 0) errs.freezeDays = 'Vui lòng nhập số ngày bảo lưu';
    if (!form.reason?.trim()) errs.reason = 'Vui lòng nhập lý do bảo lưu';
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    await onSubmit(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-[12px] shadow-xl w-full max-w-[420px] min-[1680px]:max-w-[440px] max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-4 sm:px-5 min-[1680px]:px-6 py-3.5 sm:py-4 min-[1680px]:py-5 border-b border-[#E2E8F0]">
          <h3 className="text-[15.5px] min-[1680px]:text-[17px] font-bold text-[#011010]">Bảo lưu gói tập</h3>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-[6px] hover:bg-slate-100 inline-flex items-center justify-center">
            <X className="w-4 h-4 text-[#64748B]" />
          </button>
        </div>

        <div className="px-4 sm:px-5 min-[1680px]:px-6 py-4 min-[1680px]:py-5 flex flex-col gap-3.5 min-[1680px]:gap-4">
          <div className="bg-blue-50 rounded-[8px] px-3.5 min-[1680px]:px-4 py-2.5 min-[1680px]:py-3 border border-blue-100">
            <p className="text-[12.5px] min-[1680px]:text-[13px] font-semibold text-blue-800">{pkg.packageName}</p>
            <p className="text-[11.5px] min-[1680px]:text-[12px] text-blue-600 mt-0.5">Hạn hiện tại: {formatDate(pkg.endDate)}</p>
            <p className="text-[11px] text-blue-500 mt-1">Sau khi khôi phục, hạn dùng sẽ được tự động gia hạn thêm số ngày bảo lưu.</p>
          </div>

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Số ngày bảo lưu <span className="text-[#EE0033]">*</span></label>
            <div className={`h-[38px] min-[1680px]:h-[40px] px-3 border rounded-[8px] flex items-center ${errors.freezeDays ? 'border-red-400' : 'border-[#E2E8F0] focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'}`}>
              <input
                type="number"
                min={1}
                max={365}
                placeholder="30"
                className="w-full bg-transparent outline-none text-[12.5px] min-[1680px]:text-[13px] text-[#202939]"
                value={form.freezeDays || ''}
                onChange={(e) => { setForm((p) => ({ ...p, freezeDays: parseInt(e.target.value) || 0 })); setErrors((p) => ({ ...p, freezeDays: undefined })); }}
              />
              <NumberStepper className="ml-1.5" />
              <span className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] ml-2">ngày</span>
            </div>
            {errors.freezeDays && <p className="text-[11px] text-red-500">{errors.freezeDays}</p>}
          </div>

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Lý do bảo lưu <span className="text-[#EE0033]">*</span></label>
            <div className={`border rounded-[8px] p-2.5 min-[1680px]:p-3 ${errors.reason ? 'border-red-400' : 'border-[#E2E8F0] focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'}`}>
              <textarea
                rows={3}
                placeholder="Lý do bảo lưu gói tập..."
                className="w-full bg-transparent outline-none text-[12.5px] min-[1680px]:text-[13px] text-[#202939] resize-none"
                value={form.reason}
                onChange={(e) => { setForm((p) => ({ ...p, reason: e.target.value })); setErrors((p) => ({ ...p, reason: undefined })); }}
              />
            </div>
            {errors.reason && <p className="text-[11px] text-red-500">{errors.reason}</p>}
          </div>
        </div>

        <div className="flex flex-nowrap items-center justify-end gap-2.5 min-[1680px]:gap-3 px-4 sm:px-5 min-[1680px]:px-6 py-3 min-[1680px]:py-4 border-t border-[#E2E8F0]">
          <button type="button" onClick={onClose} disabled={isLoading} className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 border border-[#CDD5DF] text-[#525252] text-[12.5px] min-[1680px]:text-[13px] rounded-[8px] hover:bg-slate-50 transition-colors shrink-0 disabled:opacity-50">Hủy</button>
          <button type="button" onClick={handleSubmit} disabled={isLoading} className="h-[36px] min-[1680px]:h-[40px] min-w-[110px] min-[1680px]:min-w-[120px] px-4 min-[1680px]:px-5 bg-blue-600 hover:bg-blue-700 text-white text-[12.5px] min-[1680px]:text-[13px] rounded-[8px] inline-flex items-center justify-center gap-2 shrink-0 disabled:opacity-60">
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {isLoading ? 'Đang bảo lưu...' : 'Xác nhận bảo lưu'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default FreezePackageModal;
