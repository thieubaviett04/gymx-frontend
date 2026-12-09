'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { X, Loader2, Banknote } from 'lucide-react';
import {
  Dialog,
  DatePicker,
  VietQRIcon,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui';
import { GatewayPaymentPanel } from '@/components/shared/GatewayPaymentPanel';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { formatVND } from '@/lib/utils/formatters';
import { formatSalaryNumber, cn } from '@/lib/utils';
import { showFlashToast } from '@/lib/payments';
import type { AdminMemberPackageSummaryDto } from '@/types/memberPackage';
import type { PaymentGatewayInfo, PaymentMethod } from '@/types/payment';
import { getTodayLocalStr } from './packageDetailHelpers';

interface PackageActionDialogsProps {
  packageId: string;
  pkg: AdminMemberPackageSummaryDto | undefined;
  remainingDebtAmount: number;
  paymentOpen: boolean;
  onPaymentOpenChange: (open: boolean) => void;
  activateOpen: boolean;
  onActivateOpenChange: (open: boolean) => void;
  reinstateOpen: boolean;
  onReinstateOpenChange: (open: boolean) => void;
  onActivatingChange?: (activating: boolean) => void;
  onClosePanel: () => void;
}

export function PackageActionDialogs({
  packageId,
  pkg,
  remainingDebtAmount,
  paymentOpen,
  onPaymentOpenChange,
  activateOpen,
  onActivateOpenChange,
  reinstateOpen,
  onReinstateOpenChange,
  onActivatingChange,
  onClosePanel,
}: PackageActionDialogsProps) {
  const queryClient = useQueryClient();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('VIETQR');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [cashGiven, setCashGiven] = useState<number | ''>('');
  const [cashError, setCashError] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [gatewayPaymentInfo, setGatewayPaymentInfo] = useState<PaymentGatewayInfo | null>(null);
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);

  const [isActivating, setIsActivating] = useState(false);
  const [activateDate, setActivateDate] = useState(getTodayLocalStr);
  const [activateDateError, setActivateDateError] = useState<string | null>(null);

  const [isReinstating, setIsReinstating] = useState(false);
  const [reinstateDate, setReinstateDate] = useState(getTodayLocalStr);
  const [reinstateDateError, setReinstateDateError] = useState<string | null>(null);

  useEffect(() => {
    if (paymentOpen) {
      setGatewayPaymentInfo(null);
      setPaymentError(null);
      setCashError(null);
    }
  }, [paymentOpen]);

  useEffect(() => {
    if (activateOpen) {
      setActivateDate(getTodayLocalStr());
      setActivateDateError(null);
    }
  }, [activateOpen]);

  useEffect(() => {
    if (reinstateOpen) {
      const todayStr = getTodayLocalStr();
      const minIso = pkg?.freezeStartDate?.slice(0, 10);
      const maxIso = pkg?.frozenUntil?.slice(0, 10);
      let initial = todayStr;
      if (minIso && initial < minIso) initial = minIso;
      if (maxIso && initial > maxIso) initial = maxIso;
      setReinstateDate(initial);
      setReinstateDateError(null);
    }
  }, [reinstateOpen, pkg?.freezeStartDate, pkg?.frozenUntil]);

  useEffect(() => {
    onActivatingChange?.(isActivating);
  }, [isActivating, onActivatingChange]);

  const quickCashOptions = useMemo(() => {
    const total = remainingDebtAmount;
    if (total <= 0) return [];
    const set = new Set<number>();
    set.add(total);
    const roundUpTo50k = Math.ceil(total / 50000) * 50000;
    if (roundUpTo50k > total) set.add(roundUpTo50k);
    const roundUpTo100k = Math.ceil(total / 100000) * 100000;
    if (roundUpTo100k > total) set.add(roundUpTo100k);
    const roundUpTo500k = Math.ceil(total / 500000) * 500000;
    if (roundUpTo500k > total) set.add(roundUpTo500k);
    const popularDenominations = [500000, 1000000, 2000000, 3000000, 5000000, 10000000];
    for (const d of popularDenominations) {
      if (d > total && set.size < 5) set.add(d);
    }
    return Array.from(set).sort((a, b) => a - b).slice(0, 5);
  }, [remainingDebtAmount]);

  const changeAmount = useMemo(() => {
    if (cashGiven === '' || Number(cashGiven) < remainingDebtAmount) return 0;
    return Number(cashGiven) - remainingDebtAmount;
  }, [cashGiven, remainingDebtAmount]);

  const handlePaymentSuccessCleanup = async () => {
    if (!pkg) return;
    await queryClient.invalidateQueries({ queryKey: ['admin-member-package-detail', packageId] });
    await queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
    await queryClient.invalidateQueries({ queryKey: ['admin-member-transactions'] });
    await queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
    setGatewayPaymentInfo(null);
    onPaymentOpenChange(false);
    showFlashToast('success', `Thanh toán hợp đồng "${pkg.contractNumber || pkg.packageName}" thành công!`);
    onClosePanel();
  };

  const handleDeferPaymentClose = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin-member-package-detail', packageId] });
    await queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
    await queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
    setGatewayPaymentInfo(null);
    setPaymentError(null);
    onPaymentOpenChange(false);
    showFlashToast('success', 'Hợp đồng đang ở trạng thái Chờ thanh toán.');
  };

  const handleClosePaymentModal = () => {
    if (gatewayPaymentInfo) {
      void handleDeferPaymentClose();
      return;
    }
    setGatewayPaymentInfo(null);
    setPaymentError(null);
    onPaymentOpenChange(false);
  };

  const handleSubmitPayment = async () => {
    if (!pkg || !pkg.memberId) return;
    setPaymentError(null);
    if (paymentMethod === 'CASH') {
      if (cashGiven === '' || Number(cashGiven) < remainingDebtAmount) {
        const msg = 'Số tiền khách đưa phải lớn hơn hoặc bằng số tiền cần thanh toán';
        setCashError(msg);
        showFlashToast('error', msg);
        return;
      }
    }
    setIsSubmittingPayment(true);
    try {
      const res = await adminMemberPackageService.payPackage(pkg.memberId, pkg.id, {
        paymentMethod,
        paymentDate: paymentMethod === 'CASH' ? paymentDate : undefined,
        cashGiven: paymentMethod === 'CASH' ? Number(cashGiven) : undefined,
      });
      const resObj = res as unknown as { data?: { paymentInfo?: PaymentGatewayInfo } };
      const info = resObj?.data?.paymentInfo ?? (resObj as unknown as { paymentInfo?: PaymentGatewayInfo })?.paymentInfo;
      if (paymentMethod === 'VIETQR' && info) {
        setGatewayPaymentInfo(info);
        await queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
        return;
      }
      await handlePaymentSuccessCleanup();
    } catch {
      const msg = 'Không thể khởi tạo thanh toán. Vui lòng thử lại.';
      setPaymentError(msg);
      showFlashToast('error', msg);
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  const handleConfirmActivate = async () => {
    if (!pkg || !pkg.memberId) return;
    const todayStr = getTodayLocalStr();
    if (!activateDate) {
      setActivateDateError('Vui lòng chọn ngày kích hoạt.');
      return;
    }
    if (activateDate < todayStr) {
      setActivateDateError('Ngày kích hoạt không được trước ngày hôm nay.');
      return;
    }
    const maxIso = pkg.startDate?.slice(0, 10);
    if (maxIso && maxIso >= todayStr && activateDate > maxIso) {
      setActivateDateError('Ngày kích hoạt không được vượt quá ngày bắt đầu hợp đồng.');
      return;
    }
    setActivateDateError(null);
    setIsActivating(true);
    try {
      await adminMemberPackageService.activatePackage(pkg.memberId, pkg.id, activateDate);
      await queryClient.invalidateQueries({ queryKey: ['admin-member-package-detail', packageId] });
      await queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      onActivateOpenChange(false);
      window.dispatchEvent(
        new CustomEvent('gymx:flash-toast', {
          detail: {
            type: 'success',
            message: `Kích hoạt hợp đồng "${pkg.contractNumber || pkg.packageName}" thành công!`,
          },
        })
      );
      onClosePanel();
    } catch {
      setActivateDateError('Không thể kích hoạt hợp đồng. Vui lòng thử lại.');
    } finally {
      setIsActivating(false);
    }
  };

  const handleConfirmReinstate = async () => {
    if (!pkg || !pkg.memberId) return;
    const minIso = pkg.freezeStartDate?.slice(0, 10);
    const maxIso = pkg.frozenUntil?.slice(0, 10);
    if (!reinstateDate) {
      setReinstateDateError('Vui lòng chọn ngày mở bảo lưu.');
      return;
    }
    if (minIso && reinstateDate < minIso) {
      setReinstateDateError('Ngày mở bảo lưu không được trước ngày bắt đầu bảo lưu.');
      return;
    }
    if (maxIso && reinstateDate > maxIso) {
      setReinstateDateError('Ngày mở bảo lưu không được vượt quá ngày tập lại dự kiến.');
      return;
    }
    setReinstateDateError(null);
    setIsReinstating(true);
    try {
      await adminMemberPackageService.reinstatePackage(pkg.memberId, pkg.id, reinstateDate);
      await queryClient.invalidateQueries({ queryKey: ['admin-member-package-detail', packageId] });
      await queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-freeze-tickets'] });
      onReinstateOpenChange(false);
      window.dispatchEvent(
        new CustomEvent('gymx:flash-toast', {
          detail: {
            type: 'success',
            message: `Mở bảo lưu hợp đồng "${pkg.contractNumber || pkg.packageName}" thành công!`,
          },
        })
      );
      onClosePanel();
    } catch {
      setReinstateDateError('Không thể mở bảo lưu hợp đồng. Vui lòng thử lại.');
    } finally {
      setIsReinstating(false);
    }
  };

  return (
    <>
      {paymentOpen && (
        <Dialog
          isOpen={paymentOpen}
          onClose={handleClosePaymentModal}
          size="xl"
          showCloseButton={false}
          className="max-w-[680px] w-full rounded-[12px] p-0 overflow-visible"
        >
          <div className="flex items-start justify-between gap-4 px-5 py-3.5 min-[1680px]:px-6 min-[1680px]:pt-5 min-[1680px]:pb-4 border-b border-[#F1F5F9] bg-white rounded-t-[12px]">
            <div>
              <h3 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-tight">
                Phương thức thanh toán
              </h3>
              <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] mt-1">
                Chọn phương thức để hoàn tất thanh toán hợp đồng
              </p>
            </div>
            <button
              type="button"
              onClick={handleClosePaymentModal}
              className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-5 h-5 text-[#64748B]" />
            </button>
          </div>

          <div className={cn('p-5 min-[1680px]:p-6 space-y-3 min-[1680px]:space-y-4', !gatewayPaymentInfo && paymentMethod === 'VIETQR' && 'min-h-[160px] min-[1680px]:min-h-[175px]')}>
            {!gatewayPaymentInfo && (
              <div className="flex flex-col gap-1.5 w-full">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#0A0A0A] flex items-center gap-1">
                  Phương thức thanh toán <span className="text-[#EE0033]">*</span>
                </label>
                <Select
                  value={paymentMethod}
                  onValueChange={(val) => {
                    setPaymentMethod(val as PaymentMethod);
                    setCashError(null);
                    setPaymentError(null);
                  }}
                >
                  <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-white border-[#E2E8F0] rounded-[8px] text-[13px] min-[1680px]:text-[14px] text-[#0A0A0A]">
                    <SelectValue placeholder="Chọn phương thức thanh toán" />
                  </SelectTrigger>
                  <SelectContent className="z-[200]">
                    <SelectItem value="VIETQR">
                      <div className="flex items-center gap-2.5">
                        <VietQRIcon className="w-4 h-4 text-[#064343]" />
                        <span>Chuyển khoản VietQR</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="CASH">
                      <div className="flex items-center gap-2.5">
                        <Banknote className="w-4 h-4 text-[#064343]" />
                        <span>Tiền mặt tại quầy</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {paymentError && (
              <p className="text-[12px] min-[1680px]:text-[12.5px] text-[#EE464C]">{paymentError}</p>
            )}

            {paymentMethod === 'VIETQR' ? (
              gatewayPaymentInfo ? (
                <GatewayPaymentPanel
                  paymentInfo={gatewayPaymentInfo}
                  onPaid={handlePaymentSuccessCleanup}
                  onCancelled={(payload) => {
                    const isExp = payload?.status === 'EXPIRED';
                    const msg = isExp
                      ? 'Mã QR thanh toán đã hết hạn. Vui lòng tạo mã mới hoặc đổi phương thức.'
                      : 'Giao dịch QR chưa hoàn tất. Bạn có thể tạo mã mới hoặc đổi phương thức.';
                    setPaymentError(msg);
                    showFlashToast('error', msg);
                    setGatewayPaymentInfo(null);
                  }}
                />
              ) : null
            ) : (
              <div className="space-y-3 min-[1680px]:space-y-4 pt-1">
                <div className="flex flex-col gap-1.5 min-w-0">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#0A0A0A] flex items-center gap-1">
                    Ngày thanh toán <span className="text-[#EE0033]">*</span>
                  </label>
                  <DatePicker
                    value={paymentDate}
                    onChange={(val) => setPaymentDate(val || getTodayLocalStr())}
                    className="bg-white h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px]"
                  />
                </div>

                <div className="flex flex-col gap-1.5 min-w-0">
                  <label
                    htmlFor="popupCashGiven"
                    className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#0A0A0A] flex items-center gap-1"
                  >
                    Tiền khách đưa <span className="text-[#EE0033]">*</span>
                  </label>
                  <div
                    className={cn(
                      'h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-white border rounded-[8px] flex items-center transition-colors',
                      cashError
                        ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                        : 'border-[#E2E8F0] focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                    )}
                  >
                    <input
                      id="popupCashGiven"
                      type="text"
                      inputMode="numeric"
                      value={cashGiven === '' ? '' : formatSalaryNumber(Number(cashGiven))}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/\D/g, '');
                        setCashGiven(raw === '' ? '' : Number(raw));
                        setCashError(null);
                      }}
                      placeholder="0"
                      className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] font-normal text-[#0A0A0A] placeholder:text-[#94A3B8] outline-none"
                    />
                    <span className="text-[12px] min-[1680px]:text-[13px] font-normal text-[#64748B] ml-2 shrink-0 select-none">
                      VND
                    </span>
                  </div>
                  {cashError && (
                    <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] leading-none mt-0.5">{cashError}</p>
                  )}

                  {quickCashOptions.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {quickCashOptions.map((amount) => (
                        <button
                          key={amount}
                          type="button"
                          onClick={() => {
                            setCashGiven(amount);
                            setCashError(null);
                          }}
                          className={cn(
                            'h-[28px] min-[1680px]:h-[30px] px-2.5 min-[1680px]:px-3 rounded-[6px] text-[11.5px] min-[1680px]:text-[12px] leading-none font-medium transition-colors cursor-pointer select-none inline-flex items-center justify-center',
                            cashGiven === amount
                              ? 'bg-[#064343] text-white shadow-xs'
                              : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0A0A0A]'
                          )}
                        >
                          {formatSalaryNumber(amount)} ₫
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-1.5 min-w-0">
                  <label
                    htmlFor="popupChangeAmount"
                    className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B]"
                  >
                    Tiền thừa trả khách
                  </label>
                  <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-white border border-[#E2E8F0] rounded-[8px] flex items-center">
                    <input
                      id="popupChangeAmount"
                      type="text"
                      readOnly
                      tabIndex={-1}
                      value={
                        cashGiven !== '' && Number(cashGiven) >= remainingDebtAmount
                          ? formatSalaryNumber(changeAmount)
                          : '0'
                      }
                      className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] font-normal text-[#0A0A0A] outline-none cursor-default select-none"
                    />
                    <span className="text-[12px] min-[1680px]:text-[13px] font-normal text-[#64748B] ml-2 shrink-0 select-none">
                      VND
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-5 min-[1680px]:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 rounded-b-[12px]">
            <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
              <span className="text-[12px] min-[1680px]:text-[13px] text-[#64748B]">Tổng thanh toán:</span>
              <span className="text-[15px] min-[1680px]:text-[16px] font-semibold text-[#064343] leading-none">
                {formatVND(remainingDebtAmount)}
              </span>
            </div>

            {gatewayPaymentInfo ? (
              <div className="flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 ml-auto">
                <button
                  type="button"
                  onClick={() => void handleDeferPaymentClose()}
                  className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-white border border-[#E2E8F0] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Đóng chờ thanh toán
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGatewayPaymentInfo(null);
                    setPaymentError(null);
                  }}
                  className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-[#064343] hover:bg-[#053737] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white shadow-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  Đổi phương thức
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setGatewayPaymentInfo(null);
                    setPaymentError(null);
                    onPaymentOpenChange(false);
                  }}
                  disabled={isSubmittingPayment}
                  className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-white border border-[#E2E8F0] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  Đóng chờ thanh toán
                </button>
                <button
                  type="button"
                  onClick={handleSubmitPayment}
                  disabled={isSubmittingPayment}
                  className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-60"
                >
                  {isSubmittingPayment ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>Đang xử lý...</span>
                    </>
                  ) : (
                    <>
                      <VietQRIcon className="w-4 h-4 text-white" />
                      <span>Thanh toán</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </Dialog>
      )}

      {activateOpen && pkg && (
        <Dialog
          isOpen={activateOpen}
          onClose={() => !isActivating && onActivateOpenChange(false)}
          size="md"
          showCloseButton={false}
          className="max-w-[460px] w-full p-0 overflow-visible shadow-[0px_8px_30px_rgba(0,0,0,0.12)] border border-[#E2E8F0] rounded-[16px] bg-white"
        >
          <div className="flex items-start justify-between gap-4 px-5 py-3.5 min-[1680px]:px-6 min-[1680px]:pt-5 min-[1680px]:pb-4 border-b border-[#F1F5F9]">
            <div>
              <h3 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-tight">
                Xác nhận kích hoạt hợp đồng
              </h3>
              <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] mt-1">
                Chọn ngày bắt đầu kích hoạt gói tập cho hội viên {pkg.memberName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onActivateOpenChange(false)}
              disabled={isActivating}
              className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5 text-[#64748B]" />
            </button>
          </div>

          <div className="p-5 min-[1680px]:p-6 space-y-3 min-[1680px]:space-y-4">
            <div className="space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                Ngày kích hoạt <span className="text-red-500">*</span>
              </label>
              <DatePicker
                value={activateDate}
                onChange={(val) => {
                  setActivateDate(val || getTodayLocalStr());
                  if (activateDateError) setActivateDateError(null);
                }}
                className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px]"
                disabledDays={(date) => {
                  const y = date.getFullYear();
                  const m = String(date.getMonth() + 1).padStart(2, '0');
                  const d = String(date.getDate()).padStart(2, '0');
                  const iso = `${y}-${m}-${d}`;
                  const todayStr = getTodayLocalStr();
                  const maxIso = pkg.startDate?.slice(0, 10);
                  if (iso < todayStr) return true;
                  if (maxIso && maxIso >= todayStr && iso > maxIso) return true;
                  return false;
                }}
              />
              {activateDateError && (
                <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] leading-none pt-1">{activateDateError}</p>
              )}
            </div>
          </div>

          <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-5 min-[1680px]:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 rounded-b-[16px]">
            <button
              type="button"
              onClick={() => onActivateOpenChange(false)}
              disabled={isActivating}
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-white border border-[#E2E8F0] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={isActivating}
              onClick={handleConfirmActivate}
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              {isActivating ? 'Đang xử lý...' : 'Xác nhận kích hoạt'}
            </button>
          </div>
        </Dialog>
      )}

      {reinstateOpen && pkg && (
        <Dialog
          isOpen={reinstateOpen}
          onClose={() => !isReinstating && onReinstateOpenChange(false)}
          size="md"
          showCloseButton={false}
          className="max-w-[460px] w-full p-0 overflow-visible shadow-[0px_8px_30px_rgba(0,0,0,0.12)] border border-[#E2E8F0] rounded-[16px] bg-white"
        >
          <div className="flex items-start justify-between gap-4 px-5 py-3.5 min-[1680px]:px-6 min-[1680px]:pt-5 min-[1680px]:pb-4 border-b border-[#F1F5F9]">
            <div>
              <h3 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-tight">
                Xác nhận mở bảo lưu
              </h3>
              <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] mt-1">
                Chọn ngày mở lại gói tập cho hội viên {pkg.memberName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onReinstateOpenChange(false)}
              disabled={isReinstating}
              className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5 text-[#64748B]" />
            </button>
          </div>

          <div className="p-5 min-[1680px]:p-6 space-y-3 min-[1680px]:space-y-4">
            <div className="space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                Ngày mở bảo lưu <span className="text-red-500">*</span>
              </label>
              <DatePicker
                value={reinstateDate}
                onChange={(val) => {
                  setReinstateDate(val || getTodayLocalStr());
                  if (reinstateDateError) setReinstateDateError(null);
                }}
                className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px]"
                disabledDays={(date) => {
                  const y = date.getFullYear();
                  const m = String(date.getMonth() + 1).padStart(2, '0');
                  const d = String(date.getDate()).padStart(2, '0');
                  const iso = `${y}-${m}-${d}`;
                  const minIso = pkg.freezeStartDate?.slice(0, 10);
                  const maxIso = pkg.frozenUntil?.slice(0, 10);
                  if (minIso && iso < minIso) return true;
                  if (maxIso && iso > maxIso) return true;
                  return false;
                }}
              />
              {reinstateDateError && (
                <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] leading-none pt-1">{reinstateDateError}</p>
              )}
            </div>
          </div>

          <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-5 min-[1680px]:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 rounded-b-[16px]">
            <button
              type="button"
              onClick={() => onReinstateOpenChange(false)}
              disabled={isReinstating}
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-white border border-[#E2E8F0] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={isReinstating}
              onClick={handleConfirmReinstate}
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              {isReinstating ? 'Đang xử lý...' : 'Xác nhận mở bảo lưu'}
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
