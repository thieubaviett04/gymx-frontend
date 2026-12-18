'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import {
  Checkbox,
  DatePicker,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
} from '@/components/ui';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { electronicContractService } from '@/lib/api';
import { useContractSigningSync } from '@/lib/hooks';
import { showFlashToast } from '@/lib/payments';
import { usePosVatState } from '@/lib/store/settingsStore';
import { formatDate, formatSalaryNumber, formatVND } from '@/lib/utils/formatters';
import { getErrorMessage } from '@/lib/utils/error-helper';
import { MEMBER_PACKAGE_STATUS_LABELS, type RenewPackageRequest } from '@/types/member';
import type { AdminMemberPackageSummaryDto } from '@/types/memberPackage';
import type { ElectronicContractSummary } from '@/types/electronicContract';
import { calculatePromotionDiscount, type PromotionDto } from '@/types/promotion';
import { ContractOperationShell } from './shared/ContractOperationShell';
import { ContractSearchCombobox } from './shared/ContractSearchCombobox';
import { FormReadOnlyField } from './shared/FormReadOnlyField';
import { OperationPaymentDialog, type OperationSummaryItem } from './shared/OperationPaymentDialog';
import { PromotionPickerField } from './shared/PromotionPickerField';
import { StaffPerformerSelect, useIsDeskReceptionistAccount } from '@/components/shared';

interface PackageRenewFormProps {
  onSuccess?: () => void;
  onPendingPaymentClose?: () => void;
  preselectedMemberId?: string;
  preselectedPackageId?: string;
}

function addCalendarMonthsAndDays(baseDateStr: string, months: number, days: number): string {
  const parts = baseDateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return baseDateStr;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  if (months > 0) {
    const targetMonth = date.getMonth() + months;
    const day = date.getDate();
    date.setMonth(targetMonth);
    if (date.getDate() < day) {
      date.setDate(0);
    }
  }
  if (days > 0) {
    date.setDate(date.getDate() + days);
  }
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function checkIsSessionPackage(pkg: AdminMemberPackageSummaryDto | null): boolean {
  if (!pkg) return false;
  if ((pkg.packageTotalSessions ?? 0) > 0 || (pkg.totalSessions ?? 0) > 0) return true;
  const cat = (pkg.categoryName || '').toLowerCase();
  const name = (pkg.packageName || '').toLowerCase();
  const code = (pkg.packageCode || '').toLowerCase();
  return (
    cat.includes('pt') ||
    cat.includes('huấn luyện') ||
    name.includes('pt ') ||
    name.startsWith('pt') ||
    name.includes('1-1') ||
    name.includes('1 kèm 1') ||
    code.includes('pt')
  );
}

function resolvePtExtensionDuration(
  pkg: AdminMemberPackageSummaryDto | null,
  sessions: number
): { months: number; days: number } {
  if (!pkg || sessions <= 0) return { months: 0, days: 0 };
  const baseSessions = Math.max(1, pkg.packageTotalSessions ?? pkg.totalSessions ?? 1);
  const pkgMonths = pkg.packageDurationMonths ?? 0;
  if (pkgMonths > 0 && (sessions * pkgMonths) % baseSessions === 0) {
    return { months: (sessions * pkgMonths) / baseSessions, days: 0 };
  }
  const baseDays =
    (pkg.packageDurationDays ?? 0) > 0
      ? pkg.packageDurationDays!
      : pkgMonths > 0
        ? pkgMonths * 30
        : 30;
  return { months: 0, days: Math.max(1, Math.ceil((sessions * baseDays) / baseSessions)) };
}

function resolvePtUnitPrice(pkg: AdminMemberPackageSummaryDto | null): number {
  if (!pkg) return 0;
  if ((pkg.trainerPricePerSession ?? 0) > 0) return pkg.trainerPricePerSession!;
  const baseSessions = pkg.packageTotalSessions ?? pkg.totalSessions ?? 0;
  if (baseSessions > 0 && (pkg.packageBasePrice ?? 0) > 0) {
    return Math.round(pkg.packageBasePrice! / baseSessions);
  }
  if ((pkg.totalSessions ?? 0) > 0 && pkg.price > 0) {
    return Math.round(pkg.price / pkg.totalSessions!);
  }
  return 0;
}

export function PackageRenewForm({
  onSuccess,
  onPendingPaymentClose,
  preselectedPackageId,
}: PackageRenewFormProps) {
  const queryClient = useQueryClient();
  const isDeskAccount = useIsDeskReceptionistAccount();
  const todayStr = useMemo(() => format(new Date(), 'yyyy-MM-dd'), []);

  const [selectedContract, setSelectedContract] = useState<AdminMemberPackageSummaryDto | null>(null);
  const [activateImmediately, setActivateImmediately] = useState<boolean>(true);
  const [renewalType, setRenewalType] = useState<'FROM_OLD_EXPIRY' | 'FROM_TODAY'>('FROM_OLD_EXPIRY');
  const [extensionDate, setExtensionDate] = useState<string>(todayStr);
  const [extensionMonths, setExtensionMonths] = useState<number>(1);
  const [extensionDays, setExtensionDays] = useState<number>(0);
  const [additionalSessions, setAdditionalSessions] = useState<number>(0);
  const [newStartDate, setNewStartDate] = useState<string>(todayStr);
  const [newEndDate, setNewEndDate] = useState<string>(todayStr);
  const [ticketCode, setTicketCode] = useState<string>('');

  const { applyVat, vatPercent, setApplyVat, setVatPercent, resetVat } = usePosVatState();
  const [priceIncludesVat, setPriceIncludesVat] = useState<boolean>(false);
  const [renewPrice, setRenewPrice] = useState<number>(0);
  const [selectedPromotion, setSelectedPromotion] = useState<PromotionDto | null>(null);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [salesEmployeeId, setSalesEmployeeId] = useState<string>('');
  const [note, setNote] = useState<string>('');

  const [paymentDialogOpen, setPaymentDialogOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isInitiatingSigning, setIsInitiatingSigning] = useState<boolean>(false);
  const [isResendingSigningLink, setIsResendingSigningLink] = useState<boolean>(false);
  const [createdTicketId, setCreatedTicketId] = useState<string | null>(null);
  const [electronicContract, setElectronicContract] = useState<ElectronicContractSummary | null>(null);
  const [paymentData, setPaymentData] = useState<{
    qrCodeUrl?: string;
    paymentId?: string;
    invoiceId?: string;
    amount?: number;
    expiresAt?: string;
  } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    contract?: string;
    extensionDate?: string;
    newStartDate?: string;
    duration?: string;
    salesEmployeeId?: string;
  }>({});

  const { data: preselectedDetail } = useQuery({
    queryKey: ['member-package-detail-preselect', preselectedPackageId],
    queryFn: async () => {
      if (!preselectedPackageId) return null;
      const res = await adminMemberPackageService.getMemberPackageDetail(preselectedPackageId);
      return res.data;
    },
    enabled: Boolean(preselectedPackageId),
  });

  const applySelectedContract = (pkg: AdminMemberPackageSummaryDto | null) => {
    setSelectedContract(pkg);
    if (!pkg) {
      setAdditionalSessions(0);
      setExtensionMonths(1);
      setExtensionDays(0);
      setRenewPrice(0);
      return;
    }

    if (checkIsSessionPackage(pkg)) {
      const defaultSessions = pkg.packageTotalSessions ?? pkg.totalSessions ?? 10;
      const { months, days } = resolvePtExtensionDuration(pkg, defaultSessions);
      const unitPrice = resolvePtUnitPrice(pkg);
      setAdditionalSessions(defaultSessions);
      setExtensionMonths(months);
      setExtensionDays(days);
      setRenewPrice(unitPrice > 0 ? defaultSessions * unitPrice : (pkg.price || 0));
    } else {
      const defaultMonths = (pkg.packageDurationMonths ?? 0) > 0 ? pkg.packageDurationMonths! : 1;
      const basePrice = (pkg.packageBasePrice ?? 0) > 0 ? pkg.packageBasePrice! : (pkg.price || 0);
      setAdditionalSessions(0);
      setExtensionMonths(defaultMonths);
      setExtensionDays(0);
      setRenewPrice(basePrice);
    }
  };

  useEffect(() => {
    if (preselectedDetail?.package && (!selectedContract || selectedContract.id !== preselectedDetail.package.id)) {
      applySelectedContract(preselectedDetail.package);
    }
  }, [preselectedDetail]);

  useEffect(() => {
    if (selectedContract?.endDate) {
      const end = selectedContract.endDate.slice(0, 10);
      setNewStartDate(end >= todayStr ? end : todayStr);
    } else {
      setNewStartDate(extensionDate || todayStr);
    }
  }, [selectedContract?.id, selectedContract?.endDate, todayStr]);

  const effectiveDiscountAmount = useMemo(() => {
    const safePrice = renewPrice || 0;
    if (selectedPromotion) {
      return calculatePromotionDiscount(selectedPromotion, safePrice);
    }
    return Math.min(safePrice, Math.max(0, discountAmount || 0));
  }, [renewPrice, selectedPromotion, discountAmount]);

  const { preVatAmount, vatAmount, totalAmount } = useMemo(() => {
    const baseAfterDiscount = Math.max(0, (renewPrice || 0) - effectiveDiscountAmount);
    if (!applyVat || vatPercent <= 0) {
      return {
        preVatAmount: baseAfterDiscount,
        vatAmount: 0,
        totalAmount: baseAfterDiscount,
      };
    }
    if (priceIncludesVat) {
      const preVat = Math.round(baseAfterDiscount / (1 + vatPercent / 100));
      return {
        preVatAmount: preVat,
        vatAmount: baseAfterDiscount - preVat,
        totalAmount: baseAfterDiscount,
      };
    }
    const vat = Math.round((baseAfterDiscount * vatPercent) / 100);
    return {
      preVatAmount: baseAfterDiscount,
      vatAmount: vat,
      totalAmount: baseAfterDiscount + vat,
    };
  }, [renewPrice, effectiveDiscountAmount, applyVat, vatPercent, priceIncludesVat]);

  const isSessionPackage = useMemo(() => checkIsSessionPackage(selectedContract), [selectedContract]);
  const ptUnitPrice = useMemo(
    () => (isSessionPackage ? resolvePtUnitPrice(selectedContract) : 0),
    [isSessionPackage, selectedContract]
  );
  const ptDurationLabel = useMemo(() => {
    if (!isSessionPackage || additionalSessions <= 0) return '';
    if (extensionMonths > 0) return `+${extensionMonths} tháng`;
    if (extensionDays > 0) return `+${extensionDays} ngày`;
    return '';
  }, [isSessionPackage, additionalSessions, extensionMonths, extensionDays]);

  useEffect(() => {
    setNewEndDate(addCalendarMonthsAndDays(newStartDate, extensionMonths, extensionDays));
  }, [newStartDate, extensionMonths, extensionDays]);

  const handleReset = () => {
    setSelectedContract(null);
    setActivateImmediately(true);
    setRenewalType('FROM_OLD_EXPIRY');
    setExtensionDate(todayStr);
    setExtensionMonths(1);
    setExtensionDays(0);
    setAdditionalSessions(0);
    setTicketCode('');
    resetVat();
    setPriceIncludesVat(false);
    setRenewPrice(0);
    setSelectedPromotion(null);
    setDiscountAmount(0);
    setSalesEmployeeId('');
    setNote('');
    setPaymentData(null);
    setCreatedTicketId(null);
    setElectronicContract(null);
    setFieldErrors({});
  };

  useContractSigningSync({
    memberPackageId: createdTicketId,
    enabled: Boolean(createdTicketId && paymentDialogOpen),
    onSigned: (payload) => {
      setElectronicContract((previous) =>
        previous
          ? {
              ...previous,
              status: 'SIGNED',
              signedAtUtc: payload.signedAtUtc,
              documentHashSha256: payload.documentHashSha256,
              hasSignedPdf: true,
            }
          : previous
      );
      queryClient.invalidateQueries({ queryKey: ['admin-renewal-tickets'] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
    },
  });

  const handleOpenSubmit = () => {
    const errors: { contract?: string; extensionDate?: string; newStartDate?: string; duration?: string; salesEmployeeId?: string } = {};
    if (!selectedContract) {
      errors.contract = 'Vui lòng chọn hợp đồng cần gia hạn.';
    }
    if (!extensionDate) {
      errors.extensionDate = 'Vui lòng chọn ngày gia hạn.';
    } else if (extensionDate < todayStr) {
      errors.extensionDate = 'Ngày gia hạn không được nhỏ hơn ngày hiện tại.';
    }
    if (!newStartDate) {
      errors.newStartDate = 'Vui lòng chọn ngày bắt đầu mới.';
    } else if (newStartDate < todayStr) {
      errors.newStartDate = 'Ngày bắt đầu mới không được nhỏ hơn ngày hiện tại.';
    }
    if (isSessionPackage && additionalSessions <= 0) {
      errors.duration = 'Vui lòng nhập số buổi gia hạn lớn hơn 0.';
    } else if (extensionMonths <= 0 && extensionDays <= 0) {
      errors.duration = 'Vui lòng nhập thời hạn gia hạn (tháng) lớn hơn 0.';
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
    setElectronicContract(null);
    setPaymentDialogOpen(true);
  };

  const handleStartSigning = async () => {
    if (!selectedContract) return;
    setIsInitiatingSigning(true);
    try {
      const payload: RenewPackageRequest = {
        packageId: selectedContract.id,
        renewalType,
        extensionMonths: extensionMonths > 0 ? extensionMonths : undefined,
        extensionDays: extensionDays > 0 ? extensionDays : undefined,
        additionalSessions: isSessionPackage ? (additionalSessions > 0 ? additionalSessions : undefined) : undefined,
        extensionDate,
        newEndDate,
        ticketCode: ticketCode.trim() || undefined,
        price: renewPrice,
        discountAmount: effectiveDiscountAmount,
        applyVat,
        vatPercent: applyVat ? vatPercent : 0,
        priceIncludesVat: applyVat ? priceIncludesVat : false,
        activateImmediately,
        paymentMethod: 'CASH',
        paidAmount: 0,
        salesEmployeeId: salesEmployeeId || undefined,
        note: note.trim() || undefined,
      };

      const res = await adminMemberPackageService.renewPackage(selectedContract.memberId, payload);
      const data = ((res as unknown as Record<string, unknown>)?.data ?? res) as Record<string, unknown> | undefined;
      const ticketId = typeof data?.ticketId === 'string' ? data.ticketId : null;
      const eContract = (data?.electronicContract as ElectronicContractSummary | undefined) ?? null;

      if (ticketId) {
        setCreatedTicketId(ticketId);
      }
      if (eContract) {
        setElectronicContract(eContract);
      }

      queryClient.invalidateQueries({ queryKey: ['admin-renewal-tickets'] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
    } catch (err) {
      const errMsg = getErrorMessage(err) || 'Không thể khởi tạo phiếu gia hạn và gửi liên kết ký.';
      setPaymentDialogOpen(false);
      showFlashToast('error', errMsg);
    } finally {
      setIsInitiatingSigning(false);
    }
  };

  const handleResendSigningLink = async () => {
    if (!createdTicketId) return;
    setIsResendingSigningLink(true);
    try {
      const res = await electronicContractService.resendSigningLinkByReference('RENEWAL', createdTicketId);
      if (res.data) {
        setElectronicContract(res.data);
      }
      showFlashToast('success', 'Đã gửi lại Email mời ký phụ lục gia hạn.');
    } catch (err) {
      showFlashToast('error', getErrorMessage(err) || 'Không thể gửi lại liên kết ký lúc này.');
    } finally {
      setIsResendingSigningLink(false);
    }
  };

  const handleConfirmPayment = async (paymentMethod: 'CASH' | 'VIETQR', paidAmount?: number) => {
    if (!selectedContract || !createdTicketId) return;
    setIsSubmitting(true);
    try {
      const payRes = await adminMemberPackageService.payRenewalTicket(createdTicketId, {
        paymentMethod,
        paidAmount: paidAmount ?? totalAmount,
      });
      const data = ((payRes as unknown as Record<string, unknown>)?.data ?? payRes) as Record<string, unknown> | undefined;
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
        setPaymentData(gatewayInfo as typeof paymentData);
        queryClient.invalidateQueries({ queryKey: ['admin-renewal-tickets'] });
        queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
        return;
      }

      setPaymentDialogOpen(false);
      setCreatedTicketId(null);
      setElectronicContract(null);
      const successMsg = `Đã thanh toán và kích hoạt phiếu gia hạn cho hội viên ${selectedContract.memberName} thành công!`;
      if (!onSuccess) showFlashToast('success', successMsg);
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      queryClient.invalidateQueries({ queryKey: ['contract-slide-panel-search'] });
      queryClient.invalidateQueries({ queryKey: ['admin-renewal-tickets'] });
      queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
      queryClient.invalidateQueries({ queryKey: ['admin-finance-revenue-analytics'] });
      handleReset();
      onSuccess?.();
    } catch (err) {
      const errMsg = getErrorMessage(err) || 'Không thể thanh toán phiếu gia hạn. Vui lòng thử lại.';
      showFlashToast('error', errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const summaryItems: OperationSummaryItem[] = [
    { label: 'Hội viên', value: selectedContract ? `${selectedContract.memberName} (${selectedContract.memberCode})` : '—' },
    { label: 'Hợp đồng', value: selectedContract?.contractNumber || selectedContract?.packageName || '—' },
    {
      label: 'Thời gian gia hạn',
      value: isSessionPackage
        ? `${additionalSessions} buổi${ptDurationLabel ? ` (${ptDurationLabel})` : ''}`
        : `${extensionMonths} tháng${extensionDays > 0 ? ` ${extensionDays} ngày` : ''}`,
    },
    { label: 'Hạn kết thúc mới', value: formatDate(newEndDate) },
    ...(selectedPromotion
      ? [{ label: 'Chương trình khuyến mãi', value: selectedPromotion.name }]
      : []),
    ...(effectiveDiscountAmount > 0
      ? [{ label: 'Tiền được giảm', value: `-${formatVND(effectiveDiscountAmount)}` }]
      : []),
    { label: 'Tổng thanh toán', value: formatVND(totalAmount), highlight: true },
  ];

  return (
    <div className="space-y-4">
      <ContractOperationShell
        title="Tạo phiếu gia hạn"
        submitLabel="Gia hạn"
        onSubmit={handleOpenSubmit}
        onReset={handleReset}
        isSubmitting={isSubmitting}
      >
        <div className="space-y-5 min-[1680px]:space-y-8">
          <section>
            <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
              <div className="sm:col-span-2 lg:col-span-1 space-y-1">
                <ContractSearchCombobox
                  value={selectedContract}
                  prioritizeExpiring
                  allowedStatuses={['ACTIVE', 'EXPIRED', 'SUSPENDED']}
                  onChange={(pkg) => {
                    applySelectedContract(pkg);
                    if (fieldErrors.contract) {
                      setFieldErrors((prev) => ({ ...prev, contract: undefined }));
                    }
                  }}
                  disabledReason={(pkg) => {
                    if (pkg.status === 'PENDING_SIGNATURE' || pkg.status === 'PENDING_PAYMENT') {
                      return 'Hợp đồng chưa ký hoặc chưa thanh toán';
                    }
                    if (pkg.status === 'CANCELLED' || pkg.status === 'TRANSFERRED_OUT' || pkg.status === 'LOCKED') {
                      return 'Hợp đồng đã hủy, đã sang nhượng hoặc bị khóa';
                    }
                    return null;
                  }}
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
                label="Ngày bắt đầu cũ"
                value={selectedContract?.startDate ? formatDate(selectedContract.startDate) : undefined}
              />
              <FormReadOnlyField
                label="Ngày kết thúc cũ"
                value={selectedContract?.endDate ? formatDate(selectedContract.endDate) : undefined}
              />
              <FormReadOnlyField
                label="Trạng thái hiện tại"
                value={
                  selectedContract?.status
                    ? MEMBER_PACKAGE_STATUS_LABELS[selectedContract.status] || selectedContract.status
                    : undefined
                }
              />
            </div>
          </section>

          <section className="space-y-3.5 min-[1680px]:space-y-4">
            <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 flex items-center justify-between gap-2 mr-2 sm:mr-5">
              <h3 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                THÔNG TIN GIA HẠN &amp; VÒNG ĐỜI
              </h3>
              <label className="flex items-center gap-2 min-[1680px]:gap-2.5 text-[12px] min-[1680px]:text-[12.5px] font-medium text-[#202939] cursor-pointer select-none">
                <span>Kích hoạt ngay</span>
                <Switch
                  checked={activateImmediately}
                  onCheckedChange={(checked) => {
                    setActivateImmediately(checked);
                    if (checked) {
                      setExtensionDate(todayStr);
                    }
                  }}
                />
              </label>
            </div>

            <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
              <div className="space-y-1 min-[1680px]:space-y-1.5">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                  Ngày gia hạn <span className="text-red-500">*</span>
                </label>
                <DatePicker
                  value={extensionDate}
                  onChange={(val) => {
                    const nextDate = val && val >= todayStr ? val : todayStr;
                    setExtensionDate(nextDate);
                    setActivateImmediately(nextDate === todayStr);
                    setFieldErrors((prev) => ({ ...prev, extensionDate: undefined }));
                  }}
                  disabledDays={(date) => format(date, 'yyyy-MM-dd') < todayStr}
                  className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[13.5px]"
                />
                {fieldErrors.extensionDate && (
                  <p className="text-xs text-[#E53E3E]">{fieldErrors.extensionDate}</p>
                )}
              </div>

              {isSessionPackage ? (
                <div className="space-y-1 min-[1680px]:space-y-1.5">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                    Số buổi gia hạn thêm <span className="text-red-500">*</span>
                  </label>
                  <div className={`flex items-center h-[38px] min-[1680px]:h-[42px] bg-slate-50 border rounded-[8px] focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] overflow-hidden ${fieldErrors.duration && additionalSessions <= 0 ? 'border-[#E53E3E]' : 'border-slate-200'}`}>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={additionalSessions === 0 ? '' : additionalSessions}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/\D/g, '');
                        const nextSessions = raw ? Number(raw) : 0;
                        setAdditionalSessions(nextSessions);
                        const { months, days } = resolvePtExtensionDuration(selectedContract, nextSessions);
                        setExtensionMonths(months);
                        setExtensionDays(days);
                        if (ptUnitPrice > 0) {
                          setRenewPrice(nextSessions * ptUnitPrice);
                        }
                        setFieldErrors((prev) => ({ ...prev, duration: undefined }));
                      }}
                      placeholder="0"
                      className="w-full h-full px-3 min-[1680px]:px-3.5 bg-transparent text-[13px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#94A3B8] focus:outline-none"
                    />
                    <div className="flex items-center gap-2 min-[1680px]:gap-2.5 pr-3 min-[1680px]:pr-3.5 shrink-0">
                      <span className="w-[1px] h-4 bg-[#CDD5DF]" />
                      <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">Buổi</span>
                    </div>
                  </div>
                  {fieldErrors.duration && additionalSessions <= 0 ? (
                    <p className="text-xs text-[#E53E3E]">{fieldErrors.duration}</p>
                  ) : ptDurationLabel ? (
                    <p className="text-[11.5px] text-[#64748B] leading-none">
                      Thời hạn theo gói: {ptDurationLabel}
                    </p>
                  ) : null}
                </div>
              ) : (
                <div className="space-y-1 min-[1680px]:space-y-1.5">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                    Số tháng gia hạn <span className="text-red-500">*</span>
                  </label>
                  <div className={`flex items-center h-[38px] min-[1680px]:h-[42px] bg-slate-50 border rounded-[8px] focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] overflow-hidden ${fieldErrors.duration && extensionMonths <= 0 && extensionDays <= 0 ? 'border-[#E53E3E]' : 'border-slate-200'}`}>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={extensionMonths === 0 ? '' : extensionMonths}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/\D/g, '');
                        const nextMonths = raw ? Number(raw) : 0;
                        setExtensionMonths(nextMonths);
                        if (selectedContract) {
                          const pkgMonths = selectedContract.packageDurationMonths ?? 0;
                          const basePrice = (selectedContract.packageBasePrice ?? 0) > 0
                            ? selectedContract.packageBasePrice!
                            : (selectedContract.price || 0);
                          if (pkgMonths > 0 && basePrice > 0) {
                            setRenewPrice(Math.round((basePrice / pkgMonths) * nextMonths));
                          }
                        }
                        setFieldErrors((prev) => ({ ...prev, duration: undefined }));
                      }}
                      placeholder="0"
                      className="w-full h-full px-3 min-[1680px]:px-3.5 bg-transparent text-[13px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#94A3B8] focus:outline-none"
                    />
                    <div className="flex items-center gap-2 min-[1680px]:gap-2.5 pr-3 min-[1680px]:pr-3.5 shrink-0">
                      <span className="w-[1px] h-4 bg-[#CDD5DF]" />
                      <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">Tháng</span>
                    </div>
                  </div>
                  {fieldErrors.duration && extensionMonths <= 0 && extensionDays <= 0 && (
                    <p className="text-xs text-[#E53E3E]">{fieldErrors.duration}</p>
                  )}
                </div>
              )}

              <div className="space-y-1 min-[1680px]:space-y-1.5">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                  Ngày bắt đầu mới <span className="text-red-500">*</span>
                </label>
                <DatePicker
                  value={newStartDate}
                  onChange={(val) => {
                    const nextDate = val && val >= todayStr ? val : todayStr;
                    setNewStartDate(nextDate);
                    setFieldErrors((prev) => ({ ...prev, newStartDate: undefined }));
                  }}
                  disabledDays={(date) => format(date, 'yyyy-MM-dd') < todayStr}
                  className={`h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[13.5px] ${fieldErrors.newStartDate ? 'border-[#E53E3E]' : ''}`}
                />
                {fieldErrors.newStartDate && (
                  <p className="text-xs text-[#E53E3E]">{fieldErrors.newStartDate}</p>
                )}
              </div>

              <FormReadOnlyField
                label="Ngày kết thúc mới"
                value={newEndDate ? formatDate(newEndDate) : undefined}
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
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] block">Ghi chú</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ghi chú thêm cho phiếu gia hạn..."
                  className="w-full h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#064343] focus:ring-1 focus:ring-[#064343]"
                />
              </div>
            </div>
          </section>

          <section className="space-y-3.5 min-[1680px]:space-y-4">
            <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 flex items-center justify-between gap-2 mr-2 sm:mr-5">
              <h3 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                GIÁ &amp; THANH TOÁN
              </h3>
              <label className="flex items-center gap-2 min-[1680px]:gap-2.5 text-[12px] min-[1680px]:text-[12.5px] font-medium text-[#202939] cursor-pointer select-none">
                <span>Xuất hóa đơn VAT</span>
                <Switch checked={applyVat} onCheckedChange={setApplyVat} />
              </label>
            </div>

            <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">

              <div className="space-y-1 min-[1680px]:space-y-1.5">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                  Giá gia hạn <span className="text-red-500">*</span>
                </label>
                <div
                  className={`flex items-center h-[38px] min-[1680px]:h-[42px] border border-slate-200 rounded-[8px] overflow-hidden ${
                    isSessionPackage && ptUnitPrice > 0
                      ? 'bg-slate-100'
                      : 'bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                  }`}
                >
                  <input
                    type="text"
                    inputMode="numeric"
                    readOnly={isSessionPackage && ptUnitPrice > 0}
                    value={renewPrice === 0 ? '' : formatSalaryNumber(renewPrice)}
                    onChange={(e) => {
                      if (isSessionPackage && ptUnitPrice > 0) return;
                      const raw = e.target.value.replace(/\D/g, '');
                      setRenewPrice(raw ? Number(raw) : 0);
                    }}
                    placeholder="0"
                    className={`w-full h-full px-3 min-[1680px]:px-3.5 bg-transparent text-[13px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#94A3B8] focus:outline-none ${
                      isSessionPackage && ptUnitPrice > 0 ? 'cursor-default' : ''
                    }`}
                  />
                  <div className="flex items-center gap-2 min-[1680px]:gap-2.5 pr-3 min-[1680px]:pr-3.5 shrink-0">
                    <span className="w-[1px] h-4 bg-[#CDD5DF]" />
                    <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">VND</span>
                  </div>
                </div>
                {isSessionPackage && ptUnitPrice > 0 && (
                  <p className="text-[11.5px] text-[#64748B] leading-none">
                    {formatVND(ptUnitPrice)}/buổi × {additionalSessions} buổi
                  </p>
                )}
              </div>

              <PromotionPickerField
                selectedPromotion={selectedPromotion}
                onSelect={(promo) => {
                  setSelectedPromotion(promo);
                  if (!promo) {
                    setDiscountAmount(0);
                  }
                }}
              />

              {selectedPromotion ? (
                <FormReadOnlyField
                  label="Tiền được giảm"
                  labelRight={
                    <span className="text-[11px] min-[1680px]:text-[11.5px] text-[#064343] font-medium shrink-0">
                      {selectedPromotion.discountType === 'PERCENT'
                        ? `${selectedPromotion.discountValue}%`
                        : 'Theo CTKM'}
                    </span>
                  }
                  value={formatSalaryNumber(effectiveDiscountAmount)}
                  suffix="VND"
                  highlight={effectiveDiscountAmount > 0}
                />
              ) : (
                <div className="space-y-1 min-[1680px]:space-y-1.5">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">Tiền được giảm</label>
                  <div className="flex items-center h-[38px] min-[1680px]:h-[42px] bg-slate-50 border border-slate-200 rounded-[8px] focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] overflow-hidden">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={discountAmount === 0 ? '' : formatSalaryNumber(discountAmount)}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/\D/g, '');
                        setDiscountAmount(raw ? Number(raw) : 0);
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
              )}

              {applyVat && (
                <>
                  <div className="space-y-1 min-[1680px]:space-y-1.5 lg:col-start-1">
                    <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] block">Mức thuế VAT</label>
                    <Select
                      clearValue="0"
                      value={String(vatPercent)}
                      onValueChange={(val) => setVatPercent(Number(val))}
                    >
                      <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px] bg-slate-50 border-slate-200 rounded-[8px]">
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

              <FormReadOnlyField
                label="Tổng thanh toán"
                value={totalAmount.toLocaleString('vi-VN')}
                suffix="VND"
                highlight
              />
            </div>
          </section>
        </div>
      </ContractOperationShell>

      <OperationPaymentDialog
        open={paymentDialogOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setPaymentData(null);
            setCreatedTicketId(null);
            setElectronicContract(null);
          }
          setPaymentDialogOpen(nextOpen);
        }}
        title="Xác nhận & Ký phụ lục gia hạn"
        subtitle="Kiểm tra thông tin phiếu gia hạn trước khi gửi ký điện tử"
        summaryItems={summaryItems}
        totalAmount={totalAmount}
        isSubmitting={isSubmitting}
        paymentData={paymentData}
        onConfirm={handleConfirmPayment}
        onResetPaymentData={() => setPaymentData(null)}
        signingConfig={{
          enabled: true,
          contract: electronicContract,
          memberFullName: selectedContract?.memberName || 'Hội viên',
          packageName: selectedContract?.packageName || 'Gói tập GymX',
          isInitiatingSigning,
          isResendingSigningLink,
          onStartSigning: handleStartSigning,
          onResendLink: handleResendSigningLink,
          onDeferSigning: () => {
            setPaymentDialogOpen(false);
            setPaymentData(null);
            setCreatedTicketId(null);
            setElectronicContract(null);
            queryClient.invalidateQueries({ queryKey: ['admin-renewal-tickets'] });
            queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
            handleReset();
            onPendingPaymentClose?.();
          },
          onSignedZeroFeeComplete: () => {
            setPaymentDialogOpen(false);
            setPaymentData(null);
            setCreatedTicketId(null);
            setElectronicContract(null);
            queryClient.invalidateQueries({ queryKey: ['admin-renewal-tickets'] });
            queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
            queryClient.invalidateQueries({ queryKey: ['contract-slide-panel-search'] });
            handleReset();
            onSuccess?.();
          },
        }}
        onPaymentSuccess={() => {
          setPaymentDialogOpen(false);
          setPaymentData(null);
          setCreatedTicketId(null);
          setElectronicContract(null);
          if (!onSuccess) {
            showFlashToast('success', `Đã thanh toán và kích hoạt phiếu gia hạn cho ${selectedContract?.memberName}!`);
          }
          queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
          queryClient.invalidateQueries({ queryKey: ['contract-slide-panel-search'] });
          queryClient.invalidateQueries({ queryKey: ['admin-renewal-tickets'] });
          queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
          queryClient.invalidateQueries({ queryKey: ['admin-finance-revenue-analytics'] });
          handleReset();
          onSuccess?.();
        }}
        onDeferClose={() => {
          setPaymentDialogOpen(false);
          setPaymentData(null);
          setCreatedTicketId(null);
          setElectronicContract(null);
          queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
          queryClient.invalidateQueries({ queryKey: ['contract-slide-panel-search'] });
          queryClient.invalidateQueries({ queryKey: ['admin-renewal-tickets'] });
          queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
          queryClient.invalidateQueries({ queryKey: ['admin-finance-revenue-analytics'] });
          handleReset();
          onPendingPaymentClose?.();
        }}
      />
    </div>
  );
}

export default PackageRenewForm;
