'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import {
  Alert,
  Checkbox,
  DatePicker,
  FigmaCalendarIcon,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { showFlashToast } from '@/lib/payments';
import { usePosVatState } from '@/lib/store/settingsStore';
import { formatDate, formatSalaryNumber, formatVND } from '@/lib/utils/formatters';
import { getErrorMessage } from '@/lib/utils/error-helper';
import type { FreezePackageRequest } from '@/types/member';
import type { AdminMemberPackageSummaryDto } from '@/types/memberPackage';
import { ContractOperationShell } from './shared/ContractOperationShell';
import { ContractSearchCombobox } from './shared/ContractSearchCombobox';
import { FormReadOnlyField } from './shared/FormReadOnlyField';
import { OperationPaymentDialog, type OperationSummaryItem } from './shared/OperationPaymentDialog';
import { StaffPerformerSelect, useIsDeskReceptionistAccount } from '@/components/shared';

interface PackageFreezeFormProps {
  onSuccess?: () => void;
  onPendingPaymentClose?: () => void;
  preselectedMemberId?: string;
  preselectedPackageId?: string;
}

const QUICK_FREEZE_DAYS = [7, 14, 30, 60];
const COMMON_REASONS = [
  'Đi công tác / Du lịch dài ngày',
  'Chấn thương / Lý do sức khỏe',
  'Việc cá nhân / Gia đình',
  'Nghỉ tạm thời theo yêu cầu',
];

function addDays(baseDateStr: string, days: number): string {
  const parts = baseDateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return baseDateStr;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  date.setDate(date.getDate() + days);
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function diffCalendarDays(startStr: string, months: number): number {
  const parts = startStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN) || months <= 0) return 0;
  const start = new Date(parts[0], parts[1] - 1, parts[2]);
  const end = new Date(parts[0], parts[1] - 1 + months, parts[2]);
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
}

export function PackageFreezeForm({
  onSuccess,
  onPendingPaymentClose,
  preselectedPackageId,
}: PackageFreezeFormProps) {
  const queryClient = useQueryClient();
  const isDeskAccount = useIsDeskReceptionistAccount();
  const todayStr = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  const [selectedContract, setSelectedContract] = useState<AdminMemberPackageSummaryDto | null>(null);
  const [activateImmediately, setActivateImmediately] = useState<boolean>(true);
  const [freezeStartDate, setFreezeStartDate] = useState<string>(todayStr);
  const [freezeMonths, setFreezeMonths] = useState<number>(0);
  const [freezeDays, setFreezeDays] = useState<number>(0);
  const [resumeDate, setResumeDate] = useState<string>(addDays(todayStr, 14));
  const [ticketCode, setTicketCode] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [salesEmployeeId, setSalesEmployeeId] = useState<string>('');

  const [freezeFee, setFreezeFee] = useState<number>(0);
  const { applyVat, vatPercent, setApplyVat, setVatPercent, resetVat } = usePosVatState();
  const [priceIncludesVat, setPriceIncludesVat] = useState<boolean>(false);

  const [paymentDialogOpen, setPaymentDialogOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [createdTicketId, setCreatedTicketId] = useState<string | null>(null);
  const [paymentData, setPaymentData] = useState<{
    qrCodeUrl?: string;
    paymentId?: string;
    invoiceId?: string;
    amount?: number;
    expiresAt?: string;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    contract?: string;
    freezeDays?: string;
    reason?: string;
    salesEmployeeId?: string;
  }>({});

  const { data: selectedContractDetail } = useQuery({
    queryKey: ['member-package-detail-freeze-count', selectedContract?.id],
    queryFn: async () => {
      if (!selectedContract?.id) return null;
      const res = await adminMemberPackageService.getMemberPackageDetail(selectedContract.id);
      return (res as unknown as { data?: { freezeHistory?: Array<{ status?: string }> } })?.data ?? null;
    },
    enabled: Boolean(selectedContract?.id),
  });

  const freezeCount = useMemo(() => {
    const history = selectedContractDetail?.freezeHistory;
    if (!Array.isArray(history)) {
      return (selectedContract as { freezeCount?: number } | null)?.freezeCount ?? 0;
    }
    return history.filter((f) => f.status !== 'CANCELLED' && f.status !== 'DELETED' && f.status !== 'Đã hủy').length;
  }, [selectedContractDetail, selectedContract]);

  const { data: preselectedDetail } = useQuery({
    queryKey: ['member-package-detail-preselect', preselectedPackageId],
    queryFn: async () => {
      if (!preselectedPackageId) return null;
      const res = await adminMemberPackageService.getMemberPackageDetail(preselectedPackageId);
      return res.data;
    },
    enabled: Boolean(preselectedPackageId),
  });

  useEffect(() => {
    if (preselectedDetail?.package && (!selectedContract || selectedContract.id !== preselectedDetail.package.id)) {
      setSelectedContract(preselectedDetail.package);
    }
  }, [preselectedDetail]);

  useEffect(() => {
    if (freezeMonths > 0) {
      setFreezeDays(diffCalendarDays(freezeStartDate, freezeMonths));
    }
  }, [freezeStartDate, freezeMonths]);

  useEffect(() => {
    setResumeDate(addDays(freezeStartDate, freezeDays));
  }, [freezeStartDate, freezeDays]);

  const newPackageEndDate = useMemo(() => {
    if (!selectedContract?.endDate) return undefined;
    return addDays(selectedContract.endDate.slice(0, 10), freezeDays);
  }, [selectedContract?.endDate, freezeDays]);

  const { preVatAmount, vatAmount, totalAmount } = useMemo(() => {
    const base = Math.max(0, freezeFee || 0);
    if (!applyVat || base <= 0 || vatPercent <= 0) {
      return { preVatAmount: base, vatAmount: 0, totalAmount: base };
    }
    if (priceIncludesVat) {
      const preVat = Math.round(base / (1 + vatPercent / 100));
      return { preVatAmount: preVat, vatAmount: base - preVat, totalAmount: base };
    }
    const vat = Math.round((base * vatPercent) / 100);
    return { preVatAmount: base, vatAmount: vat, totalAmount: base + vat };
  }, [freezeFee, applyVat, vatPercent, priceIncludesVat]);

  const handleMonthsChange = (months: number) => {
    const safeMonths = Math.max(0, months);
    setFreezeMonths(safeMonths);
    if (safeMonths > 0) {
      setFreezeDays(diffCalendarDays(freezeStartDate, safeMonths));
    }
  };

  const handleReset = () => {
    setSelectedContract(null);
    setActivateImmediately(true);
    setFreezeStartDate(todayStr);
    setFreezeMonths(0);
    setFreezeDays(14);
    setTicketCode('');
    setReason('');
    setNote('');
    setSalesEmployeeId('');
    setFreezeFee(0);
    resetVat();
    setPriceIncludesVat(false);
    setPaymentData(null);
    setToastMessage(null);
    setFieldErrors({});
  };

  const handleOpenSubmit = () => {
    setToastMessage(null);
    const errors: { contract?: string; freezeDays?: string; reason?: string; salesEmployeeId?: string } = {};
    if (!selectedContract) {
      errors.contract = 'Vui lòng chọn hợp đồng cần bảo lưu.';
    }
    if (freezeDays <= 0) {
      errors.freezeDays = 'Số ngày bảo lưu phải lớn hơn 0.';
    }
    if (!reason.trim()) {
      errors.reason = 'Vui lòng nhập lý do bảo lưu.';
    }
    if (isDeskAccount && !salesEmployeeId) {
      errors.salesEmployeeId = 'Vui lòng chọn nhân viên thực hiện.';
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

  const handleConfirmPayment = async (paymentMethod: 'CASH' | 'VIETQR', paidAmount?: number) => {
    if (!selectedContract) return;
    setIsSubmitting(true);
    try {
      let data: Record<string, unknown> | undefined;
      if (createdTicketId) {
        const payRes = await adminMemberPackageService.payFreezeTicket(createdTicketId, {
          paymentMethod,
          paidAmount: paidAmount ?? totalAmount,
        });
        data = ((payRes as unknown as Record<string, unknown>)?.data ?? payRes) as Record<string, unknown> | undefined;
      } else {
        const payload: FreezePackageRequest = {
          freezeStartDate,
          freezeDays,
          freezeMonths: freezeMonths > 0 ? freezeMonths : undefined,
          resumeDate,
          freezeFee,
          applyVat: freezeFee > 0 ? applyVat : false,
          vatPercent: freezeFee > 0 && applyVat ? vatPercent : 0,
          priceIncludesVat: freezeFee > 0 && applyVat ? priceIncludesVat : false,
          activateImmediately,
          ticketCode: ticketCode.trim() || undefined,
          paymentMethod: totalAmount > 0 ? paymentMethod : 'CASH',
          paidAmount: totalAmount > 0 ? (paidAmount ?? totalAmount) : 0,
          reason: reason.trim(),
          note: note.trim() || undefined,
          salesEmployeeId: salesEmployeeId || undefined,
        };

        const res = await adminMemberPackageService.freezePackage(
          selectedContract.memberId,
          selectedContract.id,
          payload
        );
        data = ((res as unknown as Record<string, unknown>)?.data ?? res) as Record<string, unknown> | undefined;
      }
      const gatewayInfo = (data?.paymentInfo as Record<string, unknown> | undefined) ?? data;

      if (
        paymentMethod === 'VIETQR' &&
        totalAmount > 0 &&
        gatewayInfo &&
        (gatewayInfo.qrCode ||
          gatewayInfo.qrCodeUrl ||
          gatewayInfo.paymentLinkId ||
          gatewayInfo.paymentId ||
          gatewayInfo.orderCode)
      ) {
        if (typeof data?.ticketId === 'string' && data.ticketId) {
          setCreatedTicketId(data.ticketId);
        }
        setPaymentData(gatewayInfo as typeof paymentData);
        queryClient.invalidateQueries({ queryKey: ['admin-freeze-tickets'] });
        queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
        return;
      }

      setPaymentDialogOpen(false);
      setCreatedTicketId(null);
      const successMsg = `Đã tạo phiếu bảo lưu cho hội viên ${selectedContract.memberName} thành công!`;
      setToastMessage({ type: 'success', text: successMsg });
      if (!onSuccess) showFlashToast('success', successMsg);
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      queryClient.invalidateQueries({ queryKey: ['contract-slide-panel-search'] });
      queryClient.invalidateQueries({ queryKey: ['admin-freeze-tickets'] });
      queryClient.invalidateQueries({ queryKey: ['member-package-detail-freeze-count'] });
      queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
      queryClient.invalidateQueries({ queryKey: ['admin-finance-revenue-analytics'] });
      handleReset();
      onSuccess?.();
    } catch (err) {
      const errMsg = getErrorMessage(err) || 'Không thể tạo phiếu bảo lưu. Vui lòng thử lại.';
      setToastMessage({ type: 'error', text: errMsg });
      showFlashToast('error', errMsg);
      setPaymentDialogOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const summaryItems: OperationSummaryItem[] = [
    { label: 'Hội viên', value: selectedContract ? `${selectedContract.memberName} (${selectedContract.memberCode})` : '—' },
    { label: 'Hợp đồng', value: selectedContract?.contractNumber || selectedContract?.packageName || '—' },
    { label: 'Thời gian bảo lưu', value: `${freezeDays} ngày (${formatDate(freezeStartDate)} → ${formatDate(resumeDate)})` },
    { label: 'Hạn gói tập sau bảo lưu', value: newPackageEndDate ? formatDate(newPackageEndDate) : '—' },
    { label: 'Tổng thanh toán', value: formatVND(totalAmount), highlight: true },
  ];

  return (
    <div className="space-y-4">
      {toastMessage && (
        <div className="fixed top-3.5 md:top-4 left-1/2 lg:left-[calc(50%+130px)] -translate-x-1/2 z-[150] max-w-[calc(100vw-24px)] sm:max-w-[500px] w-auto pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200">
          <Alert
            size="sm"
            variant={toastMessage.type === 'success' ? 'success' : 'danger'}
            onClose={() => setToastMessage(null)}
            className="w-auto min-w-[260px] max-w-[calc(100vw-24px)] sm:max-w-[500px] shadow-[0px_8px_24px_rgba(0,0,0,0.15)] border border-[#E5E5E5] bg-white"
          >
            <p className="text-[13px] font-normal !font-normal text-[#202939] leading-snug">
              {toastMessage.text}
            </p>
          </Alert>
        </div>
      )}

      <ContractOperationShell
        title="Tạo phiếu bảo lưu"
        submitLabel="Bảo lưu"
        onSubmit={handleOpenSubmit}
        onReset={handleReset}
        isSubmitting={isSubmitting}
      >
        <div className="space-y-5 min-[1680px]:space-y-8">
          <div className="space-y-3">
            <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
              <div className="sm:col-span-2 lg:col-span-1 space-y-1">
                <ContractSearchCombobox
                  value={selectedContract}
                  onChange={(contract) => {
                    setSelectedContract(contract);
                    if (fieldErrors.contract) {
                      setFieldErrors((prev) => ({ ...prev, contract: undefined }));
                    }
                  }}
                  allowedStatuses={['ACTIVE']}
                  disabledReason={(pkg) =>
                    pkg.status !== 'ACTIVE' ? 'Chỉ bảo lưu được hợp đồng đang hoạt động' : null
                  }
                />
                {fieldErrors.contract && (
                  <p className="text-[12px] text-[#EE464C] leading-none">{fieldErrors.contract}</p>
                )}
              </div>
              <FormReadOnlyField label="Mã hội viên" value={selectedContract?.memberCode} />
              <FormReadOnlyField label="Tên hội viên" value={selectedContract?.memberName} />
              <FormReadOnlyField label="Số điện thoại" value={selectedContract?.memberPhone} />
              <FormReadOnlyField label="Gói tập" value={selectedContract?.packageName} />
              <FormReadOnlyField
                label="Hạn gói cũ"
                value={selectedContract?.endDate ? formatDate(selectedContract.endDate) : undefined}
              />
              <FormReadOnlyField
                label="Số lần đã bảo lưu"
                value={selectedContract ? `${freezeCount} lần` : undefined}
              />
            </div>
          </div>

          <div className="space-y-3.5 min-[1680px]:space-y-4">
            <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 flex items-center justify-between gap-2 mr-2 sm:mr-5">
              <h3 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                VÒNG ĐỜI &amp; THỜI GIAN BẢO LƯU
              </h3>
              <label className="flex items-center gap-2 min-[1680px]:gap-2.5 text-[12px] min-[1680px]:text-[12.5px] font-medium text-[#202939] cursor-pointer select-none">
                <span>Kích hoạt ngay</span>
                <Switch
                  checked={activateImmediately}
                  onCheckedChange={(checked) => {
                    setActivateImmediately(checked);
                    if (checked) {
                      setFreezeStartDate(todayStr);
                    }
                  }}
                />
              </label>
            </div>

            <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
              <div className="space-y-1 min-[1680px]:space-y-1.5">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                  Ngày bắt đầu bảo lưu <span className="text-red-500">*</span>
                </label>
                <DatePicker
                  value={freezeStartDate}
                  onChange={(val) => {
                    const nextDate = val && val >= todayStr ? val : todayStr;
                    setFreezeStartDate(nextDate);
                    setActivateImmediately(nextDate === todayStr);
                  }}
                  disabledDays={(date) => format(date, 'yyyy-MM-dd') < todayStr}
                  className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[13.5px]"
                />
              </div>

              <div className="space-y-1 min-[1680px]:space-y-1.5">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">Số tháng bảo lưu</label>
                <div className="flex items-center h-[38px] min-[1680px]:h-[42px] bg-slate-50 border border-slate-200 rounded-[8px] focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] overflow-hidden">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={freezeMonths === 0 ? '' : freezeMonths}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/\D/g, '');
                      handleMonthsChange(raw ? Number(raw) : 0);
                    }}
                    placeholder="0"
                    className="w-full h-full px-3 min-[1680px]:px-3.5 bg-transparent text-[13px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#94A3B8] focus:outline-none"
                  />
                  <div className="flex items-center gap-2 min-[1680px]:gap-2.5 pr-3 min-[1680px]:pr-3.5 shrink-0">
                    <span className="w-[1px] h-4 bg-[#CDD5DF]" />
                    <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">Tháng</span>
                  </div>
                </div>
              </div>

              <div className="space-y-1 min-[1680px]:space-y-1.5">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                  Số ngày bảo lưu <span className="text-red-500">*</span>
                </label>
                <div
                  className={cn(
                    'flex items-center h-[38px] min-[1680px]:h-[42px] border rounded-[8px] overflow-hidden transition-colors',
                    fieldErrors.freezeDays
                      ? 'bg-[#FFF5F5] border-[#EE464C] focus-within:border-[#EE464C]'
                      : 'bg-slate-50 border-slate-200 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                  )}
                >
                  <input
                    type="text"
                    inputMode="numeric"
                    value={freezeDays === 0 ? '' : freezeDays}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/\D/g, '');
                      setFreezeMonths(0);
                      setFreezeDays(raw ? Number(raw) : 0);
                      if (fieldErrors.freezeDays) {
                        setFieldErrors((prev) => ({ ...prev, freezeDays: undefined }));
                      }
                    }}
                    placeholder="0"
                    className="w-full h-full px-3 min-[1680px]:px-3.5 bg-transparent text-[13px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#94A3B8] focus:outline-none"
                  />
                  <div className="flex items-center gap-2 min-[1680px]:gap-2.5 pr-3 min-[1680px]:pr-3.5 shrink-0">
                    <span className="w-[1px] h-4 bg-[#CDD5DF]" />
                    <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">Ngày</span>
                  </div>
                </div>
                {fieldErrors.freezeDays && (
                  <p className="text-[12px] text-[#EE464C] leading-none">{fieldErrors.freezeDays}</p>
                )}
              </div>

              <div className="space-y-1 min-[1680px]:space-y-1.5">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                  Ngày tập lại dự kiến
                </label>
                <div
                  className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center justify-between text-[13px] min-[1680px]:text-[13.5px] text-[#202939] select-none cursor-default"
                  aria-readonly="true"
                >
                  <span className="truncate font-medium">
                    {resumeDate ? formatDate(resumeDate) : '—'}
                  </span>
                  <FigmaCalendarIcon className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5 text-[#064343] shrink-0" />
                </div>
              </div>

              <FormReadOnlyField
                label="Hạn gói tập sau bảo lưu"
                value={newPackageEndDate ? formatDate(newPackageEndDate) : undefined}
                highlight={Boolean(newPackageEndDate)}
              />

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
                  Lý do bảo lưu <span className="text-red-500">*</span>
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
                  placeholder="Nhập lý do"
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
            </div>
          </div>

          <div className="space-y-3.5 min-[1680px]:space-y-4">
            <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 flex items-center justify-between gap-2 mr-2 sm:mr-5">
              <h3 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                PHÍ BẢO LƯU &amp; VAT
              </h3>
              <label className="flex items-center gap-2 min-[1680px]:gap-2.5 text-[12px] min-[1680px]:text-[12.5px] font-medium text-[#202939] cursor-pointer select-none">
                <span>Xuất hóa đơn VAT</span>
                <Switch
                  checked={applyVat}
                  onCheckedChange={setApplyVat}
                  disabled={freezeFee <= 0}
                />
              </label>
            </div>

            <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
              <div className="space-y-1 min-[1680px]:space-y-1.5">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">Phí bảo lưu</label>
                <div className="flex items-center h-[38px] min-[1680px]:h-[42px] bg-slate-50 border border-slate-200 rounded-[8px] focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] overflow-hidden">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={freezeFee === 0 ? '' : formatSalaryNumber(freezeFee)}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/\D/g, '');
                      setFreezeFee(raw ? Number(raw) : 0);
                    }}
                    placeholder="0"
                    className="w-full h-full px-3 min-[1680px]:px-3.5 bg-transparent text-[13px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#94A3B8] focus:outline-none"
                  />
                  <div className="flex items-center gap-2 min-[1680px]:gap-2.5 pr-3 min-[1680px]:pr-3.5 shrink-0">
                    <span className="w-[1px] h-4 bg-[#CDD5DF]" />
                    <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">VND</span>
                  </div>
                </div>
              </div>

              <div className="space-y-1 min-[1680px]:space-y-1.5">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">Ghi chú</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ghi chú thêm cho phiếu bảo lưu..."
                  className="w-full h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#064343] focus:ring-1 focus:ring-[#064343]"
                />
              </div>

              <FormReadOnlyField
                label="Tổng thanh toán"
                value={totalAmount.toLocaleString('vi-VN')}
                suffix="VND"
                highlight
              />

              {applyVat && freezeFee > 0 && (
                <>
                  <div className="space-y-1 min-[1680px]:space-y-1.5">
                    <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">Mức thuế VAT</label>
                    <Select
                      clearValue="0"
                      value={String(vatPercent)}
                      onValueChange={(val) => setVatPercent(Number(val))}
                    >
                      <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[13.5px] bg-slate-50 border-slate-200 rounded-[8px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">0%</SelectItem>
                        <SelectItem value="5">5%</SelectItem>
                        <SelectItem value="8">8%</SelectItem>
                        <SelectItem value="10">10%</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <FormReadOnlyField
                    label="Giá trước VAT"
                    value={preVatAmount.toLocaleString('vi-VN')}
                    suffix="VND"
                  />
                  <FormReadOnlyField
                    label="Tiền VAT"
                    value={vatAmount.toLocaleString('vi-VN')}
                    suffix="VND"
                  />
                </>
              )}
            </div>
          </div>
        </div>
      </ContractOperationShell>

      <OperationPaymentDialog
        open={paymentDialogOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setPaymentData(null);
            setCreatedTicketId(null);
          }
          setPaymentDialogOpen(nextOpen);
        }}
        title="Xác nhận phiếu bảo lưu"
        subtitle="Kiểm tra thông tin bảo lưu trước khi hoàn tất"
        summaryItems={summaryItems}
        totalAmount={totalAmount}
        isSubmitting={isSubmitting}
        paymentData={paymentData}
        onConfirm={handleConfirmPayment}
        onResetPaymentData={() => setPaymentData(null)}
        onPaymentSuccess={() => {
          setPaymentDialogOpen(false);
          setPaymentData(null);
          setCreatedTicketId(null);
          setToastMessage({
            type: 'success',
            text: `Đã thanh toán và kích hoạt phiếu bảo lưu cho ${selectedContract?.memberName}!`,
          });
          queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
          queryClient.invalidateQueries({ queryKey: ['contract-slide-panel-search'] });
          queryClient.invalidateQueries({ queryKey: ['admin-freeze-tickets'] });
          queryClient.invalidateQueries({ queryKey: ['member-package-detail-freeze-count'] });
          queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
          queryClient.invalidateQueries({ queryKey: ['admin-finance-revenue-analytics'] });
          handleReset();
          onSuccess?.();
        }}
        onDeferClose={() => {
          setPaymentDialogOpen(false);
          setPaymentData(null);
          setCreatedTicketId(null);
          queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
          queryClient.invalidateQueries({ queryKey: ['contract-slide-panel-search'] });
          queryClient.invalidateQueries({ queryKey: ['admin-freeze-tickets'] });
          queryClient.invalidateQueries({ queryKey: ['member-package-detail-freeze-count'] });
          queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
          queryClient.invalidateQueries({ queryKey: ['admin-finance-revenue-analytics'] });
          handleReset();
          onPendingPaymentClose?.();
        }}
      />
    </div>
  );
}

export default PackageFreezeForm;
