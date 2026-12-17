'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Banknote, Loader2, X } from 'lucide-react';
import {
  Dialog,
  PopPaperPlaneIcon,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  VietQRIcon,
} from '@/components/ui';
import { GatewayPaymentPanel } from '@/components/shared/GatewayPaymentPanel';
import { ContractSigningStepPanel } from '@/components/electronic-contracts/ContractSigningStepPanel';
import { showFlashToast } from '@/lib/payments';
import { formatSalaryNumber } from '@/lib/utils/formatters';
import { cn } from '@/lib/utils';
import type { ElectronicContractSummary } from '@/types/electronicContract';

export interface OperationSummaryItem {
  label: string;
  value: React.ReactNode;
  highlight?: boolean;
}

export interface OperationSigningConfig {
  enabled: boolean;
  contract: ElectronicContractSummary | null;
  memberFullName: string;
  secondaryMemberFullName?: string;
  packageName: string;
  isInitiatingSigning?: boolean;
  isResendingSigningLink?: boolean;
  onStartSigning: () => Promise<void> | void;
  onResendLink: (signerRole?: 'PRIMARY' | 'SECONDARY') => void;
  onDeferSigning: () => void;
  onSignedZeroFeeComplete?: () => void;
}

interface OperationPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  summaryItems: OperationSummaryItem[];
  totalAmount: number;
  isSubmitting?: boolean;
  initialStep?: 'summary' | 'payment';
  initialMethod?: 'CASH' | 'VIETQR' | '';
  paymentData?:
    | React.ComponentProps<typeof GatewayPaymentPanel>['paymentInfo']
    | {
        qrCodeUrl?: string;
        paymentId?: string;
        invoiceId?: string;
        amount?: number;
        expiresAt?: string;
      }
    | null;
  onConfirm: (paymentMethod: 'CASH' | 'VIETQR', paidAmount?: number) => Promise<void> | void;
  onPaymentSuccess?: () => void;
  onDeferClose?: () => void;
  onResetPaymentData?: () => void;
  signingConfig?: OperationSigningConfig;
}

export function OperationPaymentDialog({
  open,
  onOpenChange,
  title,
  subtitle,
  summaryItems,
  totalAmount,
  isSubmitting = false,
  initialStep = 'summary',
  initialMethod = '',
  paymentData,
  onConfirm,
  onPaymentSuccess,
  onDeferClose,
  onResetPaymentData,
  signingConfig,
}: OperationPaymentDialogProps) {
  const [step, setStep] = useState<'summary' | 'signing' | 'payment'>(initialStep);
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'VIETQR' | ''>(initialMethod);
  const [cashGiven, setCashGiven] = useState<number | ''>('');
  const [cashError, setCashError] = useState<string | null>(null);
  const [methodError, setMethodError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setStep(initialStep);
      setPaymentMethod(initialMethod);
      setCashGiven(totalAmount > 0 ? totalAmount : '');
      setCashError(null);
      setMethodError(null);
    }
  }, [open, totalAmount, initialStep, initialMethod]);

  useEffect(() => {
    if (open && signingConfig?.enabled && signingConfig.contract && step === 'summary') {
      setStep('signing');
    }
  }, [open, signingConfig?.enabled, signingConfig?.contract, step]);

  const isQrView = step === 'payment' && Boolean(paymentData) && paymentMethod === 'VIETQR';
  const effectiveBusy = isSubmitting || Boolean(signingConfig?.isInitiatingSigning);

  const handleCloseDialog = () => {
    if (effectiveBusy) return;
    if (step === 'signing' && signingConfig?.enabled) {
      if (signingConfig.contract?.status === 'SIGNED' && totalAmount <= 0 && signingConfig.onSignedZeroFeeComplete) {
        signingConfig.onSignedZeroFeeComplete();
        return;
      }
      signingConfig.onDeferSigning();
      return;
    }
    if (step === 'payment' && (isQrView || signingConfig?.contract) && onDeferClose) {
      onDeferClose();
      return;
    }
    onOpenChange(false);
  };

  useEffect(() => {
    if (paymentData && paymentMethod === 'VIETQR' && totalAmount > 0) {
      setStep('payment');
    }
  }, [paymentData, paymentMethod, totalAmount]);

  const numericCash = cashGiven === '' ? 0 : Number(cashGiven);
  const changeAmount = Math.max(0, numericCash - totalAmount);

  const quickCashOptions = useMemo(() => {
    if (totalAmount <= 0) return [];
    const base = totalAmount;
    const candidates = [base];
    const step100 = Math.ceil(base / 100000) * 100000;
    const step500 = Math.ceil(base / 500000) * 500000;
    if (step100 > base) candidates.push(step100);
    if (step500 > base && step500 !== step100) candidates.push(step500);
    return Array.from(new Set(candidates)).slice(0, 3);
  }, [totalAmount]);

  const handlePrimaryAction = async () => {
    if (effectiveBusy) return;

    if (step === 'summary' && signingConfig?.enabled) {
      await signingConfig.onStartSigning();
      return;
    }

    if (totalAmount <= 0) {
      await onConfirm('CASH', 0);
      return;
    }

    if (step === 'summary') {
      setStep('payment');
      return;
    }

    if (!paymentMethod) {
      setMethodError('Vui lòng chọn phương thức thanh toán.');
      return;
    }

    if (paymentMethod === 'CASH') {
      if (cashGiven === '' || numericCash < totalAmount) {
        setCashError('Số tiền khách đưa chưa đủ để thanh toán.');
        return;
      }
      await onConfirm('CASH', totalAmount);
    } else {
      await onConfirm('VIETQR', totalAmount);
    }
  };

  return (
    <Dialog
      isOpen={open}
      onClose={handleCloseDialog}
      size="xl"
      showCloseButton={false}
      className={cn(
        'max-w-[680px] w-full max-h-[90vh] flex flex-col p-0 overflow-hidden shadow-[0px_8px_30px_rgba(0,0,0,0.12)] border border-[#E2E8F0] rounded-[12px] bg-white',
        step === 'payment' && !paymentData && paymentMethod !== 'CASH' && 'min-h-[380px]'
      )}
    >
      {step === 'summary' ? (
        <>
          <div className="flex items-start justify-between gap-4 px-5 min-[1680px]:px-6 pt-4 min-[1680px]:pt-5 pb-3.5 min-[1680px]:pb-4 border-b border-[#F1F5F9] bg-white shrink-0">
            <div>
              <h3 className="text-[16px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-tight">
                {title}
              </h3>
              {subtitle && <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] mt-1">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={handleCloseDialog}
              disabled={isSubmitting}
              className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-5 h-5 text-[#64748B]" />
            </button>
          </div>

          <div className="p-5 min-[1680px]:p-6 overflow-y-auto space-y-3.5 min-[1680px]:space-y-4 flex-1">
            <div className="space-y-3 min-[1680px]:space-y-3.5 text-[12.5px] min-[1680px]:text-[13.5px]">
              {summaryItems.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between gap-3">
                  <span className="text-[#64748B]">{item.label}</span>
                  <span
                    className={cn(
                      'text-right truncate max-w-[58%] sm:max-w-[320px]',
                      item.highlight ? 'font-semibold text-[#064343]' : 'font-normal text-[#0A0A0A]'
                    )}
                  >
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-nowrap items-center justify-between gap-2.5 min-[1680px]:gap-3 shrink-0">
            <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
              <span className="text-[12px] min-[1680px]:text-[13px] text-[#64748B]">Tổng thanh toán:</span>
              <span className="text-[14.5px] min-[1680px]:text-[16px] font-semibold text-[#064343] leading-none">
                {`${formatSalaryNumber(totalAmount)} ₫`}
              </span>
            </div>

            <div className="flex flex-nowrap items-center justify-end gap-2 min-[1680px]:gap-3 ml-auto">
              <button
                type="button"
                onClick={handleCloseDialog}
                disabled={isSubmitting}
                className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 min-w-[76px] min-[1680px]:min-w-[80px] bg-white border border-[#E2E8F0] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center whitespace-nowrap shrink-0 active:scale-[0.98]"
              >
                Đóng
              </button>

              <button
                type="button"
                onClick={handlePrimaryAction}
                disabled={effectiveBusy}
                className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-6 min-w-[116px] min-[1680px]:min-w-[130px] bg-[#064343] hover:bg-[#053737] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white shadow-none transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap shrink-0 active:scale-[0.98] disabled:opacity-50"
              >
                {effectiveBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                ) : signingConfig?.enabled ? (
                  <PopPaperPlaneIcon size={16} className="text-white" />
                ) : totalAmount > 0 ? (
                  <VietQRIcon className="w-4 h-4 text-white" />
                ) : null}
                <span>
                  {signingConfig?.enabled
                    ? 'Gửi ký điện tử'
                    : totalAmount <= 0
                      ? 'Xác nhận hoàn tất'
                      : 'Thanh toán'}
                </span>
              </button>
            </div>
          </div>
        </>
      ) : step === 'signing' && signingConfig?.contract ? (
        <>
          <div className="flex items-start justify-between gap-4 px-5 min-[1680px]:px-6 pt-4 min-[1680px]:pt-5 pb-3.5 min-[1680px]:pb-4 border-b border-[#F1F5F9] bg-white shrink-0">
            <div>
              <h3 className="text-[16px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-tight">
                {signingConfig.contract.documentType === 'TRANSFER'
                  ? 'Ký điện tử biên bản sang nhượng'
                  : 'Ký điện tử phụ lục gia hạn'}
              </h3>
              <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] mt-1">
                {totalAmount <= 0
                  ? 'Bước 1/2 · Ký điện tử để hoàn tất hồ sơ'
                  : 'Bước 1/2 · Ký điện tử trước khi chuyển sang Thanh toán'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCloseDialog}
              disabled={effectiveBusy}
              className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-5 h-5 text-[#64748B]" />
            </button>
          </div>

          <ContractSigningStepPanel
            contract={signingConfig.contract}
            memberFullName={signingConfig.memberFullName}
            secondaryMemberFullName={signingConfig.secondaryMemberFullName}
            packageName={signingConfig.packageName}
            isResending={Boolean(signingConfig.isResendingSigningLink)}
            onResendLink={signingConfig.onResendLink}
            onProceedToPayment={() => {
              if (totalAmount <= 0) {
                signingConfig.onSignedZeroFeeComplete?.();
                return;
              }
              setStep('payment');
            }}
            onDeferSigning={signingConfig.onDeferSigning}
            proceedButtonLabel={totalAmount <= 0 ? 'Hoàn tất' : 'Chuyển sang Thanh toán'}
            isZeroFee={totalAmount <= 0}
          />
        </>
      ) : (
        <>
          <div className="flex items-start justify-between gap-4 px-5 min-[1680px]:px-6 pt-4 min-[1680px]:pt-5 pb-3.5 min-[1680px]:pb-4 border-b border-[#F1F5F9] bg-white shrink-0">
            <div>
              <h3 className="text-[16px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-tight">
                Phương thức thanh toán
              </h3>
              <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] mt-1">
                {signingConfig?.enabled && signingConfig.contract
                  ? 'Bước 2/2 · Chọn phương thức để hoàn tất giao dịch'
                  : 'Chọn phương thức để hoàn tất giao dịch'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCloseDialog}
              disabled={isSubmitting}
              className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-5 h-5 text-[#64748B]" />
            </button>
          </div>

          <div
            className={cn(
              'p-5 min-[1680px]:p-6 overflow-y-auto space-y-3.5 min-[1680px]:space-y-4 flex-1',
              !paymentData && paymentMethod !== 'CASH' && 'min-h-[200px] min-[1680px]:min-h-[220px]'
            )}
          >
            {paymentData && paymentMethod === 'VIETQR' ? (
              <GatewayPaymentPanel
                paymentInfo={
                  paymentData as React.ComponentProps<typeof GatewayPaymentPanel>['paymentInfo']
                }
                onPaid={() => {
                  onPaymentSuccess?.();
                  onOpenChange(false);
                }}
                onCancelled={(payload) => {
                  const isExp = payload?.status === 'EXPIRED';
                  showFlashToast(
                    'error',
                    isExp
                      ? 'Mã QR đã hết hạn. Vui lòng tạo mã mới hoặc đổi phương thức.'
                      : 'Giao dịch QR chưa hoàn tất. Bạn có thể tạo mã mới hoặc đổi phương thức.'
                  );
                  onResetPaymentData?.();
                  setStep(initialStep === 'payment' ? 'payment' : 'payment');
                }}
              />
            ) : (
              <>
                <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 w-full">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#0A0A0A] flex items-center gap-1">
                    Phương thức thanh toán <span className="text-[#EE0033]">*</span>
                  </label>
                  <Select
                    value={paymentMethod || undefined}
                    onValueChange={(val) => {
                      setPaymentMethod(val as 'CASH' | 'VIETQR');
                      setMethodError(null);
                      setCashError(null);
                    }}
                  >
                    <SelectTrigger
                      className={cn(
                        'h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] text-[13px] min-[1680px]:text-[14px] text-[#0A0A0A]',
                        methodError ? 'border-[#EE464C]' : 'border-[#E2E8F0]'
                      )}
                    >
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
                  {methodError && (
                    <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] leading-none mt-0.5">{methodError}</p>
                  )}
                </div>

                {paymentMethod === 'CASH' && (
                  <div className="space-y-3.5 min-[1680px]:space-y-4 pt-1">
                    <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                      <label
                        htmlFor="operationPopupCashGiven"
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
                          id="operationPopupCashGiven"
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

                    <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                      <label
                        htmlFor="operationPopupChangeAmount"
                        className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B]"
                      >
                        Tiền thừa trả khách
                      </label>
                      <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-white border border-[#E2E8F0] rounded-[8px] flex items-center">
                        <input
                          id="operationPopupChangeAmount"
                          type="text"
                          readOnly
                          tabIndex={-1}
                          value={
                            cashGiven !== '' && numericCash >= totalAmount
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
              </>
            )}
          </div>

          {paymentData && paymentMethod === 'VIETQR' ? (
            <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-nowrap items-center justify-between gap-2.5 min-[1680px]:gap-3 shrink-0">
              <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
                <span className="text-[12px] min-[1680px]:text-[13px] text-[#64748B]">Tổng thanh toán:</span>
                <span className="text-[14.5px] min-[1680px]:text-[16px] font-semibold text-[#064343] leading-none">
                  {`${formatSalaryNumber(totalAmount)} ₫`}
                </span>
              </div>
              <div className="flex flex-nowrap items-center justify-end gap-2 min-[1680px]:gap-3 ml-auto">
                <button
                  type="button"
                  onClick={handleCloseDialog}
                  className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-white border border-[#E2E8F0] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center whitespace-nowrap shrink-0 active:scale-[0.98]"
                >
                  Đóng chờ thanh toán
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetPaymentData?.();
                    setStep('payment');
                  }}
                  className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-[#064343] hover:bg-[#053737] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white shadow-xs transition-colors cursor-pointer flex items-center justify-center whitespace-nowrap shrink-0 active:scale-[0.98]"
                >
                  Đổi phương thức
                </button>
              </div>
            </div>
          ) : (
            <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-nowrap items-center justify-between gap-2.5 min-[1680px]:gap-3 shrink-0">
              <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
                <span className="text-[12px] min-[1680px]:text-[13px] text-[#64748B]">Tổng thanh toán:</span>
                <span className="text-[14.5px] min-[1680px]:text-[16px] font-semibold text-[#064343] leading-none">
                  {`${formatSalaryNumber(totalAmount)} ₫`}
                </span>
              </div>

              <div className="flex flex-nowrap items-center justify-end gap-2 min-[1680px]:gap-3 ml-auto">
                <button
                  type="button"
                  onClick={() => {
                    if (initialStep === 'payment' || signingConfig?.contract) {
                      handleCloseDialog();
                    } else {
                      setStep('summary');
                    }
                  }}
                  disabled={isSubmitting}
                  className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 min-w-[82px] min-[1680px]:min-w-[90px] bg-white border border-[#E2E8F0] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center whitespace-nowrap shrink-0 active:scale-[0.98]"
                >
                  {initialStep === 'payment' || signingConfig?.contract ? 'Đóng chờ thanh toán' : 'Quay lại'}
                </button>

                <button
                  type="button"
                  onClick={handlePrimaryAction}
                  disabled={isSubmitting || !paymentMethod}
                  className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 min-w-[116px] min-[1680px]:min-w-[130px] bg-[#064343] hover:bg-[#053737] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap shrink-0 active:scale-[0.98] disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                  ) : (
                    <VietQRIcon className="w-4 h-4 text-white" />
                  )}
                  <span>Thanh toán</span>
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </Dialog>
  );
}

export default OperationPaymentDialog;
