'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns';
import { Search, Check, ChevronDown, Loader2, X } from 'lucide-react';
import {
  Alert,
  Checkbox,
  DatePicker,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
} from '@/components/ui';
import { adminMemberService, electronicContractService, trainerService } from '@/lib/api';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { useContractSigningSync } from '@/lib/hooks';
import { showFlashToast } from '@/lib/payments';
import { usePosVatState } from '@/lib/store/settingsStore';
import { formatDate, formatVND } from '@/lib/utils/formatters';
import { formatSalaryNumber } from '@/lib/utils';
import { getErrorMessage } from '@/lib/utils/error-helper';
import { cn } from '@/lib/utils';
import type { AdminMemberPackageSummaryDto, TransferPreviewDto } from '@/types/memberPackage';
import type { MemberSummary, TransferPackageRequest } from '@/types/member';
import type { TrainerProfile } from '@/types/trainer';
import type { ElectronicContractSummary } from '@/types/electronicContract';
import { ContractOperationShell } from './shared/ContractOperationShell';
import { ContractSearchCombobox } from './shared/ContractSearchCombobox';
import { FormReadOnlyField } from './shared/FormReadOnlyField';
import { OperationPaymentDialog, type OperationSummaryItem } from './shared/OperationPaymentDialog';
import { StaffPerformerSelect, useIsDeskReceptionistAccount } from '@/components/shared';

interface PackageTransferFormProps {
  onSuccess?: () => void;
  onPendingPaymentClose?: () => void;
  preselectedMemberId?: string;
  preselectedPackageId?: string;
}

const VAT_RATES = [0, 5, 8, 10];

export function PackageTransferForm({
  onSuccess,
  onPendingPaymentClose,
  preselectedPackageId,
}: PackageTransferFormProps) {
  const queryClient = useQueryClient();
  const isDeskAccount = useIsDeskReceptionistAccount();

  const [selectedContract, setSelectedContract] = useState<AdminMemberPackageSummaryDto | null>(null);
  const [targetMember, setTargetMember] = useState<MemberSummary | null>(null);
  const [targetOpen, setTargetOpen] = useState(false);
  const [targetSearch, setTargetSearch] = useState('');
  const [debouncedTargetSearch, setDebouncedTargetSearch] = useState('');

  const [sequentialPackageId, setSequentialPackageId] = useState<string>('NONE');
  const [selectedTrainerId, setSelectedTrainerId] = useState<string>('');
  const [trainerTouched, setTrainerTouched] = useState<boolean>(false);
  const [activateImmediately, setActivateImmediately] = useState(true);
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const [transferDate, setTransferDate] = useState<string>(todayStr);
  const [customStartDate, setCustomStartDate] = useState<string>(todayStr);
  const [ticketCode, setTicketCode] = useState('');
  const [newContractNumber, setNewContractNumber] = useState('');

  const [transferFeeText, setTransferFeeText] = useState('0');
  const [feePayer, setFeePayer] = useState<'RECIPIENT' | 'SENDER'>('RECIPIENT');
  const [salesEmployeeId, setSalesEmployeeId] = useState<string>('');
  const { applyVat, vatPercent, setApplyVat, setVatPercent, resetVat } = usePosVatState();
  const [priceIncludesVat, setPriceIncludesVat] = useState(false);

  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isInitiatingSigning, setIsInitiatingSigning] = useState(false);
  const [isResendingSigningLink, setIsResendingSigningLink] = useState(false);
  const [createdTicketId, setCreatedTicketId] = useState<string | null>(null);
  const [electronicContract, setElectronicContract] = useState<ElectronicContractSummary | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [paymentData, setPaymentData] = useState<Record<string, unknown> | null>(null);

  useContractSigningSync({
    memberPackageId: createdTicketId,
    enabled: Boolean(createdTicketId && paymentDialogOpen),
    onPartiallySigned: (payload) => {
      setElectronicContract((previous) =>
        previous
          ? {
              ...previous,
              status: payload.status || 'PARTIALLY_SIGNED',
              primarySignedAtUtc: payload.primarySignedAtUtc ?? previous.primarySignedAtUtc,
              secondarySignedAtUtc: payload.secondarySignedAtUtc ?? previous.secondarySignedAtUtc,
            }
          : previous
      );
      queryClient.invalidateQueries({ queryKey: ['transfer-tickets'] });
    },
    onSigned: (payload) => {
      setElectronicContract((previous) =>
        previous
          ? {
              ...previous,
              status: 'SIGNED',
              primarySignedAtUtc: payload.primarySignedAtUtc ?? previous.primarySignedAtUtc,
              secondarySignedAtUtc: payload.secondarySignedAtUtc ?? previous.secondarySignedAtUtc,
              signedAtUtc: payload.signedAtUtc,
              documentHashSha256: payload.documentHashSha256,
              hasSignedPdf: true,
            }
          : previous
      );
      queryClient.invalidateQueries({ queryKey: ['transfer-tickets'] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
    },
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedTargetSearch(targetSearch.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [targetSearch]);

  useEffect(() => {
    if (!preselectedPackageId) return;
    let active = true;
    adminMemberPackageService
      .getMemberPackageDetail(preselectedPackageId)
      .then((res) => {
        if (!active) return;
        const pkg = res.data?.package;
        if (pkg) {
          setSelectedContract(pkg);
          setSelectedTrainerId(pkg.trainerId || '');
          setTrainerTouched(false);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [preselectedPackageId]);

  const isPtPackage = useMemo(() => {
    if (!selectedContract) return false;
    if ((selectedContract.totalSessions ?? 0) > 0 || Boolean(selectedContract.trainerId)) return true;
    const name = (selectedContract.packageName || '').toLowerCase();
    const code = (selectedContract.packageCode || '').toLowerCase();
    return (
      name.includes('pt ') ||
      name.startsWith('pt') ||
      name.includes('huấn luyện') ||
      name.includes('1-1') ||
      name.includes('1 kèm 1') ||
      code.includes('pt')
    );
  }, [selectedContract]);

  const { data: trainersData, isLoading: isLoadingTrainers } = useQuery({
    queryKey: ['trainers-active-lookup'],
    queryFn: async () => {
      try {
        const res = await trainerService.list({ pageSize: 100 });
        const raw = res?.data;
        if (Array.isArray(raw)) return raw;
        return (raw as { items?: TrainerProfile[] })?.items || [];
      } catch {
        return [];
      }
    },
    enabled: isPtPackage,
  });

  const trainerList = useMemo(() => {
    if (!trainersData) return [];
    return trainersData.map((tr) => ({
      id: tr.id,
      fullName: tr.user?.fullName || 'Huấn luyện viên',
      specialties: tr.specialties || [],
      pricePerSession: tr.pricePerSession || 0,
    }));
  }, [trainersData]);

  const selectedTrainerName = useMemo(() => {
    if (!selectedTrainerId) return null;
    return trainerList.find((t) => t.id === selectedTrainerId)?.fullName || null;
  }, [selectedTrainerId, trainerList]);

  const { data: transferPreview } = useQuery<TransferPreviewDto | null>({
    queryKey: [
      'transfer-preview',
      selectedContract?.memberId,
      selectedContract?.id,
      targetMember?.id,
      isPtPackage ? selectedTrainerId || 'NONE' : 'NON_PT',
    ],
    queryFn: async () => {
      if (!selectedContract) return null;
      const res = await adminMemberPackageService.getTransferPreview(
        selectedContract.memberId,
        selectedContract.id,
        targetMember?.id,
        isPtPackage ? selectedTrainerId || '00000000-0000-0000-0000-000000000000' : undefined
      );
      return ((res as unknown as { data?: TransferPreviewDto })?.data ?? (res as unknown as TransferPreviewDto)) ?? null;
    },
    enabled: Boolean(selectedContract),
  });

  useEffect(() => {
    if (!trainerTouched && transferPreview?.sourceTrainerId && !selectedTrainerId) {
      setSelectedTrainerId(transferPreview.sourceTrainerId);
    }
  }, [trainerTouched, transferPreview?.sourceTrainerId, selectedTrainerId]);

  const effectiveIsPtPackage = Boolean(transferPreview?.isPtPackage ?? isPtPackage);

  const { data: targetMembersData, isLoading: isLoadingMembers } = useQuery({
    queryKey: ['transfer-target-members', debouncedTargetSearch],
    queryFn: async () => {
      const res = await adminMemberService.list({
        search: debouncedTargetSearch || undefined,
        pageIndex: 1,
        pageSize: 20,
      });
      return res.data?.items ?? [];
    },
    enabled: targetOpen,
  });

  const targetMembers = useMemo(() => {
    const list = targetMembersData ?? [];
    if (!selectedContract) return list;
    return list.filter((m: MemberSummary) => m.id !== selectedContract.memberId);
  }, [targetMembersData, selectedContract]);

  const selectedSequential = useMemo(() => {
    if (sequentialPackageId === 'NONE' || !transferPreview?.sequentialPackages) return null;
    return transferPreview.sequentialPackages.find((p) => p.memberPackageId === sequentialPackageId) ?? null;
  }, [sequentialPackageId, transferPreview]);

  const matchingSequentialPackages = useMemo(() => {
    if (!targetMember || !transferPreview?.sequentialPackages?.length) return [];
    return transferPreview.sequentialPackages.filter((seq) => {
      if (!effectiveIsPtPackage) return true;
      if (!selectedTrainerId && !seq.trainerId) return true;
      return Boolean(selectedTrainerId && seq.trainerId && selectedTrainerId === seq.trainerId);
    });
  }, [targetMember, transferPreview?.sequentialPackages, effectiveIsPtPackage, selectedTrainerId]);

  const requireSequential = matchingSequentialPackages.length > 0;
  const hasDifferentTrainerPackage = Boolean(
    targetMember &&
      effectiveIsPtPackage &&
      (transferPreview?.sequentialPackages?.length ?? 0) > matchingSequentialPackages.length
  );

  useEffect(() => {
    if (requireSequential && matchingSequentialPackages[0]) {
      setSequentialPackageId(matchingSequentialPackages[0].memberPackageId);
    } else {
      setSequentialPackageId('NONE');
    }
  }, [selectedContract?.id, targetMember?.id, selectedTrainerId, requireSequential, matchingSequentialPackages]);

  useEffect(() => {
    if (selectedSequential) {
      setActivateImmediately(false);
    }
  }, [selectedSequential]);

  const effectiveRemainingDays = useMemo(() => {
    if (selectedContract?.endDate && transferDate) {
      try {
        return Math.max(0, differenceInCalendarDays(parseISO(selectedContract.endDate), parseISO(transferDate)));
      } catch {
        // fallback below
      }
    }
    return transferPreview?.remainingDays ?? selectedContract?.daysRemaining ?? 0;
  }, [selectedContract?.endDate, selectedContract?.daysRemaining, transferDate, transferPreview?.remainingDays]);

  const computedDates = useMemo(() => {
    let startStr = customStartDate && customStartDate >= transferDate ? customStartDate : transferDate;
    if (selectedSequential?.endDate) {
      try {
        startStr = format(addDays(parseISO(selectedSequential.endDate), 1), 'yyyy-MM-dd');
      } catch {
        startStr = transferDate;
      }
    }
    let endStr = startStr;
    try {
      endStr = format(addDays(parseISO(startStr), Math.max(0, effectiveRemainingDays)), 'yyyy-MM-dd');
    } catch {
      endStr = startStr;
    }
    return { startStr, endStr };
  }, [transferDate, customStartDate, selectedSequential, effectiveRemainingDays]);

  const transferFee = Number(transferFeeText.replace(/[^\d]/g, '')) || 0;
  const trainerUpgradeFee = effectiveIsPtPackage ? (transferPreview?.trainerUpgradeFee ?? 0) : 0;
  const totalFeeBase = transferFee + trainerUpgradeFee;

  const vatCalculation = useMemo(() => {
    if (totalFeeBase <= 0 || !applyVat || vatPercent <= 0) {
      return { preVat: totalFeeBase, vatAmount: 0, totalAmount: totalFeeBase };
    }
    if (priceIncludesVat) {
      const preVat = Math.round(totalFeeBase / (1 + vatPercent / 100));
      return {
        preVat,
        vatAmount: totalFeeBase - preVat,
        totalAmount: totalFeeBase,
      };
    }
    const vatAmount = Math.round((totalFeeBase * vatPercent) / 100);
    return {
      preVat: totalFeeBase,
      vatAmount,
      totalAmount: totalFeeBase + vatAmount,
    };
  }, [totalFeeBase, applyVat, vatPercent, priceIncludesVat]);

  const handleReset = () => {
    setSelectedContract(null);
    setTargetMember(null);
    setSequentialPackageId('NONE');
    setSelectedTrainerId('');
    setTrainerTouched(false);
    setActivateImmediately(true);
    setTransferDate(todayStr);
    setCustomStartDate(todayStr);
    setTicketCode('');
    setNewContractNumber('');
    setTransferFeeText('0');
    setFeePayer('RECIPIENT');
    setSalesEmployeeId('');
    resetVat();
    setPriceIncludesVat(false);
    setPaymentData(null);
  };

  const handleOpenSubmit = () => {
    setErrorMessage(null);
    if (!selectedContract) {
      setErrorMessage('Vui lòng chọn hợp đồng cần sang nhượng');
      return;
    }
    if (!targetMember) {
      setErrorMessage('Vui lòng chọn hội viên nhận sang nhượng');
      return;
    }
    if (selectedContract.endDate && (transferDate >= selectedContract.endDate.slice(0, 10) || effectiveRemainingDays <= 0)) {
      setErrorMessage('Ngày tạo phiếu phải trước hạn kết thúc hợp đồng cũ (còn ít nhất 1 ngày hiệu lực).');
      return;
    }
    if (isDeskAccount && !salesEmployeeId) {
      setErrorMessage('Vui lòng chọn nhân viên thực hiện.');
      return;
    }
    setPaymentData(null);
    setCreatedTicketId(null);
    setElectronicContract(null);
    setPaymentDialogOpen(true);
  };

  const handleStartSigning = async () => {
    if (!selectedContract || !targetMember) return;
    setIsInitiatingSigning(true);
    try {
      const payload: TransferPackageRequest = {
        targetMemberId: targetMember.id,
        sequentialPackageId: sequentialPackageId !== 'NONE' ? sequentialPackageId : undefined,
        transferFee: transferFee > 0 ? transferFee : 0,
        feePayer,
        paymentMethod: 'CASH',
        applyVat: totalFeeBase > 0 ? applyVat : false,
        vatPercent: totalFeeBase > 0 && applyVat ? vatPercent : 0,
        priceIncludesVat: totalFeeBase > 0 && applyVat ? priceIncludesVat : false,
        paidAmount: 0,
        activateImmediately,
        transferDate,
        newStartDate: !selectedSequential && !activateImmediately ? computedDates.startStr : undefined,
        trainerId: effectiveIsPtPackage
          ? (selectedTrainerId || '00000000-0000-0000-0000-000000000000')
          : undefined,
        ticketCode: ticketCode.trim() || undefined,
        newContractNumber: newContractNumber.trim() || undefined,
        salesEmployeeId: salesEmployeeId || undefined,
      };

      const res = await adminMemberPackageService.transferPackage(
        selectedContract.memberId,
        selectedContract.id,
        payload
      );
      const data = ((res as unknown as Record<string, unknown>)?.data ?? res) as Record<string, unknown> | undefined;
      const ticketId = typeof data?.ticketId === 'string' ? data.ticketId : null;
      const eContract = (data?.electronicContract as ElectronicContractSummary | undefined) ?? null;

      if (ticketId) {
        setCreatedTicketId(ticketId);
      }
      if (eContract) {
        setElectronicContract(eContract);
      }

      await queryClient.invalidateQueries({ queryKey: ['transfer-tickets'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
    } catch (error) {
      const errMsg = getErrorMessage(error) || 'Không thể khởi tạo phiếu sang nhượng và gửi liên kết ký.';
      setPaymentDialogOpen(false);
      showFlashToast('error', errMsg);
    } finally {
      setIsInitiatingSigning(false);
    }
  };

  const handleResendSigningLink = async (signerRole?: 'PRIMARY' | 'SECONDARY') => {
    if (!createdTicketId) return;
    setIsResendingSigningLink(true);
    try {
      const res = await electronicContractService.resendSigningLinkByReference('TRANSFER', createdTicketId, signerRole);
      if (res.data) {
        setElectronicContract((previous) =>
          previous
            ? {
                ...res.data,
                signingUrl: res.data.signingUrl ?? previous.signingUrl,
                secondarySigningUrl: res.data.secondarySigningUrl ?? previous.secondarySigningUrl,
              }
            : res.data
        );
      }
      showFlashToast('success', 'Đã gửi lại Email mời ký biên bản sang nhượng.');
    } catch (error) {
      showFlashToast('error', getErrorMessage(error) || 'Không thể gửi lại liên kết ký lúc này.');
    } finally {
      setIsResendingSigningLink(false);
    }
  };

  const handleConfirmTransfer = async (paymentMethod: 'CASH' | 'VIETQR', paidAmount?: number) => {
    if (!selectedContract || !targetMember || !createdTicketId) return;
    setIsSubmitting(true);
    try {
      const payRes = await adminMemberPackageService.payTransferTicket(createdTicketId, {
        paymentMethod,
        paidAmount: paidAmount ?? vatCalculation.totalAmount,
      });
      const data = ((payRes as unknown as Record<string, unknown>)?.data ?? payRes) as
        | Record<string, unknown>
        | undefined;
      const gatewayInfo = (data?.paymentInfo as Record<string, unknown> | undefined) ?? data;

      if (
        paymentMethod === 'VIETQR' &&
        vatCalculation.totalAmount > 0 &&
        gatewayInfo &&
        (gatewayInfo.qrCode ||
          gatewayInfo.qrCodeUrl ||
          gatewayInfo.paymentLinkId ||
          gatewayInfo.paymentId ||
          gatewayInfo.orderCode)
      ) {
        setPaymentData(gatewayInfo);
        queryClient.invalidateQueries({ queryKey: ['transfer-tickets'] });
        queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
        setIsSubmitting(false);
        return;
      }

      setPaymentDialogOpen(false);
      setCreatedTicketId(null);
      setElectronicContract(null);
      if (!onSuccess) showFlashToast('success', 'Thanh toán và hoàn tất sang nhượng thành công!');
      await queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      await queryClient.invalidateQueries({ queryKey: ['contract-slide-panel-search'] });
      await queryClient.invalidateQueries({ queryKey: ['transfer-tickets'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-finance-revenue-analytics'] });
      handleReset();
      onSuccess?.();
    } catch (error) {
      const errMsg = getErrorMessage(error) || 'Không thể thanh toán phiếu sang nhượng. Vui lòng thử lại.';
      showFlashToast('error', errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const summaryItems: OperationSummaryItem[] = [
    {
      label: 'Hợp đồng chuyển',
      value: selectedContract
        ? `${selectedContract.contractNumber || selectedContract.id.slice(0, 8)} — ${selectedContract.packageName}`
        : '—',
    },
    {
      label: 'Bên chuyển',
      value: selectedContract ? `${selectedContract.memberName} (${selectedContract.memberCode})` : '—',
    },
    {
      label: 'Bên nhận',
      value: targetMember ? `${targetMember.fullName} (${targetMember.memberCode})` : '—',
    },
    ...(effectiveIsPtPackage
      ? [
          {
            label: 'Huấn luyện viên phụ trách',
            value: selectedTrainerName || transferPreview?.sourceTrainerName || 'Chưa gán huấn luyện viên',
          },
        ]
      : []),
    {
      label: 'Thời hạn HĐ mới',
      value: `${formatDate(computedDates.startStr)} → ${formatDate(computedDates.endStr)}`,
    },
    {
      label: 'Người chịu phí',
      value: feePayer === 'RECIPIENT' ? 'Người nhận' : 'Người chuyển',
    },
    ...(trainerUpgradeFee > 0
      ? [
          {
            label: 'Chênh lệch nâng hạng huấn luyện viên',
            value: formatVND(trainerUpgradeFee),
          },
        ]
      : []),
    ...(totalFeeBase > 0 && applyVat
      ? [
          {
            label: `Thuế VAT (${vatPercent}%)`,
            value: formatVND(vatCalculation.vatAmount),
          },
        ]
      : []),
  ];

  return (
    <>
      {errorMessage && (
        <div className="mb-4">
          <Alert variant="danger" size="sm" onClose={() => setErrorMessage(null)}>
            <p className="text-[13px] text-[#202939]">{errorMessage}</p>
          </Alert>
        </div>
      )}
      <ContractOperationShell
        title="Tạo phiếu sang nhượng"
        submitLabel="Chuyển nhượng"
        onSubmit={handleOpenSubmit}
        onReset={handleReset}
        isSubmitting={isSubmitting}
      >
        <div className="space-y-3.5 min-[1680px]:space-y-4">
          <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
            <ContractSearchCombobox
              label="Chọn hợp đồng chuyển"
              value={selectedContract}
              onChange={(pkg) => {
                setSelectedContract(pkg);
                setSequentialPackageId('NONE');
                setSelectedTrainerId(pkg?.trainerId || '');
                setTrainerTouched(false);
                setCustomStartDate(todayStr);
                setActivateImmediately(true);
                if (pkg && targetMember?.id === pkg.memberId) {
                  setTargetMember(null);
                }
              }}
              allowedStatuses={['ACTIVE']}
              placeholder="Tìm mã HĐ, tên/mã/SĐT hội viên..."
            />

            <FormReadOnlyField
              label="Người chuyển"
              value={
                selectedContract
                  ? `${selectedContract.memberName} (${selectedContract.memberCode})`
                  : undefined
              }
            />

            <FormReadOnlyField
              label="Số điện thoại"
              value={selectedContract?.memberPhone}
            />

            <FormReadOnlyField
              label="Gói tập"
              value={selectedContract?.packageName}
            />

            <FormReadOnlyField
              label="Hạn kết thúc cũ"
              value={selectedContract?.endDate ? formatDate(selectedContract.endDate) : undefined}
            />

            <FormReadOnlyField
              label="Thời gian còn lại"
              value={
                selectedContract
                  ? (transferPreview?.remainingSessions ?? 0) > 0
                    ? `${effectiveRemainingDays} ngày · ${transferPreview?.remainingSessions} buổi`
                    : `${effectiveRemainingDays} ngày`
                  : undefined
              }
            />

            <FormReadOnlyField
              label="Đã thanh toán"
              value={
                transferPreview
                  ? formatVND(transferPreview.sourcePaidAmount)
                  : undefined
              }
            />

            <FormReadOnlyField
              label="Giá trị gói còn lại"
              value={
                transferPreview
                  ? formatVND(transferPreview.remainingValue)
                  : undefined
              }
            />
          </div>
        </div>

        <div className="space-y-3.5 min-[1680px]:space-y-4">
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 mr-2 sm:mr-5">
            <h3 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
              Bên nhận &amp; Thời điểm áp dụng
            </h3>
            <div className="flex items-center gap-2">
              <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50]">Kích hoạt ngay</span>
              <Switch
                checked={activateImmediately}
                onCheckedChange={(checked) => {
                  setActivateImmediately(checked);
                  if (checked) {
                    setCustomStartDate(todayStr);
                  }
                }}
                disabled={Boolean(selectedSequential)}
              />
            </div>
          </div>

          <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
            <div className="space-y-1 min-[1680px]:space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                Hội viên nhận <span className="text-red-500">*</span>
              </label>
              <Popover open={targetOpen} onOpenChange={setTargetOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    role="combobox"
                    aria-expanded={targetOpen}
                    className="w-full h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center justify-between text-[12.5px] min-[1680px]:text-[13.5px] text-left hover:border-[#CBD5E1] focus:outline-none focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343] transition-colors cursor-pointer"
                  >
                    <span
                      className={cn(
                        'truncate',
                        targetMember ? 'text-[#202939] font-normal' : 'text-[#697586]'
                      )}
                    >
                      {targetMember
                        ? `${targetMember.fullName} (${targetMember.memberCode})`
                        : 'Chọn hội viên nhận...'}
                    </span>
                    <div className="flex items-center gap-1 shrink-0 ml-2">
                      {targetMember && (
                        <span
                          role="button"
                          tabIndex={-1}
                          onPointerDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                          }}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                          }}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setTargetMember(null);
                          }}
                          className="w-5 h-5 rounded-[6px] inline-flex items-center justify-center text-[#94A3B8] hover:bg-[#FEE2E2]/80 hover:text-[#EE0033] transition-colors cursor-pointer"
                          title="Bỏ chọn hội viên nhận"
                        >
                          <X className="w-3.5 h-3.5 stroke-[2.2]" />
                        </span>
                      )}
                      <ChevronDown className="w-4 h-4 text-[#064343] stroke-[2.2] shrink-0" />
                    </div>
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  className="w-[var(--radix-popover-trigger-width)] min-w-[320px] p-0 bg-white border border-slate-200 rounded-[10px] shadow-lg"
                  align="start"
                >
                  <div className="p-2.5 border-b border-slate-100 flex items-center gap-2">
                    <Search className="w-4 h-4 text-[#697586] shrink-0" />
                    <input
                      type="text"
                      value={targetSearch}
                      onChange={(e) => setTargetSearch(e.target.value)}
                      placeholder="Tìm tên, mã, SĐT hội viên..."
                      className="w-full text-[12.5px] min-[1680px]:text-[13px] text-[#202939] placeholder:text-[#94A3B8] outline-none bg-transparent"
                      autoFocus
                    />
                  </div>
                  <div className="max-h-[260px] overflow-y-auto p-1.5 space-y-1">
                    {isLoadingMembers ? (
                      <div className="py-6 flex items-center justify-center text-[#64748B] text-[12.5px] min-[1680px]:text-[13px] gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />
                        <span>Đang tìm hội viên...</span>
                      </div>
                    ) : targetMembers.length === 0 ? (
                      <div className="py-6 text-center text-[12.5px] min-[1680px]:text-[13px] text-[#64748B]">
                        Không tìm thấy hội viên phù hợp
                      </div>
                    ) : (
                      targetMembers.map((m: MemberSummary) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setTargetMember(m);
                            setTargetOpen(false);
                          }}
                          className={cn(
                            'w-full text-left px-3 py-2 rounded-[6px] flex items-center justify-between gap-2 text-[12.5px] min-[1680px]:text-[13px] hover:bg-[#F0F5F5] cursor-pointer',
                            targetMember?.id === m.id && 'bg-[#064343]/5'
                          )}
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-[#202939] truncate">{m.fullName}</div>
                            <div className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] truncate">
                              {m.memberCode} · {m.phoneNumber || 'Chưa có SĐT'}
                            </div>
                          </div>
                          {targetMember?.id === m.id && (
                            <Check className="w-4 h-4 text-[#064343] shrink-0" />
                          )}
                        </button>
                      ))
                    )}
                  </div>
                </PopoverContent>
              </Popover>
            </div>

            {effectiveIsPtPackage && (
              <div className="space-y-1 min-[1680px]:space-y-1.5">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                  Huấn luyện viên phụ trách
                </label>
                {isLoadingTrainers ? (
                  <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 text-[12.5px] min-[1680px]:text-[13px] text-[#64748B]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />
                    <span>Đang tải danh sách huấn luyện viên...</span>
                  </div>
                ) : (
                  <Select
                    value={selectedTrainerId || 'NONE'}
                    onValueChange={(val) => {
                      setSelectedTrainerId(val === 'NONE' ? '' : val);
                      setTrainerTouched(true);
                    }}
                  >
                    <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[13.5px] bg-slate-50 border-slate-200 rounded-[8px]">
                      <SelectValue placeholder="Chưa gán huấn luyện viên" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NONE">Chưa gán huấn luyện viên</SelectItem>
                      {trainerList.map((tr) => (
                        <SelectItem key={tr.id} value={tr.id}>
                          {tr.fullName}
                          {tr.pricePerSession > 0 ? ` (${formatVND(tr.pricePerSession)}/buổi)` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            )}

            <div className="space-y-1 min-[1680px]:space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                Hợp đồng nối tiếp
              </label>
              <Select
                value={sequentialPackageId}
                onValueChange={setSequentialPackageId}
              >
                <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[13.5px] bg-slate-50 border-slate-200 rounded-[8px] text-left [&>span]:text-left [&>span]:flex-1 [&>span]:min-w-0 [&>span]:truncate">
                  <SelectValue placeholder="Không nối tiếp" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE" disabled={requireSequential}>
                    {requireSequential
                      ? effectiveIsPtPackage
                        ? 'Không nối tiếp (đang trùng gói & huấn luyện viên)'
                        : 'Không nối tiếp (đang có gói cùng loại)'
                      : 'Không nối tiếp'}
                  </SelectItem>
                  {(!targetMember || matchingSequentialPackages.length === 0) ? (
                    <SelectItem value="__EMPTY__" disabled className="text-[#94A3B8]">
                      {hasDifferentTrainerPackage
                        ? 'Không có hợp đồng trùng huấn luyện viên'
                        : 'Không có gói giống nhau'}
                    </SelectItem>
                  ) : (
                    matchingSequentialPackages.map((seq) => (
                      <SelectItem key={seq.memberPackageId} value={seq.memberPackageId}>
                        {`${seq.contractNumber || seq.memberPackageId.slice(0, 8)} (Hết ${formatDate(seq.endDate)})`}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              {requireSequential && (
                <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#064343] font-medium leading-snug">
                  {effectiveIsPtPackage
                    ? 'Trùng gói PT & huấn luyện viên — tự động nối tiếp sau khi hết hạn.'
                    : 'Trùng gói đang có — tự động nối tiếp sau khi hết hạn.'}
                </p>
              )}
            </div>

            {!selectedSequential ? (
              <div className="space-y-1 min-[1680px]:space-y-1.5">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                  HĐ mới bắt đầu <span className="text-red-500">*</span>
                </label>
                <DatePicker
                  value={computedDates.startStr}
                  onChange={(d) => {
                    const nextStart = d && d >= todayStr ? d : todayStr;
                    setCustomStartDate(nextStart);
                    setActivateImmediately(nextStart === todayStr);
                  }}
                  disabledDays={(date) => format(date, 'yyyy-MM-dd') < todayStr}
                  placeholder="Chọn ngày bắt đầu"
                  className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[13.5px]"
                />
              </div>
            ) : (
              <FormReadOnlyField
                label="HĐ mới bắt đầu"
                value={formatDate(computedDates.startStr)}
              />
            )}

            <FormReadOnlyField
              label="HĐ mới kết thúc dự kiến"
              value={formatDate(computedDates.endStr)}
            />
          </div>
        </div>

        <div className="space-y-3.5 min-[1680px]:space-y-4">
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 mr-2 sm:mr-5">
            <h3 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
              Phí sang nhượng &amp; Thanh toán
            </h3>
            <div className="flex items-center gap-2">
              <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50]">Xuất hóa đơn VAT</span>
              <Switch
                checked={applyVat}
                onCheckedChange={setApplyVat}
                disabled={totalFeeBase <= 0}
              />
            </div>
          </div>

          <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
            <StaffPerformerSelect
              label="Nhân viên thực hiện"
              positions="RECEPTIONIST"
              value={salesEmployeeId}
              onChange={(val) => {
                setSalesEmployeeId(val);
                if (errorMessage) setErrorMessage(null);
              }}
              required={isDeskAccount}
            />

            <div className="space-y-1 min-[1680px]:space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                Phí sang nhượng
              </label>
              <div className="h-[38px] min-[1680px]:h-[42px] bg-slate-50 border border-slate-200 rounded-[8px] focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] flex items-center overflow-hidden">
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatSalaryNumber(transferFeeText)}
                  onChange={(e) => setTransferFeeText(e.target.value.replace(/[^\d]/g, ''))}
                  className="flex-1 h-full px-3 min-[1680px]:px-3.5 bg-transparent text-[13px] min-[1680px]:text-[13.5px] text-[#202939] outline-none"
                />
                <div className="w-[1px] h-4 bg-[#CDD5DF] shrink-0" />
                <span className="px-3 text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343] shrink-0">VND</span>
              </div>
            </div>

            <div className="space-y-1 min-[1680px]:space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                Người chịu phí
              </label>
              <Select
                value={feePayer}
                onValueChange={(v) => setFeePayer(v as 'RECIPIENT' | 'SENDER')}
              >
                <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[13.5px] bg-slate-50 border-slate-200 rounded-[8px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="RECIPIENT">Người nhận</SelectItem>
                  <SelectItem value="SENDER">Người chuyển</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <FormReadOnlyField
              label="Phí chênh lệch"
              value={formatSalaryNumber(String(trainerUpgradeFee))}
              suffix="VND"
              highlight={trainerUpgradeFee > 0}
            />

            {applyVat && totalFeeBase > 0 && (
              <>
                <div className="space-y-1 min-[1680px]:space-y-1.5">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                    Mức thuế VAT
                  </label>
                  <Select
                    clearValue="0"
                    value={String(vatPercent)}
                    onValueChange={(v) => setVatPercent(Number(v))}
                  >
                    <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[13.5px] bg-slate-50 border-slate-200 rounded-[8px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {VAT_RATES.map((rate) => (
                        <SelectItem key={rate} value={String(rate)}>
                          {rate}%
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <FormReadOnlyField
                  label="Giá trước VAT"
                  value={formatSalaryNumber(String(vatCalculation.preVat))}
                  suffix="VND"
                />
                <FormReadOnlyField
                  label="Tiền VAT"
                  value={formatSalaryNumber(String(vatCalculation.vatAmount))}
                  suffix="VND"
                />
              </>
            )}

            <FormReadOnlyField
              label="Tổng thanh toán"
              value={formatSalaryNumber(String(vatCalculation.totalAmount))}
              suffix="VND"
              highlight
            />
          </div>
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
        title="Xác nhận & Ký biên bản sang nhượng"
        subtitle="Kiểm tra thông tin phiếu sang nhượng trước khi gửi ký 3 bên"
        summaryItems={summaryItems}
        totalAmount={vatCalculation.totalAmount}
        isSubmitting={isSubmitting}
        paymentData={paymentData}
        onConfirm={handleConfirmTransfer}
        onResetPaymentData={() => setPaymentData(null)}
        signingConfig={{
          enabled: true,
          contract: electronicContract,
          memberFullName: selectedContract?.memberName || 'Bên chuyển nhượng',
          secondaryMemberFullName: targetMember?.fullName || 'Bên nhận chuyển nhượng',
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
            queryClient.invalidateQueries({ queryKey: ['transfer-tickets'] });
            queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
            handleReset();
            onPendingPaymentClose?.();
          },
          onSignedZeroFeeComplete: () => {
            setPaymentDialogOpen(false);
            setPaymentData(null);
            setCreatedTicketId(null);
            setElectronicContract(null);
            queryClient.invalidateQueries({ queryKey: ['transfer-tickets'] });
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
          queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
          queryClient.invalidateQueries({ queryKey: ['contract-slide-panel-search'] });
          queryClient.invalidateQueries({ queryKey: ['transfer-tickets'] });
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
          queryClient.invalidateQueries({ queryKey: ['transfer-tickets'] });
          queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
          queryClient.invalidateQueries({ queryKey: ['admin-finance-revenue-analytics'] });
          handleReset();
          onPendingPaymentClose?.();
        }}
      />
    </>
  );
}

export default PackageTransferForm;
