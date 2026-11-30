'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Check,
  CheckCircle2,
  Loader2,
  Banknote,
  QrCode,
  Calendar,
  ChevronRight,
  ChevronLeft,
  Printer,
  Copy,
  Sparkles,
  AlertCircle,
  Receipt,
  Search,
} from 'lucide-react';
import { adminMemberService, packageService } from '@/lib/api';
import { formatSalaryNumber, formatDate } from '@/lib/utils';
import type { PackageSummary } from '@/types/package';
import type { RegisterPackageRequest } from '@/types/member';

interface RegisterPackageModalProps {
  open: boolean;
  memberId: string;
  memberName?: string;
  memberCode?: string;
  onClose: () => void;
  onSuccess: () => void;
}

type Step = 1 | 2 | 3;
type PaymentMethod = 'CASH' | 'VIETQR';

export function RegisterPackageModal({
  open,
  memberId,
  memberName = 'Hội viên',
  memberCode = '',
  onClose,
  onSuccess,
}: RegisterPackageModalProps) {
  const [step, setStep] = useState<Step>(1);
  const [packages, setPackages] = useState<PackageSummary[]>([]);
  const [isLoadingPackages, setIsLoadingPackages] = useState(false);
  const [packageSearch, setPackageSearch] = useState('');
  const [selectedPackage, setSelectedPackage] = useState<PackageSummary | null>(null);

  const todayStr = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, []);

  const [startDate, setStartDate] = useState(todayStr);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('VIETQR');
  const [cashGiven, setCashGiven] = useState<number | ''>('');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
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
    if (!open) {
      setStep(1);
      setSelectedPackage(null);
      setStartDate(todayStr);
      setPaymentMethod('VIETQR');
      setCashGiven('');
      setNote('');
      setErrorMessage(null);
      if (channelRef.current) {
        try {
          channelRef.current.postMessage({ type: 'RESET_STANDBY' });
        } catch {}
      }
      return;
    }

    async function loadPackages() {
      setIsLoadingPackages(true);
      setErrorMessage(null);
      try {
        const res = await packageService.getPackages({ pageSize: 100 });
        let items: PackageSummary[] = [];
        if (res && res.data && Array.isArray((res.data as any).items)) {
          items = (res.data as any).items;
        } else if (res && Array.isArray(res.data)) {
          items = res.data as any;
        } else {
          const adminRes = await packageService.adminList({ pageSize: 100 });
          if (adminRes && adminRes.data && Array.isArray((adminRes.data as any).items)) {
            items = (adminRes.data as any).items;
          }
        }
        setPackages(items);
        if (items.length > 0 && !selectedPackage) {
          const activeFirst = items.find((p) => p.status === 'ACTIVE') || items[0];
          setSelectedPackage(activeFirst);
        }
      } catch {
        try {
          const adminRes = await packageService.adminList({ pageSize: 100 });
          if (adminRes && adminRes.data && Array.isArray((adminRes.data as any).items)) {
            setPackages((adminRes.data as any).items);
            if ((adminRes.data as any).items.length > 0) {
              setSelectedPackage((adminRes.data as any).items[0]);
            }
          }
        } catch {
          setErrorMessage('Không thể tải danh sách gói tập. Vui lòng thử lại sau.');
        }
      } finally {
        setIsLoadingPackages(false);
      }
    }

    loadPackages();
  }, [open, todayStr]);

  const calculatedEndDate = useMemo(() => {
    if (!startDate || !selectedPackage) return '';
    const [y, m, d] = startDate.split('-').map(Number);
    const start = new Date(y, m - 1, d);
    if (isNaN(start.getTime())) return '';

    const daysToAdd = selectedPackage.durationDays > 0
      ? selectedPackage.durationDays
      : selectedPackage.durationMonths > 0
      ? selectedPackage.durationMonths * 30
      : 30;

    const end = new Date(start);
    end.setDate(end.getDate() + daysToAdd);
    const ey = end.getFullYear();
    const em = String(end.getMonth() + 1).padStart(2, '0');
    const ed = String(end.getDate()).padStart(2, '0');
    return `${ey}-${em}-${ed}`;
  }, [startDate, selectedPackage]);

  const transferContent = useMemo(() => {
    const code = memberCode ? memberCode.trim().toUpperCase() : 'DK';
    const pkgCode = selectedPackage?.packageCode || 'PKG';
    return `GYMX ${code} ${pkgCode}`;
  }, [memberCode, selectedPackage]);

  const vietQrUrl = useMemo(() => {
    if (!selectedPackage) return '';
    const amount = selectedPackage.price;
    const addInfo = encodeURIComponent(transferContent);
    const accountName = encodeURIComponent('GYMX FITNESS');
    return `https://img.vietqr.io/image/970422-0901234567-compact2.png?amount=${amount}&addInfo=${addInfo}&accountName=${accountName}`;
  }, [selectedPackage, transferContent]);

  const changeAmount = useMemo(() => {
    if (!selectedPackage || cashGiven === '') return 0;
    return Number(cashGiven) - selectedPackage.price;
  }, [cashGiven, selectedPackage]);

  const filteredPackages = useMemo(() => {
    if (!packageSearch.trim()) return packages;
    const q = packageSearch.toLowerCase();
    return packages.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.packageCode.toLowerCase().includes(q) ||
        (p.categoryName && p.categoryName.toLowerCase().includes(q))
    );
  }, [packages, packageSearch]);

  const quickCashOptions = useMemo(() => {
    if (!selectedPackage) return [];
    const p = selectedPackage.price;
    const options: number[] = [p];
    const roundNext100k = Math.ceil(p / 100000) * 100000;
    if (roundNext100k > p && !options.includes(roundNext100k)) {
      options.push(roundNext100k);
    }
    const roundNext500k = Math.ceil(p / 500000) * 500000;
    if (roundNext500k > p && !options.includes(roundNext500k)) {
      options.push(roundNext500k);
    }
    const roundNext1m = Math.ceil(p / 1000000) * 1000000;
    if (roundNext1m > p && !options.includes(roundNext1m)) {
      options.push(roundNext1m);
    }
    const standardDenominations = [500000, 1000000, 2000000, 5000000];
    for (const d of standardDenominations) {
      if (d > p && !options.includes(d) && options.length < 5) {
        options.push(d);
      }
    }
    return options;
  }, [selectedPackage]);

  const broadcastPaymentPending = (method: PaymentMethod, currentCash: number | '') => {
    if (!channelRef.current || !selectedPackage) return;
    try {
      channelRef.current.postMessage({
        type: 'PAYMENT_PENDING',
        data: {
          memberName,
          memberCode,
          packageName: selectedPackage.name,
          packageCode: selectedPackage.packageCode,
          amount: selectedPackage.price,
          paymentMethod: method,
          cashGiven: currentCash === '' ? 0 : Number(currentCash),
          changeAmount: currentCash === '' ? 0 : Math.max(0, Number(currentCash) - selectedPackage.price),
          qrUrl: vietQrUrl,
          transferContent,
          bankName: 'MB Bank (Quân Đội)',
          accountNo: '0901234567',
          accountName: 'GYMX FITNESS AND YOGA',
        },
      });
    } catch {}
  };

  const handleGoToStep2 = () => {
    if (!selectedPackage) {
      setErrorMessage('Vui lòng chọn một gói tập.');
      return;
    }
    if (!startDate) {
      setErrorMessage('Vui lòng chọn ngày bắt đầu.');
      return;
    }
    setErrorMessage(null);
    setStep(2);
    broadcastPaymentPending(paymentMethod, cashGiven);
  };

  const handlePaymentMethodChange = (m: PaymentMethod) => {
    setPaymentMethod(m);
    broadcastPaymentPending(m, cashGiven);
  };

  const handleCashGivenChange = (val: number | '') => {
    setCashGiven(val);
    broadcastPaymentPending('CASH', val);
  };

  const handleCopy = (text: string, field: string) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  const handleConfirmPayment = async () => {
    if (!selectedPackage) return;
    if (paymentMethod === 'CASH') {
      if (cashGiven === '' || Number(cashGiven) < selectedPackage.price) {
        setErrorMessage('Số tiền khách đưa chưa đủ để thanh toán.');
        return;
      }
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const generatedInv = `INV-${Date.now().toString().slice(-8)}`;
    setInvoiceNumber(generatedInv);

    const payload: RegisterPackageRequest = {
      packageId: selectedPackage.id,
      startDate: `${startDate}T00:00:00.000Z`,
      price: selectedPackage.price,
      paymentMethod: paymentMethod === 'VIETQR' ? 'TRANSFER' : 'CASH',
      note: note.trim() || undefined,
    };

    try {
      await adminMemberService.registerPackage(memberId, payload);
      if (channelRef.current) {
        try {
          channelRef.current.postMessage({
            type: 'PAYMENT_SUCCESS',
            data: {
              memberName,
              memberCode,
              packageName: selectedPackage.name,
              amount: selectedPackage.price,
              invoiceCode: generatedInv,
            },
          });
        } catch {}
      }
      setStep(3);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Có lỗi xảy ra khi đăng ký gói tập.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  const handleFinish = () => {
    onSuccess();
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-[12px] shadow-2xl w-full max-w-[820px] max-h-[92vh] flex flex-col overflow-hidden border border-[#E2E8F0]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0] bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[10px] bg-[#064343] text-white flex items-center justify-center shadow-xs">
              <Sparkles className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h3 className="text-[17px] font-bold text-[#011010] leading-snug">
                Đăng ký gói tập mới
              </h3>
              <p className="text-[12px] text-[#64748B]">
                Hội viên: <span className="font-semibold text-[#064343]">{memberName}</span>
                {memberCode && <span className="ml-1 text-slate-500 font-mono">({memberCode})</span>}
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

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {errorMessage && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-[10px] flex items-start gap-3 text-red-700 animate-in fade-in duration-150">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" />
              <div className="text-[13px] leading-relaxed">{errorMessage}</div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-[15px] font-bold text-[#011010]">
                    Bước 1: Chọn gói tập & Thời hạn áp dụng
                  </h4>
                  <p className="text-[12px] text-[#64748B]">
                    Chọn gói tập phù hợp và thiết lập ngày bắt đầu kích hoạt
                  </p>
                </div>

                <div className="relative w-full sm:w-[260px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Tìm tên hoặc mã gói..."
                    className="w-full h-[38px] pl-9 pr-3 text-[13px] rounded-[8px] border border-[#E2E8F0] focus:border-[#064343] focus:ring-1 focus:ring-[#064343] outline-none"
                    value={packageSearch}
                    onChange={(e) => setPackageSearch(e.target.value)}
                  />
                </div>
              </div>

              {isLoadingPackages ? (
                <div className="h-[220px] flex flex-col items-center justify-center gap-3 bg-slate-50 rounded-[10px] border border-slate-100">
                  <Loader2 className="w-7 h-7 animate-spin text-[#064343]" />
                  <p className="text-[13px] text-slate-500">Đang tải danh sách gói tập...</p>
                </div>
              ) : filteredPackages.length === 0 ? (
                <div className="h-[180px] flex flex-col items-center justify-center gap-2 bg-slate-50 rounded-[10px] border border-dashed border-slate-300">
                  <p className="text-[13px] text-slate-600 font-medium">Không tìm thấy gói tập phù hợp</p>
                  <p className="text-[12px] text-slate-400">Vui lòng thử lại với từ khóa tìm kiếm khác</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[280px] overflow-y-auto pr-1">
                  {filteredPackages.map((pkg) => {
                    const isSelected = selectedPackage?.id === pkg.id;
                    const durationText = pkg.durationDays
                      ? `${pkg.durationDays} ngày`
                      : pkg.durationMonths
                      ? `${pkg.durationMonths} tháng`
                      : '30 ngày';

                    return (
                      <div
                        key={pkg.id}
                        onClick={() => setSelectedPackage(pkg)}
                        className={`p-4 rounded-[10px] border transition-all cursor-pointer flex flex-col justify-between gap-2 relative ${
                          isSelected
                            ? 'border-[#064343] bg-[#064343]/5 ring-2 ring-[#064343]/20 shadow-xs'
                            : 'border-[#E2E8F0] bg-white hover:border-[#064343]/40 hover:bg-slate-50/50'
                        }`}
                      >
                        {isSelected && (
                          <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#064343] text-white flex items-center justify-center shadow-xs">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </div>
                        )}
                        <div>
                          <span className="text-[11px] font-mono uppercase text-[#064343] font-semibold tracking-wider">
                            {pkg.packageCode}
                          </span>
                          <h5 className="text-[14px] font-bold text-[#011010] mt-0.5 line-clamp-1">
                            {pkg.name}
                          </h5>
                          {pkg.description && (
                            <p className="text-[12px] text-[#64748B] line-clamp-2 mt-1">
                              {pkg.description}
                            </p>
                          )}
                        </div>

                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                          <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-[4px]">
                            {durationText}
                          </span>
                          <span className="text-[14px] font-extrabold text-[#064343]">
                            {formatSalaryNumber(pkg.price)} ₫
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-[10px] bg-slate-50/90 border border-slate-200">
                <div className="space-y-1.5">
                  <label className="text-[13px] font-semibold text-[#202939] flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#064343]" />
                    <span>Ngày bắt đầu hiệu lực</span>
                  </label>
                  <input
                    type="date"
                    min={todayStr}
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full h-[40px] px-3 text-[13px] bg-white rounded-[8px] border border-[#E2E8F0] focus:border-[#064343] focus:ring-1 focus:ring-[#064343] outline-none font-medium"
                  />
                  <p className="text-[11px] text-slate-500">Mặc định tính từ ngày hôm nay</p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[13px] font-semibold text-[#202939]">
                    Xem trước ngày hết hạn
                  </label>
                  <div className="h-[40px] px-3 bg-white rounded-[8px] border border-[#E2E8F0] flex items-center justify-between">
                    <span className="text-[13px] font-bold text-[#064343]">
                      {calculatedEndDate ? formatDate(calculatedEndDate) : '—'}
                    </span>
                    <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-[4px]">
                      {selectedPackage
                        ? selectedPackage.durationDays
                          ? `${selectedPackage.durationDays} ngày`
                          : `${selectedPackage.durationMonths || 1} tháng`
                        : '—'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">Tự động cộng thời hạn của gói tập</p>
                </div>
              </div>

              {selectedPackage && (
                <div className="p-4 rounded-[10px] bg-[#064343]/5 border border-[#064343]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[12px] text-slate-500">Gói đã chọn:</span>
                    <p className="text-[15px] font-bold text-[#064343]">
                      {selectedPackage.name} ({selectedPackage.packageCode})
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className="text-[12px] text-slate-500">Tổng tiền thanh toán:</span>
                    <p className="text-[20px] font-extrabold text-[#064343] leading-none mt-0.5">
                      {formatSalaryNumber(selectedPackage.price)} ₫
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 2 && selectedPackage && (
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
                    {formatSalaryNumber(selectedPackage.price)} ₫
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handlePaymentMethodChange('VIETQR')}
                  className={`p-3.5 rounded-[10px] border flex items-center justify-center gap-2.5 transition-all font-semibold text-[13px] ${
                    paymentMethod === 'VIETQR'
                      ? 'border-[#064343] bg-[#064343] text-white shadow-xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <QrCode className="w-4 h-4" />
                  <span>Chuyển khoản VietQR</span>
                </button>

                <button
                  type="button"
                  onClick={() => handlePaymentMethodChange('CASH')}
                  className={`p-3.5 rounded-[10px] border flex items-center justify-center gap-2.5 transition-all font-semibold text-[13px] ${
                    paymentMethod === 'CASH'
                      ? 'border-[#064343] bg-[#064343] text-white shadow-xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Banknote className="w-4 h-4" />
                  <span>Tiền mặt tại quầy</span>
                </button>
              </div>

              {paymentMethod === 'VIETQR' && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 p-4 rounded-[12px] bg-slate-50 border border-slate-200">
                  <div className="md:col-span-5 flex flex-col items-center justify-center p-3 bg-white rounded-[10px] border border-slate-200 shadow-xs">
                    <div className="relative w-[190px] h-[190px] flex items-center justify-center">
                      <img
                        src={vietQrUrl}
                        alt="Mã VietQR Thanh toán"
                        className="w-full h-full object-contain rounded-[6px]"
                      />
                    </div>
                    <span className="text-[11px] text-slate-500 font-medium mt-2 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                      Quét mã bằng mọi App Ngân hàng
                    </span>
                  </div>

                  <div className="md:col-span-7 flex flex-col justify-between space-y-3">
                    <div className="space-y-2.5 text-[13px]">
                      <div className="flex items-center justify-between pb-1.5 border-b border-slate-200/80">
                        <span className="text-slate-500">Ngân hàng thụ hưởng:</span>
                        <span className="font-semibold text-slate-900">MB Bank (Quân Đội)</span>
                      </div>

                      <div className="flex items-center justify-between pb-1.5 border-b border-slate-200/80">
                        <span className="text-slate-500">Số tài khoản:</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-slate-900">0901234567</span>
                          <button
                            type="button"
                            onClick={() => handleCopy('0901234567', 'acc')}
                            className="p-1 text-slate-400 hover:text-[#064343]"
                            title="Sao chép"
                          >
                            {copiedField === 'acc' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pb-1.5 border-b border-slate-200/80">
                        <span className="text-slate-500">Chủ tài khoản:</span>
                        <span className="font-semibold text-slate-900 uppercase">GYMX FITNESS AND YOGA</span>
                      </div>

                      <div className="flex items-center justify-between pb-1.5 border-b border-slate-200/80">
                        <span className="text-slate-500">Số tiền:</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-extrabold text-[#064343]">
                            {formatSalaryNumber(selectedPackage.price)} ₫
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(String(selectedPackage.price), 'amt')}
                            className="p-1 text-slate-400 hover:text-[#064343]"
                            title="Sao chép"
                          >
                            {copiedField === 'amt' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Nội dung chuyển khoản:</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-[4px] border border-emerald-200">
                            {transferContent}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(transferContent, 'content')}
                            className="p-1 text-slate-400 hover:text-[#064343]"
                            title="Sao chép"
                          >
                            {copiedField === 'content' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="p-2.5 bg-blue-50/70 border border-blue-200 rounded-[8px] text-[12px] text-blue-800 leading-snug">
                      Đã hiển thị VietQR lên màn hình phụ cho hội viên quét mã. Lễ tân kiểm tra biến động số dư trước khi bấm xác nhận.
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === 'CASH' && (
                <div className="p-4 rounded-[12px] bg-slate-50 border border-slate-200 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[13px] font-semibold text-[#202939]">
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
                          className="w-full h-[44px] px-3.5 pr-8 text-[15px] font-bold text-slate-900 bg-white rounded-[8px] border border-[#E2E8F0] focus:border-[#064343] focus:ring-1 focus:ring-[#064343] outline-none"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[13px] font-bold text-slate-400">
                          ₫
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[13px] font-semibold text-[#202939]">
                        Tiền thối lại cho khách
                      </label>
                      <div
                        className={`h-[44px] px-3.5 rounded-[8px] border flex items-center justify-between font-bold text-[15px] ${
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
                  Ghi chú thanh toán (tùy chọn)
                </label>
                <textarea
                  rows={2}
                  placeholder="Nhập ghi chú giao dịch, voucher hoặc yêu cầu đặc biệt..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full p-2.5 text-[13px] bg-white rounded-[8px] border border-[#E2E8F0] focus:border-[#064343] focus:ring-1 focus:ring-[#064343] outline-none resize-none"
                />
              </div>
            </div>
          )}

          {step === 3 && selectedPackage && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div className="text-center py-4 space-y-2">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-xs">
                  <CheckCircle2 className="w-10 h-10 stroke-[2.5]" />
                </div>
                <h4 className="text-[20px] font-extrabold text-[#011010]">
                  Đăng ký & Kích hoạt gói tập thành công!
                </h4>
                <p className="text-[13px] text-[#64748B] max-w-md mx-auto">
                  Gói tập của hội viên đã được kích hoạt trên hệ thống. Hóa đơn và biên nhận đã được tạo thành công.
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
                  <span className="font-bold text-[#064343] font-sans">{selectedPackage.name}</span>
                </div>
                <div className="flex items-center justify-between pb-2 border-b border-dashed border-slate-300">
                  <span className="text-slate-500 font-sans">Thời hạn gói:</span>
                  <span className="font-sans text-slate-800">
                    {formatDate(startDate)} đến {formatDate(calculatedEndDate)}
                  </span>
                </div>
                <div className="flex items-center justify-between pb-2 border-b border-dashed border-slate-300">
                  <span className="text-slate-500 font-sans">Hình thức thanh toán:</span>
                  <span className="font-sans font-semibold text-slate-800">
                    {paymentMethod === 'VIETQR' ? 'Chuyển khoản VietQR' : 'Tiền mặt tại quầy'}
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
                  <span className="text-slate-900 font-sans font-bold">Tổng tiền thanh toán:</span>
                  <span className="font-extrabold text-[#064343]">
                    {formatSalaryNumber(selectedPackage.price)} ₫
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-[#E2E8F0] bg-slate-50/70 flex items-center justify-between">
          {step === 1 && (
            <>
              <button
                type="button"
                onClick={onClose}
                className="h-[40px] px-5 border border-[#CDD5DF] text-[#525252] text-[13px] font-medium rounded-[8px] hover:bg-white transition-colors"
              >
                Hủy
              </button>

              <button
                type="button"
                onClick={handleGoToStep2}
                disabled={!selectedPackage}
                className="h-[40px] px-6 bg-[#064343] hover:bg-[#053737] text-white text-[13px] font-semibold rounded-[8px] inline-flex items-center gap-2 transition-all shadow-xs disabled:opacity-50"
              >
                <span>Tiếp tục thanh toán</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}

          {step === 2 && (
            <>
              <button
                type="button"
                onClick={() => setStep(1)}
                disabled={isSubmitting}
                className="h-[40px] px-5 border border-[#CDD5DF] text-[#525252] text-[13px] font-medium rounded-[8px] hover:bg-white inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Quay lại</span>
              </button>

              <button
                type="button"
                onClick={handleConfirmPayment}
                disabled={isSubmitting}
                className="h-[40px] px-6 bg-[#064343] hover:bg-[#053737] text-white text-[13px] font-semibold rounded-[8px] inline-flex items-center gap-2 transition-all shadow-xs disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang xử lý kích hoạt...</span>
                  </>
                ) : (
                  <>
                    <Receipt className="w-4 h-4" />
                    <span>Xác nhận đã thanh toán</span>
                  </>
                )}
              </button>
            </>
          )}

          {step === 3 && (
            <>
              <button
                type="button"
                onClick={handlePrint}
                className="h-[40px] px-5 border border-slate-300 text-slate-700 text-[13px] font-medium rounded-[8px] hover:bg-white inline-flex items-center gap-2 transition-colors"
              >
                <Printer className="w-4 h-4" />
                <span>In hóa đơn / biên nhận</span>
              </button>

              <button
                type="button"
                onClick={handleFinish}
                className="h-[40px] px-7 bg-[#064343] hover:bg-[#053737] text-white text-[13px] font-semibold rounded-[8px] inline-flex items-center gap-2 transition-all shadow-xs"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>Hoàn tất</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default RegisterPackageModal;
