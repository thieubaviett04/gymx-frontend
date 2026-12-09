'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  X,
  Check,
  CheckCircle2,
  Loader2,
  Banknote,
  CreditCard,
  ChevronRight,
  ChevronLeft,
  Printer,
  Copy,
  Sparkles,
  AlertCircle,
  Search,
} from 'lucide-react';
import { Link } from '@/i18n/routing';
import { adminMemberService, adminMemberPackageService, packageService, paymentService } from '@/lib/api';
import { GatewayPaymentPanel } from '@/components/shared';
import { DatePicker, VietQRIcon } from '@/components/ui';
import { formatPaymentMethodLabel, showFlashToast } from '@/lib/payments';
import { formatSalaryNumber, formatDate } from '@/lib/utils';
import { getErrorMessage } from '@/lib/utils/error-helper';
import type { PackageSummary } from '@/types/package';
import type { MemberPackageDetail, RegisterPackageRequest } from '@/types/member';
import type {
  PaymentGatewayInfo,
  PaymentMethodType,
  PaymentNotificationPayload,
} from '@/types/payment';

interface RegisterPackageModalProps {
  open: boolean;
  memberId: string;
  memberName?: string;
  memberCode?: string;
  onClose: () => void;
  onSuccess: () => void;
}

type Step = 1 | 2 | 3;

const STEP_LABELS: { step: Step; title: string }[] = [
  { step: 1, title: 'Chọn gói & Thời hạn' },
  { step: 2, title: 'Thanh toán POS' },
  { step: 3, title: 'Hoàn tất & Hóa đơn' },
];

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
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedPackage, setSelectedPackage] = useState<PackageSummary | null>(null);

  const todayDate = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const todayStr = useMemo(() => {
    const y = todayDate.getFullYear();
    const m = String(todayDate.getMonth() + 1).padStart(2, '0');
    const d = String(todayDate.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, [todayDate]);

  const queryClient = useQueryClient();
  const [startDate, setStartDate] = useState(todayStr);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('VIETQR');
  const [cashGiven, setCashGiven] = useState<number | ''>('');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingPayment, setPendingPayment] = useState<PaymentGatewayInfo | null>(null);
  const [createdPendingPackageId, setCreatedPendingPackageId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState('');

  const channelRef = useRef<BroadcastChannel | null>(null);

  const { data: memberPackagesRes } = useQuery({
    queryKey: ['admin-member-packages', memberId],
    queryFn: () => adminMemberService.packages(memberId),
    enabled: open && !!memberId,
  });

  const existingMemberPackages: MemberPackageDetail[] = memberPackagesRes?.data ?? [];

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
      setPackageSearch('');
      setSelectedCategory('ALL');
      setSelectedPackage(null);
      setStartDate(todayStr);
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

    async function loadPackages() {
      setIsLoadingPackages(true);
      setErrorMessage(null);
      try {
        const res = await packageService.getPackages({ pageSize: 100 });
        let items: PackageSummary[] = [];
        if (res?.data && Array.isArray((res.data as { items?: PackageSummary[] }).items)) {
          items = (res.data as { items: PackageSummary[] }).items;
        } else if (res && Array.isArray(res.data)) {
          items = res.data as PackageSummary[];
        } else {
          const adminRes = await packageService.adminList({ pageSize: 100 });
          if (adminRes?.data && Array.isArray((adminRes.data as { items?: PackageSummary[] }).items)) {
            items = (adminRes.data as { items: PackageSummary[] }).items;
          }
        }
        const activeItems = items.filter((p) => p.status === 'ACTIVE');
        const usableItems = activeItems.length > 0 ? activeItems : items;
        setPackages(usableItems);
        if (usableItems.length > 0) {
          setSelectedPackage(usableItems[0]);
        }
      } catch {
        try {
          const adminRes = await packageService.adminList({ pageSize: 100 });
          const adminItems = (adminRes?.data as { items?: PackageSummary[] })?.items || [];
          const activeItems = adminItems.filter((p) => p.status === 'ACTIVE');
          const usableItems = activeItems.length > 0 ? activeItems : adminItems;
          setPackages(usableItems);
          if (usableItems.length > 0) {
            setSelectedPackage(usableItems[0]);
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

  const categories = useMemo(() => {
    const names = Array.from(
      new Set(
        packages
          .map((p) => p.categoryName?.trim())
          .filter((name): name is string => Boolean(name))
      )
    );
    return names;
  }, [packages]);

  const duplicateActivePackage = useMemo(() => {
    if (!selectedPackage) return null;
    return (
      existingMemberPackages.find(
        (mp) =>
          mp.packageId === selectedPackage.id &&
          (mp.status === 'ACTIVE' || mp.status === 'SUSPENDED')
      ) || null
    );
  }, [existingMemberPackages, selectedPackage]);

  const calculatedEndDate = useMemo(() => {
    if (!startDate || !selectedPackage) return '';
    const [y, m, d] = startDate.split('-').map(Number);
    const start = new Date(y, m - 1, d);
    if (isNaN(start.getTime())) return '';

    const daysToAdd =
      selectedPackage.durationDays > 0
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


  const changeAmount = useMemo(() => {
    if (!selectedPackage || cashGiven === '') return 0;
    return Number(cashGiven) - selectedPackage.price;
  }, [cashGiven, selectedPackage]);

  const filteredPackages = useMemo(() => {
    return packages.filter((p) => {
      const matchesCat =
        selectedCategory === 'ALL' ||
        (p.categoryName?.trim() || '') === selectedCategory;
      if (!matchesCat) return false;
      if (!packageSearch.trim()) return true;
      const q = packageSearch.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.packageCode.toLowerCase().includes(q) ||
        (p.categoryName && p.categoryName.toLowerCase().includes(q))
      );
    });
  }, [packages, packageSearch, selectedCategory]);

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

  const broadcastPaymentPending = (
    method: PaymentMethodType,
    currentCash: number | '',
    gatewayInfo?: PaymentGatewayInfo | null,
    qrDataUrl?: string
  ) => {
    if (!channelRef.current || !selectedPackage) return;
    try {
      channelRef.current.postMessage({
        type: 'PAYMENT_PENDING',
        data: {
          orderCode: gatewayInfo?.orderCode,
          memberName,
          memberCode,
          packageName: selectedPackage.name,
          packageCode: selectedPackage.packageCode,
          amount: gatewayInfo?.amount ?? selectedPackage.price,
          paymentMethod: method,
          cashGiven: currentCash === '' ? 0 : Number(currentCash),
          changeAmount:
            currentCash === ''
              ? 0
              : Math.max(0, Number(currentCash) - selectedPackage.price),
          qrUrl: qrDataUrl,
          transferContent: gatewayInfo ? `Đơn #${gatewayInfo.orderCode}` : `GYMX ${memberCode || 'DK'} ${selectedPackage.packageCode}`,
          bankName: gatewayInfo ? 'PayOS VietQR' : 'VietQR 24/7',
          accountNo: gatewayInfo ? String(gatewayInfo.orderCode) : '',
          accountName: 'GYMX FITNESS AND YOGA',
          invoiceCode: gatewayInfo?.invoiceNumber,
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
      setErrorMessage('Vui lòng chọn ngày bắt đầu hiệu lực.');
      return;
    }
    setErrorMessage(null);
    setPendingPayment(null);
    setStep(2);
    if (paymentMethod !== 'VIETQR') {
      broadcastPaymentPending(paymentMethod, cashGiven);
    }
  };

  const handlePaymentMethodChange = (m: PaymentMethodType) => {
    setPaymentMethod(m);
    setErrorMessage(null);
    if (m !== 'VIETQR') {
      broadcastPaymentPending(m, cashGiven);
    }
  };

  const handleCashGivenChange = (val: number | '') => {
    setCashGiven(val);
    setErrorMessage(null);
    broadcastPaymentPending('CASH', val);
  };

  const handleCopy = (text: string, field: string) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  const handleGatewayPaid = (payload: PaymentNotificationPayload) => {
    if (!selectedPackage) return;
    const finalInv = payload.invoiceNumber || pendingPayment?.invoiceNumber || invoiceNumber;
    setInvoiceNumber(finalInv);
    setPendingPayment(null);
    setCreatedPendingPackageId(null);

    queryClient.invalidateQueries({ queryKey: ['admin-member', memberId] });
    queryClient.invalidateQueries({ queryKey: ['admin-member-packages', memberId] });
    queryClient.invalidateQueries({ queryKey: ['admin-member-transactions', memberId] });

    if (channelRef.current) {
      try {
        channelRef.current.postMessage({
          type: 'PAYMENT_SUCCESS',
          data: {
            orderCode: payload.orderCode,
            memberName,
            memberCode,
            packageName: selectedPackage.name,
            amount: payload.amount || selectedPackage.price,
            invoiceCode: finalInv,
          },
        });
      } catch {}
    }
    setStep(3);
    showFlashToast('success', 'Thanh toán VietQR thành công! Gói tập đã được kích hoạt.');
  };

  const handleCloseDeferredPayment = () => {
    setPendingPayment(null);
    queryClient.invalidateQueries({ queryKey: ['admin-member', memberId] });
    queryClient.invalidateQueries({ queryKey: ['admin-member-packages', memberId] });
    queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
    queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
    showFlashToast('success', 'Hợp đồng đã được lưu ở trạng thái Chờ thanh toán.');
    onSuccess?.();
    onClose();
  };

  const handleGatewayCancelled = (payload?: Partial<PaymentNotificationPayload>) => {
    const orderCode = payload?.orderCode || pendingPayment?.orderCode;
    if (orderCode) {
      paymentService.cancel(orderCode).catch(() => {});
    }
    setPendingPayment(null);
    queryClient.invalidateQueries({ queryKey: ['admin-member-packages', memberId] });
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

    const payload: RegisterPackageRequest = {
      packageId: selectedPackage.id,
      startDate,
      price: selectedPackage.price,
      paymentMethod,
      note: note.trim() || undefined,
    };

    try {
      const res = createdPendingPackageId
        ? await adminMemberPackageService.payPackage(memberId, createdPendingPackageId, {
            amount: selectedPackage.price,
            paymentMethod,
          })
        : await adminMemberService.registerPackage(memberId, payload);
      const created = res?.data;

      if (created?.paymentInfo) {
        if (created.id) {
          setCreatedPendingPackageId(created.id);
        }
        setInvoiceNumber(created.paymentInfo.invoiceNumber || '');
        setPendingPayment(created.paymentInfo);
        broadcastPaymentPending('VIETQR', '', created.paymentInfo);
        return;
      }

      setCreatedPendingPackageId(null);

      const generatedInv = `INV-${Date.now().toString().slice(-8)}`;
      setInvoiceNumber(generatedInv);
      queryClient.invalidateQueries({ queryKey: ['admin-member', memberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages', memberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-transactions', memberId] });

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
      showFlashToast('success', 'Đăng ký và thanh toán gói tập thành công!');
    } catch (err: unknown) {
      const msg = getErrorMessage(err) || 'Có lỗi xảy ra khi đăng ký gói tập.';
      setErrorMessage(msg);
      showFlashToast('error', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrint = () => {
    if (typeof window === 'undefined') return;
    const printEl = document.getElementById('register-receipt-print-area');
    if (!printEl) {
      window.print();
      return;
    }
    const printWin = window.open('', '_blank', 'width=520,height=700');
    if (!printWin) {
      window.print();
      return;
    }
    printWin.document.write(
      `<!DOCTYPE html><html><head><title>Hóa đơn ${invoiceNumber}</title><style>body{font-family:Inter,system-ui,sans-serif;padding:24px;color:#0F172A;margin:0}h4{margin:0 0 8px;text-align:center}.row{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px dashed #CBD5E1;font-size:13px}.total{font-weight:700;font-size:15px;color:#064343;border-bottom:none;padding-top:12px}</style></head><body>` +
        `<h4>GYMMAX FITNESS &amp; YOGA</h4>` +
        `<p style="text-align:center;font-size:12px;color:#64748B;margin:0 0 16px">Biên nhận đăng ký gói tập</p>` +
        `<div class="row"><span>Mã hóa đơn:</span><strong>${invoiceNumber}</strong></div>` +
        `<div class="row"><span>Hội viên:</span><strong>${memberName}${memberCode ? ` (${memberCode})` : ''}</strong></div>` +
        `<div class="row"><span>Gói tập:</span><strong>${selectedPackage?.name || ''}</strong></div>` +
        `<div class="row"><span>Thời hạn:</span><span>${formatDate(startDate)} - ${formatDate(calculatedEndDate)}</span></div>` +
        `<div class="row"><span>Thanh toán:</span><span>${formatPaymentMethodLabel(paymentMethod)}</span></div>` +
        `<div class="row total"><span>Tổng thanh toán:</span><span>${formatSalaryNumber(selectedPackage?.price || 0)} ₫</span></div>` +
        `</body></html>`
    );
    printWin.document.close();
    printWin.focus();
    printWin.print();
    printWin.close();
  };

  const handleFinish = () => {
    onSuccess();
    onClose();
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Đăng ký gói tập mới"
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[740px] min-[1680px]:w-[820px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
      >
        <div className="pt-4 pb-3 min-[1680px]:pt-5 min-[1680px]:pb-4 pr-5 min-[1680px]:pr-6 pl-0 flex items-center justify-between shrink-0 bg-white border-b border-[#F1F5F9]">
          <div className="flex flex-col border-l-[4px] border-[#064343] pl-4 min-[1680px]:pl-5 min-w-0">
            <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-tight tracking-[-0.025em]">
              Đăng ký gói tập mới
            </h2>
            <p className="text-[12px] min-[1680px]:text-[12.5px] text-[#64748B] mt-0.5 truncate">
              Hội viên: <span className="font-semibold text-[#064343]">{memberName}</span>
              {memberCode && <span className="ml-1.5 text-slate-500 font-mono">({memberCode})</span>}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#E5E5E5] text-[#525252] flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-50"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between gap-2 overflow-x-auto shrink-0">
          {STEP_LABELS.map((item, idx) => {
            const isActive = step === item.step;
            const isDone = step > item.step;
            return (
              <React.Fragment key={item.step}>
                {idx > 0 && <div className="hidden sm:block flex-1 h-[1px] bg-[#E2E8F0] min-w-[24px]" />}
                <div className="flex items-center gap-2 shrink-0">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[12px] font-bold transition-colors ${
                      isActive
                        ? 'bg-[#064343] text-white'
                        : isDone
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {isDone ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : item.step}
                  </div>
                  <span
                    className={`text-[13px] whitespace-nowrap ${
                      isActive
                        ? 'font-semibold text-[#011010]'
                        : isDone
                        ? 'font-medium text-emerald-700'
                        : 'font-normal text-[#64748B]'
                    }`}
                  >
                    {item.title}
                  </span>
                </div>
              </React.Fragment>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 min-[1680px]:p-6 space-y-4 min-[1680px]:space-y-5">
          {errorMessage && (
            <div className="p-3 min-[1680px]:p-3.5 bg-[#FFF5F5] border border-[#EE464C] rounded-[8px] flex items-start gap-2.5 text-[#EE464C] animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="text-[12.5px] min-[1680px]:text-[13px] leading-snug">{errorMessage}</div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5 min-[1680px]:space-y-6">
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    CHỌN GÓI TẬP
                  </h4>

                  <div className="relative w-full sm:w-[260px]">
                    <Search className="w-4 h-4 text-[#9EA5C0] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Tìm tên hoặc mã gói..."
                      className="w-full h-[36px] min-[1680px]:h-[38px] pl-9 pr-3 text-[12.5px] min-[1680px]:text-[13px] bg-slate-50 rounded-[8px] border border-slate-200 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343] outline-none transition-colors"
                      value={packageSearch}
                      onChange={(e) => setPackageSearch(e.target.value)}
                    />
                  </div>
                </div>

                {categories.length > 0 && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('ALL')}
                      className={`px-3 py-1.5 rounded-[8px] text-[12.5px] font-medium transition-colors cursor-pointer ${
                        selectedCategory === 'ALL'
                          ? 'bg-[#064343] text-white'
                          : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#202939] hover:bg-slate-100'
                      }`}
                    >
                      Tất cả
                    </button>
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-3 py-1.5 rounded-[8px] text-[12.5px] font-medium transition-colors cursor-pointer ${
                          selectedCategory === cat
                            ? 'bg-[#064343] text-white'
                            : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#202939] hover:bg-slate-100'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}

                {isLoadingPackages ? (
                  <div className="h-[220px] flex flex-col items-center justify-center gap-3 bg-slate-50 rounded-[10px] border border-slate-100">
                    <Loader2 className="w-7 h-7 animate-spin text-[#064343]" />
                    <p className="text-[13px] text-slate-500">Đang tải danh sách gói tập...</p>
                  </div>
                ) : filteredPackages.length === 0 ? (
                  <div className="h-[180px] flex flex-col items-center justify-center gap-1.5 bg-slate-50 rounded-[10px] border border-dashed border-slate-300">
                    <p className="text-[13.5px] text-slate-600 font-medium">
                      Không tìm thấy gói tập phù hợp
                    </p>
                    <p className="text-[12px] text-slate-400">
                      Vui lòng thử lại với từ khóa hoặc danh mục khác
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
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
                          className={`p-3.5 rounded-[10px] border transition-all cursor-pointer flex flex-col justify-between gap-2.5 relative ${
                            isSelected
                              ? 'border-[#064343] bg-[#064343]/5 ring-2 ring-[#064343]/20 shadow-xs'
                              : 'border-[#E2E8F0] bg-white hover:border-[#064343]/40 hover:bg-slate-50/60'
                          }`}
                        >
                          {isSelected && (
                            <div className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-[#064343] text-white flex items-center justify-center shadow-xs">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                          )}

                          <div className="pr-6">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[11px] font-mono uppercase text-[#064343] font-semibold tracking-wider">
                                {pkg.packageCode}
                              </span>
                              {pkg.categoryName && (
                                <span className="text-[10.5px] font-medium text-[#525252] bg-slate-100 px-1.5 py-0.5 rounded-[4px]">
                                  {pkg.categoryName}
                                </span>
                              )}
                            </div>
                            <h5 className="text-[14px] font-bold text-[#011010] mt-1 line-clamp-1">
                              {pkg.name}
                            </h5>
                            {pkg.description && (
                              <p className="text-[12px] text-[#64748B] line-clamp-2 mt-0.5">
                                {pkg.description}
                              </p>
                            )}
                          </div>

                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                            <span className="text-[11.5px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-[4px]">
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
              </div>

              {duplicateActivePackage && (
                <p className="text-[12.5px] leading-relaxed text-[#064343]">
                  Hội viên đang có gói <strong>{duplicateActivePackage.packageName}</strong> còn hiệu lực đến{' '}
                  <strong>{formatDate(duplicateActivePackage.endDate)}</strong>. Nếu muốn cộng nối tiếp thời hạn, vui lòng{' '}
                  <Link
                    href={`/admin/renewals?memberId=${memberId}&packageId=${duplicateActivePackage.id}`}
                    onClick={onClose}
                    className="font-semibold text-[#064343] underline underline-offset-2 hover:text-[#053737]"
                  >
                    Gia hạn
                  </Link>
                  .
                </p>
              )}

              <div className="space-y-3">
                <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2">
                  <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    THIẾT LẬP THỜI HẠN ÁP DỤNG
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 min-[1680px]:gap-5">
                  <div className="flex flex-col gap-1 min-[1680px]:gap-1.5">
                    <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                      Ngày bắt đầu hiệu lực <span className="text-[#EE0033]">*</span>
                    </label>
                    <DatePicker
                      value={startDate}
                      minDate={todayDate}
                      onChange={(val) => setStartDate(val)}
                      placeholder="Chọn ngày bắt đầu"
                      className="h-[38px] min-[1680px]:h-[42px] w-full bg-slate-50 border-slate-200"
                    />
                    <span className="text-[11px] min-[1680px]:text-[11.5px] text-[#64748B]">
                      Mặc định tính từ ngày hôm nay
                    </span>
                  </div>

                  <div className="flex flex-col gap-1 min-[1680px]:gap-1.5">
                    <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                      Ngày hết hạn dự kiến
                    </label>
                    <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 rounded-[8px] border border-slate-200 flex items-center justify-between cursor-not-allowed">
                      <span className="text-[13px] min-[1680px]:text-[14px] font-semibold text-[#064343]">
                        {calculatedEndDate ? formatDate(calculatedEndDate) : '—'}
                      </span>
                      <span className="text-[11px] min-[1680px]:text-[11.5px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-[4px]">
                        {selectedPackage
                          ? selectedPackage.durationDays
                            ? `${selectedPackage.durationDays} ngày`
                            : `${selectedPackage.durationMonths || 1} tháng`
                          : '—'}
                      </span>
                    </div>
                    <span className="text-[11px] min-[1680px]:text-[11.5px] text-[#64748B]">
                      Tự động cộng thời hạn của gói tập
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && selectedPackage && (
            <div className="space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h4 className="text-[14px] font-bold text-[#011010]">
                    Thu tiền POS &amp; Xác nhận thanh toán
                  </h4>
                  <p className="text-[12.5px] text-[#64748B]">
                    Màn hình phụ khách hàng đang đồng bộ thông tin thanh toán theo thời gian thực
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[11px] uppercase font-bold text-slate-400">
                    Số tiền cần thu
                  </span>
                  <p className="text-[18px] font-black text-[#064343] leading-tight">
                    {formatSalaryNumber(selectedPackage.price)} ₫
                  </p>
                </div>
              </div>

              {pendingPayment ? (
                <GatewayPaymentPanel
                  paymentInfo={pendingPayment}
                  onPaid={handleGatewayPaid}
                  onCancelled={handleGatewayCancelled}
                  onQrReady={(qrUrl) =>
                    broadcastPaymentPending('VIETQR', '', pendingPayment, qrUrl)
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
                      Nhấn <strong className="text-[#064343]">Tạo giao dịch QR</strong> bên dưới để lấy mã QR PayOS và theo dõi kết quả tự động qua SignalR.
                    </div>
                  )}

                  {paymentMethod === 'CASH' && (
                <div className="p-4 rounded-[12px] bg-slate-50 border border-slate-200 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 min-[1680px]:gap-4">
                    <div className="space-y-1 min-[1680px]:space-y-1.5">
                      <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                        Số tiền khách đưa <span className="text-[#EE0033]">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          placeholder="0"
                          min={0}
                          value={cashGiven}
                          onChange={(e) =>
                            handleCashGivenChange(
                              e.target.value === '' ? '' : Number(e.target.value)
                            )
                          }
                          className="w-full h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 pr-8 text-[14px] min-[1680px]:text-[15px] font-bold text-slate-900 bg-white rounded-[8px] border border-[#E2E8F0] focus:border-[#064343] focus:ring-1 focus:ring-[#064343] outline-none"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] min-[1680px]:text-[13px] font-bold text-slate-400">
                          ₫
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1 min-[1680px]:space-y-1.5">
                      <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                        Tiền thối lại cho khách
                      </label>
                      <div
                        className={`h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] border flex items-center justify-between font-bold text-[14px] min-[1680px]:text-[15px] ${
                          cashGiven === ''
                            ? 'bg-white border-slate-200 text-slate-400'
                            : changeAmount >= 0
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                            : 'bg-[#FFF5F5] border-[#EE464C] text-[#EE464C]'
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
                          className={`px-3 py-1.5 rounded-[6px] text-[12px] font-semibold border transition-all cursor-pointer ${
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
                <label className="text-[13px] font-medium text-[#202939]">
                  Ghi chú thanh toán (tùy chọn)
                </label>
                <textarea
                  rows={2}
                  placeholder="Nhập ghi chú giao dịch, voucher hoặc yêu cầu đặc biệt..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full p-3 text-[13.5px] bg-slate-50 rounded-[8px] border border-slate-200 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343] outline-none resize-none"
                />
              </div>
                </>
              )}
            </div>
          )}

          {step === 3 && selectedPackage && (
            <div id="register-receipt-print-area" className="space-y-5 animate-in fade-in duration-200">
              <div className="text-center py-4 space-y-2">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-xs">
                  <CheckCircle2 className="w-10 h-10 stroke-[2.5]" />
                </div>
                <h4 className="text-[20px] font-extrabold text-[#011010]">
                  Đăng ký &amp; Kích hoạt gói tập thành công!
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
                  <span className="text-slate-900 font-sans font-bold">Tổng tiền thanh toán:</span>
                  <span className="font-extrabold text-[#064343]">
                    {formatSalaryNumber(selectedPackage.price)} ₫
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="min-h-[64px] min-[1680px]:min-h-[76px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 border-t border-[#E2E8F0] bg-[#F8FAFC] flex flex-nowrap items-center justify-between gap-2.5 min-[1680px]:gap-3 shrink-0">
          {step === 1 && (
            <>
              <div className="min-w-0 hidden sm:block">
                {selectedPackage ? (
                  <div>
                    <span className="text-[11px] min-[1680px]:text-[11.5px] text-[#64748B] block leading-tight truncate">
                      {selectedPackage.name} ({selectedPackage.packageCode})
                    </span>
                    <span className="text-[14.5px] min-[1680px]:text-[16px] font-extrabold text-[#064343]">
                      {formatSalaryNumber(selectedPackage.price)} ₫
                    </span>
                  </div>
                ) : (
                  <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B]">Chưa chọn gói tập</span>
                )}
              </div>

              <div className="flex flex-nowrap items-center justify-end gap-2 min-[1680px]:gap-2.5 ml-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-white border border-[#CDD5DF] text-[#525252] text-[12.5px] min-[1680px]:text-[13.5px] font-medium rounded-[8px] hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
                >
                  Đóng
                </button>

                <button
                  type="button"
                  onClick={handleGoToStep2}
                  disabled={!selectedPackage}
                  className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] text-white text-[12.5px] min-[1680px]:text-[13.5px] font-normal rounded-[8px] inline-flex items-center gap-1.5 min-[1680px]:gap-2 transition-all shadow-xs disabled:opacity-50 cursor-pointer shrink-0"
                >
                  <span>Tiếp tục thanh toán</span>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </>
          )}

          {step === 2 && (
            pendingPayment ? (
              <div className="flex flex-nowrap items-center justify-end gap-2.5 min-[1680px]:gap-3 w-full">
                <button
                  type="button"
                  onClick={handleCloseDeferredPayment}
                  className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-white border border-[#CDD5DF] text-[#525252] text-[12.5px] min-[1680px]:text-[13.5px] font-medium rounded-[8px] hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Đóng chờ thanh toán
                </button>
                <button
                  type="button"
                  onClick={() => handleGatewayCancelled()}
                  className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-[#064343] hover:bg-[#053737] text-white text-[12.5px] min-[1680px]:text-[13.5px] font-normal rounded-[8px] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Đổi phương thức
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  disabled={isSubmitting}
                  className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-white border border-[#CDD5DF] text-[#525252] text-[12.5px] min-[1680px]:text-[13.5px] font-medium rounded-[8px] hover:bg-slate-50 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer shrink-0"
                >
                  <ChevronLeft className="w-4 h-4 shrink-0" />
                  <span>Quay lại</span>
                </button>

                <button
                  type="button"
                  onClick={handleConfirmPayment}
                  disabled={isSubmitting}
                  className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-6 bg-[#064343] hover:bg-[#053737] text-white text-[12.5px] min-[1680px]:text-[13.5px] font-normal rounded-[8px] inline-flex items-center gap-2 transition-all shadow-xs disabled:opacity-60 cursor-pointer shrink-0"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang xử lý kích hoạt...</span>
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
                className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-white border border-[#CDD5DF] text-slate-700 text-[12.5px] min-[1680px]:text-[13.5px] font-medium rounded-[8px] hover:bg-slate-50 inline-flex items-center gap-2 transition-colors cursor-pointer shrink-0"
              >
                <Printer className="w-4 h-4 shrink-0" />
                <span>In hóa đơn / biên nhận</span>
              </button>

              <button
                type="button"
                onClick={handleFinish}
                className="h-[36px] min-[1680px]:h-[40px] px-5 min-[1680px]:px-7 bg-[#064343] hover:bg-[#053737] text-white text-[12.5px] min-[1680px]:text-[13.5px] font-normal rounded-[8px] inline-flex items-center gap-2 transition-all shadow-xs cursor-pointer shrink-0"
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

export default RegisterPackageModal;
