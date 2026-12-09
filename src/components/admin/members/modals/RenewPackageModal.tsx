'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Check,
  CheckCircle2,
  Loader2,
  Banknote,
  Calendar,
  ChevronRight,
  ChevronLeft,
  Printer,
  Copy,
  Sparkles,
  AlertCircle,
  CreditCard,
  RefreshCw,
} from 'lucide-react';
import { paymentService } from '@/lib/api';
import { NumberStepper } from '@/components/ui';
import { GatewayPaymentPanel } from '@/components/shared';
import { VietQRIcon } from '@/components/ui';
import { formatPaymentMethodLabel, showFlashToast } from '@/lib/payments';
import { formatSalaryNumber, formatDate } from '@/lib/utils';
import type { MemberPackageDetail, RenewPackageRequest } from '@/types/member';
import type {
  PaymentGatewayInfo,
  PaymentMethodType,
  PaymentNotificationPayload,
} from '@/types/payment';

interface RenewPackageModalProps {
  open: boolean;
  pkg: MemberPackageDetail | null;
  memberName?: string;
  memberCode?: string;
  onClose: () => void;
  onSubmit: (payload: RenewPackageRequest) => Promise<MemberPackageDetail | void>;
  onPaymentSuccess?: () => void;
  isLoading?: boolean;
}

type Step = 1 | 2 | 3;

export function RenewPackageModal({
  open,
  pkg,
  memberName = 'Hội viên',
  memberCode = '',
  onClose,
  onSubmit,
  onPaymentSuccess,
  isLoading = false,
}: RenewPackageModalProps) {
  const [step, setStep] = useState<Step>(1);
  const [extensionDays, setExtensionDays] = useState<number>(30);
  const [additionalSessions, setAdditionalSessions] = useState<number | ''>('');
  const [price, setPrice] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('VIETQR');
  const [cashGiven, setCashGiven] = useState<number | ''>('');
  const [note, setNote] = useState('');
  const [pendingPayment, setPendingPayment] = useState<PaymentGatewayInfo | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState('');

  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        channelRef.current = new BroadcastChannel('gymx_pos_display');
      } catch {
        channelRef.current = null;
      }
    }
    return () => {
      if (channelRef.current) {
        try {
          channelRef.current.postMessage({ type: 'RESET_STANDBY' });
          channelRef.current.close();
        } catch {}
      }
    };
  }, []);

  useEffect(() => {
    if (!open || !pkg) {
      setStep(1);
      setExtensionDays(30);
      setAdditionalSessions('');
      setPrice(0);
      setPaymentMethod('VIETQR');
      setCashGiven('');
      setNote('');
      setPendingPayment(null);
      setErrorMessage(null);
      if (channelRef.current) {
        try {
          channelRef.current.postMessage({ type: 'RESET_STANDBY' });
        } catch {}
      }
      return;
    }

    setPrice(pkg.price || 0);
  }, [open, pkg]);

  const isActive = useMemo(() => {
    if (!pkg) return false;
    if (pkg.status === 'ACTIVE') return true;
    if (pkg.endDate) {
      const end = new Date(pkg.endDate);
      end.setHours(23, 59, 59, 999);
      return end.getTime() >= Date.now();
    }
    return false;
  }, [pkg]);

  const smartDates = useMemo(() => {
    if (!pkg) return { newStartStr: '', newEndStr: '', isContinuation: false };

    let start: Date;
    let isContinuation = false;

    if (isActive && pkg.endDate) {
      const parts = pkg.endDate.split('T')[0].split('-').map(Number);
      const oldEnd = new Date(parts[0], parts[1] - 1, parts[2]);
      if (!isNaN(oldEnd.getTime())) {
        start = new Date(oldEnd);
        start.setDate(start.getDate() + 1);
        isContinuation = true;
      } else {
        start = new Date();
      }
    } else {
      start = new Date();
    }

    const sy = start.getFullYear();
    const sm = String(start.getMonth() + 1).padStart(2, '0');
    const sd = String(start.getDate()).padStart(2, '0');
    const newStartStr = `${sy}-${sm}-${sd}`;

    const days = extensionDays > 0 ? extensionDays : 30;
    const end = new Date(start);
    end.setDate(end.getDate() + days - 1);

    const ey = end.getFullYear();
    const em = String(end.getMonth() + 1).padStart(2, '0');
    const ed = String(end.getDate()).padStart(2, '0');
    const newEndStr = `${ey}-${em}-${ed}`;

    return { newStartStr, newEndStr, isContinuation };
  }, [pkg, isActive, extensionDays]);


  const changeAmount = useMemo(() => {
    if (cashGiven === '') return 0;
    return Number(cashGiven) - price;
  }, [cashGiven, price]);

  const quickCashOptions = useMemo(() => {
    if (price <= 0) return [];
    const p = price;
    const options: number[] = [p];
    const roundNext100k = Math.ceil(p / 100000) * 100000;
    if (roundNext100k > p && !options.includes(roundNext100k)) {
      options.push(roundNext100k);
    }
    const roundNext500k = Math.ceil(p / 500000) * 500000;
    if (roundNext500k > p && !options.includes(roundNext500k)) {
      options.push(roundNext500k);
    }
    const standardDenominations = [500000, 1000000, 2000000, 5000000];
    for (const d of standardDenominations) {
      if (d > p && !options.includes(d) && options.length < 5) {
        options.push(d);
      }
    }
    return options;
  }, [price]);

  const broadcastPaymentPending = (
    method: PaymentMethodType,
    currentCash: number | '',
    currentPrice: number,
    gatewayInfo?: PaymentGatewayInfo | null,
    qrDataUrl?: string
  ) => {
    if (!channelRef.current || !pkg) return;
    try {
      channelRef.current.postMessage({
        type: 'PAYMENT_PENDING',
        data: {
          orderCode: gatewayInfo?.orderCode,
          memberName,
          memberCode,
          packageName: `Gia hạn: ${pkg.packageName}`,
          packageCode: pkg.packageCode,
          amount: gatewayInfo?.amount ?? currentPrice,
          paymentMethod: method,
          cashGiven: currentCash === '' ? 0 : Number(currentCash),
          changeAmount: currentCash === '' ? 0 : Math.max(0, Number(currentCash) - currentPrice),
          qrUrl: qrDataUrl,
          transferContent: gatewayInfo ? `Đơn #${gatewayInfo.orderCode}` : `GYMX ${memberCode || 'GH'} ${pkg.packageCode}`,
          bankName: gatewayInfo ? 'PayOS VietQR' : 'VietQR 24/7',
          accountNo: gatewayInfo ? String(gatewayInfo.orderCode) : '',
          accountName: 'GYMX FITNESS AND YOGA',
          invoiceCode: gatewayInfo?.invoiceNumber,
        },
      });
    } catch {}
  };

  const handleGoToStep2 = () => {
    if (extensionDays <= 0 && (!additionalSessions || additionalSessions <= 0)) {
      setErrorMessage('Vui lòng chọn số ngày gia hạn hoặc số buổi tập thêm.');
      return;
    }
    if (price <= 0) {
      setErrorMessage('Vui lòng nhập số tiền thu gia hạn hợp lệ.');
      return;
    }
    setErrorMessage(null);
    setPendingPayment(null);
    setStep(2);
    if (paymentMethod !== 'VIETQR') {
      broadcastPaymentPending(paymentMethod, cashGiven, price);
    }
  };

  const handlePaymentMethodChange = (m: PaymentMethodType) => {
    setPaymentMethod(m);
    setErrorMessage(null);
    if (m !== 'VIETQR') {
      broadcastPaymentPending(m, cashGiven, price);
    }
  };

  const handleCashGivenChange = (val: number | '') => {
    setCashGiven(val);
    setErrorMessage(null);
    broadcastPaymentPending('CASH', val, price);
  };

  const handleCopy = (text: string, field: string) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  const handleGatewayPaid = (payload: PaymentNotificationPayload) => {
    if (!pkg) return;
    const finalInv = payload.invoiceNumber || pendingPayment?.invoiceNumber || invoiceNumber;
    setInvoiceNumber(finalInv);
    setPendingPayment(null);

    if (channelRef.current) {
      try {
        channelRef.current.postMessage({
          type: 'PAYMENT_SUCCESS',
          data: {
            orderCode: payload.orderCode,
            memberName,
            memberCode,
            packageName: `Gia hạn: ${pkg.packageName}`,
            amount: payload.amount || price,
            invoiceCode: finalInv,
          },
        });
      } catch {}
    }

    onPaymentSuccess?.();
    setStep(3);
    showFlashToast('success', 'Thanh toán VietQR gia hạn gói tập thành công!');
  };

  const handleCloseDeferredPayment = () => {
    setPendingPayment(null);
    showFlashToast('success', 'Phiếu gia hạn đã được lưu ở trạng thái Chờ thanh toán.');
    onPaymentSuccess?.();
    onClose();
  };

  const handleGatewayCancelled = (payload?: Partial<PaymentNotificationPayload>) => {
    const orderCode = payload?.orderCode || pendingPayment?.orderCode;
    if (orderCode) {
      paymentService.cancel(orderCode).catch(() => {});
    }
    setPendingPayment(null);
    if (channelRef.current) {
      try {
        channelRef.current.postMessage({ type: 'RESET_STANDBY' });
      } catch {}
    }
    const isExp = payload?.status === 'EXPIRED';
    const msg = isExp
      ? 'Mã QR thanh toán đã hết hạn. Vui lòng tạo mã mới hoặc đổi phương thức.'
      : 'Giao dịch QR chưa hoàn tất. Bạn có thể tạo mã mới hoặc đổi phương thức.';
    setErrorMessage(msg);
    showFlashToast('error', msg);
  };

  const handleConfirmSubmit = async () => {
    if (paymentMethod === 'CASH') {
      if (cashGiven === '' || Number(cashGiven) < price) {
        setErrorMessage('Số tiền khách đưa chưa đủ để thanh toán.');
        return;
      }
    }

    setErrorMessage(null);

    const payload: RenewPackageRequest = {
      packageId: pkg?.id,
      extensionDays: extensionDays > 0 ? extensionDays : undefined,
      additionalSessions: additionalSessions !== '' && additionalSessions > 0 ? Number(additionalSessions) : undefined,
      price,
      paymentMethod,
      note: note.trim() || undefined,
    };

    try {
      const result = await onSubmit(payload);
      if (result && typeof result === 'object' && 'paymentInfo' in result && result.paymentInfo) {
        setInvoiceNumber(result.paymentInfo.invoiceNumber || '');
        setPendingPayment(result.paymentInfo);
        broadcastPaymentPending('VIETQR', '', price, result.paymentInfo);
        return;
      }

      const generatedInv = `INV-${Date.now().toString().slice(-8)}`;
      setInvoiceNumber(generatedInv);

      if (channelRef.current) {
        try {
          channelRef.current.postMessage({
            type: 'PAYMENT_SUCCESS',
            data: {
              memberName,
              memberCode,
              packageName: `Gia hạn: ${pkg?.packageName}`,
              amount: price,
              invoiceCode: generatedInv,
            },
          });
        } catch {}
      }
      setStep(3);
      showFlashToast('success', 'Gia hạn và thanh toán gói tập thành công!');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Có lỗi xảy ra khi gia hạn gói tập.';
      setErrorMessage(msg);
      showFlashToast('error', msg);
    }
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  if (!open || !pkg) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-[12px] shadow-2xl w-full max-w-[680px] min-[1680px]:max-w-[760px] max-h-[92vh] flex flex-col overflow-hidden border border-[#E2E8F0]">
        <div className="flex items-center justify-between px-5 min-[1680px]:px-6 py-3.5 min-[1680px]:py-4 border-b border-[#E2E8F0] bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 min-[1680px]:w-10 min-[1680px]:h-10 rounded-[10px] bg-[#064343] text-white flex items-center justify-center shadow-xs">
              <RefreshCw className="w-4.5 h-4.5 min-[1680px]:w-5 min-[1680px]:h-5 text-emerald-300" />
            </div>
            <div>
              <h3 className="text-[15.5px] min-[1680px]:text-[17px] font-bold text-[#011010] leading-snug">
                Gia hạn gói tập
              </h3>
              <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B]">
                Gói: <span className="font-semibold text-[#064343]">{pkg.packageName}</span>
                <span className="ml-1 text-slate-500 font-mono">({pkg.packageCode})</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 mr-3">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold ${
                  step === 1
                    ? 'bg-[#064343] text-white'
                    : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {step > 1 ? <Check className="w-4 h-4 stroke-[2.5]" /> : '1'}
              </div>
              <div className="w-6 h-[2px] bg-slate-200" />
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold ${
                  step === 2
                    ? 'bg-[#064343] text-white'
                    : step > 2
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-100 text-slate-400'
                }`}
              >
                {step > 2 ? <Check className="w-4 h-4 stroke-[2.5]" /> : '2'}
              </div>
              <div className="w-6 h-[2px] bg-slate-200" />
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold ${
                  step === 3 ? 'bg-[#064343] text-white' : 'bg-slate-100 text-slate-400'
                }`}
              >
                3
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-[8px] hover:bg-slate-200/80 text-slate-500 transition-colors inline-flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 min-[1680px]:p-6 space-y-4 min-[1680px]:space-y-5">
          {errorMessage && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-[10px] flex items-start gap-3 text-red-700 animate-in fade-in duration-150">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" />
              <div className="text-[13px] leading-relaxed">{errorMessage}</div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <div className="p-4 rounded-[10px] bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[12px] text-slate-500">Trạng thái gói hiện tại:</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span
                      className={`text-[12px] font-bold px-2.5 py-0.5 rounded-[6px] ${
                        isActive
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : 'bg-red-100 text-red-800 border border-red-200'
                      }`}
                    >
                      {isActive ? 'Đang hiệu lực (ACTIVE)' : 'Đã hết hạn (EXPIRED)'}
                    </span>
                    <span className="text-[12px] text-slate-600">
                      Hạn hiện tại: <span className="font-semibold">{formatDate(pkg.endDate)}</span>
                    </span>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <span className="text-[12px] text-slate-500">Quy tắc nối tiếp:</span>
                  <p className="text-[12px] font-medium text-[#064343]">
                    {smartDates.isContinuation
                      ? 'Nối tiếp từ ngày sau hạn cũ (+1 ngày)'
                      : 'Bắt đầu lại từ hôm nay'}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-[13px] font-semibold text-[#202939] block">
                  Thời hạn gia hạn thêm (số ngày)
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: '30 ngày (1 tháng)', days: 30 },
                    { label: '60 ngày (2 tháng)', days: 60 },
                    { label: '90 ngày (3 tháng)', days: 90 },
                    { label: '180 ngày (6 tháng)', days: 180 },
                    { label: '365 ngày (1 năm)', days: 365 },
                  ].map((preset) => (
                    <button
                      key={preset.days}
                      type="button"
                      onClick={() => setExtensionDays(preset.days)}
                      className={`px-3.5 py-2 rounded-[8px] text-[12px] font-semibold border transition-all ${
                        extensionDays === preset.days
                          ? 'bg-[#064343] text-white border-[#064343] shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <span className="text-[12px] text-slate-500 shrink-0">Hoặc nhập số ngày:</span>
                  <div className="w-[110px] min-[1680px]:w-[120px] h-[36px] min-[1680px]:h-[38px] px-2.5 bg-white rounded-[8px] border border-[#E2E8F0] focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] flex items-center gap-1">
                    <input
                      type="number"
                      min={1}
                      value={extensionDays}
                      onChange={(e) => setExtensionDays(Math.max(1, parseInt(e.target.value) || 0))}
                      className="w-full bg-transparent text-[12.5px] min-[1680px]:text-[13px] font-bold text-slate-900 outline-none"
                    />
                    <NumberStepper />
                  </div>
                  <span className="text-[12px] text-slate-500">ngày</span>
                </div>
              </div>

              {pkg.totalSessions !== null && pkg.totalSessions !== undefined && (
                <div className="space-y-1 min-[1680px]:space-y-1.5">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#202939]">
                    Thêm buổi tập (nếu có)
                  </label>
                  <div className="w-full h-[38px] min-[1680px]:h-[40px] px-3 bg-white rounded-[8px] border border-[#E2E8F0] focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      placeholder="0"
                      value={additionalSessions}
                      onChange={(e) =>
                        setAdditionalSessions(e.target.value === '' ? '' : parseInt(e.target.value) || 0)
                      }
                      className="w-full bg-transparent text-[12.5px] min-[1680px]:text-[13px] outline-none"
                    />
                    <NumberStepper />
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Hiện tại: {pkg.usedSessions ?? 0} / {pkg.totalSessions} buổi đã sử dụng
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 min-[1680px]:gap-4 p-3.5 min-[1680px]:p-4 rounded-[10px] bg-emerald-50/60 border border-emerald-200">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                    Ngày bắt đầu gia hạn
                  </span>
                  <p className="text-[14px] min-[1680px]:text-[15px] font-bold text-slate-900 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-emerald-700" />
                    <span>{formatDate(smartDates.newStartStr)}</span>
                  </p>
                  <p className="text-[11px] text-emerald-700">
                    {smartDates.isContinuation ? 'Nối tiếp từ hạn cũ' : 'Kích hoạt từ hôm nay'}
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                    Ngày hết hạn mới sau gia hạn
                  </span>
                  <p className="text-[14px] min-[1680px]:text-[15px] font-extrabold text-[#064343] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#064343]" />
                    <span>{formatDate(smartDates.newEndStr)}</span>
                  </p>
                  <p className="text-[11px] text-emerald-700">Đã cộng thêm {extensionDays} ngày</p>
                </div>
              </div>

              <div className="space-y-1 min-[1680px]:space-y-1.5">
                <label className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#202939]">
                  Số tiền thu gia hạn <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    value={price || ''}
                    onChange={(e) => setPrice(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full h-[38px] min-[1680px]:h-[44px] px-3 min-[1680px]:px-3.5 pr-8 text-[14.5px] min-[1680px]:text-[16px] font-extrabold text-[#064343] bg-white rounded-[8px] border border-[#E2E8F0] focus:border-[#064343] focus:ring-1 focus:ring-[#064343] outline-none"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[13px] min-[1680px]:text-[14px] font-bold text-slate-400">
                    ₫
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">Giá gốc của gói: {formatSalaryNumber(pkg.price)} ₫</p>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h4 className="text-[15px] font-bold text-[#011010]">
                    Bước 2: Thu tiền POS & Xác nhận thanh toán
                  </h4>
                  <p className="text-[12px] text-[#64748B]">
                    Màn hình phụ khách hàng đang đồng bộ thông tin thanh toán theo thời gian thực
                  </p>
                </div>

                <div className="text-right">
                  <span className="text-[11px] uppercase font-bold text-slate-400">Số tiền cần thu</span>
                  <p className="text-[18px] font-black text-[#064343] leading-tight">
                    {formatSalaryNumber(price)} ₫
                  </p>
                </div>
              </div>

              {pendingPayment ? (
                <GatewayPaymentPanel
                  paymentInfo={pendingPayment}
                  onPaid={handleGatewayPaid}
                  onCancelled={handleGatewayCancelled}
                  onQrReady={(qrUrl) =>
                    broadcastPaymentPending('VIETQR', '', price, pendingPayment, qrUrl)
                  }
                />
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handlePaymentMethodChange('VIETQR')}
                      className={`p-3 rounded-[10px] border flex items-center justify-center gap-2 transition-all font-semibold text-[12.5px] cursor-pointer ${
                        paymentMethod === 'VIETQR'
                          ? 'border-[#064343] bg-[#064343] text-white shadow-xs'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <VietQRIcon
                        className={`w-4 h-4 shrink-0 ${
                          paymentMethod === 'VIETQR' ? 'text-white' : 'text-[#064343]'
                        }`}
                      />
                      <span>Chuyển khoản VietQR</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePaymentMethodChange('CASH')}
                      className={`p-3 rounded-[10px] border flex items-center justify-center gap-2 transition-all font-semibold text-[12.5px] cursor-pointer ${
                        paymentMethod === 'CASH'
                          ? 'border-[#064343] bg-[#064343] text-white shadow-xs'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Banknote className="w-4 h-4 shrink-0" />
                      <span>Tiền mặt tại quầy</span>
                    </button>
                  </div>

                  {paymentMethod === 'VIETQR' && (
                    <div className="p-4 rounded-[10px] bg-slate-50 border border-slate-200 text-[13px] text-slate-600 leading-relaxed">
                      Nhấn <strong className="text-[#064343]">Tạo giao dịch QR</strong> bên dưới để tạo mã thanh toán PayOS và tự động cập nhật gia hạn qua SignalR.
                    </div>
                  )}

                  {paymentMethod === 'CASH' && (
                <div className="p-3.5 min-[1680px]:p-4 rounded-[12px] bg-slate-50 border border-slate-200 space-y-3.5 min-[1680px]:space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 min-[1680px]:gap-4">
                    <div className="space-y-1 min-[1680px]:space-y-1.5">
                      <label className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#202939]">
                        Số tiền khách đưa <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          placeholder="0"
                          min={0}
                          value={cashGiven}
                          onChange={(e) =>
                            handleCashGivenChange(e.target.value === '' ? '' : Number(e.target.value))
                          }
                          className="w-full h-[38px] min-[1680px]:h-[44px] px-3 min-[1680px]:px-3.5 pr-8 text-[14px] min-[1680px]:text-[15px] font-bold text-slate-900 bg-white rounded-[8px] border border-[#E2E8F0] focus:border-[#064343] focus:ring-1 focus:ring-[#064343] outline-none"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] min-[1680px]:text-[13px] font-bold text-slate-400">
                          ₫
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1 min-[1680px]:space-y-1.5">
                      <label className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#202939]">
                        Tiền thối lại cho khách
                      </label>
                      <div
                        className={`h-[38px] min-[1680px]:h-[44px] px-3 min-[1680px]:px-3.5 rounded-[8px] border flex items-center justify-between font-bold text-[14px] min-[1680px]:text-[15px] ${
                          cashGiven === ''
                            ? 'bg-white border-slate-200 text-slate-400'
                            : changeAmount >= 0
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                            : 'bg-red-50 border-red-300 text-red-600'
                        }`}
                      >
                        <span>
                          {cashGiven === ''
                            ? '0 ₫'
                            : changeAmount >= 0
                            ? `${formatSalaryNumber(changeAmount)} ₫`
                            : `Còn thiếu ${formatSalaryNumber(Math.abs(changeAmount))} ₫`}
                        </span>
                        {changeAmount >= 0 && cashGiven !== '' && (
                          <span className="text-[11px] bg-emerald-200/60 text-emerald-800 px-2 py-0.5 rounded-[4px]">
                            Đủ tiền
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <span className="text-[12px] font-medium text-slate-600 block mb-2">
                      Chọn nhanh số tiền:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {quickCashOptions.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => handleCashGivenChange(amt)}
                          className={`px-3 py-1.5 rounded-[6px] text-[12px] font-semibold border transition-all ${
                            cashGiven === amt
                              ? 'bg-[#064343] text-white border-[#064343]'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {formatSalaryNumber(amt)} ₫
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-[#202939]">
                  Ghi chú gia hạn (tùy chọn)
                </label>
                <textarea
                  rows={2}
                  placeholder="Ghi chú thêm về giao dịch gia hạn..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full p-2.5 text-[13px] bg-white rounded-[8px] border border-[#E2E8F0] focus:border-[#064343] focus:ring-1 focus:ring-[#064343] outline-none resize-none"
                />
              </div>
                </>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div className="text-center py-4 space-y-2">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-xs">
                  <CheckCircle2 className="w-10 h-10 stroke-[2.5]" />
                </div>
                <h4 className="text-[20px] font-extrabold text-[#011010]">
                  Gia hạn gói tập thành công!
                </h4>
                <p className="text-[13px] text-[#64748B] max-w-md mx-auto">
                  Thời hạn gói tập đã được gia hạn tiếp nối thành công trên hệ thống.
                </p>
              </div>

              <div className="p-5 rounded-[12px] bg-slate-50 border border-slate-200 space-y-3 font-mono text-[13px]">
                <div className="flex items-center justify-between pb-2 border-b border-dashed border-slate-300">
                  <span className="text-slate-500 font-sans">Mã hóa đơn:</span>
                  <span className="font-bold text-slate-900">{invoiceNumber}</span>
                </div>
                <div className="flex items-center justify-between pb-2 border-b border-dashed border-slate-300">
                  <span className="text-slate-500 font-sans">Hội viên:</span>
                  <span className="font-bold text-slate-900 font-sans">
                    {memberName} {memberCode && `(${memberCode})`}
                  </span>
                </div>
                <div className="flex items-center justify-between pb-2 border-b border-dashed border-slate-300">
                  <span className="text-slate-500 font-sans">Gói tập:</span>
                  <span className="font-bold text-[#064343] font-sans">{pkg.packageName}</span>
                </div>
                <div className="flex items-center justify-between pb-2 border-b border-dashed border-slate-300">
                  <span className="text-slate-500 font-sans">Hạn mới sau gia hạn:</span>
                  <span className="font-sans font-bold text-emerald-800">
                    {formatDate(smartDates.newEndStr)} (+{extensionDays} ngày)
                  </span>
                </div>
                <div className="flex items-center justify-between pb-2 border-b border-dashed border-slate-300">
                  <span className="text-slate-500 font-sans">Hình thức thanh toán:</span>
                  <span className="font-sans font-semibold text-slate-800">
                    {formatPaymentMethodLabel(paymentMethod)}
                  </span>
                </div>
                {paymentMethod === 'CASH' && cashGiven !== '' && (
                  <div className="flex items-center justify-between pb-2 border-b border-dashed border-slate-300">
                    <span className="text-slate-500 font-sans">Tiền khách đưa / Thối lại:</span>
                    <span className="font-sans text-slate-800">
                      {formatSalaryNumber(Number(cashGiven))} ₫ / {formatSalaryNumber(changeAmount)} ₫
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-1 text-[15px]">
                  <span className="text-slate-900 font-sans font-bold">Tổng tiền đã thanh toán:</span>
                  <span className="font-extrabold text-[#064343]">
                    {formatSalaryNumber(price)} ₫
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 min-[1680px]:px-6 py-3 min-[1680px]:py-4 border-t border-[#E2E8F0] bg-slate-50/70 flex flex-nowrap items-center justify-between gap-2.5">
          {step === 1 && (
            <>
              <button
                type="button"
                onClick={onClose}
                className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 border border-[#CDD5DF] text-[#525252] text-[12.5px] min-[1680px]:text-[13px] font-medium rounded-[8px] hover:bg-white transition-colors shrink-0"
              >
                Đóng
              </button>

              <button
                type="button"
                onClick={handleGoToStep2}
                className="h-[36px] min-[1680px]:h-[40px] px-5 min-[1680px]:px-6 bg-[#064343] hover:bg-[#053737] text-white text-[12.5px] min-[1680px]:text-[13px] font-normal rounded-[8px] inline-flex items-center gap-2 transition-all shadow-xs shrink-0"
              >
                <span>Tiếp tục thanh toán</span>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </button>
            </>
          )}

          {step === 2 && (
            pendingPayment ? (
              <div className="flex flex-nowrap items-center justify-end gap-2.5 min-[1680px]:gap-3 w-full">
                <button
                  type="button"
                  onClick={handleCloseDeferredPayment}
                  className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-white border border-[#CDD5DF] text-[#525252] text-[12.5px] min-[1680px]:text-[13px] font-medium rounded-[8px] hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Đóng chờ thanh toán
                </button>
                <button
                  type="button"
                  onClick={() => handleGatewayCancelled()}
                  className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-[#064343] hover:bg-[#053737] text-white text-[12.5px] min-[1680px]:text-[13px] font-normal rounded-[8px] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Đổi phương thức
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  disabled={isLoading}
                  className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 border border-[#CDD5DF] text-[#525252] text-[12.5px] min-[1680px]:text-[13px] font-medium rounded-[8px] hover:bg-white inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer shrink-0"
                >
                  <ChevronLeft className="w-4 h-4 shrink-0" />
                  <span>Quay lại</span>
                </button>

                <button
                  type="button"
                  onClick={handleConfirmSubmit}
                  disabled={isLoading}
                  className="h-[36px] min-[1680px]:h-[40px] px-5 min-[1680px]:px-6 bg-[#064343] hover:bg-[#053737] text-white text-[12.5px] min-[1680px]:text-[13px] font-normal rounded-[8px] inline-flex items-center gap-2 transition-all shadow-xs disabled:opacity-60 cursor-pointer shrink-0"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang xử lý gia hạn...</span>
                    </>
                  ) : (
                    <>
                      <VietQRIcon className="w-4 h-4 text-white" />
                      <span>
                        {paymentMethod === 'VIETQR'
                          ? 'Tạo giao dịch QR'
                          : 'Xác nhận đã thanh toán'}
                      </span>
                    </>
                  )}
                </button>
              </>
            )
          )}

          {step === 3 && (
            <>
              <button
                type="button"
                onClick={handlePrint}
                className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 border border-slate-300 text-slate-700 text-[12.5px] min-[1680px]:text-[13px] font-medium rounded-[8px] hover:bg-white inline-flex items-center gap-2 transition-colors shrink-0"
              >
                <Printer className="w-4 h-4 shrink-0" />
                <span>In hóa đơn / biên nhận</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="h-[36px] min-[1680px]:h-[40px] px-5 min-[1680px]:px-7 bg-[#064343] hover:bg-[#053737] text-white text-[12.5px] min-[1680px]:text-[13px] font-normal rounded-[8px] inline-flex items-center gap-2 transition-all shadow-xs shrink-0"
              >
                <Check className="w-4 h-4 stroke-[3] shrink-0" />
                <span>Hoàn tất</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default RenewPackageModal;
