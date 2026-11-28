'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Banknote,
  Check,
  Clock,
  Dumbbell,
  Loader2,
  QrCode,
  RefreshCw,
  Search,
  User,
  X,
} from 'lucide-react';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { adminMemberService, paymentService } from '@/lib/api';
import { formatDate, formatVND } from '@/lib/utils/formatters';
import { formatSalaryNumber } from '@/lib/utils';
import { DatePicker } from '@/components/ui';
import { GatewayPaymentPanel } from '@/components/shared/GatewayPaymentPanel';
import { cn } from '@/lib/utils';
import type { MemberPackageDetail, MemberSummary, RenewPackageRequest } from '@/types/member';
import type { PaymentGatewayInfo, PaymentMethod, PaymentNotificationPayload } from '@/types/payment';
import { getErrorMessage } from '@/lib/utils/error-helper';

interface PackageRenewFormProps {
  onSuccess?: () => void;
  preselectedMemberId?: string;
  preselectedPackageId?: string;
}

export function PackageRenewForm({
  onSuccess,
  preselectedMemberId,
  preselectedPackageId,
}: PackageRenewFormProps) {
  const queryClient = useQueryClient();

  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [selectedMemberId, setSelectedMemberId] = useState<string>(preselectedMemberId || '');
  const [selectedPackageId, setSelectedPackageId] = useState<string>(preselectedPackageId || '');
  const [ticketCode, setTicketCode] = useState<string>('');
  const [renewalType, setRenewalType] = useState<'FROM_OLD_EXPIRY' | 'FROM_TODAY'>('FROM_OLD_EXPIRY');
  const [extensionMonths, setExtensionMonths] = useState<number | ''>(1);
  const [extensionDays, setExtensionDays] = useState<number>(0);
  const [extensionDate, setExtensionDate] = useState<string>(todayStr);
  const [discountPercent, setDiscountPercent] = useState<number | ''>(0);
  const [discountAmount, setDiscountAmount] = useState<number | ''>(0);
  const [additionalSessions, setAdditionalSessions] = useState<number>(0);
  const [renewPrice, setRenewPrice] = useState<number | ''>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>('VIETQR');
  const [cashGiven, setCashGiven] = useState<number | ''>('');
  const [cashError, setCashError] = useState<string | null>(null);
  const [note, setNote] = useState<string>('');

  const [pendingPayment, setPendingPayment] = useState<PaymentGatewayInfo | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Search member combobox
  const [memberSearch, setMemberSearch] = useState('');
  const [isMemberDropdownOpen, setIsMemberDropdownOpen] = useState(false);

  // Lookup members
  const { data: membersData, isLoading: isLoadingMembers } = useQuery({
    queryKey: ['admin-members-renew-lookup', memberSearch],
    queryFn: async () => {
      const res = await adminMemberService.list({ search: memberSearch.trim() || undefined, pageSize: 30 });
      return res.data;
    },
  });

  const memberList: MemberSummary[] = useMemo(() => {
    if (!membersData) return [];
    if (Array.isArray(membersData)) return membersData;
    return (membersData as { items?: MemberSummary[] }).items || [];
  }, [membersData]);

  const selectedMember = useMemo(() => {
    if (!selectedMemberId) return null;
    return memberList.find((m) => m.id === selectedMemberId) || null;
  }, [selectedMemberId, memberList]);

  // Fetch active packages of selected member
  const { data: memberPackagesData, isLoading: isLoadingMemberPackages } = useQuery({
    queryKey: ['admin-member-active-packages', selectedMemberId],
    queryFn: async () => {
      if (!selectedMemberId) return [];
      const res = await adminMemberService.packages(selectedMemberId);
      return res.data || [];
    },
    enabled: Boolean(selectedMemberId),
  });

  const memberPackages: MemberPackageDetail[] = useMemo(() => {
    if (!memberPackagesData) return [];
    return Array.isArray(memberPackagesData) ? memberPackagesData : [];
  }, [memberPackagesData]);

  // Auto-select package if member only has 1 or preselected
  useEffect(() => {
    if (memberPackages.length > 0) {
      if (preselectedPackageId) {
        const found = memberPackages.find((p) => p.id === preselectedPackageId || p.packageId === preselectedPackageId);
        if (found) {
          setSelectedPackageId(found.id);
          setRenewPrice(found.price || 0);
          return;
        }
      }
      if (!selectedPackageId) {
        setSelectedPackageId(memberPackages[0].id);
        setRenewPrice(memberPackages[0].price || 0);
      }
    }
  }, [memberPackages, preselectedPackageId, selectedPackageId]);

  const selectedPackage = useMemo(() => {
    if (!selectedPackageId) return null;
    return memberPackages.find((p) => p.id === selectedPackageId) || null;
  }, [selectedPackageId, memberPackages]);

  // Tính ngày hết hạn mới (dự kiến)
  const newEndDate = useMemo(() => {
    if (!selectedPackage) return '';
    const curEnd = new Date(selectedPackage.endDate).getTime();
    const now = Date.now();
    const baseTime =
      renewalType === 'FROM_TODAY'
        ? now
        : !isNaN(curEnd) && curEnd > now
        ? curEnd
        : now;

    const totalDays =
      (extensionMonths ? Number(extensionMonths) * 30 : 0) +
      (extensionDays ? Number(extensionDays) : 0);

    const nextDate = new Date(baseTime + (totalDays || 30) * 24 * 60 * 60 * 1000);
    const ey = nextDate.getFullYear();
    const em = String(nextDate.getMonth() + 1).padStart(2, '0');
    const ed = String(nextDate.getDate()).padStart(2, '0');
    return `${ey}-${em}-${ed}`;
  }, [selectedPackage, extensionDays, extensionMonths, renewalType]);

  const finalPayable = useMemo(() => {
    const p = typeof renewPrice === 'number' ? renewPrice : 0;
    const d = typeof discountAmount === 'number' ? discountAmount : 0;
    return Math.max(0, p - d);
  }, [renewPrice, discountAmount]);

  // Tiền thừa tiền mặt
  const changeAmount = useMemo(() => {
    if (cashGiven === '' || finalPayable <= 0) return 0;
    return Number(cashGiven) - finalPayable;
  }, [cashGiven, finalPayable]);

  const quickCashOptions = useMemo(() => {
    if (finalPayable <= 0) return [];
    const options: number[] = [finalPayable];
    const roundNext100k = Math.ceil(finalPayable / 100000) * 100000;
    if (roundNext100k > finalPayable && !options.includes(roundNext100k)) options.push(roundNext100k);
    const roundNext500k = Math.ceil(finalPayable / 500000) * 500000;
    if (roundNext500k > finalPayable && !options.includes(roundNext500k)) options.push(roundNext500k);
    return options;
  }, [finalPayable]);

  const handleGatewayPaid = useCallback(
    (payload: PaymentNotificationPayload) => {
      setPendingPayment(null);
      setToastMessage({ type: 'success', text: 'Gia hạn gói tập thành công qua VietQR!' });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-active-packages'] });
      onSuccess?.();
    },
    [queryClient, onSuccess]
  );

  const handleGatewayCancelled = useCallback(
    (payload?: Partial<PaymentNotificationPayload>) => {
      const orderCode = payload?.orderCode || pendingPayment?.orderCode;
      if (orderCode) {
        paymentService.cancel(orderCode).catch(() => {});
      }
      setPendingPayment(null);
      setToastMessage({
        type: 'error',
        text: payload?.status === 'EXPIRED' ? 'Mã QR đã hết hạn.' : 'Đã hủy giao dịch gia hạn.',
      });
    },
    [pendingPayment]
  );

  const handleSubmit = async () => {
    if (!selectedMemberId) {
      setToastMessage({ type: 'error', text: 'Vui lòng chọn hội viên.' });
      return;
    }
    if (!selectedPackageId) {
      setToastMessage({ type: 'error', text: 'Vui lòng chọn gói tập cần gia hạn.' });
      return;
    }
    if (extensionDays <= 0 && additionalSessions <= 0 && (!extensionMonths || Number(extensionMonths) <= 0)) {
      setToastMessage({ type: 'error', text: 'Vui lòng nhập số tháng, số ngày hoặc số buổi gia hạn.' });
      return;
    }
    if (finalPayable < 0) {
      setToastMessage({ type: 'error', text: 'Giá gia hạn không hợp lệ.' });
      return;
    }
    if (!paymentMethod) {
      setToastMessage({ type: 'error', text: 'Vui lòng chọn phương thức thanh toán.' });
      return;
    }
    if (paymentMethod === 'CASH') {
      if (cashGiven === '' || Number(cashGiven) < finalPayable) {
        setCashError('Số tiền khách đưa chưa đủ để thanh toán.');
        return;
      }
    }

    setCashError(null);
    setIsSubmitting(true);

    const payload: RenewPackageRequest = {
      packageId: selectedPackageId,
      extensionDays: extensionDays > 0 ? extensionDays : undefined,
      extensionMonths: typeof extensionMonths === 'number' && extensionMonths > 0 ? extensionMonths : undefined,
      additionalSessions: additionalSessions > 0 ? additionalSessions : undefined,
      price: finalPayable,
      paymentMethod,
      note: note.trim() || undefined,
      ticketCode: ticketCode.trim() || undefined,
      renewalType,
      extensionDate: extensionDate || undefined,
      discountPercent: typeof discountPercent === 'number' && discountPercent > 0 ? discountPercent : undefined,
      discountAmount: typeof discountAmount === 'number' && discountAmount > 0 ? discountAmount : undefined,
    };

    try {
      const res = await adminMemberPackageService.renewPackage(selectedMemberId, payload);
      const created = res.data;

      if (created?.paymentInfo) {
        setPendingPayment(created.paymentInfo);
        setToastMessage({
          type: 'success',
          text: `Đã tạo giao dịch gia hạn #${created.paymentInfo.orderCode}. Vui lòng quét mã QR.`,
        });
        return;
      }

      setToastMessage({ type: 'success', text: 'Gia hạn gói tập thành công!' });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-active-packages'] });
      onSuccess?.();
    } catch (err: unknown) {
      const msg = getErrorMessage(err) || 'Gia hạn gói tập thất bại. Vui lòng thử lại.';
      setToastMessage({ type: 'error', text: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full flex-1 flex flex-col min-h-[calc(100vh-140px)]">
      {toastMessage && (
        <div
          className={cn(
            'fixed top-3.5 md:top-4 left-1/2 lg:left-[calc(50%+130px)] -translate-x-1/2 z-[100] max-w-[90vw] md:max-w-[560px] w-auto pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200 p-3.5 rounded-[10px] text-[13.5px] font-medium flex items-center justify-between gap-3 shadow-lg border',
            toastMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          )}
        >
          <span>{toastMessage.text}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="w-full flex-1 flex flex-col lg:flex-row gap-4 items-stretch min-h-full">
        {/* Cột trái: Form gia hạn */}
        <div className="relative flex-1 min-w-0 bg-white rounded-[12px] p-5 sm:p-6 2xl:p-[28px_32px] border border-[#E2E8F0] shadow-xs overflow-hidden flex flex-col justify-between min-h-full">
          <div className="space-y-7">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-2">
              <div className="relative flex items-center">
                <div className="absolute -left-5 sm:-left-6 2xl:-left-[32px] top-1/2 -translate-y-1/2 w-[4px] h-[22px] 2xl:h-[24px] bg-[#064343] rounded-none pointer-events-none" />
                <h2 className="text-[18px] 2xl:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
                  Gia hạn gói tập
                </h2>
              </div>
            </div>

            {/* Khối 1: Thông tin hội viên & Gói tập */}
            <section className="bg-white">
              <div className="border-b border-[#F1F5F9] pb-2.5 mb-5 flex items-center justify-between gap-2">
                <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  THÔNG TIN HỘI VIÊN &amp; GÓI TẬP HIỆN TẠI
                </h4>
              </div>

              <div className="px-1 sm:px-3 space-y-4">
                <div className="space-y-1.5 relative">
                  <label className="text-[13px] font-medium text-[#202939] flex items-center gap-1">
                    Hội viên cần gia hạn <span className="text-[#EE0033]">*</span>
                  </label>
                  {selectedMember ? (
                    <div className="h-[42px] px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 truncate">
                        <div className="w-6 h-6 rounded-full bg-[#064343]/10 text-[#064343] flex items-center justify-center font-bold text-[11px]">
                          {selectedMember.fullName.charAt(0)}
                        </div>
                        <span className="text-[14px] font-semibold text-[#0F172A]">
                          {selectedMember.fullName}
                        </span>
                        <span className="text-[12px] text-[#64748B]">
                          ({selectedMember.memberCode} {selectedMember.phoneNumber && `· ${selectedMember.phoneNumber}`})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMemberId('');
                          setSelectedPackageId('');
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded-full hover:bg-slate-200 transition-colors cursor-pointer"
                        title="Chọn lại hội viên"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="relative">
                      <div className="h-[42px] px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] transition-colors">
                        <Search className="w-4 h-4 text-[#64748B] shrink-0" />
                        <input
                          type="text"
                          value={memberSearch}
                          onChange={(e) => {
                            setMemberSearch(e.target.value);
                            setIsMemberDropdownOpen(true);
                          }}
                          onFocus={() => setIsMemberDropdownOpen(true)}
                          placeholder="Tìm theo tên, số điện thoại hoặc mã hội viên..."
                          className="w-full bg-transparent text-[13.5px] text-[#0F172A] placeholder:text-[#94A3B8] outline-none"
                        />
                        {isLoadingMembers && <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />}
                      </div>

                      {isMemberDropdownOpen && (
                        <>
                          <div className="fixed inset-0 z-20" onClick={() => setIsMemberDropdownOpen(false)} />
                          <div className="absolute left-0 right-0 top-[48px] z-30 max-h-[220px] overflow-y-auto bg-white border border-[#E2E8F0] rounded-[8px] shadow-lg divide-y divide-slate-100">
                            {memberList.length === 0 ? (
                              <div className="p-3 text-center text-[12.5px] text-[#64748B]">
                                Không tìm thấy hội viên phù hợp.
                              </div>
                            ) : (
                              memberList.map((m) => (
                                <div
                                  key={m.id}
                                  onClick={() => {
                                    setSelectedMemberId(m.id);
                                    setSelectedPackageId('');
                                    setIsMemberDropdownOpen(false);
                                  }}
                                  className="p-2.5 px-3 hover:bg-[#F0F5F5] cursor-pointer flex items-center justify-between text-[13px] transition-colors"
                                >
                                  <div>
                                    <p className="font-semibold text-[#0F172A]">{m.fullName}</p>
                                    <p className="text-[11.5px] text-[#64748B]">
                                      {m.memberCode} · {m.phoneNumber || 'Chưa có SĐT'}
                                    </p>
                                  </div>
                                  <span className="text-[11.5px] text-[#064343] font-medium">Chọn</span>
                                </div>
                              ))
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Danh sách gói tập của hội viên */}
                {selectedMemberId && (
                  <div className="space-y-1.5 pt-1">
                    <label className="text-[13px] font-medium text-[#202939] flex items-center gap-1">
                      Gói tập cần gia hạn <span className="text-[#EE0033]">*</span>
                    </label>
                    {isLoadingMemberPackages ? (
                      <div className="p-4 bg-slate-50 rounded-[8px] text-center text-[13px] text-[#64748B] flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />
                        <span>Đang tải danh sách gói của hội viên...</span>
                      </div>
                    ) : memberPackages.length === 0 ? (
                      <div className="p-4 bg-amber-50 border border-amber-200 rounded-[8px] text-[13px] text-amber-800">
                        Hội viên này hiện chưa có gói tập nào để gia hạn.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {memberPackages.map((pkg) => {
                          const isSelected = selectedPackageId === pkg.id;
                          return (
                            <div
                              key={pkg.id}
                              onClick={() => {
                                setSelectedPackageId(pkg.id);
                                setRenewPrice(pkg.price || 0);
                              }}
                              className={cn(
                                'p-3 rounded-[8px] border transition-all cursor-pointer flex flex-col justify-between text-left select-none',
                                isSelected
                                  ? 'border-[#064343] bg-[#F0F5F5] ring-1 ring-[#064343]'
                                  : 'border-slate-200 bg-white hover:border-slate-300'
                              )}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span className="font-bold text-[13.5px] text-[#0F172A] leading-tight">
                                  {pkg.packageName}
                                </span>
                                {isSelected && <Check className="w-4 h-4 text-[#064343]" />}
                              </div>
                              <div className="mt-2 pt-1 border-t border-slate-100 flex items-center justify-between text-[11.5px] text-[#64748B]">
                                <span>Hết hạn: {formatDate(pkg.endDate)}</span>
                                <span className="font-bold text-[#064343]">{formatVND(pkg.price)}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* Khối 2: Thông tin gia hạn */}
            <section className="bg-white">
              <div className="border-b border-[#F1F5F9] pb-2.5 mb-5 flex items-center justify-between gap-2">
                <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  THÔNG TIN GIA HẠN
                </h4>
              </div>

              <div className="px-1 sm:px-3 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-5 gap-y-4">
                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939]">
                      Mã phiếu gia hạn
                    </label>
                    <input
                      type="text"
                      value={ticketCode}
                      onChange={(e) => setTicketCode(e.target.value)}
                      placeholder="Tự sinh (GH-...)"
                      className="w-full h-[42px] px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[13.5px] text-[#0F172A] placeholder:text-[#94A3B8] outline-none focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343] transition-colors font-mono"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939]">
                      Loại gia hạn
                    </label>
                    <select
                      value={renewalType}
                      onChange={(e) => setRenewalType(e.target.value as 'FROM_OLD_EXPIRY' | 'FROM_TODAY')}
                      className="w-full h-[42px] px-3.5 bg-white border border-slate-200 rounded-[8px] text-[13.5px] text-[#0F172A] font-medium outline-none focus:border-[#064343] focus:ring-1 focus:ring-[#064343] transition-colors cursor-pointer"
                    >
                      <option value="FROM_OLD_EXPIRY">Từ ngày hết hạn cũ (Chuẩn)</option>
                      <option value="FROM_TODAY">Từ hôm nay (Dời mới)</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939] flex items-center gap-1">
                      Ngày thực hiện <span className="text-[#EE0033]">*</span>
                    </label>
                    <DatePicker
                      value={extensionDate}
                      onChange={(val) => setExtensionDate(val || todayStr)}
                      className="w-full h-[42px]"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939]">
                      Số tháng gia hạn thêm
                    </label>
                    <div className="h-[42px] px-3.5 bg-white border border-slate-200 rounded-[8px] flex items-center focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                      <input
                        type="number"
                        min={0}
                        value={extensionMonths === '' ? '' : extensionMonths}
                        onChange={(e) => {
                          const val = e.target.value;
                          setExtensionMonths(val === '' ? '' : Math.max(0, Number(val)));
                        }}
                        className="w-full bg-transparent text-[14px] font-bold text-[#0F172A] outline-none"
                      />
                      <span className="text-[12.5px] text-[#64748B] font-medium ml-2">tháng</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939]">
                      Số ngày gia hạn thêm
                    </label>
                    <div className="h-[42px] px-3.5 bg-white border border-slate-200 rounded-[8px] flex items-center focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                      <input
                        type="number"
                        min={0}
                        value={extensionDays || ''}
                        onChange={(e) => setExtensionDays(Math.max(0, Number(e.target.value)))}
                        className="w-full bg-transparent text-[14px] font-bold text-[#0F172A] outline-none"
                      />
                      <span className="text-[12.5px] text-[#64748B] font-medium ml-2">ngày</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939]">
                      Số buổi thêm (gói buổi)
                    </label>
                    <div className="h-[42px] px-3.5 bg-white border border-slate-200 rounded-[8px] flex items-center focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                      <input
                        type="number"
                        min={0}
                        value={additionalSessions || ''}
                        onChange={(e) => setAdditionalSessions(Math.max(0, Number(e.target.value)))}
                        placeholder="0"
                        className="w-full bg-transparent text-[14px] font-bold text-[#0F172A] outline-none"
                      />
                      <span className="text-[12.5px] text-[#64748B] font-medium ml-2">buổi</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939] flex items-center gap-1">
                      Giá gia hạn <span className="text-[#EE0033]">*</span>
                    </label>
                    <div className="h-[42px] px-3.5 bg-white border border-slate-200 rounded-[8px] flex items-center focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={renewPrice === '' ? '' : formatSalaryNumber(Number(renewPrice))}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/\D/g, '');
                          setRenewPrice(raw === '' ? '' : Number(raw));
                        }}
                        className="w-full bg-transparent text-[14px] font-bold text-[#064343] outline-none"
                      />
                      <span className="text-[12.5px] font-bold text-[#064343] ml-2">VND</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939]">
                      Chiết khấu / Giảm giá
                    </label>
                    <div className="h-[42px] px-3.5 bg-white border border-slate-200 rounded-[8px] flex items-center focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={discountAmount === '' ? '' : formatSalaryNumber(Number(discountAmount))}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/\D/g, '');
                          setDiscountAmount(raw === '' ? '' : Number(raw));
                        }}
                        placeholder="0"
                        className="w-full bg-transparent text-[14px] font-bold text-emerald-700 outline-none"
                      />
                      <span className="text-[12.5px] font-bold text-emerald-700 ml-2">VND</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939]">Ghi chú gia hạn</label>
                    <div className="h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center transition-colors focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                      <input
                        type="text"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Nhập ghi chú gia hạn..."
                        className="w-full bg-transparent text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Cột phải: Card thanh toán chuẩn form đăng ký */}
        <aside className="w-full lg:w-[460px] xl:w-[500px] 2xl:w-[540px] shrink-0 bg-white rounded-[12px] border border-[#E2E8F0] shadow-xs flex flex-col justify-between overflow-hidden">
          <div>
            {/* Khối 1: Thông tin hóa đơn */}
            <div className="pt-5 px-5 sm:px-6 pb-5">
              <div className="relative flex items-center">
                <div className="absolute -left-5 sm:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-[22px] 2xl:h-[24px] bg-[#064343] rounded-none pointer-events-none" />
                <h3 className="text-[20px] 2xl:text-[22px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
                  Thông tin hóa đơn
                </h3>
              </div>

              <div className="pt-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] text-[#64748B]">Hội viên</span>
                  <span className="text-[14px] font-medium text-[#202939] text-right truncate max-w-[260px]">
                    {selectedMember ? selectedMember.fullName : 'Chưa chọn'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] text-[#64748B]">Gói tập gia hạn</span>
                  <span className="text-[14px] font-medium text-[#202939] text-right truncate max-w-[260px]">
                    {selectedPackage ? selectedPackage.packageName : 'Chưa chọn'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] text-[#64748B]">Hạn gói hiện tại</span>
                  <span className="text-[14px] font-medium text-[#202939]">
                    {selectedPackage ? formatDate(selectedPackage.endDate) : 'Chưa chọn'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] text-[#64748B]">Thời gian cộng thêm</span>
                  <span className="text-[14px] font-semibold text-[#064343]">
                    {extensionMonths ? `${extensionMonths} tháng ` : ''}
                    {extensionDays ? `${extensionDays} ngày` : ''}
                    {!extensionMonths && !extensionDays ? '30 ngày' : ''}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] text-[#64748B]">Hết hạn mới (dự kiến)</span>
                  <span className="text-[14px] font-bold text-[#064343]">
                    {newEndDate ? formatDate(newEndDate) : 'Chưa chọn'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] text-[#64748B]">Giá gia hạn</span>
                  <span className="text-[14px] font-medium text-[#202939]">
                    {formatSalaryNumber(renewPrice || 0)} ₫
                  </span>
                </div>

                {Number(discountAmount) > 0 && (
                  <div className="flex items-center justify-between gap-3 text-emerald-700">
                    <span className="text-[13px]">Giảm giá</span>
                    <span className="text-[14px] font-medium">
                      -{formatSalaryNumber(Number(discountAmount))} ₫
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Line thụt vào giữa Khối 1 và Khối 2 */}
            <div className="px-5 sm:px-6">
              <div className="border-b-[1.5px] border-dashed border-[#E2E8F0]" />
            </div>

            {/* Khối 2: Phương thức thanh toán */}
            <div className="pt-5 px-5 sm:px-6 pb-5">
              <div className="relative flex items-center">
                <div className="absolute -left-5 sm:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-[22px] 2xl:h-[24px] bg-[#064343] rounded-none pointer-events-none" />
                <h3 className="text-[20px] 2xl:text-[22px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
                  Phương thức thanh toán
                </h3>
              </div>

              <div className="pt-4 space-y-4">
                {pendingPayment ? (
                  <GatewayPaymentPanel
                    paymentInfo={pendingPayment}
                    onPaid={handleGatewayPaid}
                    onCancelled={handleGatewayCancelled}
                  />
                ) : (
                  <>
                    <div className="space-y-2.5">
                      {[
                        {
                          value: 'VIETQR',
                          title: 'Chuyển khoản VietQR',
                          desc: 'Quét mã VietQR qua PayOS, kích hoạt ngay',
                          Icon: QrCode,
                        },
                        {
                          value: 'CASH',
                          title: 'Tiền mặt tại quầy',
                          desc: 'Thu tiền trực tiếp tại quầy lễ tân',
                          Icon: Banknote,
                        },
                      ].map((opt) => {
                        const isSelected = paymentMethod === opt.value;
                        const Icon = opt.Icon;
                        return (
                          <div
                            key={opt.value}
                            onClick={() => {
                              setPaymentMethod(opt.value as PaymentMethod);
                              setCashError(null);
                            }}
                            className={cn(
                              'w-full p-3 rounded-[10px] border border-[#E2E8F0] transition-all cursor-pointer flex items-center justify-between gap-3 text-left select-none',
                              isSelected
                                ? 'bg-[#F0F5F5] hover:bg-[#E3EDED] shadow-2xs'
                                : 'bg-white hover:border-[#CBD5E1] hover:bg-[#F8FAFC]'
                            )}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={cn(
                                  'w-9 h-9 rounded-[8px] flex items-center justify-center shrink-0 transition-colors',
                                  isSelected
                                    ? 'bg-white shadow-2xs text-[#064343]'
                                    : 'bg-slate-100/80 text-slate-500'
                                )}
                              >
                                <Icon className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-[13.5px] font-semibold text-[#0F172A] leading-tight">
                                  {opt.title}
                                </p>
                                <p className="text-[11.5px] text-[#64748B] truncate mt-0.5">
                                  {opt.desc}
                                </p>
                              </div>
                            </div>
                            <span
                              className={cn(
                                'w-4 h-4 rounded-full flex items-center justify-center shrink-0 transition-colors',
                                isSelected
                                  ? 'border-[2px] border-[#064343] bg-white'
                                  : 'border border-[#CBD5E1] bg-white'
                              )}
                            >
                              {isSelected && <span className="w-2 h-2 rounded-full bg-[#064343]" />}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {paymentMethod === 'CASH' && (
                      <div className="pt-1 space-y-3.5">
                        <div className="flex flex-col gap-1.5 min-w-0">
                          <label className="text-[13px] font-medium text-[#202939] flex items-center gap-1">
                            Tiền khách đưa <span className="text-[#EE0033]">*</span>
                          </label>
                          <div
                            className={cn(
                              'h-[42px] px-3.5 bg-white border rounded-[8px] flex items-center transition-colors',
                              cashError
                                ? 'border-[#EE464C] bg-[#FFF5F5]'
                                : 'border-slate-200 focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                            )}
                          >
                            <input
                              type="text"
                              inputMode="numeric"
                              value={cashGiven === '' ? '' : formatSalaryNumber(Number(cashGiven))}
                              onChange={(e) => {
                                const raw = e.target.value.replace(/\D/g, '');
                                setCashGiven(raw === '' ? '' : Number(raw));
                                setCashError(null);
                              }}
                              placeholder="0"
                              className="w-full bg-transparent text-[15px] font-bold text-[#064343] placeholder:text-[#94A3B8] placeholder:font-normal outline-none"
                            />
                            <span className="text-[12.5px] font-bold text-[#064343] ml-2 shrink-0 select-none">
                              VND
                            </span>
                          </div>
                          {cashError && (
                            <p className="text-[12px] text-[#EE464C] leading-none mt-0.5">{cashError}</p>
                          )}

                          {quickCashOptions.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2 pt-0.5">
                              {quickCashOptions.map((amt) => (
                                <button
                                  key={amt}
                                  type="button"
                                  onClick={() => {
                                    setCashGiven(amt);
                                    setCashError(null);
                                  }}
                                  className={cn(
                                    'h-[32px] px-3.5 rounded-[8px] text-[12.5px] leading-none font-medium transition-colors cursor-pointer select-none inline-flex items-center justify-center',
                                    cashGiven === amt
                                      ? 'bg-[#064343] text-white'
                                      : 'bg-[#F0F5F5] text-[#334155] hover:bg-[#E3EDED] hover:text-[#064343]'
                                  )}
                                >
                                  {formatSalaryNumber(amt)} ₫
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col gap-1.5 min-w-0">
                          <label className="text-[13px] font-medium text-[#202939]">
                            Tiền thừa trả khách
                          </label>
                          <div className="h-[42px] px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center">
                            <input
                              type="text"
                              readOnly
                              tabIndex={-1}
                              value={
                                cashGiven !== '' && Number(cashGiven) >= finalPayable
                                  ? formatSalaryNumber(changeAmount)
                                  : '0'
                              }
                              className="w-full bg-transparent text-[15px] font-bold text-[#064343] outline-none cursor-default select-none"
                            />
                            <span className="text-[12.5px] font-bold text-[#064343] ml-2 shrink-0 select-none">
                              VND
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Line thụt vào giữa Khối 2 và Khối 3 */}
            <div className="px-5 sm:px-6">
              <div className="border-b-[1.5px] border-dashed border-[#E2E8F0]" />
            </div>
          </div>

          {/* Khối 3: Tổng thanh toán & buttons */}
          <div className="p-5 sm:p-6 pt-4 mt-auto">
            <div className="mb-5 flex items-center justify-between gap-3">
              <span className="text-[14px] font-medium text-[#64748B]">Tổng thanh toán</span>
              <span className="text-[18px] font-bold text-[#064343] leading-none">
                {formatSalaryNumber(finalPayable)} ₫
              </span>
            </div>

            {pendingPayment ? (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleGatewayCancelled()}
                  className="h-[42px] px-4 bg-[#064343] hover:bg-[#053737] text-white text-[14px] font-medium rounded-[8px] transition-colors cursor-pointer inline-flex items-center justify-center"
                >
                  Đổi phương thức
                </button>
                <button
                  type="button"
                  onClick={() => handleGatewayCancelled()}
                  className="h-[42px] px-4 bg-white hover:bg-slate-50 border border-[#CDD5DF] text-[#525252] text-[14px] font-medium rounded-[8px] transition-colors cursor-pointer inline-flex items-center justify-center"
                >
                  Hủy QR
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMemberId('');
                    setSelectedPackageId('');
                  }}
                  disabled={isSubmitting}
                  className="h-[42px] px-4 bg-white hover:bg-slate-50 border border-[#CDD5DF] text-[#525252] text-[14px] font-medium rounded-[8px] transition-colors cursor-pointer inline-flex items-center justify-center disabled:opacity-50"
                >
                  Làm mới
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting || !selectedPackageId || !selectedMemberId}
                  className="h-[42px] px-4 bg-[#064343] hover:bg-[#053737] text-white text-[14px] font-medium rounded-[8px] shadow-2xs transition-colors cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang xử lý...</span>
                    </>
                  ) : (
                    <span>{paymentMethod === 'VIETQR' ? 'Tạo giao dịch QR' : 'Xác nhận gia hạn'}</span>
                  )}
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default PackageRenewForm;
