'use client';

import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { DatePicker } from '@/components/ui';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { showFlashToast } from '@/lib/payments';
import { formatDate, formatVND } from '@/lib/utils/formatters';
import { formatSalaryNumber, cn } from '@/lib/utils';
import { getErrorMessage } from '@/lib/utils/error-helper';
import { MEMBER_PACKAGE_STATUS_LABELS, type CreateCancellationTicketRequest } from '@/types/member';
import type { AdminMemberPackageSummaryDto, CancelPreviewDto } from '@/types/memberPackage';
import type { PaymentGatewayInfo } from '@/types/payment';
import { ContractOperationShell } from './shared/ContractOperationShell';
import { ContractSearchCombobox } from './shared/ContractSearchCombobox';
import { FormReadOnlyField } from './shared/FormReadOnlyField';
import { OperationPaymentDialog, type OperationSummaryItem } from './shared/OperationPaymentDialog';
import { StaffPerformerSelect, useIsDeskReceptionistAccount } from '@/components/shared';

interface PackageCancellationFormProps {
  onSuccess?: () => void;
  onPendingPaymentClose?: () => void;
  preselectedPackageId?: string;
}

export function PackageCancellationForm({
  onSuccess,
  onPendingPaymentClose,
  preselectedPackageId,
}: PackageCancellationFormProps) {
  const queryClient = useQueryClient();
  const isDeskAccount = useIsDeskReceptionistAccount();
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const [selectedContract, setSelectedContract] = useState<AdminMemberPackageSummaryDto | null>(null);
  const [cancelDate, setCancelDate] = useState<string>(todayStr);
  const [refundDate, setRefundDate] = useState<string>(todayStr);
  const [cancelFeeText, setCancelFeeText] = useState('0');
  const [refundAmountText, setRefundAmountText] = useState('0');
  const [salesEmployeeId, setSalesEmployeeId] = useState('');
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');

  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdTicketId, setCreatedTicketId] = useState<string | null>(null);
  const [paymentData, setPaymentData] = useState<PaymentGatewayInfo | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    contract?: string;
    reason?: string;
    refundAmount?: string;
    salesEmployeeId?: string;
  }>({});

  useEffect(() => {
    if (!preselectedPackageId) return;
    let active = true;
    adminMemberPackageService
      .getMemberPackageDetail(preselectedPackageId)
      .then((res) => {
        if (!active) return;
        const pkg = res.data?.package;
        if (pkg) setSelectedContract(pkg);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [preselectedPackageId]);

  const { data: cancelPreview } = useQuery<CancelPreviewDto | null>({
    queryKey: ['cancel-preview', selectedContract?.memberId, selectedContract?.id],
    queryFn: async () => {
      if (!selectedContract) return null;
      const res = await adminMemberPackageService.getCancelPreview(
        selectedContract.memberId,
        selectedContract.id
      );
      return ((res as any)?.data ?? res) ?? null;
    },
    enabled: Boolean(selectedContract),
  });

  const isPendingSignature = selectedContract?.status === 'PENDING_SIGNATURE';
  const totalPaid = cancelPreview?.totalPaid ?? 0;
  const usedValue = cancelPreview?.usedValue ?? 0;
  const cancelFee = isPendingSignature ? 0 : (Number(cancelFeeText.replace(/[^\d]/g, '')) || 0);
  const maxRefundable = Math.max(0, totalPaid - cancelFee);
  const refundAmount = isPendingSignature ? 0 : (Number(refundAmountText.replace(/[^\d]/g, '')) || 0);
  const remainingValue = Math.max(0, totalPaid - usedValue);
  const netCollectableFee =
    !isPendingSignature && cancelFee > 0 && refundAmount === 0
      ? Math.max(0, cancelFee - remainingValue)
      : 0;

  const invalidateCancellationQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-member-package-detail'] }),
      queryClient.invalidateQueries({ queryKey: ['contract-slide-panel-search'] }),
      queryClient.invalidateQueries({ queryKey: ['cancellation-tickets'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-finance-expenses'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-finance-revenue-analytics'] }),
    ]);
  };

  const handleReset = () => {
    setSelectedContract(null);
    setCancelDate(format(new Date(), 'yyyy-MM-dd'));
    setRefundDate(format(new Date(), 'yyyy-MM-dd'));
    setCancelFeeText('0');
    setRefundAmountText('0');
    setSalesEmployeeId('');
    setReason('');
    setNote('');
    setCreatedTicketId(null);
    setPaymentData(null);
    setFieldErrors({});
  };

  const handleOpenConfirm = () => {
    const errors: { contract?: string; reason?: string; refundAmount?: string; salesEmployeeId?: string } = {};
    if (!selectedContract) {
      errors.contract = 'Vui lòng chọn hợp đồng cần hủy.';
    }
    if (!reason.trim()) {
      errors.reason = 'Vui lòng nhập lý do hủy hợp đồng.';
    }
    if (isDeskAccount && !salesEmployeeId) {
      errors.salesEmployeeId = 'Vui lòng chọn nhân viên thực hiện.';
    }
    if (totalPaid > 0 && refundAmount > maxRefundable) {
      errors.refundAmount = `Số tiền hoàn trả không được vượt quá tổng đã thu sau trừ phí hủy (${formatVND(maxRefundable)}).`;
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setPaymentData(null);
    setCreatedTicketId(null);
    setPaymentDialogOpen(true);
  };

  const handleConfirmCancel = async (paymentMethod: 'CASH' | 'VIETQR', paidAmount?: number) => {
    if (!selectedContract || !reason.trim()) return;
    setIsSubmitting(true);
    try {
      let data: Record<string, unknown> | undefined;
      if (createdTicketId) {
        const payRes = await adminMemberPackageService.payCancellationTicket(createdTicketId, {
          paymentMethod,
          paidAmount: paidAmount ?? netCollectableFee,
        });
        data = ((payRes as unknown as Record<string, unknown>)?.data ?? payRes) as Record<string, unknown> | undefined;
      } else {
        const payload: CreateCancellationTicketRequest = {
          cancelDate,
          cancelFee,
          refundAmount,
          refundDate: refundAmount > 0 ? refundDate : undefined,
          refundPaymentMethod: refundAmount > 0 ? 'CASH' : undefined,
          reason: reason.trim(),
          note: note.trim() || undefined,
          salesEmployeeId: salesEmployeeId || undefined,
          paymentMethod: netCollectableFee > 0 ? paymentMethod : undefined,
          paidAmount: netCollectableFee > 0 ? (paidAmount ?? netCollectableFee) : undefined,
        };

        const res = await adminMemberPackageService.createCancellationTicket(
          selectedContract.memberId,
          selectedContract.id,
          payload
        );
        data = ((res as unknown as Record<string, unknown>)?.data ?? res) as Record<string, unknown> | undefined;
      }

      const gatewayInfo = (data?.paymentInfo as PaymentGatewayInfo | undefined) ?? null;
      if (
        paymentMethod === 'VIETQR' &&
        netCollectableFee > 0 &&
        gatewayInfo &&
        (gatewayInfo.qrCode || gatewayInfo.orderCode)
      ) {
        const ticketId =
          (typeof data?.id === 'string' && data.id) ||
          (typeof data?.ticketId === 'string' && data.ticketId) ||
          null;
        if (ticketId) {
          setCreatedTicketId(ticketId);
        }
        setPaymentData(gatewayInfo);
        await invalidateCancellationQueries();
        return;
      }

      setPaymentDialogOpen(false);
      setCreatedTicketId(null);
      setPaymentData(null);
      await invalidateCancellationQueries();
      handleReset();
      onSuccess?.();
    } catch (error) {
      showFlashToast('error', getErrorMessage(error) || 'Không thể tạo phiếu hủy hợp đồng.');
      setPaymentDialogOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const summaryItems: OperationSummaryItem[] = [
    {
      label: 'Hội viên',
      value: selectedContract ? `${selectedContract.memberName} (${selectedContract.memberCode})` : '—',
    },
    {
      label: 'Hợp đồng',
      value: selectedContract?.contractNumber || selectedContract?.packageName || '—',
    },
    {
      label: 'Ngày hủy',
      value: formatDate(cancelDate),
    },
    {
      label: 'Lý do hủy',
      value: reason.trim() || '—',
    },
    {
      label: 'Tổng đã thu',
      value: formatVND(totalPaid),
    },
    {
      label: 'Phí hủy',
      value: formatVND(cancelFee),
    },
    {
      label: 'Số tiền hoàn trả',
      value: formatVND(refundAmount),
      highlight: refundAmount > 0 && netCollectableFee <= 0,
    },
    ...(netCollectableFee > 0
      ? [
          {
            label: 'Phí hủy cần thu thêm',
            value: formatVND(netCollectableFee),
            highlight: true,
          },
        ]
      : []),
  ];

  return (
    <>
      <ContractOperationShell
        title="Tạo phiếu hủy hợp đồng"
        submitLabel={netCollectableFee > 0 ? 'Tiếp tục thanh toán' : 'Xác nhận hủy'}
        submitVariant="primary"
        onSubmit={handleOpenConfirm}
        onReset={handleReset}
        isSubmitting={isSubmitting}
      >
        <div className="space-y-4">
          <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-5 min-[1680px]:gap-x-8 gap-y-3.5 min-[1680px]:gap-y-5">
            <div className="space-y-1">
              <ContractSearchCombobox
                label="Chọn hợp đồng cần hủy"
                value={selectedContract}
                allowedStatuses={['ACTIVE', 'PENDING', 'PENDING_SIGNATURE', 'PENDING_PAYMENT', 'SUSPENDED', 'EXPIRED']}
                onChange={(pkg) => {
                  setSelectedContract(pkg);
                  setCancelFeeText('0');
                  setRefundAmountText('0');
                  if (fieldErrors.contract) {
                    setFieldErrors((prev) => ({ ...prev, contract: undefined }));
                  }
                }}
                disabledReason={(pkg) => {
                  if (pkg.status === 'CANCELLED' || pkg.status === 'TRANSFERRED_OUT') {
                    return `Hợp đồng đã ${MEMBER_PACKAGE_STATUS_LABELS[pkg.status] || pkg.status}`;
                  }
                  return null;
                }}
                placeholder="Tìm mã HĐ, tên/mã/SĐT hội viên..."
              />
              {fieldErrors.contract && (
                <p className="text-[12px] text-[#EE464C] leading-none">{fieldErrors.contract}</p>
              )}
            </div>

            <FormReadOnlyField label="Mã hội viên" value={selectedContract?.memberCode} />
            <FormReadOnlyField label="Hội viên" value={selectedContract?.memberName} />
            <FormReadOnlyField label="Số điện thoại" value={selectedContract?.memberPhone} />
            <FormReadOnlyField label="Gói tập" value={selectedContract?.packageName} />
            <FormReadOnlyField
              label="Ngày bắt đầu"
              value={selectedContract?.startDate ? formatDate(selectedContract.startDate) : undefined}
            />
            <FormReadOnlyField
              label="Ngày kết thúc"
              value={selectedContract?.endDate ? formatDate(selectedContract.endDate) : undefined}
            />
            <FormReadOnlyField
              label="Trạng thái hiện tại"
              value={
                selectedContract
                  ? MEMBER_PACKAGE_STATUS_LABELS[selectedContract.status] || selectedContract.status
                  : undefined
              }
            />
          </div>
        </div>

        <div className="space-y-3.5 min-[1680px]:space-y-4">
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 mr-2 sm:mr-5">
            <h3 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
              THÔNG TIN PHIẾU HỦY
            </h3>
          </div>

          <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
            <StaffPerformerSelect
              label="Nhân viên thực hiện"
              positions="RECEPTIONIST"
              value={salesEmployeeId}
              onChange={(val) => {
                setSalesEmployeeId(val);
                if (fieldErrors.salesEmployeeId) {
                  setFieldErrors((prev) => ({ ...prev, salesEmployeeId: undefined }));
                }
              }}
              required={isDeskAccount}
              error={fieldErrors.salesEmployeeId}
            />

            <div className="space-y-1 min-[1680px]:space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                Ngày hủy <span className="text-red-500">*</span>
              </label>
              <DatePicker
                value={cancelDate || undefined}
                onChange={(d) => {
                  const nextDate = d && d >= todayStr ? d : todayStr;
                  setCancelDate(nextDate);
                }}
                disabledDays={(date) => format(date, 'yyyy-MM-dd') < todayStr}
                placeholder="Chọn ngày hủy"
                className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[13.5px]"
              />
            </div>

            <div className="space-y-1 min-[1680px]:space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                Lý do hủy <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (fieldErrors.reason) {
                    setFieldErrors((prev) => ({ ...prev, reason: undefined }));
                  }
                }}
                placeholder="Nhập lý do hủy hợp đồng..."
                className={cn(
                  'w-full h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 border rounded-[8px] text-[13px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-slate-400 focus:outline-none transition-colors',
                  fieldErrors.reason
                    ? 'bg-[#FFF5F5] border-[#EE464C] focus:border-[#EE464C]'
                    : 'bg-slate-50 border-slate-200 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]'
                )}
              />
              {fieldErrors.reason && (
                <p className="text-[12px] text-[#EE464C] leading-none">{fieldErrors.reason}</p>
              )}
            </div>

            <FormReadOnlyField
              label="Tổng đã thu"
              value={selectedContract ? formatVND(totalPaid) : undefined}
              highlight={totalPaid > 0}
            />

            <div className="space-y-1 min-[1680px]:space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                Phí hủy
              </label>
              <div
                className={cn(
                  'h-[38px] min-[1680px]:h-[42px] border border-slate-200 rounded-[8px] flex items-center overflow-hidden',
                  isPendingSignature
                    ? 'bg-slate-100 opacity-70'
                    : 'bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                )}
              >
                <input
                  type="text"
                  inputMode="numeric"
                  disabled={isPendingSignature}
                  value={isPendingSignature || cancelFeeText === '0' ? '' : formatSalaryNumber(cancelFeeText)}
                  onChange={(e) => setCancelFeeText(e.target.value.replace(/[^\d]/g, '') || '0')}
                  placeholder={isPendingSignature ? 'Không áp dụng (chờ ký)' : '0'}
                  className="flex-1 h-full px-3 min-[1680px]:px-3.5 bg-transparent text-[13px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#94A3B8] outline-none disabled:cursor-not-allowed"
                />
                <div className="w-[1px] h-4 bg-[#CDD5DF] shrink-0" />
                <span className="px-3 text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343] shrink-0">
                  VND
                </span>
              </div>
              {netCollectableFee > 0 && (
                <p className="text-[11.5px] text-[#064343] leading-none">
                  Cần thu thêm khi hủy: {formatVND(netCollectableFee)}
                </p>
              )}
            </div>

            <div className="space-y-1 min-[1680px]:space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                Số tiền hoàn trả
              </label>
              <div
                className={cn(
                  'h-[38px] min-[1680px]:h-[42px] border rounded-[8px] flex items-center overflow-hidden transition-colors',
                  isPendingSignature
                    ? 'bg-slate-100 border-slate-200 opacity-70'
                    : fieldErrors.refundAmount
                      ? 'bg-[#FFF5F5] border-[#EE464C]'
                      : 'bg-slate-50 border-slate-200 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                )}
              >
                <input
                  type="text"
                  inputMode="numeric"
                  disabled={isPendingSignature}
                  value={isPendingSignature || refundAmountText === '0' ? '' : formatSalaryNumber(refundAmountText)}
                  onChange={(e) => {
                    setRefundAmountText(e.target.value.replace(/[^\d]/g, '') || '0');
                    if (fieldErrors.refundAmount) {
                      setFieldErrors((prev) => ({ ...prev, refundAmount: undefined }));
                    }
                  }}
                  placeholder={isPendingSignature ? 'Không áp dụng (chờ ký)' : '0'}
                  className="flex-1 h-full px-3 min-[1680px]:px-3.5 bg-transparent text-[13px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#94A3B8] outline-none disabled:cursor-not-allowed"
                />
                <div className="w-[1px] h-4 bg-[#CDD5DF] shrink-0" />
                <span className="px-3 text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343] shrink-0">
                  VND
                </span>
              </div>
              {fieldErrors.refundAmount ? (
                <p className="text-[12px] text-[#EE464C] leading-none">{fieldErrors.refundAmount}</p>
              ) : totalPaid > 0 ? (
                <p className="text-[11.5px] text-[#64748B] leading-none">
                  Tối đa sau trừ phí hủy: {formatVND(maxRefundable)}
                </p>
              ) : null}
            </div>

            <div className="space-y-1 min-[1680px]:space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">Ghi chú</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ghi chú thêm..."
                className="w-full h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#064343] focus:ring-1 focus:ring-[#064343]"
              />
            </div>
          </div>
        </div>
      </ContractOperationShell>

      <OperationPaymentDialog
        open={paymentDialogOpen}
        onOpenChange={(open) => {
          setPaymentDialogOpen(open);
          if (!open) setPaymentData(null);
        }}
        title={netCollectableFee > 0 ? 'Thanh toán phí hủy hợp đồng' : 'Xác nhận hủy hợp đồng'}
        subtitle={
          netCollectableFee > 0
            ? 'Vui lòng kiểm tra thông tin và thanh toán phần phí hủy cần thu thêm trước khi hoàn tất hủy hợp đồng'
            : 'Hợp đồng sẽ chuyển sang trạng thái Đã hủy và có thể thu hồi phiếu hủy sau này'
        }
        summaryItems={summaryItems}
        totalAmount={netCollectableFee}
        isSubmitting={isSubmitting}
        paymentData={paymentData}
        onConfirm={handleConfirmCancel}
        onResetPaymentData={() => setPaymentData(null)}
        onPaymentSuccess={async () => {
          setPaymentDialogOpen(false);
          setCreatedTicketId(null);
          setPaymentData(null);
          await invalidateCancellationQueries();
          handleReset();
          onSuccess?.();
        }}
        onDeferClose={async () => {
          setPaymentDialogOpen(false);
          setCreatedTicketId(null);
          setPaymentData(null);
          await invalidateCancellationQueries();
          handleReset();
          if (onPendingPaymentClose) {
            onPendingPaymentClose();
          } else {
            showFlashToast('success', 'Phiếu hủy đang chờ thanh toán phí hủy.');
          }
        }}
      />
    </>
  );
}

export default PackageCancellationForm;
