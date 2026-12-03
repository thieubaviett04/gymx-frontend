'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays, format, parseISO } from 'date-fns';
import { Search, Check, ChevronDown, Loader2 } from 'lucide-react';
import {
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
import { adminMemberService } from '@/lib/api';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { formatDate, formatVND } from '@/lib/utils/formatters';
import { formatSalaryNumber } from '@/lib/utils';
import { getErrorMessage } from '@/lib/utils/error-helper';
import { cn } from '@/lib/utils';
import type { AdminMemberPackageSummaryDto, TransferPreviewDto } from '@/types/memberPackage';
import type { MemberSummary, TransferPackageRequest } from '@/types/member';
import { ContractOperationShell } from './shared/ContractOperationShell';
import { ContractSearchCombobox } from './shared/ContractSearchCombobox';
import { FormReadOnlyField } from './shared/FormReadOnlyField';
import { OperationPaymentDialog, type OperationSummaryItem } from './shared/OperationPaymentDialog';

interface PackageTransferFormProps {
  onSuccess?: () => void;
  preselectedMemberId?: string;
  preselectedPackageId?: string;
}

const VAT_RATES = [0, 5, 8, 10];

export function PackageTransferForm({
  onSuccess,
  preselectedPackageId,
}: PackageTransferFormProps) {
  const queryClient = useQueryClient();

  const [selectedContract, setSelectedContract] = useState<AdminMemberPackageSummaryDto | null>(null);
  const [targetMember, setTargetMember] = useState<MemberSummary | null>(null);
  const [targetOpen, setTargetOpen] = useState(false);
  const [targetSearch, setTargetSearch] = useState('');
  const [debouncedTargetSearch, setDebouncedTargetSearch] = useState('');

  const [sequentialPackageId, setSequentialPackageId] = useState<string>('NONE');
  const [activateImmediately, setActivateImmediately] = useState(true);
  const [transferDate, setTransferDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [ticketCode, setTicketCode] = useState('');
  const [newContractNumber, setNewContractNumber] = useState('');

  const [transferFeeText, setTransferFeeText] = useState('0');
  const [feePayer, setFeePayer] = useState<'RECIPIENT' | 'SENDER'>('RECIPIENT');
  const [applyVat, setApplyVat] = useState(false);
  const [vatPercent, setVatPercent] = useState<number>(8);
  const [priceIncludesVat, setPriceIncludesVat] = useState(false);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');

  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [paymentData, setPaymentData] = useState<{
    qrCodeUrl?: string;
    paymentId?: string;
    invoiceId?: string;
    amount?: number;
    expiresAt?: string;
  } | null>(null);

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
        if (pkg) setSelectedContract(pkg);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [preselectedPackageId]);

  const { data: transferPreview } = useQuery<TransferPreviewDto | null>({
    queryKey: ['transfer-preview', selectedContract?.memberId, selectedContract?.id, targetMember?.id],
    queryFn: async () => {
      if (!selectedContract) return null;
      const res = await adminMemberPackageService.getTransferPreview(
        selectedContract.memberId,
        selectedContract.id,
        targetMember?.id
      );
      return ((res as unknown as { data?: TransferPreviewDto })?.data ?? (res as unknown as TransferPreviewDto)) ?? null;
    },
    enabled: Boolean(selectedContract),
  });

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

  useEffect(() => {
    setSequentialPackageId('NONE');
  }, [selectedContract?.id, targetMember?.id]);

  useEffect(() => {
    if (selectedSequential) {
      setActivateImmediately(false);
    } else {
      setActivateImmediately(true);
    }
  }, [selectedSequential]);

  const computedDates = useMemo(() => {
    const remainingDays = transferPreview?.remainingDays ?? selectedContract?.daysRemaining ?? 0;
    let startStr = transferDate;
    if (selectedSequential?.endDate) {
      try {
        startStr = format(addDays(parseISO(selectedSequential.endDate), 1), 'yyyy-MM-dd');
      } catch {
        startStr = transferDate;
      }
    }
    let endStr = startStr;
    try {
      endStr = format(addDays(parseISO(startStr), Math.max(0, remainingDays)), 'yyyy-MM-dd');
    } catch {
      endStr = startStr;
    }
    return { startStr, endStr };
  }, [transferDate, selectedSequential, transferPreview, selectedContract]);

  const transferFee = Number(transferFeeText.replace(/[^\d]/g, '')) || 0;

  const vatCalculation = useMemo(() => {
    if (transferFee <= 0 || !applyVat || vatPercent <= 0) {
      return { preVat: transferFee, vatAmount: 0, totalAmount: transferFee };
    }
    if (priceIncludesVat) {
      const preVat = Math.round(transferFee / (1 + vatPercent / 100));
      return {
        preVat,
        vatAmount: transferFee - preVat,
        totalAmount: transferFee,
      };
    }
    const vatAmount = Math.round((transferFee * vatPercent) / 100);
    return {
      preVat: transferFee,
      vatAmount,
      totalAmount: transferFee + vatAmount,
    };
  }, [transferFee, applyVat, vatPercent, priceIncludesVat]);

  const handleReset = () => {
    setSelectedContract(null);
    setTargetMember(null);
    setSequentialPackageId('NONE');
    setActivateImmediately(true);
    setTransferDate(format(new Date(), 'yyyy-MM-dd'));
    setTicketCode('');
    setNewContractNumber('');
    setTransferFeeText('0');
    setFeePayer('RECIPIENT');
    setApplyVat(false);
    setVatPercent(8);
    setPriceIncludesVat(false);
    setReason('');
    setNote('');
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
    setPaymentData(null);
    setPaymentDialogOpen(true);
  };

  const handleConfirmTransfer = async (paymentMethod: 'CASH' | 'VIETQR', paidAmount?: number) => {
    if (!selectedContract || !targetMember) return;
    setIsSubmitting(true);
    try {
      const payload: TransferPackageRequest = {
        targetMemberId: targetMember.id,
        sequentialPackageId: sequentialPackageId !== 'NONE' ? sequentialPackageId : undefined,
        transferFee: transferFee > 0 ? transferFee : 0,
        feePayer,
        paymentMethod: vatCalculation.totalAmount > 0 ? paymentMethod : 'CASH',
        applyVat: transferFee > 0 ? applyVat : false,
        vatPercent: transferFee > 0 && applyVat ? vatPercent : 0,
        priceIncludesVat: transferFee > 0 && applyVat ? priceIncludesVat : false,
        paidAmount: paidAmount ?? vatCalculation.totalAmount,
        activateImmediately,
        transferDate,
        ticketCode: ticketCode.trim() || undefined,
        newContractNumber: newContractNumber.trim() || undefined,
        reason: reason.trim() || undefined,
        note: note.trim() || undefined,
      };

      const res = await adminMemberPackageService.transferPackage(
        selectedContract.memberId,
        selectedContract.id,
        payload
      );

      if (paymentMethod === 'VIETQR' && vatCalculation.totalAmount > 0) {
        const data = res.data as unknown as Record<string, unknown> | undefined;
        if (data && (data.qrCodeUrl || data.paymentId)) {
          setPaymentData({
            qrCodeUrl: data.qrCodeUrl as string | undefined,
            paymentId: data.paymentId as string | undefined,
            invoiceId: data.invoiceId as string | undefined,
            amount: (data.amount as number | undefined) ?? vatCalculation.totalAmount,
            expiresAt: data.expiresAt as string | undefined,
          });
          setIsSubmitting(false);
          return;
        }
      }

      setPaymentDialogOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      await queryClient.invalidateQueries({ queryKey: ['contract-slide-panel-search'] });
      await queryClient.invalidateQueries({ queryKey: ['transfer-tickets'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-finance-revenue-analytics'] });
      handleReset();
      onSuccess?.();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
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
    {
      label: 'Thời hạn HĐ mới',
      value: `${formatDate(computedDates.startStr)} → ${formatDate(computedDates.endStr)}`,
    },
    {
      label: 'Người chịu phí',
      value: feePayer === 'RECIPIENT' ? 'Người nhận' : 'Người chuyển',
    },
    ...(transferFee > 0 && applyVat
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
      <ContractOperationShell
        title="Tạo phiếu sang nhượng"
        submitLabel="Chuyển nhượng"
        onSubmit={handleOpenSubmit}
        onReset={handleReset}
        isSubmitting={isSubmitting}
      >
        <div className="space-y-4">
          <div className="px-2 sm:px-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-6 2xl:gap-x-8 gap-y-5">
            <ContractSearchCombobox
              label="Chọn hợp đồng chuyển"
              value={selectedContract}
              onChange={(pkg) => {
                setSelectedContract(pkg);
                setSequentialPackageId('NONE');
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
                    ? `${transferPreview?.remainingSessions} buổi`
                    : `${transferPreview?.remainingDays ?? selectedContract.daysRemaining ?? 0} ngày`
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

        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2.5 mr-2 sm:mr-5">
            <h3 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
              Bên nhận &amp; Thời điểm áp dụng
            </h3>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-medium text-[#2F3D50]">Kích hoạt ngay</span>
              <Switch
                checked={activateImmediately}
                onCheckedChange={setActivateImmediately}
                disabled={Boolean(selectedSequential)}
              />
            </div>
          </div>

          <div className="px-2 sm:px-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-6 2xl:gap-x-8 gap-y-5">
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-[#2F3D50] block">
                Hội viên nhận <span className="text-red-500">*</span>
              </label>
              <Popover open={targetOpen} onOpenChange={setTargetOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    role="combobox"
                    aria-expanded={targetOpen}
                    className="w-full h-[42px] px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center justify-between text-[13.5px] text-left hover:border-[#CBD5E1] focus:outline-none focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343] transition-colors cursor-pointer"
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
                    <ChevronDown className="w-4 h-4 text-[#064343] stroke-[2.2] shrink-0 ml-2" />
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
                      className="w-full text-[13px] text-[#202939] placeholder:text-[#94A3B8] outline-none bg-transparent"
                      autoFocus
                    />
                  </div>
                  <div className="max-h-[260px] overflow-y-auto p-1.5 space-y-1">
                    {isLoadingMembers ? (
                      <div className="py-6 flex items-center justify-center text-[#64748B] text-[13px] gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />
                        <span>Đang tìm hội viên...</span>
                      </div>
                    ) : targetMembers.length === 0 ? (
                      <div className="py-6 text-center text-[13px] text-[#64748B]">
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
                            'w-full text-left px-3 py-2 rounded-[6px] flex items-center justify-between gap-2 text-[13px] hover:bg-[#F0F5F5] cursor-pointer',
                            targetMember?.id === m.id && 'bg-[#064343]/5'
                          )}
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-[#202939] truncate">{m.fullName}</div>
                            <div className="text-[12px] text-[#64748B] truncate">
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

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-[#2F3D50] block">
                Hợp đồng nối tiếp
              </label>
              <Select
                value={sequentialPackageId}
                onValueChange={setSequentialPackageId}
              >
                <SelectTrigger className="h-[42px] bg-slate-50 border-slate-200 rounded-[8px]">
                  <SelectValue placeholder="Không nối tiếp" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Không nối tiếp</SelectItem>
                  {(!targetMember || !(transferPreview?.sequentialPackages?.length)) ? (
                    <SelectItem value="__EMPTY__" disabled className="text-[#94A3B8]">
                      Không có gói giống nhau
                    </SelectItem>
                  ) : (
                    (transferPreview?.sequentialPackages ?? []).map((seq) => (
                      <SelectItem key={seq.memberPackageId} value={seq.memberPackageId}>
                        {seq.contractNumber || seq.memberPackageId.slice(0, 8)} — {seq.packageName} (Hết{' '}
                        {formatDate(seq.endDate)})
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-[#2F3D50] block">
                Ngày chuyển nhượng <span className="text-red-500">*</span>
              </label>
              <DatePicker
                value={transferDate || undefined}
                onChange={(d) => setTransferDate(d)}
                placeholder="Chọn ngày chuyển"
              />
            </div>

            <FormReadOnlyField
              label="HĐ mới bắt đầu"
              labelRight={
                selectedSequential ? (
                  <span
                    className="text-[11.5px] font-medium text-[#059669] truncate"
                    title="HĐ mới sẽ bắt đầu nối tiếp sau khi HĐ này hết hạn"
                  >
                    Nối tiếp sau HĐ cũ hết hạn
                  </span>
                ) : undefined
              }
              value={formatDate(computedDates.startStr)}
            />

            <FormReadOnlyField
              label="HĐ mới kết thúc dự kiến"
              value={formatDate(computedDates.endStr)}
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2.5 mr-2 sm:mr-5">
            <h3 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
              Phí sang nhượng &amp; Thanh toán
            </h3>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-medium text-[#2F3D50]">Xuất hóa đơn VAT</span>
              <Switch
                checked={applyVat}
                onCheckedChange={setApplyVat}
                disabled={transferFee <= 0}
              />
            </div>
          </div>

          <div className="px-2 sm:px-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-6 2xl:gap-x-8 gap-y-5">
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-[#2F3D50] block">
                Phí sang nhượng
              </label>
              <div className="h-[42px] bg-slate-50 border border-slate-200 rounded-[8px] focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] flex items-center overflow-hidden">
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatSalaryNumber(transferFeeText)}
                  onChange={(e) => setTransferFeeText(e.target.value.replace(/[^\d]/g, ''))}
                  className="flex-1 h-full px-3.5 bg-transparent text-[13.5px] text-[#202939] outline-none"
                />
                <div className="w-[1px] h-4 bg-[#CDD5DF] shrink-0" />
                <span className="px-3 text-[13px] font-semibold text-[#064343] shrink-0">VND</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-[#2F3D50] block">
                Người chịu phí
              </label>
              <Select
                value={feePayer}
                onValueChange={(v) => setFeePayer(v as 'RECIPIENT' | 'SENDER')}
              >
                <SelectTrigger className="h-[42px] bg-slate-50 border-slate-200 rounded-[8px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="RECIPIENT">Người nhận</SelectItem>
                  <SelectItem value="SENDER">Người chuyển</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-[#2F3D50] block">
                Lý do sang nhượng
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Nhập lý do sang nhượng..."
                className="w-full h-[42px] px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[13.5px] text-[#202939] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#064343] focus:ring-1 focus:ring-[#064343]"
              />
            </div>

            <FormReadOnlyField
              label="Tổng thanh toán"
              value={formatSalaryNumber(String(vatCalculation.totalAmount))}
              suffix="VND"
              highlight
            />

            {applyVat && transferFee > 0 && (
              <>
                <div className="space-y-1.5">
                  <label className="text-[13px] font-medium text-[#2F3D50] block">
                    Mức thuế VAT
                  </label>
                  <Select
                    value={String(vatPercent)}
                    onValueChange={(v) => setVatPercent(Number(v))}
                  >
                    <SelectTrigger className="h-[42px] bg-slate-50 border-slate-200 rounded-[8px]">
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

          </div>
        </div>
      </ContractOperationShell>

      <OperationPaymentDialog
        open={paymentDialogOpen}
        onOpenChange={setPaymentDialogOpen}
        title="Xác nhận sang nhượng hợp đồng"
        subtitle="Kiểm tra thông tin phiếu sang nhượng và chọn phương thức thanh toán"
        summaryItems={summaryItems}
        totalAmount={vatCalculation.totalAmount}
        isSubmitting={isSubmitting}
        paymentData={paymentData}
        onConfirm={handleConfirmTransfer}
        onPaymentSuccess={() => {
          setPaymentDialogOpen(false);
          queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
          queryClient.invalidateQueries({ queryKey: ['transfer-tickets'] });
          handleReset();
          onSuccess?.();
        }}
      />
    </>
  );
}

export default PackageTransferForm;
