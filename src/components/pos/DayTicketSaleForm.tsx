'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Check, ChevronDown, Loader2, Search } from 'lucide-react';
import { adminMemberService, adminPosService } from '@/lib/api';
import { formatVND } from '@/lib/utils/formatters';
import { getErrorMessage } from '@/lib/utils/error-helper';
import { showFlashToast } from '@/lib/payments';
import { usePosVatState } from '@/lib/store/settingsStore';
import { cn } from '@/lib/utils';
import type { MemberSummary } from '@/types/member';
import type { PaymentGatewayInfo } from '@/types/payment';
import type {
  DayTicketPaymentResult,
  PosCatalogItem,
  PosCheckoutRequest,
  PosCheckoutResponse,
  PosCustomerType,
} from '@/types/pos';
import {
  Checkbox,
  DatePicker,
  NumberStepper,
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
import { ContractOperationShell } from '@/components/admin/member-packages/shared/ContractOperationShell';
import { FormReadOnlyField } from '@/components/admin/member-packages/shared/FormReadOnlyField';
import {
  OperationPaymentDialog,
  type OperationSummaryItem,
} from '@/components/admin/member-packages/shared/OperationPaymentDialog';
import { StaffPerformerSelect, useIsDeskReceptionistAccount } from '@/components/shared';

interface DayTicketSaleFormProps {
  onSaleCompleted?: () => void;
  onNotify?: (type: 'success' | 'error', text: string) => void;
}

const DEFAULT_DAY_PASS_ITEMS: PosCatalogItem[] = [
  {
    id: '11111111-1111-1111-1111-111111111101',
    code: 'DP-STD',
    name: 'Vé ngày',
    price: 40000,
    category: 'DAY_PASS',
    icon: 'Ticket',
    description: 'Toàn quyền sử dụng khu tập Gym & Cardio trong ngày',
  },
  {
    id: '11111111-1111-1111-1111-111111111102',
    code: 'DP-TRIAL',
    name: 'Vé tập thử 2h',
    price: 0,
    category: 'DAY_PASS',
    icon: 'Clock',
    description: 'Vé trải nghiệm tập thử tại phòng gym trong 2 giờ',
  },
];

function calculateDayTicketPricing(
  baseAmount: number,
  applyVat: boolean,
  vatPercent: number,
  priceIncludesVat: boolean
) {
  if (baseAmount <= 0) return { preVatAmount: 0, vatAmount: 0, totalAmount: 0 };
  if (!applyVat || vatPercent <= 0) {
    const rounded = Math.round(baseAmount);
    return { preVatAmount: rounded, vatAmount: 0, totalAmount: rounded };
  }
  if (priceIncludesVat) {
    const preVat = Math.round(baseAmount / (1 + vatPercent / 100));
    const vat = Math.round(baseAmount) - preVat;
    return { preVatAmount: preVat, vatAmount: vat, totalAmount: Math.round(baseAmount) };
  }
  const pre = Math.round(baseAmount);
  const vatAmt = Math.round((pre * vatPercent) / 100);
  return { preVatAmount: pre, vatAmount: vatAmt, totalAmount: pre + vatAmt };
}

export function DayTicketSaleForm({ onSaleCompleted, onNotify }: DayTicketSaleFormProps) {
  const queryClient = useQueryClient();
  const isDeskAccount = useIsDeskReceptionistAccount();
  const { applyVat, vatPercent, setApplyVat, setVatPercent, resetVat } = usePosVatState();

  const todayStr = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, []);

  // Form states
  const [customerType, setCustomerType] = useState<PosCustomerType>('GUEST');
  const [memberPopoverOpen, setMemberPopoverOpen] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');
  const [debouncedMemberSearch, setDebouncedMemberSearch] = useState('');
  const [selectedMember, setSelectedMember] = useState<MemberSummary | null>(null);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [note, setNote] = useState('');

  const [selectedTicketCode, setSelectedTicketCode] = useState<string>('DP-STD');
  const [ticketDate, setTicketDate] = useState<string>(todayStr);
  const [quantity, setQuantity] = useState<number>(1);
  const [isGrouped, setIsGrouped] = useState<boolean>(false);
  const [salesEmployeeId, setSalesEmployeeId] = useState<string>('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});

  // Payment dialog
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentData, setPaymentData] = useState<PaymentGatewayInfo | null>(null);
  const [pendingCheckout, setPendingCheckout] = useState<PosCheckoutResponse | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedMemberSearch(memberSearch.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [memberSearch]);

  const { data: catalogData } = useQuery({
    queryKey: ['admin-pos-catalog'],
    queryFn: async () => {
      const res = await adminPosService.getCatalog();
      return (res as unknown as { data?: { items?: PosCatalogItem[] } })?.data ?? (res as unknown as { items?: PosCatalogItem[] });
    },
  });

  const ticketCatalog = useMemo(() => {
    const items = catalogData?.items?.filter((i) => i.category === 'DAY_PASS') ?? [];
    return items.length > 0 ? items : DEFAULT_DAY_PASS_ITEMS;
  }, [catalogData]);

  useEffect(() => {
    if (ticketCatalog.length > 0 && !ticketCatalog.some((i) => i.code === selectedTicketCode)) {
      setSelectedTicketCode(ticketCatalog[0].code);
    }
  }, [ticketCatalog, selectedTicketCode]);

  const selectedTicketType = useMemo(
    () => ticketCatalog.find((i) => i.code === selectedTicketCode) || ticketCatalog[0],
    [ticketCatalog, selectedTicketCode]
  );

  const { data: membersData, isLoading: isLoadingMembers } = useQuery({
    queryKey: ['pos-member-search', debouncedMemberSearch],
    enabled: customerType === 'MEMBER',
    queryFn: async () => {
      const res = await adminMemberService.list({
        search: debouncedMemberSearch || undefined,
        pageIndex: 1,
        pageSize: 20,
      });
      const inner = (res as unknown as { data?: { items?: MemberSummary[] } })?.data;
      return inner?.items ?? (res as unknown as { items?: MemberSummary[] })?.items ?? [];
    },
  });

  const membersList = membersData ?? [];

  const safeQuantity = Math.max(1, Math.min(100, Number(quantity) || 1));
  const unitPrice = selectedTicketType?.price ?? 0;
  const baseAmount = unitPrice * safeQuantity;
  const effectiveApplyVat = baseAmount > 0 && applyVat;
  const { preVatAmount, vatAmount, totalAmount } = useMemo(
    () => calculateDayTicketPricing(baseAmount, effectiveApplyVat, vatPercent, false),
    [baseAmount, effectiveApplyVat, vatPercent]
  );

  const displayCustomerName =
    customerType === 'MEMBER'
      ? selectedMember?.fullName || 'Chưa chọn hội viên'
      : guestName.trim() || 'Khách vãng lai';

  const invalidateRelatedCaches = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-pos-tickets'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-finance-revenue-analytics'] }),
    ]);
  };

  const handleReset = () => {
    setCustomerType('GUEST');
    setSelectedMember(null);
    setMemberSearch('');
    setGuestName('');
    setGuestPhone('');
    setNote('');
    setSelectedTicketCode(ticketCatalog[0]?.code || 'DP-STD');
    setTicketDate(todayStr);
    setQuantity(1);
    setIsGrouped(false);
    setSalesEmployeeId('');
    resetVat();
    setFieldErrors({});
    setPaymentData(null);
    setPendingCheckout(null);
  };

  const handleOpenConfirm = () => {
    const errors: Record<string, string | undefined> = {};

    if (customerType === 'MEMBER' && !selectedMember) {
      errors.member = 'Vui lòng chọn hội viên.';
    }

    if (customerType === 'GUEST' && guestPhone.trim()) {
      const digits = guestPhone.replace(/[\s+\-]/g, '');
      if (digits.length < 8 || digits.length > 15 || !/^[0-9]+$/.test(digits)) {
        errors.guestPhone = 'Số điện thoại không hợp lệ (8–15 chữ số).';
      }
    }

    if (!selectedTicketType) {
      errors.ticketType = 'Vui lòng chọn loại vé ngày.';
    }

    if (!ticketDate || ticketDate < todayStr) {
      errors.ticketDate = 'Ngày hiệu lực phải từ hôm nay trở đi.';
    }

    if (!quantity || quantity < 1 || quantity > 100) {
      errors.quantity = 'Số lượng vé phải từ 1 đến 100.';
    }

    if (isDeskAccount && !salesEmployeeId) {
      errors.salesEmployeeId = 'Vui lòng chọn nhân viên bán.';
    }

    if (Object.values(errors).some(Boolean)) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setPaymentData(null);
    setPendingCheckout(null);
    setPaymentDialogOpen(true);
  };

  const handleConfirmPayment = async (paymentMethod: 'CASH' | 'VIETQR', paidAmount?: number) => {
    if (!selectedTicketType) return;
    setIsSubmitting(true);
    try {
      // Reuse already-created pending ticket when switching payment method inside modal
      if (pendingCheckout && pendingCheckout.dayTicketsCreated.length > 0) {
        const firstId = pendingCheckout.dayTicketsCreated[0].id;
        const payRes = await adminPosService.payTicket(firstId, paymentMethod);
        const payResult =
          (payRes as unknown as { data?: DayTicketPaymentResult })?.data ??
          (payRes as unknown as DayTicketPaymentResult);

        if (paymentMethod === 'VIETQR' && payResult?.paymentInfo) {
          setPaymentData(payResult.paymentInfo);
          await invalidateRelatedCaches();
          return;
        }

        const ticketCount = pendingCheckout.dayTicketsCreated.length;
        const invoiceNumber = pendingCheckout.invoiceNumber;
        await invalidateRelatedCaches();
        setPaymentDialogOpen(false);
        setPaymentData(null);
        setPendingCheckout(null);
        const msg = `Xuất ${ticketCount} phiếu vé thành công (#${invoiceNumber})!`;
        if (onNotify) onNotify('success', msg);
        else showFlashToast('success', msg);
        handleReset();
        onSaleCompleted?.();
        return;
      }

      const payload: PosCheckoutRequest = {
        customerType,
        memberId: customerType === 'MEMBER' ? selectedMember?.id ?? null : null,
        guestName: customerType === 'GUEST' ? guestName.trim() || null : null,
        guestPhone: customerType === 'GUEST' ? guestPhone.trim() || null : null,
        ticketTypeCode: selectedTicketType.code,
        ticketDate,
        quantity: safeQuantity,
        isGrouped,
        applyVat: effectiveApplyVat,
        vatPercent: effectiveApplyVat ? vatPercent : 0,
        priceIncludesVat: false,
        paymentMethod,
        note: note.trim() || null,
        salesEmployeeId: salesEmployeeId || null,
      };

      const res = await adminPosService.checkout(payload);
      const data = ((res as unknown as { data?: PosCheckoutResponse })?.data ?? res) as PosCheckoutResponse;

      if (paymentMethod === 'VIETQR' && data?.paymentInfo && (data.paymentInfo.qrCode || data.paymentInfo.orderCode)) {
        setPendingCheckout(data);
        setPaymentData(data.paymentInfo);
        await invalidateRelatedCaches();
        return;
      }

      await invalidateRelatedCaches();
      setPaymentDialogOpen(false);
      setPaymentData(null);
      setPendingCheckout(null);
      const msg = `Xuất ${data.dayTicketsCreated.length} phiếu vé thành công (#${data.invoiceNumber})!`;
      if (onNotify) onNotify('success', msg);
      else showFlashToast('success', msg);
      handleReset();
      onSaleCompleted?.();
    } catch (err) {
      await invalidateRelatedCaches();
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (pendingCheckout && status === 409) {
        setPaymentDialogOpen(false);
        setPaymentData(null);
        setPendingCheckout(null);
        handleReset();
        onSaleCompleted?.();
      }
      const errMsg = getErrorMessage(err) || 'Không thể hoàn tất bán vé ngày. Vui lòng thử lại.';
      if (onNotify) onNotify('error', errMsg);
      else showFlashToast('error', errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const summaryItems: OperationSummaryItem[] = [
    {
      label: 'Khách hàng',
      value:
        customerType === 'MEMBER' && selectedMember
          ? `${selectedMember.fullName} (${selectedMember.memberCode})`
          : guestName.trim() || 'Khách vãng lai',
    },
    { label: 'Loại vé', value: selectedTicketType?.name || 'Vé ngày' },
    {
      label: 'Ngày hiệu lực',
      value: ticketDate ? ticketDate.split('-').reverse().join('/') : '—',
    },
    {
      label: 'Số lượng & Quy cách',
      value: `${safeQuantity} vé (${isGrouped ? 'Gộp thành 1 phiếu' : `Tách ${safeQuantity} phiếu riêng`})`,
    },
    ...(effectiveApplyVat
      ? [
          { label: 'Giá trước VAT', value: formatVND(preVatAmount) },
          { label: `Thuế VAT (${vatPercent}%)`, value: formatVND(vatAmount) },
        ]
      : []),
    { label: 'Tổng thanh toán', value: formatVND(totalAmount), highlight: true },
  ];

  return (
    <>
      <ContractOperationShell
        title="Bán vé ngày tại quầy"
        submitLabel="Bán vé & Thanh toán"
        onSubmit={handleOpenConfirm}
        onReset={handleReset}
        isSubmitting={isSubmitting}
      >
        {/* Section 1: Thông tin khách hàng */}
        <section className="space-y-3.5 min-[1680px]:space-y-4">
          <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 flex items-center justify-between gap-2 mr-2 sm:mr-5">
            <h3 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
              THÔNG TIN KHÁCH HÀNG
            </h3>
          </div>

          <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
            <div className="space-y-1 min-[1680px]:space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                Đối tượng mua <span className="text-red-500">*</span>
              </label>
              <Select
                value={customerType}
                onValueChange={(val: PosCustomerType) => {
                  setCustomerType(val);
                  setFieldErrors((prev) => ({ ...prev, member: undefined, guestPhone: undefined }));
                }}
              >
                <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] bg-slate-50 border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[13.5px] text-[#202939]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="GUEST">Bán cho khách vãng lai</SelectItem>
                  <SelectItem value="MEMBER">Bán cho hội viên</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {customerType === 'MEMBER' ? (
              <>
                <div className="space-y-1 min-[1680px]:space-y-1.5">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                    Chọn hội viên <span className="text-red-500">*</span>
                  </label>
                  <Popover open={memberPopoverOpen} onOpenChange={setMemberPopoverOpen}>
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        className={cn(
                          'w-full h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border rounded-[8px] text-left flex items-center justify-between gap-2 transition-all cursor-pointer hover:border-[#CBD5E1] focus:outline-none focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]',
                          memberPopoverOpen && 'bg-white border-[#064343] ring-1 ring-[#064343]',
                          fieldErrors.member ? 'border-[#E53E3E]' : 'border-slate-200'
                        )}
                      >
                        <span
                          className={cn(
                            'text-[13px] min-[1680px]:text-[13.5px] font-normal truncate',
                            selectedMember ? 'text-[#202939]' : 'text-[#94A3B8]'
                          )}
                        >
                          {selectedMember ? selectedMember.fullName : 'Chọn hội viên'}
                        </span>
                        <ChevronDown
                          className={cn(
                            'w-5 h-5 text-[#064343] transition-transform duration-200 shrink-0 stroke-[2.2]',
                            memberPopoverOpen && 'rotate-180'
                          )}
                        />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-[var(--radix-popover-trigger-width)] min-w-[260px] p-0 bg-white border border-[#E2E8F0] shadow-lg rounded-[10px]"
                      align="start"
                    >
                      <div className="p-2 border-b border-slate-100">
                        <div className="flex items-center gap-2 px-2.5 h-[36px] bg-slate-50 border border-slate-200 rounded-[7px] focus-within:bg-white focus-within:border-[#064343]">
                          <Search className="w-4 h-4 text-[#64748B] shrink-0" />
                          <input
                            type="text"
                            value={memberSearch}
                            onChange={(e) => setMemberSearch(e.target.value)}
                            placeholder="Tìm theo tên, mã hội viên hoặc SĐT"
                            className="w-full bg-transparent text-[13px] font-normal text-[#202939] placeholder:text-[#94A3B8] focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="max-h-[260px] overflow-y-auto p-1.5 space-y-0.5">
                        {isLoadingMembers ? (
                          <div className="py-6 flex items-center justify-center gap-2 text-[13px] text-slate-500">
                            <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />
                            Đang tìm hội viên...
                          </div>
                        ) : membersList.length === 0 ? (
                          <p className="py-6 text-center text-[13px] text-slate-500">
                            Không tìm thấy hội viên phù hợp.
                          </p>
                        ) : (
                          membersList.map((m) => {
                            const isSelected = selectedMember?.id === m.id;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  setSelectedMember(m);
                                  setMemberPopoverOpen(false);
                                  setFieldErrors((prev) => ({ ...prev, member: undefined }));
                                }}
                                className={cn(
                                  'w-full px-3 py-2 rounded-[6px] text-left text-[13.5px] flex items-center justify-between gap-2 transition-colors cursor-pointer',
                                  isSelected
                                    ? 'bg-[#064343]/10 text-[#064343] font-medium'
                                    : 'hover:bg-slate-100 text-[#202939] font-normal'
                                )}
                              >
                                <span className="truncate">{m.fullName}</span>
                                {isSelected && <Check className="w-4 h-4 text-[#064343] shrink-0" />}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </PopoverContent>
                  </Popover>
                  {fieldErrors.member && <p className="text-xs text-[#E53E3E]">{fieldErrors.member}</p>}
                </div>

                <FormReadOnlyField label="Mã hội viên" value={selectedMember?.memberCode} />
                <FormReadOnlyField label="Số điện thoại" value={selectedMember?.phoneNumber} />
              </>
            ) : (
              <>
                <div className="space-y-1 min-[1680px]:space-y-1.5">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">Tên khách vãng lai</label>
                  <input
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Nhập họ tên khách vãng lai"
                    className="w-full h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:border-[#064343] focus:ring-1 focus:ring-[#064343]"
                  />
                </div>

                <div className="space-y-1 min-[1680px]:space-y-1.5">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">Số điện thoại khách</label>
                  <input
                    type="tel"
                    value={guestPhone}
                    onChange={(e) => {
                      setGuestPhone(e.target.value);
                      if (fieldErrors.guestPhone) setFieldErrors((prev) => ({ ...prev, guestPhone: undefined }));
                    }}
                    placeholder="Nhập số điện thoại"
                    className={cn(
                      'w-full h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border rounded-[8px] text-[13px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:border-[#064343] focus:ring-1 focus:ring-[#064343]',
                      fieldErrors.guestPhone ? 'border-[#E53E3E]' : 'border-slate-200'
                    )}
                  />
                  {fieldErrors.guestPhone && <p className="text-xs text-[#E53E3E]">{fieldErrors.guestPhone}</p>}
                </div>

                <div className="space-y-1 min-[1680px]:space-y-1.5">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">Ghi chú</label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Nhập ghi chú"
                    className="w-full h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:border-[#064343] focus:ring-1 focus:ring-[#064343]"
                  />
                </div>
              </>
            )}
          </div>
        </section>

        {/* Section 2: Thông tin vé ngày */}
        <section className="space-y-3.5 min-[1680px]:space-y-4">
          <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 flex items-center justify-between gap-2 mr-2 sm:mr-5">
            <h3 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
              THÔNG TIN VÉ NGÀY
            </h3>
          </div>

          <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
            <div className="space-y-1 min-[1680px]:space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                Loại vé <span className="text-red-500">*</span>
              </label>
              <Select
                value={selectedTicketCode}
                onValueChange={(val) => {
                  setSelectedTicketCode(val);
                  setFieldErrors((prev) => ({ ...prev, ticketType: undefined }));
                }}
              >
                <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] bg-slate-50 border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[13.5px] text-[#202939]">
                  <SelectValue placeholder="Chọn loại vé" />
                </SelectTrigger>
                <SelectContent>
                  {ticketCatalog.map((item) => (
                    <SelectItem key={item.code} value={item.code}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedTicketType?.description && (
                <p className="text-[11px] min-[1680px]:text-[11.5px] text-[#64748B] truncate" title={selectedTicketType.description}>
                  {selectedTicketType.description}
                </p>
              )}
            </div>

            <div className="space-y-1 min-[1680px]:space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                Ngày hiệu lực <span className="text-red-500">*</span>
              </label>
              <DatePicker
                value={ticketDate}
                onChange={(val) => {
                  const nextDate = val && val >= todayStr ? val : todayStr;
                  setTicketDate(nextDate);
                  setFieldErrors((prev) => ({ ...prev, ticketDate: undefined }));
                }}
                disabledDays={(date) => format(date, 'yyyy-MM-dd') < todayStr}
                className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[13.5px]"
              />
              {fieldErrors.ticketDate && <p className="text-xs text-[#E53E3E]">{fieldErrors.ticketDate}</p>}
            </div>

            <div className="space-y-1 min-[1680px]:space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                Số lượng vé <span className="text-red-500">*</span>
              </label>
              <div
                className={cn(
                  'flex items-center h-[38px] min-[1680px]:h-[42px] bg-slate-50 border rounded-[8px] focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] overflow-hidden',
                  fieldErrors.quantity ? 'border-[#E53E3E]' : 'border-slate-200'
                )}
              >
                <input
                  type="text"
                  inputMode="numeric"
                  value={quantity === 0 ? '' : quantity}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/\D/g, '');
                    const parsed = raw ? Math.min(100, Number(raw)) : 0;
                    setQuantity(parsed);
                    if (fieldErrors.quantity) setFieldErrors((prev) => ({ ...prev, quantity: undefined }));
                  }}
                  placeholder="Nhập số lượng vé"
                  className="w-full h-full px-3 min-[1680px]:px-3.5 bg-transparent text-[13px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#94A3B8] focus:outline-none"
                />
                <div className="flex items-center gap-2 min-[1680px]:gap-2.5 pr-3 min-[1680px]:pr-3.5 shrink-0">
                  <NumberStepper
                    onIncrement={() => {
                      setQuantity((prev) => Math.min(100, (prev || 0) + 1));
                      if (fieldErrors.quantity) setFieldErrors((prev) => ({ ...prev, quantity: undefined }));
                    }}
                    onDecrement={() => {
                      setQuantity((prev) => Math.max(1, (prev || 1) - 1));
                      if (fieldErrors.quantity) setFieldErrors((prev) => ({ ...prev, quantity: undefined }));
                    }}
                  />
                  <span className="w-[1px] h-4 bg-[#CDD5DF]" />
                  <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">Vé</span>
                </div>
              </div>
              {fieldErrors.quantity && <p className="text-xs text-[#E53E3E]">{fieldErrors.quantity}</p>}
            </div>

            <div className="space-y-1 min-[1680px]:space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">Xuất vé</label>
              <div
                role="checkbox"
                aria-checked={isGrouped}
                tabIndex={0}
                onClick={() => setIsGrouped((prev) => !prev)}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    setIsGrouped((prev) => !prev);
                  }
                }}
                className="w-full h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 rounded-[8px] border border-slate-200 bg-slate-50 flex items-center justify-between gap-3 cursor-pointer select-none"
              >
                <span className="text-[13px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate">
                  {isGrouped ? 'Xuất một vé' : 'Xuất vé lẻ'}
                </span>
                <div className="shrink-0 flex items-center" onClick={(e) => e.stopPropagation()}>
                  <Checkbox checked={isGrouped} onCheckedChange={setIsGrouped} />
                </div>
              </div>
            </div>

            <StaffPerformerSelect
              label="Nhân viên bán"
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

            {customerType === 'MEMBER' && (
              <div className="space-y-1 min-[1680px]:space-y-1.5">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">Ghi chú</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Nhập ghi chú"
                  className="w-full h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:border-[#064343] focus:ring-1 focus:ring-[#064343]"
                />
              </div>
            )}
          </div>
        </section>

        {/* Section 3: Giá & Thuế VAT */}
        <section className="space-y-3.5 min-[1680px]:space-y-4">
          <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 flex flex-wrap items-center justify-between gap-3 mr-2 sm:mr-5">
            <h3 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
              GIÁ &amp; THANH TOÁN
            </h3>
            <label
              className={cn(
                'flex items-center gap-2 min-[1680px]:gap-2.5 text-[12px] min-[1680px]:text-[12.5px] font-medium select-none',
                baseAmount <= 0 ? 'text-slate-400 cursor-not-allowed' : 'text-[#202939] cursor-pointer'
              )}
            >
              <span>Áp dụng VAT</span>
              <Switch
                checked={effectiveApplyVat}
                onCheckedChange={setApplyVat}
                disabled={baseAmount <= 0}
              />
            </label>
          </div>

          <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
            {effectiveApplyVat ? (
              <>
                <FormReadOnlyField
                  label="Giá trước VAT"
                  labelRight={
                    <span className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] truncate">
                      Giá vé: {baseAmount.toLocaleString('vi-VN')} đ
                    </span>
                  }
                  value={preVatAmount.toLocaleString('vi-VN')}
                  suffix="VND"
                />

                <div className="space-y-1 min-[1680px]:space-y-1.5">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">Thuế VAT</label>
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
                  label="Tiền VAT"
                  value={vatAmount.toLocaleString('vi-VN')}
                  suffix="VND"
                />

                <FormReadOnlyField
                  label="Tổng thanh toán"
                  value={totalAmount.toLocaleString('vi-VN')}
                  suffix="VND"
                  highlight
                />
              </>
            ) : (
              <>
                <FormReadOnlyField
                  label="Giá vé"
                  labelRight={
                    <span className="text-[12px] text-[#64748B] truncate">
                      {safeQuantity} x {unitPrice === 0 ? 'Miễn phí' : `${unitPrice.toLocaleString('vi-VN')} đ`}
                    </span>
                  }
                  value={baseAmount === 0 ? '0' : baseAmount.toLocaleString('vi-VN')}
                  suffix="VND"
                />

                <FormReadOnlyField
                  label="Thuế VAT"
                  value="0%"
                />

                <FormReadOnlyField
                  label="Tiền VAT"
                  value="0"
                  suffix="VND"
                />

                <FormReadOnlyField
                  label="Tổng thanh toán"
                  value={totalAmount.toLocaleString('vi-VN')}
                  suffix="VND"
                  highlight
                />
              </>
            )}
          </div>
        </section>
      </ContractOperationShell>

      <OperationPaymentDialog
        open={paymentDialogOpen}
        onOpenChange={(nextOpen) => {
          setPaymentDialogOpen(nextOpen);
          if (!nextOpen) {
            setPaymentData(null);
            setPendingCheckout(null);
          }
        }}
        title="Xác nhận bán vé ngày"
        subtitle={`Xuất ${isGrouped ? `1 phiếu gộp (${safeQuantity} vé)` : `${safeQuantity} phiếu vé`} cho ${displayCustomerName}`}
        summaryItems={summaryItems}
        totalAmount={totalAmount}
        isSubmitting={isSubmitting}
        paymentData={paymentData}
        onConfirm={handleConfirmPayment}
        onResetPaymentData={() => setPaymentData(null)}
        onDeferClose={() => {
          const invCode = pendingCheckout?.invoiceNumber;
          const msg = invCode
            ? `Đơn #${invCode} đang chờ thanh toán VietQR.`
            : 'Đơn vé đang chờ thanh toán VietQR.';
          setPaymentDialogOpen(false);
          setPaymentData(null);
          setPendingCheckout(null);
          if (onNotify) onNotify('success', msg);
          else showFlashToast('success', msg);
          invalidateRelatedCaches();
          handleReset();
          onSaleCompleted?.();
        }}
        onPaymentSuccess={() => {
          const confirmedInvoice = pendingCheckout?.invoiceNumber;
          setPaymentDialogOpen(false);
          setPaymentData(null);
          setPendingCheckout(null);
          invalidateRelatedCaches();
          const msg = confirmedInvoice
            ? `Thanh toán VietQR thành công (#${confirmedInvoice})!`
            : 'Thanh toán VietQR thành công!';
          if (onNotify) onNotify('success', msg);
          else showFlashToast('success', msg);
          handleReset();
          onSaleCompleted?.();
        }}
      />
    </>
  );
}

export default DayTicketSaleForm;
