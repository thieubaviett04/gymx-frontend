'use client';

import React, { useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui';
import type { MemberPackageDetail, RenewPackageRequest } from '@/types/member';
import { formatDate } from '@/lib/utils';

const PAYMENT_METHODS = [
  { value: 'CASH', label: 'Tiền mặt' },
  { value: 'TRANSFER', label: 'Chuyển khoản' },
  { value: 'CARD', label: 'Thẻ ngân hàng' },
  { value: 'MOMO', label: 'MoMo' },
];

interface RenewPackageModalProps {
  open: boolean;
  pkg: MemberPackageDetail | null;
  onClose: () => void;
  onSubmit: (payload: RenewPackageRequest) => Promise<void>;
  isLoading?: boolean;
}

export function RenewPackageModal({ open, pkg, onClose, onSubmit, isLoading }: RenewPackageModalProps) {
  const [form, setForm] = useState<RenewPackageRequest>({ price: 0 });
  const [errors, setErrors] = useState<Partial<Record<keyof RenewPackageRequest, string>>>({});

  if (!open || !pkg) return null;

  const handleSubmit = async () => {
    const errs: typeof errors = {};
    if (!form.extensionDays && !form.additionalSessions) errs.extensionDays = 'Vui lòng nhập số ngày gia hạn hoặc số buổi thêm';
    if (form.price <= 0) errs.price = 'Vui lòng nhập số tiền';
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    await onSubmit(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-[12px] shadow-xl w-full max-w-[480px]">
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#E2E8F0]">
          <h3 className="text-[17px] font-bold text-[#011010]">Gia hạn gói tập</h3>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-[6px] hover:bg-slate-100 inline-flex items-center justify-center">
            <X className="w-4 h-4 text-[#64748B]" />
          </button>
        </div>

        <div className="px-6 py-5 flex flex-col gap-4">
          <div className="bg-[#F8FAFC] rounded-[8px] px-4 py-3 border border-[#E2E8F0]">
            <p className="text-[13px] font-semibold text-[#064343]">{pkg.packageName}</p>
            <p className="text-[12px] text-[#64748B] mt-0.5">Hạn hiện tại: {formatDate(pkg.endDate)}</p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-medium text-[#202939]">Gia hạn thêm (số ngày)</label>
            <div className={`h-[40px] px-3 border rounded-[8px] flex items-center ${errors.extensionDays ? 'border-red-400' : 'border-[#E2E8F0] focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'}`}>
              <input
                type="number"
                min={0}
                placeholder="0"
                className="w-full bg-transparent outline-none text-[13px] text-[#202939]"
                value={form.extensionDays ?? ''}
                onChange={(e) => setForm((p) => ({ ...p, extensionDays: parseInt(e.target.value) || 0 }))}
              />
            </div>
          </div>

          {pkg.totalSessions !== null && (
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium text-[#202939]">Thêm buổi tập</label>
              <div className="h-[40px] px-3 border border-[#E2E8F0] rounded-[8px] flex items-center focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  className="w-full bg-transparent outline-none text-[13px] text-[#202939]"
                  value={form.additionalSessions ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, additionalSessions: parseInt(e.target.value) || 0 }))}
                />
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-medium text-[#202939]">Số tiền thu <span className="text-[#EE0033]">*</span></label>
            <div className={`h-[40px] px-3 border rounded-[8px] flex items-center ${errors.price ? 'border-red-400' : 'border-[#E2E8F0] focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'}`}>
              <input
                type="number"
                min={0}
                placeholder="0"
                className="w-full bg-transparent outline-none text-[13px] text-[#202939]"
                value={form.price || ''}
                onChange={(e) => setForm((p) => ({ ...p, price: parseFloat(e.target.value) || 0 }))}
              />
              <span className="text-[12px] text-[#64748B] ml-2">₫</span>
            </div>
            {errors.price && <p className="text-[11px] text-red-500">{errors.price}</p>}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-medium text-[#202939]">Phương thức thanh toán</label>
            <Select value={form.paymentMethod || ''} onValueChange={(v) => setForm((p) => ({ ...p, paymentMethod: v }))}>
              <SelectTrigger className="h-[40px] rounded-[8px] border-[#E2E8F0] text-[13px]">
                <SelectValue placeholder="Chọn phương thức" />
              </SelectTrigger>
              <SelectContent>
                {PAYMENT_METHODS.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-medium text-[#202939]">Ghi chú</label>
            <div className="border border-[#E2E8F0] rounded-[8px] focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] p-3">
              <textarea rows={2} className="w-full bg-transparent outline-none text-[13px] text-[#202939] resize-none" value={form.note ?? ''} onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))} />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E2E8F0]">
          <button type="button" onClick={onClose} disabled={isLoading} className="h-[40px] px-5 border border-[#CDD5DF] text-[#525252] text-[13px] rounded-[8px] hover:bg-slate-50 transition-colors disabled:opacity-50">Hủy</button>
          <button type="button" onClick={handleSubmit} disabled={isLoading} className="h-[40px] min-w-[120px] px-5 bg-[#064343] hover:bg-[#053737] text-white text-[13px] rounded-[8px] inline-flex items-center justify-center gap-2 disabled:opacity-60">
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {isLoading ? 'Đang gia hạn...' : 'Xác nhận gia hạn'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default RenewPackageModal;
