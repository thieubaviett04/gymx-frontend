'use client';

import React, { useState } from 'react';
import { X, Loader2 } from 'lucide-react';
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

export interface CreateReceiptPayload {
  customerName: string;
  customerPhone?: string;
  amount: number;
  paymentMethod: string;
  category: string;
  receiptDate: string;
  note?: string;
}

interface CreateReceiptSlidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateReceiptPayload) => Promise<void>;
  isSubmitting?: boolean;
}

const RECEIPT_CATEGORIES = [
  { value: 'GENERAL', label: 'Bán lẻ & Dịch vụ khác' },
  { value: 'DAY_TICKET', label: 'Vé tập theo ngày' },
  { value: 'PACKAGE', label: 'Gói tập hội viên' },
  { value: 'PT_SESSION', label: 'Gói tập PT' },
  { value: 'PACKAGE_RENEWAL', label: 'Gia hạn gói tập' },
  { value: 'PACKAGE_FREEZE', label: 'Phí bảo lưu hợp đồng' },
  { value: 'PACKAGE_TRANSFER', label: 'Phí sang nhượng hợp đồng' },
  { value: 'PACKAGE_CANCELLATION', label: 'Phí hủy hợp đồng' },
];

const PAYMENT_METHODS = [
  { value: 'CASH', label: 'Tiền mặt' },
  { value: 'VIETQR', label: 'Chuyển khoản VietQR' },
];

const getLocalDateString = (d = new Date()) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export function CreateReceiptSlidePanel({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
}: CreateReceiptSlidePanelProps) {
  const todayStr = getLocalDateString();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [amount, setAmount] = useState<number | ''>('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [category, setCategory] = useState('');
  const [receiptDate, setReceiptDate] = useState(todayStr);
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!isOpen) return null;

  const clearErrors = () => {
    if (Object.keys(errors).length > 0) {
      setErrors({});
    }
  };

  const validate = () => {
    const err: Record<string, string> = {};
    if (!customerName.trim()) err.customerName = 'Vui lòng nhập tên khách hàng.';
    if (!category) err.category = 'Vui lòng chọn danh mục khoản thu.';
    if (!paymentMethod) err.paymentMethod = 'Vui lòng chọn phương thức thanh toán.';
    if (!receiptDate) err.receiptDate = 'Vui lòng chọn ngày thu tiền.';
    if (!amount || Number(amount) <= 0) err.amount = 'Số tiền thu phải lớn hơn 0.';
    setErrors(err);
    return Object.keys(err).length === 0;
  };

  const handleSubmit = async (e?: React.FormEvent | React.MouseEvent) => {
    if (e) e.preventDefault();
    if (!validate()) return;

    try {
      await onSubmit({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim() || undefined,
        amount: Number(amount),
        paymentMethod,
        category,
        receiptDate,
        note: note.trim() || undefined,
      });

      setCustomerName('');
      setCustomerPhone('');
      setAmount('');
      setNote('');
      setCategory('');
      setPaymentMethod('');
      setReceiptDate(getLocalDateString());
      setErrors({});
    } catch {
      // Giữ nguyên dữ liệu trên form khi có lỗi để người dùng sửa lại
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Lập phiếu thu tiền"
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[620px] min-[1680px]:w-[700px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
      >
        <div className="pt-4 pb-3 min-[1680px]:pt-6 min-[1680px]:pb-4 pr-5 min-[1680px]:pr-6 pl-0 flex items-center justify-between shrink-0 bg-white border-b border-[#F1F5F9]">
          <div className="flex items-center h-[24px] min-[1680px]:h-[28px] border-l-[4px] border-[#064343] pl-4 min-[1680px]:pl-5 min-w-0">
            <h2 className="text-[17px] min-[1680px]:text-[22px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
              Lập phiếu thu tiền
            </h2>
          </div>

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

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-4 sm:px-5 min-[1680px]:px-6 py-5 min-[1680px]:py-8 space-y-5 min-[1680px]:space-y-8">
          <div className="bg-white rounded-xl">
            <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
              <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                THÔNG TIN KHÁCH HÀNG
              </h4>
            </div>

            <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 gap-x-4 min-[1680px]:gap-x-6 gap-y-3.5 min-[1680px]:gap-y-5">
              <div
                className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0"
                onClick={clearErrors}
                onPointerDown={clearErrors}
              >
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                  Khách hàng <span className="text-[#EE0033]">*</span>
                </label>
                <div
                  className={cn(
                    'h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] flex items-center transition-colors border',
                    errors.customerName
                      ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                      : 'border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                  )}
                >
                  <input
                    type="text"
                    disabled={isSubmitting}
                    value={customerName}
                    onPointerDown={clearErrors}
                    onFocus={clearErrors}
                    onClick={clearErrors}
                    onChange={(e) => {
                      clearErrors();
                      setCustomerName(e.target.value);
                    }}
                    placeholder="Nhập"
                    className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 outline-none disabled:cursor-not-allowed"
                  />
                </div>
                {errors.customerName && (
                  <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1 animate-in fade-in duration-200">
                    {errors.customerName}
                  </p>
                )}
              </div>

              <div
                className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0"
                onClick={clearErrors}
                onPointerDown={clearErrors}
              >
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                  Số điện thoại
                </label>
                <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] flex items-center transition-colors border border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                  <input
                    type="text"
                    disabled={isSubmitting}
                    value={customerPhone}
                    onPointerDown={clearErrors}
                    onFocus={clearErrors}
                    onClick={clearErrors}
                    onChange={(e) => {
                      clearErrors();
                      setCustomerPhone(e.target.value);
                    }}
                    placeholder="Nhập"
                    className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 outline-none disabled:cursor-not-allowed"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl">
            <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
              <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                CHI TIẾT KHOẢN THU & THANH TOÁN
              </h4>
            </div>

            <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 gap-x-4 min-[1680px]:gap-x-6 gap-y-3.5 min-[1680px]:gap-y-5">
              <div
                className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0"
                onClick={clearErrors}
                onPointerDown={clearErrors}
              >
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                  Danh mục khoản thu <span className="text-[#EE0033]">*</span>
                </label>
                <Select
                  value={category}
                  onValueChange={(val) => {
                    clearErrors();
                    setCategory(val);
                  }}
                >
                  <SelectTrigger
                    className={cn(
                      'h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px] px-3 min-[1680px]:px-3.5 text-[13px] min-[1680px]:text-[14px] shadow-none cursor-pointer border transition-colors',
                      errors.category
                        ? 'border-[#EE464C] bg-[#FFF5F5] focus:border-[#EE464C]'
                        : 'border-slate-200 bg-slate-50 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]',
                      !category && 'text-slate-400'
                    )}
                  >
                    <SelectValue placeholder="Chọn" />
                  </SelectTrigger>
                  <SelectContent className="bg-white border-[#E2E8F0] shadow-lg rounded-lg">
                    {RECEIPT_CATEGORIES.map((c) => (
                      <SelectItem key={c.value} value={c.value} className="text-[13px] min-[1680px]:text-[14px] py-1.5 min-[1680px]:py-2 cursor-pointer">
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.category && (
                  <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1 animate-in fade-in duration-200">
                    {errors.category}
                  </p>
                )}
              </div>

              <div
                className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0"
                onClick={clearErrors}
                onPointerDown={clearErrors}
              >
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                  Phương thức thanh toán <span className="text-[#EE0033]">*</span>
                </label>
                <Select
                  value={paymentMethod}
                  onValueChange={(val) => {
                    clearErrors();
                    setPaymentMethod(val);
                  }}
                >
                  <SelectTrigger
                    className={cn(
                      'h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px] px-3 min-[1680px]:px-3.5 text-[13px] min-[1680px]:text-[14px] shadow-none cursor-pointer border transition-colors',
                      errors.paymentMethod
                        ? 'border-[#EE464C] bg-[#FFF5F5] focus:border-[#EE464C]'
                        : 'border-slate-200 bg-slate-50 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]',
                      !paymentMethod && 'text-slate-400'
                    )}
                  >
                    <SelectValue placeholder="Chọn" />
                  </SelectTrigger>
                  <SelectContent className="bg-white border-[#E2E8F0] shadow-lg rounded-lg">
                    {PAYMENT_METHODS.map((pm) => (
                      <SelectItem key={pm.value} value={pm.value} className="text-[13px] min-[1680px]:text-[14px] py-1.5 min-[1680px]:py-2 cursor-pointer">
                        {pm.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.paymentMethod && (
                  <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1 animate-in fade-in duration-200">
                    {errors.paymentMethod}
                  </p>
                )}
              </div>

              <div
                className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0"
                onClick={clearErrors}
                onPointerDown={clearErrors}
              >
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                  Số tiền thu <span className="text-[#EE0033]">*</span>
                </label>
                <div
                  className={cn(
                    'h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] flex items-center transition-colors border',
                    errors.amount
                      ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                      : 'border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                  )}
                >
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    disabled={isSubmitting}
                    value={amount === '' ? '' : amount}
                    onPointerDown={clearErrors}
                    onFocus={clearErrors}
                    onClick={clearErrors}
                    onChange={(e) => {
                      clearErrors();
                      const val = e.target.value === '' ? '' : Number(e.target.value);
                      setAmount(val);
                    }}
                    placeholder="Nhập"
                    className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 outline-none disabled:cursor-not-allowed"
                  />
                  <div className="flex items-center gap-2 pl-2 select-none shrink-0">
                    <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                    <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">
                      VND
                    </span>
                  </div>
                </div>
                {errors.amount && (
                  <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1 animate-in fade-in duration-200">
                    {errors.amount}
                  </p>
                )}
              </div>

              <div
                className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0"
                onClick={clearErrors}
                onPointerDown={clearErrors}
              >
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                  Ngày thu tiền <span className="text-[#EE0033]">*</span>
                </label>
                <DatePicker
                  value={receiptDate}
                  onChange={(val) => {
                    clearErrors();
                    setReceiptDate(val);
                  }}
                  placeholder="Chọn"
                  className="h-[38px] min-[1680px]:h-[42px] bg-slate-50 border-slate-200"
                />
                {errors.receiptDate && (
                  <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1 animate-in fade-in duration-200">
                    {errors.receiptDate}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl">
            <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
              <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                GHI CHÚ & DIỄN GIẢI
              </h4>
            </div>

            <div className="px-2 sm:px-4 min-[1680px]:px-5">
              <textarea
                rows={3}
                disabled={isSubmitting}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Nhập"
                className="w-full p-2.5 min-[1680px]:p-3 bg-slate-50 border border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 outline-none resize-none focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]"
              />
            </div>
          </div>
        </form>

        <div className="min-h-[64px] min-[1680px]:min-h-[68px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#EAEDF2] flex flex-nowrap items-center justify-end gap-2.5 min-[1680px]:gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-white border border-[#E2E8F0] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] text-white bg-[#064343] hover:bg-[#053737] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Đang xử lý...</span>
              </>
            ) : (
              <>
                <FolderOpenIcon className="w-4 h-4 text-white" />
                <span>Lập phiếu thu</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default CreateReceiptSlidePanel;
