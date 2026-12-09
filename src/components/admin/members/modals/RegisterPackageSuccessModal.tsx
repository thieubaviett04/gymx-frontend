'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Plus, Printer } from 'lucide-react';
import { formatPaymentMethodLabel } from '@/lib/payments';
import { formatDate, formatSalaryNumber, cn } from '@/lib/utils';

export interface RegisterPackageSuccessModalProps {
  open: boolean;
  onClose?: () => void;
  invoiceNumber: string;
  paymentMethod: string;
  memberName: string;
  memberCode?: string;
  packageName: string;
  packageCode?: string;
  startDate: string;
  endDate: string;
  durationDays: number;
  price: number;
  note?: string;
  onNewRegistration: () => void;
  onPrint: () => void;
  onViewMember: () => void;
}

export function RegisterPackageSuccessModal({
  open,
  onClose,
  invoiceNumber,
  paymentMethod,
  memberName,
  memberCode,
  packageName,
  packageCode,
  startDate,
  endDate,
  durationDays,
  price,
  note,
  onNewRegistration,
  onPrint,
  onViewMember,
}: RegisterPackageSuccessModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open || !mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'w-full max-w-[620px] bg-white rounded-[14px] border border-slate-100 shadow-2xl overflow-hidden',
          'flex flex-col transform animate-in zoom-in-95 duration-200'
        )}
      >
        {/* Header */}
        <div className="pt-4 pb-3 min-[1680px]:pt-5 min-[1680px]:pb-4 px-5 min-[1680px]:px-6 border-b border-[#F1F5F9] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-[1680px]:gap-3.5">
            <div className="w-10 h-10 min-[1680px]:w-11 min-[1680px]:h-11 rounded-[10px] bg-[#E6FBF5] border border-[#A7F3D0]/60 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5 min-[1680px]:w-6 min-[1680px]:h-6 text-[#06D7A0]" />
            </div>
            <div>
              <h3 className="text-[15.5px] min-[1680px]:text-[17px] font-bold text-[#011010] leading-tight">
                Đăng ký gói tập thành công
              </h3>
              <p className="text-[12px] min-[1680px]:text-[12.5px] text-[#64748B] mt-0.5">
                Biên lai thanh toán và kích hoạt gói tập đã được ghi nhận
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <span className="inline-flex items-center justify-center px-2.5 min-[1680px]:px-3 py-1 bg-[#06D7A0] text-white text-[11.5px] min-[1680px]:text-[12px] font-semibold rounded-[6px] shadow-2xs select-none">
              Đã thanh toán
            </span>
          </div>
        </div>

        {/* Body Grid */}
        <div className="p-5 min-[1680px]:p-6 space-y-3.5 min-[1680px]:space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-4 text-[12.5px] min-[1680px]:text-[13.5px]">
            <div className="flex flex-col gap-0.5">
              <span className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B]">Mã hóa đơn</span>
              <span className="text-[13px] min-[1680px]:text-[14px] font-bold text-[#011010]">{invoiceNumber || '—'}</span>
            </div>

            <div className="flex flex-col gap-0.5">
              <span className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B]">Phương thức thanh toán</span>
              <span className="text-[13px] min-[1680px]:text-[14px] font-medium text-[#202939]">
                {formatPaymentMethodLabel(paymentMethod)}
              </span>
            </div>

            <div className="flex flex-col gap-0.5">
              <span className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B]">Hội viên</span>
              <span className="text-[13px] min-[1680px]:text-[14px] font-medium text-[#202939]">
                {memberName} {memberCode ? `(${memberCode})` : ''}
              </span>
            </div>

            <div className="flex flex-col gap-0.5">
              <span className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B]">Gói tập đăng ký</span>
              <span className="text-[13px] min-[1680px]:text-[14px] font-bold text-[#064343]">
                {packageName} {packageCode ? `(${packageCode})` : ''}
              </span>
            </div>

            <div className="flex flex-col gap-0.5">
              <span className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B]">Thời gian hiệu lực</span>
              <span className="text-[13px] min-[1680px]:text-[14px] font-medium text-[#202939]">
                {formatDate(startDate)} → {formatDate(endDate)} ({durationDays} ngày)
              </span>
            </div>

            <div className="flex flex-col gap-0.5">
              <span className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B]">Ghi chú</span>
              <span className="text-[13px] min-[1680px]:text-[14px] font-medium text-[#202939]">
                {note && note.trim() ? note.trim() : '—'}
              </span>
            </div>
          </div>

          <div className="pt-3.5 min-[1680px]:pt-4 mt-1.5 min-[1680px]:mt-2 border-t border-dashed border-[#E2E8F0] flex items-center justify-between">
            <span className="text-[12.5px] min-[1680px]:text-[13px] font-semibold text-[#0F172A]">Tổng cộng</span>
            <span className="text-[19px] min-[1680px]:text-[22px] font-bold text-[#064343] leading-none">
              {formatSalaryNumber(price)}đ
            </span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 min-[1680px]:px-6 py-3 min-[1680px]:py-4 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-nowrap items-center justify-between gap-2.5 min-[1680px]:gap-3">
          <button
            type="button"
            onClick={onNewRegistration}
            className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-white hover:bg-slate-50 border border-[#CDD5DF] text-[#0F172A] text-[12.5px] min-[1680px]:text-[13.5px] font-medium rounded-[8px] inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs shrink-0"
          >
            <Plus className="w-4 h-4 text-[#64748B] shrink-0" />
            <span>Đăng ký gói khác</span>
          </button>

          <div className="flex flex-nowrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onPrint}
              className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-white hover:bg-slate-50 border border-[#CDD5DF] text-[#0F172A] text-[12.5px] min-[1680px]:text-[13.5px] font-medium rounded-[8px] inline-flex items-center gap-1.5 min-[1680px]:gap-2 transition-colors cursor-pointer shadow-2xs shrink-0"
            >
              <Printer className="w-4 h-4 text-[#64748B] shrink-0" />
              <span>In hóa đơn</span>
            </button>

            <button
              type="button"
              onClick={onViewMember}
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] text-white text-[12.5px] min-[1680px]:text-[13.5px] font-medium rounded-[8px] inline-flex items-center justify-center transition-colors cursor-pointer shadow-2xs shrink-0"
            >
              <span>Xem hồ sơ hội viên</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default RegisterPackageSuccessModal;
