'use client';

import React from 'react';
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
import { GatewayPaymentPanel } from '@/components/shared';
import { ContractSigningStepPanel } from '@/components/electronic-contracts/ContractSigningStepPanel';
import { formatSalaryNumber, formatDate, cn } from '@/lib/utils';
import type { ElectronicContractSummary } from '@/types/electronicContract';
import type { MemberDetail } from '@/types/member';
import type { PackageSummary } from '@/types/package';
import type {
  PaymentGatewayInfo,
  PaymentMethod,
  PaymentNotificationPayload,
} from '@/types/payment';
import type { TrainerOption } from './useRegisterMemberPackage';

interface RegisterPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  paymentStep: 'invoice' | 'signing' | 'payment';
  setPaymentStep: (step: 'invoice' | 'signing' | 'payment') => void;
  electronicContract: ElectronicContractSummary | null;
  isInitiatingSigning: boolean;
  isResendingSigningLink: boolean;
  onStartElectronicSigning: () => void;
  onResendElectronicSigningLink: () => void;
  onCloseDeferredSigning: () => void;
  member: MemberDetail | undefined;
  selectedPackage: PackageSummary | null;
  isPt: boolean;
  selectedTrainer: TrainerOption | null;
  startDate: string;
  durationDays: number;
  bonusMonths: number | '';
  bonusSessions: number | '';
  calculatedEndDate: string;
  basePrice: number;
  hasPtDynamicPricing: boolean;
  discountAmount: number | '';
  couponCode: string;
  promotionName: string;
  applyVat: boolean;
  vatPercent: number;
  vatAmount: number;
  finalTotalAmount: number;
  paymentMethod: PaymentMethod | null;
  onPaymentMethodChange: (method: PaymentMethod) => void;
  cashGiven: number | '';
  onCashGivenChange: (val: number | '') => void;
  cashError: string | null;
  quickCashOptions: number[];
  changeAmount: number;
  isSubmitting: boolean;
  pendingPayment: PaymentGatewayInfo | null;
  onSubmitPayment: () => void;
  onGatewayPaid: (payload: PaymentNotificationPayload) => void;
  onGatewayCancelled: (payload?: Partial<PaymentNotificationPayload> | unknown) => void;
  onCloseDeferredPayment: () => void;
  onQrReady: (qrUrl: string) => void;
}

export function RegisterPaymentModal({
  isOpen,
  onClose,
  paymentStep,
  setPaymentStep,
  electronicContract,
  isInitiatingSigning,
  isResendingSigningLink,
  onStartElectronicSigning,
  onResendElectronicSigningLink,
  onCloseDeferredSigning,
  member,
  selectedPackage,
  isPt,
  selectedTrainer,
  startDate,
  durationDays,
  bonusMonths,
  bonusSessions,
  calculatedEndDate,
  basePrice,
  hasPtDynamicPricing,
  discountAmount,
  couponCode,
  promotionName,
  applyVat,
  vatPercent,
  vatAmount,
  finalTotalAmount,
  paymentMethod,
  onPaymentMethodChange,
  cashGiven,
  onCashGivenChange,
  cashError,
  quickCashOptions,
  changeAmount,
  isSubmitting,
  pendingPayment,
  onSubmitPayment,
  onGatewayPaid,
  onGatewayCancelled,
  onCloseDeferredPayment,
  onQrReady,
}: RegisterPaymentModalProps) {
  if (!isOpen) return null;

  const handleDialogClose = () => {
    if (paymentStep === 'signing') {
      onCloseDeferredSigning();
      return;
    }
    if (paymentStep === 'payment' && (pendingPayment || electronicContract)) {
      onCloseDeferredPayment();
      return;
    }
    onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={handleDialogClose}
      size="xl"
      showCloseButton={false}
      className={cn(
        'max-w-[680px] w-full max-h-[90vh] flex flex-col p-0 overflow-hidden shadow-[0px_8px_30px_rgba(0,0,0,0.12)] border border-[#E2E8F0] rounded-[12px] bg-white',
        paymentStep === 'payment' && !pendingPayment && paymentMethod !== 'CASH' && 'min-h-[360px] min-[1680px]:min-h-[400px]'
      )}
    >
      {paymentStep === 'invoice' ? (
        <>
          <div className="flex items-start justify-between gap-4 px-5 py-3.5 min-[1680px]:px-6 min-[1680px]:pt-5 min-[1680px]:pb-4 border-b border-[#F1F5F9] bg-white shrink-0">
            <div>
              <h3 className="text-[16px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-tight">
                Chi tiết hóa đơn
              </h3>
              <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] mt-1">
                Vui lòng kiểm tra lại thông tin hợp đồng trước khi thanh toán
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-5 h-5 text-[#64748B]" />
            </button>
          </div>

          <div className="p-5 min-[1680px]:p-6 overflow-y-auto space-y-3 min-[1680px]:space-y-4 flex-1">
            <div className="space-y-2.5 min-[1680px]:space-y-3.5 text-[12.5px] min-[1680px]:text-[13.5px]">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#64748B]">Hội viên</span>
                <span className="font-normal text-[#0A0A0A] text-right truncate max-w-[280px]">
                  {member ? `${member.fullName} (${member.memberCode || '—'})` : 'Chưa chọn'}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-[#64748B]">Gói tập</span>
                <span className="font-normal text-[#0A0A0A] text-right truncate max-w-[280px]">
                  {selectedPackage ? selectedPackage.name : 'Chưa chọn'}
                </span>
              </div>

              {isPt && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#64748B]">Huấn luyện viên phụ trách</span>
                  <span className="font-normal text-[#0A0A0A] text-right truncate max-w-[280px]">
                    {selectedTrainer?.fullName || 'Chưa chọn'}
                  </span>
                </div>
              )}

              {isPt && selectedPackage?.totalSessions && selectedPackage.totalSessions > 0 && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#64748B]">Số buổi gói</span>
                  <span className="font-normal text-[#0A0A0A]">
                    {selectedPackage.totalSessions} buổi
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-3">
                <span className="text-[#64748B]">Ngày bắt đầu</span>
                <span className="font-normal text-[#0A0A0A]">
                  {startDate ? formatDate(startDate) : 'Chưa chọn'}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-[#64748B]">Thời hạn</span>
                <span className="font-normal text-[#0A0A0A]">
                  {selectedPackage ? `${durationDays} ngày` : 'Chưa chọn'}
                </span>
              </div>

              {!isPt && Number(bonusMonths) > 0 && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#64748B]">Tặng thêm tháng</span>
                  <span className="font-normal text-[#064343]">+{bonusMonths} tháng</span>
                </div>
              )}

              {isPt && Number(bonusSessions) > 0 && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#64748B]">Tặng thêm buổi</span>
                  <span className="font-normal text-[#064343]">+{bonusSessions} buổi</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-3">
                <span className="text-[#64748B]">Ngày kết thúc</span>
                <span className="font-normal text-[#0A0A0A]">
                  {calculatedEndDate ? formatDate(calculatedEndDate) : 'Chưa chọn'}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-[#64748B]">Giá niêm yết</span>
                <span className="font-normal text-[#0A0A0A] text-right">
                  {selectedPackage ? `${formatSalaryNumber(basePrice)} ₫` : '0 ₫'}
                  {hasPtDynamicPricing && selectedTrainer && selectedTrainer.pricePerSession > 0 && (
                    <span className="block text-[11.5px] text-[#64748B]">
                      ({selectedPackage!.totalSessions} buổi × {formatSalaryNumber(selectedTrainer.pricePerSession)} ₫)
                    </span>
                  )}
                </span>
              </div>

              {Number(discountAmount) > 0 && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#64748B]">Giảm giá</span>
                  <span className="font-normal text-[#EE464C]">
                    -{formatSalaryNumber(Number(discountAmount))} ₫
                  </span>
                </div>
              )}

              {Boolean(couponCode.trim() || promotionName.trim()) && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#64748B]">Chương trình khuyến mãi</span>
                  <span className="font-normal text-[#0A0A0A] text-right truncate max-w-[280px]">
                    {[promotionName.trim(), couponCode.trim() ? `(${couponCode.trim()})` : ''].filter(Boolean).join(' ')}
                  </span>
                </div>
              )}

              {applyVat && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#64748B]">Thuế VAT ({vatPercent}%)</span>
                  <span className="font-normal text-[#0A0A0A]">
                    +{formatSalaryNumber(vatAmount)} ₫
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-5 min-[1680px]:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
              <span className="text-[12px] min-[1680px]:text-[13px] text-[#64748B]">Tổng thanh toán:</span>
              <span className="text-[15px] min-[1680px]:text-[16px] font-semibold text-[#064343] leading-none">
                {selectedPackage ? `${formatSalaryNumber(finalTotalAmount)} ₫` : '0 ₫'}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 min-w-[80px] bg-white border border-[#E2E8F0] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center whitespace-nowrap active:scale-[0.98]"
              >
                Đóng
              </button>

              <button
                type="button"
                disabled={isInitiatingSigning}
                onClick={onStartElectronicSigning}
                className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 min-w-[130px] bg-[#064343] hover:bg-[#053737] disabled:opacity-60 rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap active:scale-[0.98]"
              >
                {isInitiatingSigning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>Đang gửi...</span>
                  </>
                ) : (
                  <>
                    <PopPaperPlaneIcon size={16} className="text-white" />
                    <span>
                      {electronicContract?.status === 'SIGNED'
                        ? 'Tiếp tục thanh toán'
                        : 'Gửi ký hợp đồng'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </>
      ) : paymentStep === 'signing' && electronicContract ? (
        <>
          <div className="flex items-start justify-between gap-4 px-5 py-3.5 min-[1680px]:px-6 min-[1680px]:pt-5 min-[1680px]:pb-4 border-b border-[#F1F5F9] bg-white shrink-0">
            <div>
              <h3 className="text-[16px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-tight">
                Ký hợp đồng điện tử
              </h3>
              <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] mt-1">
                Bước 1/2 · Ký điện tử trước khi chuyển sang Thanh toán
              </p>
            </div>
            <button
              type="button"
              onClick={onCloseDeferredSigning}
              className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-5 h-5 text-[#64748B]" />
            </button>
          </div>

          <ContractSigningStepPanel
            contract={electronicContract}
            memberFullName={member?.fullName || 'Hội viên'}
            packageName={selectedPackage?.name || 'Gói tập'}
            isResending={isResendingSigningLink}
            onResendLink={onResendElectronicSigningLink}
            onProceedToPayment={() => setPaymentStep('payment')}
            onDeferSigning={onCloseDeferredSigning}
          />
        </>
      ) : (
        <>
          <div className="flex items-start justify-between gap-4 px-5 py-3.5 min-[1680px]:px-6 min-[1680px]:pt-5 min-[1680px]:pb-4 border-b border-[#F1F5F9] bg-white shrink-0">
            <div>
              <h3 className="text-[16px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-tight">
                Phương thức thanh toán
              </h3>
              <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] mt-1">
                {electronicContract
                  ? 'Bước 2/2 · Chọn phương thức để hoàn tất đăng ký hợp đồng'
                  : 'Chọn phương thức để hoàn tất đăng ký hợp đồng'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (pendingPayment || electronicContract) {
                  onCloseDeferredPayment();
                  return;
                }
                onClose();
              }}
              className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-5 h-5 text-[#64748B]" />
            </button>
          </div>

          <div
            className={cn(
              'p-5 min-[1680px]:p-6 overflow-y-auto space-y-3 min-[1680px]:space-y-4 flex-1',
              !pendingPayment && paymentMethod !== 'CASH' && 'min-h-[210px] min-[1680px]:min-h-[250px]'
            )}
          >
            {pendingPayment ? (
              <GatewayPaymentPanel
                paymentInfo={pendingPayment}
                onPaid={onGatewayPaid}
                onCancelled={onGatewayCancelled}
                onQrReady={onQrReady}
              />
            ) : (
              <>
                <div className="flex flex-col gap-1.5 w-full">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#0A0A0A] flex items-center gap-1">
                    Phương thức thanh toán <span className="text-[#EE0033]">*</span>
                  </label>
                  <Select
                    value={paymentMethod || undefined}
                    onValueChange={(val) => onPaymentMethodChange(val as PaymentMethod)}
                  >
                    <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 border-[#E2E8F0] rounded-[8px] text-[13px] min-[1680px]:text-[14px] text-[#0A0A0A]">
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

                {selectedPackage && paymentMethod === 'CASH' && (
                  <div className="space-y-3 min-[1680px]:space-y-4 pt-1">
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
                            onCashGivenChange(raw === '' ? '' : Number(raw));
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
                              onClick={() => onCashGivenChange(amount)}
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
                            cashGiven !== '' && Number(cashGiven) >= finalTotalAmount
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

          <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-5 min-[1680px]:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
              <span className="text-[12px] min-[1680px]:text-[13px] text-[#64748B]">Tổng thanh toán:</span>
              <span className="text-[15px] min-[1680px]:text-[16px] font-semibold text-[#064343] leading-none">
                {selectedPackage ? `${formatSalaryNumber(finalTotalAmount)} ₫` : '0 ₫'}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 ml-auto">
              {pendingPayment ? (
                <>
                  <button
                    type="button"
                    onClick={onCloseDeferredPayment}
                    className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-white border border-[#E2E8F0] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center whitespace-nowrap active:scale-[0.98]"
                  >
                    Đóng chờ thanh toán
                  </button>

                  <button
                    type="button"
                    onClick={() => onGatewayCancelled()}
                    className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-[#064343] hover:bg-[#053737] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white shadow-xs transition-colors cursor-pointer flex items-center justify-center whitespace-nowrap active:scale-[0.98]"
                  >
                    Đổi phương thức
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setPaymentStep('invoice')}
                    disabled={isSubmitting}
                    className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 min-w-[80px] bg-white border border-[#E2E8F0] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center whitespace-nowrap disabled:opacity-50 active:scale-[0.98]"
                  >
                    Quay lại
                  </button>

                  <button
                    type="button"
                    onClick={onSubmitPayment}
                    disabled={isSubmitting || !selectedPackage || !member || !paymentMethod}
                    className="h-[36px] min-[1680px]:h-[40px] px-5 min-[1680px]:px-6 min-w-[120px] min-[1680px]:min-w-[130px] bg-[#064343] hover:bg-[#053737] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.98]"
                  >
                    {isSubmitting ? (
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
                </>
              )}
            </div>
          </div>
        </>
      )}
    </Dialog>
  );
}
