'use client';

import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { X } from 'lucide-react';
import { DatePicker, Dialog } from '@/components/ui';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { formatDate, formatVND } from '@/lib/utils/formatters';
import { formatSalaryNumber, cn } from '@/lib/utils';
import { getErrorMessage } from '@/lib/utils/error-helper';
import { MEMBER_PACKAGE_STATUS_LABELS, type CreateCancellationTicketRequest } from '@/types/member';
import type { AdminMemberPackageSummaryDto, CancelPreviewDto } from '@/types/memberPackage';
import { ContractOperationShell } from './shared/ContractOperationShell';
import { ContractSearchCombobox } from './shared/ContractSearchCombobox';
import { FormReadOnlyField } from './shared/FormReadOnlyField';
import { StaffPerformerSelect, useIsDeskReceptionistAccount } from '@/components/shared';

interface PackageCancellationFormProps {
  onSuccess?: () => void;
  preselectedPackageId?: string;
}

export function PackageCancellationForm({
  onSuccess,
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

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    contract?: string;
    reason?: string;
    refundAmount?: string;
    salesEmployeeId?: string;
    submit?: string;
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
  const cancelFee = isPendingSignature ? 0 : (Number(cancelFeeText.replace(/[^\d]/g, '')) || 0);
  const maxRefundable = Math.max(0, totalPaid - cancelFee);
  const refundAmount = totalPaid > 0 ? (Number(refundAmountText.replace(/[^\d]/g, '')) || 0) : 0;

  const handleReset = () => {
    setSelectedContract(null);
    setCancelDate(format(new Date(), 'yyyy-MM-dd'));
    setRefundDate(format(new Date(), 'yyyy-MM-dd'));
    setCancelFeeText('0');
    setRefundAmountText('0');
    setSalesEmployeeId('');
    setReason('');
    setNote('');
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
    setConfirmOpen(true);
  };

  const handleConfirmCancel = async () => {
    if (!selectedContract || !reason.trim()) return;
    setIsSubmitting(true);
    try {
      const payload: CreateCancellationTicketRequest = {
        cancelDate,
        cancelFee,
        refundAmount: totalPaid > 0 ? refundAmount : 0,
        refundDate: totalPaid > 0 && refundAmount > 0 ? refundDate : undefined,
        refundPaymentMethod: totalPaid > 0 && refundAmount > 0 ? 'CASH' : undefined,
        reason: reason.trim(),
        note: note.trim() || undefined,
        salesEmployeeId: salesEmployeeId || undefined,
      };

      await adminMemberPackageService.createCancellationTicket(
        selectedContract.memberId,
        selectedContract.id,
        payload
      );

      setConfirmOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-member-package-detail'] });
      await queryClient.invalidateQueries({ queryKey: ['contract-slide-panel-search'] });
      await queryClient.invalidateQueries({ queryKey: ['cancellation-tickets'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-finance-expenses'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-finance-revenue-analytics'] });
      handleReset();
      onSuccess?.();
    } catch (error) {
      setFieldErrors({ submit: getErrorMessage(error) });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <ContractOperationShell
        title="Tạo phiếu hủy hợp đồng"
        submitLabel="Xác nhận hủy"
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
                onChange={(pkg) => {
                  setSelectedContract(pkg);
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

            <div className="space-y-1 min-[1680px]:space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                Phí hủy
              </label>
              <div className={cn(
                'h-[38px] min-[1680px]:h-[42px] border border-slate-200 rounded-[8px] flex items-center overflow-hidden',
                isPendingSignature
                  ? 'bg-slate-100 opacity-70'
                  : 'bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
              )}>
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
                <span className="px-3 text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343] shrink-0">VND</span>
              </div>
            </div>

            {totalPaid > 0 && (
              <>
                <FormReadOnlyField
                  label="Tổng đã thu"
                  value={formatVND(totalPaid)}
                  highlight
                />

                <div className="space-y-1 min-[1680px]:space-y-1.5">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                    Số tiền hoàn trả
                  </label>
                  <div
                    className={cn(
                      'h-[38px] min-[1680px]:h-[42px] border rounded-[8px] flex items-center overflow-hidden transition-colors',
                      fieldErrors.refundAmount
                        ? 'bg-[#FFF5F5] border-[#EE464C]'
                        : 'bg-slate-50 border-slate-200 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                    )}
                  >
                    <input
                      type="text"
                      inputMode="numeric"
                      value={refundAmountText === '0' ? '' : formatSalaryNumber(refundAmountText)}
                      onChange={(e) => {
                        setRefundAmountText(e.target.value.replace(/[^\d]/g, '') || '0');
                        if (fieldErrors.refundAmount) {
                          setFieldErrors((prev) => ({ ...prev, refundAmount: undefined }));
                        }
                      }}
                      placeholder="0"
                      className="flex-1 h-full px-3 min-[1680px]:px-3.5 bg-transparent text-[13px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#94A3B8] outline-none"
                    />
                    <div className="w-[1px] h-4 bg-[#CDD5DF] shrink-0" />
                    <span className="px-3 text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343] shrink-0">VND</span>
                  </div>
                  {fieldErrors.refundAmount ? (
                    <p className="text-[12px] text-[#EE464C] leading-none">{fieldErrors.refundAmount}</p>
                  ) : (
                    <p className="text-[11.5px] text-[#64748B] leading-none">
                      Tối đa sau trừ phí hủy: {formatVND(maxRefundable)}
                    </p>
                  )}
                </div>
              </>
            )}

            <div className="space-y-1 min-[1680px]:space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">Ghi chú</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ghi chú thêm (nếu có)..."
                className="w-full h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#064343] focus:ring-1 focus:ring-[#064343]"
              />
            </div>
          </div>
        </div>
      </ContractOperationShell>

      <Dialog
        isOpen={confirmOpen}
        onClose={() => !isSubmitting && setConfirmOpen(false)}
        size="lg"
        showCloseButton={false}
        className="max-w-[620px] w-full max-h-[90vh] flex flex-col p-0 overflow-hidden shadow-[0px_8px_30px_rgba(0,0,0,0.12)] border border-[#E2E8F0] rounded-[16px] bg-white"
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-[#F1F5F9] bg-white shrink-0">
          <div>
            <h3 className="text-[18px] sm:text-[20px] font-bold text-[#011010] leading-tight">
              Xác nhận hủy hợp đồng
            </h3>
            <p className="text-[13px] text-[#64748B] mt-1">
              Hợp đồng sẽ chuyển sang trạng thái Đã hủy và có thể thu hồi phiếu hủy sau này
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmOpen(false)}
            disabled={isSubmitting}
            className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5 text-[#64748B]" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          <div className="space-y-3.5 text-[13.5px]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#64748B]">Hội viên</span>
              <span className="text-right truncate max-w-[320px] font-normal text-[#0A0A0A]">
                {selectedContract ? `${selectedContract.memberName} (${selectedContract.memberCode})` : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#64748B]">Hợp đồng</span>
              <span className="text-right truncate max-w-[320px] font-normal text-[#0A0A0A]">
                {selectedContract?.contractNumber || selectedContract?.packageName || '—'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#64748B]">Ngày hủy</span>
              <span className="text-right truncate max-w-[320px] font-normal text-[#0A0A0A]">
                {formatDate(cancelDate)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#64748B]">Lý do hủy</span>
              <span className="text-right truncate max-w-[320px] font-normal text-[#0A0A0A]">
                {reason.trim() || '—'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#64748B]">Phí hủy</span>
              <span className="text-right truncate max-w-[320px] font-normal text-[#0A0A0A]">
                {formatVND(cancelFee)}
              </span>
            </div>
            {totalPaid > 0 && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#64748B]">Số tiền hoàn trả</span>
                <span className="text-right truncate max-w-[320px] font-semibold text-[#064343]">
                  {formatVND(refundAmount)}
                </span>
              </div>
            )}
          </div>
          {fieldErrors.submit && (
            <p className="text-xs text-[#E53E3E]">{fieldErrors.submit}</p>
          )}
        </div>

        <div className="min-h-[72px] py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-[13px] text-[#64748B]">
              {totalPaid > 0 ? 'Hoàn trả:' : 'Phí hủy:'}
            </span>
            <span className="text-[16px] font-semibold text-[#064343] leading-none">
              {formatVND(totalPaid > 0 ? refundAmount : cancelFee)}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 ml-auto">
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              disabled={isSubmitting}
              className="h-[40px] px-5 min-w-[80px] bg-white border border-[#E2E8F0] rounded-[10px] text-[13px] font-medium text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center active:scale-[0.98] disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleConfirmCancel}
              disabled={isSubmitting}
              className="h-[40px] px-6 min-w-[130px] bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[13px] font-medium text-white shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 active:scale-[0.98] disabled:opacity-50"
            >
              {isSubmitting ? 'Đang xử lý...' : 'Xác nhận hủy'}
            </button>
          </div>
        </div>
      </Dialog>
    </>
  );
}

export default PackageCancellationForm;
