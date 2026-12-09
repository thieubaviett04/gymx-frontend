'use client';

import React, { useState } from 'react';
import { X, Loader2, Search } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { adminMemberService } from '@/lib/api';
import { Dialog } from '@/components/ui';
import type { MemberPackageDetail, MemberSummary, TransferPackageRequest } from '@/types/member';
import { formatDate, formatSalaryNumber } from '@/lib/utils';

interface TransferPackageModalProps {
  open: boolean;
  pkg: MemberPackageDetail | null;
  currentMemberId: string;
  onClose: () => void;
  onSubmit: (payload: TransferPackageRequest) => Promise<void>;
  isLoading?: boolean;
}

export function TransferPackageModal({ open, pkg, currentMemberId, onClose, onSubmit, isLoading }: TransferPackageModalProps) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<MemberSummary | null>(null);
  const [transferFee, setTransferFee] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState('');
  const [errors, setErrors] = useState<{ target?: string }>({});

  const { data: res } = useQuery({
    queryKey: ['admin-members-search', search],
    queryFn: () => adminMemberService.list({ search, pageSize: 10 }),
    enabled: search.length >= 2,
  });

  const candidates = (res?.data?.items ?? []).filter((m: MemberSummary) => m.id !== currentMemberId);

  const handleSubmit = async () => {
    if (!selected) { setErrors({ target: 'Vui lòng chọn hội viên nhận gói' }); return; }
    await onSubmit({ targetMemberId: selected.id, transferFee, paymentMethod: paymentMethod || undefined });
  };

  return (
    <Dialog
      isOpen={open && Boolean(pkg)}
      onClose={onClose}
      showCloseButton={false}
      className="max-w-[490px] min-[1680px]:max-w-[520px] max-h-[90vh] overflow-y-auto border-0 shadow-xl"
    >
      {pkg && (
        <>
        <div className="flex items-center justify-between px-5 min-[1680px]:px-6 py-4 min-[1680px]:py-5 border-b border-[#E2E8F0]">
          <h3 className="text-[15.5px] min-[1680px]:text-[17px] font-bold text-[#011010]">Chuyển nhượng gói tập</h3>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-[6px] hover:bg-slate-100 inline-flex items-center justify-center">
            <X className="w-4 h-4 text-[#64748B]" />
          </button>
        </div>

        <div className="px-5 min-[1680px]:px-6 py-4 min-[1680px]:py-5 flex flex-col gap-3.5 min-[1680px]:gap-4">
          <div className="bg-orange-50 rounded-[8px] px-3.5 min-[1680px]:px-4 py-2.5 min-[1680px]:py-3 border border-orange-100">
            <p className="text-[12.5px] min-[1680px]:text-[13px] font-semibold text-orange-800">{pkg.packageName}</p>
            <p className="text-[11.5px] min-[1680px]:text-[12px] text-orange-600 mt-0.5">Hạn dùng: {formatDate(pkg.startDate)} → {formatDate(pkg.endDate)}</p>
          </div>

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Tìm hội viên nhận gói <span className="text-[#EE0033]">*</span></label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9EA5C0]" />
              <input
                type="text"
                placeholder="Nhập tên, SĐT hoặc mã hội viên..."
                className="w-full h-[38px] min-[1680px]:h-[40px] pl-9 pr-3 border border-[#E2E8F0] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] text-[#202939] outline-none focus:border-[#064343] focus:ring-1 focus:ring-[#064343]"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setSelected(null); setErrors({}); }}
              />
            </div>
            {errors.target && <p className="text-[11px] text-red-500">{errors.target}</p>}

            {candidates.length > 0 && !selected && (
              <div className="border border-[#E2E8F0] rounded-[8px] overflow-hidden mt-1 max-h-[200px] overflow-y-auto">
                {candidates.map((m: MemberSummary) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => { setSelected(m); setSearch(m.fullName); }}
                    className="w-full px-3.5 min-[1680px]:px-4 py-2 min-[1680px]:py-2.5 text-left hover:bg-[#F8FAFC] transition-colors border-b border-[#F1F5F9] last:border-0"
                  >
                    <p className="text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#202939]">{m.fullName}</p>
                    <p className="text-[11px] text-[#64748B]">{m.memberCode} · {m.phoneNumber}</p>
                  </button>
                ))}
              </div>
            )}

            {selected && (
              <div className="bg-green-50 border border-green-200 rounded-[8px] px-3.5 min-[1680px]:px-4 py-2 min-[1680px]:py-2.5">
                <p className="text-[12.5px] min-[1680px]:text-[13px] font-semibold text-green-800">{selected.fullName}</p>
                <p className="text-[11px] text-green-600">{selected.memberCode} · {selected.phoneNumber}</p>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1 min-[1680px]:gap-1.5">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">Phí chuyển nhượng</label>
            <div className="h-[38px] min-[1680px]:h-[40px] px-3 border border-[#E2E8F0] rounded-[8px] flex items-center focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
              <input type="number" min={0} placeholder="0" className="w-full bg-transparent outline-none text-[12.5px] min-[1680px]:text-[13px] text-[#202939]" value={transferFee || ''} onChange={(e) => setTransferFee(parseFloat(e.target.value) || 0)} />
              <span className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] ml-2">₫</span>
            </div>
          </div>
        </div>

        <div className="flex flex-nowrap items-center justify-end gap-2.5 min-[1680px]:gap-3 px-5 min-[1680px]:px-6 py-3 min-[1680px]:py-4 border-t border-[#E2E8F0]">
          <button type="button" onClick={onClose} disabled={isLoading} className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 border border-[#CDD5DF] text-[#525252] text-[12.5px] min-[1680px]:text-[13px] rounded-[8px] hover:bg-slate-50 transition-colors shrink-0 disabled:opacity-50">Hủy</button>
          <button type="button" onClick={handleSubmit} disabled={isLoading} className="h-[36px] min-[1680px]:h-[40px] min-w-[110px] min-[1680px]:min-w-[120px] px-4 min-[1680px]:px-5 bg-orange-600 hover:bg-orange-700 text-white text-[12.5px] min-[1680px]:text-[13px] rounded-[8px] inline-flex items-center justify-center gap-2 shrink-0 disabled:opacity-60">
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {isLoading ? 'Đang chuyển...' : 'Xác nhận chuyển nhượng'}
          </button>
        </div>
        </>
      )}
    </Dialog>
  );
}

export default TransferPackageModal;
