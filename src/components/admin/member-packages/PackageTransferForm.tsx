'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeftRight,
  Banknote,
  Check,
  Dumbbell,
  Loader2,
  QrCode,
  Search,
  Send,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { adminMemberService, paymentService } from '@/lib/api';
import { formatDate, formatVND } from '@/lib/utils/formatters';
import { formatSalaryNumber } from '@/lib/utils';
import { DatePicker } from '@/components/ui';
import { GatewayPaymentPanel } from '@/components/shared/GatewayPaymentPanel';
import { cn } from '@/lib/utils';
import type { MemberPackageDetail, MemberSummary, TransferPackageRequest } from '@/types/member';
import type { PaymentGatewayInfo, PaymentMethod, PaymentNotificationPayload } from '@/types/payment';
import { getErrorMessage } from '@/lib/utils/error-helper';

interface PackageTransferFormProps {
  onSuccess?: () => void;
  preselectedMemberId?: string;
  preselectedPackageId?: string;
}

export function PackageTransferForm({
  onSuccess,
  preselectedMemberId,
  preselectedPackageId,
}: PackageTransferFormProps) {
  const queryClient = useQueryClient();
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const [sourceMemberId, setSourceMemberId] = useState<string>(preselectedMemberId || '');
  const [selectedPackageId, setSelectedPackageId] = useState<string>(preselectedPackageId || '');
  const [targetMemberId, setTargetMemberId] = useState<string>('');
  const [ticketCode, setTicketCode] = useState<string>('');
  const [newContractNumber, setNewContractNumber] = useState<string>('');
  const [transferDate, setTransferDate] = useState<string>(todayStr);
  const [feePayer, setFeePayer] = useState<'RECIPIENT' | 'SENDER'>('RECIPIENT');
  const [transferFee, setTransferFee] = useState<number | ''>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>('CASH');
  const [cashGiven, setCashGiven] = useState<number | ''>('');
  const [cashError, setCashError] = useState<string | null>(null);
  const [note, setNote] = useState<string>('');

  const [pendingPayment, setPendingPayment] = useState<PaymentGatewayInfo | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Search comboboxes for source and target
  const [sourceSearch, setSourceSearch] = useState('');
  const [isSourceDropdownOpen, setIsSourceDropdownOpen] = useState(false);

  const [targetSearch, setTargetSearch] = useState('');
  const [isTargetDropdownOpen, setIsTargetDropdownOpen] = useState(false);

  // Fetch list of members
  const { data: membersData, isLoading: isLoadingMembers } = useQuery({
    queryKey: ['admin-members-transfer-lookup', sourceSearch, targetSearch],
    queryFn: async () => {
      const res = await adminMemberService.list({ pageSize: 50 });
      return res.data;
    },
  });

  const memberList: MemberSummary[] = useMemo(() => {
    if (!membersData) return [];
    if (Array.isArray(membersData)) return membersData;
    return (membersData as { items?: MemberSummary[] }).items || [];
  }, [membersData]);

  const sourceMember = useMemo(() => {
    if (!sourceMemberId) return null;
    return memberList.find((m) => m.id === sourceMemberId) || null;
  }, [sourceMemberId, memberList]);

  const targetMember = useMemo(() => {
    if (!targetMemberId) return null;
    return memberList.find((m) => m.id === targetMemberId) || null;
  }, [targetMemberId, memberList]);

  // Fetch active packages of source member
  const { data: memberPackagesData, isLoading: isLoadingMemberPackages } = useQuery({
    queryKey: ['admin-member-transfer-packages', sourceMemberId],
    queryFn: async () => {
      if (!sourceMemberId) return [];
      const res = await adminMemberService.packages(sourceMemberId);
      return res.data || [];
    },
    enabled: Boolean(sourceMemberId),
  });

  const activePackages: MemberPackageDetail[] = useMemo(() => {
    if (!memberPackagesData) return [];
    const arr = Array.isArray(memberPackagesData) ? memberPackagesData : [];
    return arr.filter((p) => p.status === 'ACTIVE');
  }, [memberPackagesData]);

  // Auto-select package
  useEffect(() => {
    if (activePackages.length > 0) {
      if (preselectedPackageId) {
        const found = activePackages.find(
          (p) => p.id === preselectedPackageId || p.packageId === preselectedPackageId
        );
        if (found) {
          setSelectedPackageId(found.id);
          return;
        }
      }
      if (!selectedPackageId) {
        setSelectedPackageId(activePackages[0].id);
      }
    }
  }, [activePackages, preselectedPackageId, selectedPackageId]);

  const selectedPackage = useMemo(() => {
    if (!selectedPackageId) return null;
    return activePackages.find((p) => p.id === selectedPackageId) || null;
  }, [selectedPackageId, activePackages]);

  // Lọc danh sách hội viên nhận (không được trùng với hội viên chuyển)
  const filteredTargetMembers = useMemo(() => {
    return memberList.filter((m) => {
      if (m.id === sourceMemberId) return false;
      if (!targetSearch.trim()) return true;
      const q = targetSearch.toLowerCase();
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.memberCode.toLowerCase().includes(q) ||
        (m.phoneNumber && m.phoneNumber.includes(q))
      );
    });
  }, [memberList, sourceMemberId, targetSearch]);

  const filteredSourceMembers = useMemo(() => {
    if (!sourceSearch.trim()) return memberList;
    const q = sourceSearch.toLowerCase();
    return memberList.filter(
      (m) =>
        m.fullName.toLowerCase().includes(q) ||
        m.memberCode.toLowerCase().includes(q) ||
        (m.phoneNumber && m.phoneNumber.includes(q))
    );
  }, [memberList, sourceSearch]);

  const numericFee = typeof transferFee === 'number' ? transferFee : 0;

  // Tính tiền thừa khi chọn tiền mặt
  const changeAmount = useMemo(() => {
    if (cashGiven === '' || numericFee <= 0) return 0;
    return Number(cashGiven) - numericFee;
  }, [cashGiven, numericFee]);

  const quickCashOptions = useMemo(() => {
    if (numericFee <= 0) return [];
    const options: number[] = [numericFee];
    const roundNext100k = Math.ceil(numericFee / 100000) * 100000;
    if (roundNext100k > numericFee && !options.includes(roundNext100k)) options.push(roundNext100k);
    const roundNext500k = Math.ceil(numericFee / 500000) * 500000;
    if (roundNext500k > numericFee && !options.includes(roundNext500k)) options.push(roundNext500k);
    return options;
  }, [numericFee]);

  const handleGatewayPaid = useCallback(
    (payload: PaymentNotificationPayload) => {
      setPendingPayment(null);
      setToastMessage({ type: 'success', text: 'Thanh toán phí và sang nhượng gói tập thành công!' });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-transfer-packages'] });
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
        text: payload?.status === 'EXPIRED' ? 'Mã QR đã hết hạn.' : 'Đã hủy giao dịch sang nhượng.',
      });
    },
    [pendingPayment]
  );

  const handleSubmit = async () => {
    if (!sourceMemberId) {
      setToastMessage({ type: 'error', text: 'Vui lòng chọn hội viên chuyển nhượng.' });
      return;
    }
    if (!selectedPackageId) {
      setToastMessage({ type: 'error', text: 'Vui lòng chọn gói tập cần chuyển.' });
      return;
    }
    if (!targetMemberId) {
      setToastMessage({ type: 'error', text: 'Vui lòng chọn hội viên nhận chuyển nhượng.' });
      return;
    }
    if (sourceMemberId === targetMemberId) {
      setToastMessage({ type: 'error', text: 'Hội viên nhận không được trùng với hội viên chuyển.' });
      return;
    }
    if (numericFee < 0) {
      setToastMessage({ type: 'error', text: 'Phí chuyển nhượng không hợp lệ.' });
      return;
    }
    if (numericFee > 0 && !paymentMethod) {
      setToastMessage({ type: 'error', text: 'Vui lòng chọn phương thức thanh toán phí sang nhượng.' });
      return;
    }
    if (numericFee > 0 && paymentMethod === 'CASH') {
      if (cashGiven === '' || Number(cashGiven) < numericFee) {
        setCashError('Số tiền khách đưa chưa đủ để thanh toán phí sang nhượng.');
        return;
      }
    }

    setCashError(null);
    setIsSubmitting(true);

    const payload: TransferPackageRequest = {
      targetMemberId,
      transferFee: numericFee > 0 ? numericFee : undefined,
      paymentMethod: numericFee > 0 ? paymentMethod || undefined : undefined,
      note: note.trim() || undefined,
      ticketCode: ticketCode.trim() || undefined,
      newContractNumber: newContractNumber.trim() || undefined,
      transferDate: transferDate || undefined,
      feePayer: numericFee > 0 ? feePayer : undefined,
    };

    try {
      const res = await adminMemberPackageService.transferPackage(
        sourceMemberId,
        selectedPackageId,
        payload
      );
      const created = res.data;

      if (created?.paymentInfo) {
        setPendingPayment(created.paymentInfo);
        setToastMessage({
          type: 'success',
          text: `Đã tạo giao dịch thu phí #${created.paymentInfo.orderCode}. Vui lòng quét mã QR.`,
        });
        return;
      }

      setToastMessage({ type: 'success', text: 'Sang nhượng gói tập thành công!' });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-transfer-packages'] });
      onSuccess?.();
    } catch (err: unknown) {
      const msg = getErrorMessage(err) || 'Sang nhượng gói tập thất bại. Vui lòng thử lại.';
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
        {/* Cột trái: Form sang nhượng */}
        <div className="relative flex-1 min-w-0 bg-white rounded-[12px] p-5 sm:p-6 2xl:p-[28px_32px] border border-[#E2E8F0] shadow-xs overflow-hidden flex flex-col justify-between min-h-full">
          <div className="space-y-7">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-2">
              <div className="relative flex items-center">
                <div className="absolute -left-5 sm:-left-6 2xl:-left-[32px] top-1/2 -translate-y-1/2 w-[4px] h-[22px] 2xl:h-[24px] bg-[#064343] rounded-none pointer-events-none" />
                <h2 className="text-[18px] 2xl:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
                  Sang nhượng gói tập
                </h2>
              </div>
            </div>

            {/* Khối 1: Thông tin bên chuyển & Gói tập */}
            <section className="bg-white">
              <div className="border-b border-[#F1F5F9] pb-2.5 mb-5 flex items-center justify-between gap-2">
                <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  THÔNG TIN BÊN CHUYỂN &amp; GÓI TẬP
                </h4>
              </div>

              <div className="px-1 sm:px-3 space-y-4">
                <div className="space-y-1.5 relative">
                  <label className="text-[13px] font-medium text-[#202939] flex items-center gap-1">
                    Hội viên chuyển nhượng (Người cũ) <span className="text-[#EE0033]">*</span>
                  </label>
                  {sourceMember ? (
                    <div className="h-[42px] px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 truncate">
                        <div className="w-6 h-6 rounded-full bg-[#064343]/10 text-[#064343] flex items-center justify-center font-bold text-[11px]">
                          {sourceMember.fullName.charAt(0)}
                        </div>
                        <span className="text-[14px] font-semibold text-[#0F172A]">
                          {sourceMember.fullName}
                        </span>
                        <span className="text-[12px] text-[#64748B]">
                          ({sourceMember.memberCode} {sourceMember.phoneNumber && `· ${sourceMember.phoneNumber}`})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSourceMemberId('');
                          setSelectedPackageId('');
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded-full hover:bg-slate-200 transition-colors cursor-pointer"
                        title="Chọn lại"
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
                          value={sourceSearch}
                          onChange={(e) => {
                            setSourceSearch(e.target.value);
                            setIsSourceDropdownOpen(true);
                          }}
                          onFocus={() => setIsSourceDropdownOpen(true)}
                          placeholder="Tìm theo tên, SĐT hoặc mã hội viên..."
                          className="w-full bg-transparent text-[13.5px] text-[#0F172A] placeholder:text-[#94A3B8] outline-none"
                        />
                        {isLoadingMembers && <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />}
                      </div>

                      {isSourceDropdownOpen && (
                        <>
                          <div className="fixed inset-0 z-20" onClick={() => setIsSourceDropdownOpen(false)} />
                          <div className="absolute left-0 right-0 top-[48px] z-30 max-h-[220px] overflow-y-auto bg-white border border-[#E2E8F0] rounded-[8px] shadow-lg divide-y divide-slate-100">
                            {filteredSourceMembers.map((m) => (
                              <div
                                key={m.id}
                                onClick={() => {
                                  setSourceMemberId(m.id);
                                  setSelectedPackageId('');
                                  setIsSourceDropdownOpen(false);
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
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Gói tập chuyển nhượng của Hội viên chuyển */}
                {sourceMemberId && (
                  <div className="space-y-1.5 pt-1">
                    <label className="text-[13px] font-medium text-[#202939] flex items-center gap-1">
                      Gói tập chuyển nhượng <span className="text-[#EE0033]">*</span>
                    </label>
                    {isLoadingMemberPackages ? (
                      <div className="p-4 bg-slate-50 rounded-[8px] text-center text-[13px] text-[#64748B] flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />
                        <span>Đang tải danh sách gói của hội viên...</span>
                      </div>
                    ) : activePackages.length === 0 ? (
                      <div className="p-4 bg-amber-50 border border-amber-200 rounded-[8px] text-[13px] text-amber-800">
                        Hội viên này hiện không có gói tập nào đang hiệu lực để chuyển nhượng.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {activePackages.map((pkg) => {
                          const isSelected = selectedPackageId === pkg.id;
                          return (
                            <div
                              key={pkg.id}
                              onClick={() => setSelectedPackageId(pkg.id)}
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
                                <span className="font-semibold text-emerald-700">Đang hiệu lực</span>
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

            {/* Khối 2: Thông tin bên nhận */}
            <section className="bg-white">
              <div className="border-b border-[#F1F5F9] pb-2.5 mb-5 flex items-center justify-between gap-2">
                <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  THÔNG TIN BÊN NHẬN
                </h4>
              </div>

              <div className="px-1 sm:px-3 space-y-4">
                <div className="space-y-1.5 relative">
                  <label className="text-[13px] font-medium text-[#202939] flex items-center gap-1">
                    Hội viên nhận chuyển nhượng (Người mới) <span className="text-[#EE0033]">*</span>
                  </label>
                  {targetMember ? (
                    <div className="h-[42px] px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 truncate">
                        <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-[11px]">
                          {targetMember.fullName.charAt(0)}
                        </div>
                        <span className="text-[14px] font-semibold text-[#0F172A]">
                          {targetMember.fullName}
                        </span>
                        <span className="text-[12px] text-[#64748B]">
                          ({targetMember.memberCode} {targetMember.phoneNumber && `· ${targetMember.phoneNumber}`})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTargetMemberId('')}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded-full hover:bg-slate-200 transition-colors cursor-pointer"
                        title="Chọn lại"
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
                          value={targetSearch}
                          onChange={(e) => {
                            setTargetSearch(e.target.value);
                            setIsTargetDropdownOpen(true);
                          }}
                          onFocus={() => setIsTargetDropdownOpen(true)}
                          placeholder="Tìm hội viên nhận chuyển nhượng..."
                          className="w-full bg-transparent text-[13.5px] text-[#0F172A] placeholder:text-[#94A3B8] outline-none"
                        />
                      </div>

                      {isTargetDropdownOpen && (
                        <>
                          <div className="fixed inset-0 z-20" onClick={() => setIsTargetDropdownOpen(false)} />
                          <div className="absolute left-0 right-0 top-[48px] z-30 max-h-[220px] overflow-y-auto bg-white border border-[#E2E8F0] rounded-[8px] shadow-lg divide-y divide-slate-100">
                            {filteredTargetMembers.length === 0 ? (
                              <div className="p-3 text-center text-[12.5px] text-[#64748B]">
                                Không tìm thấy hội viên phù hợp.
                              </div>
                            ) : (
                              filteredTargetMembers.map((m) => (
                                <div
                                  key={m.id}
                                  onClick={() => {
                                    setTargetMemberId(m.id);
                                    setIsTargetDropdownOpen(false);
                                  }}
                                  className="p-2.5 px-3 hover:bg-[#F0F5F5] cursor-pointer flex items-center justify-between text-[13px] transition-colors"
                                >
                                  <div>
                                    <p className="font-semibold text-[#0F172A]">{m.fullName}</p>
                                    <p className="text-[11.5px] text-[#64748B]">
                                      {m.memberCode} · {m.phoneNumber || 'Chưa có SĐT'}
                                    </p>
                                  </div>
                                  <span className="text-[11.5px] text-emerald-700 font-medium">Chọn</span>
                                </div>
                              ))
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Khối 3: Thông tin chuyển nhượng & phí */}
            <section className="bg-white">
              <div className="border-b border-[#F1F5F9] pb-2.5 mb-5 flex items-center justify-between gap-2">
                <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  THÔNG TIN CHUYỂN NHƯỢNG &amp; PHÍ
                </h4>
              </div>

              <div className="px-1 sm:px-3 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-5 gap-y-4">
                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939]">
                      Mã phiếu sang nhượng
                    </label>
                    <input
                      type="text"
                      value={ticketCode}
                      onChange={(e) => setTicketCode(e.target.value)}
                      placeholder="Tự sinh (CN-...)"
                      className="w-full h-[42px] px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[13.5px] text-[#0F172A] placeholder:text-[#94A3B8] outline-none focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343] transition-colors font-mono"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939]">
                      Mã hợp đồng mới
                    </label>
                    <input
                      type="text"
                      value={newContractNumber}
                      onChange={(e) => setNewContractNumber(e.target.value)}
                      placeholder="Tự sinh (HD-...)"
                      className="w-full h-[42px] px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[13.5px] text-[#0F172A] placeholder:text-[#94A3B8] outline-none focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343] transition-colors font-mono"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939] flex items-center gap-1">
                      Ngày chuyển nhượng <span className="text-[#EE0033]">*</span>
                    </label>
                    <DatePicker
                      value={transferDate}
                      onChange={(val) => setTransferDate(val || todayStr)}
                      className="w-full h-[42px]"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939]">
                      Phí chuyển nhượng (VNĐ)
                    </label>
                    <div className="h-[42px] px-3.5 bg-white border border-slate-200 rounded-[8px] flex items-center focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={transferFee === '' ? '' : formatSalaryNumber(Number(transferFee))}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/\D/g, '');
                          setTransferFee(raw === '' ? '' : Number(raw));
                        }}
                        placeholder="0"
                        className="w-full bg-transparent text-[14px] font-bold text-[#064343] outline-none"
                      />
                      <span className="text-[12.5px] font-bold text-[#064343] ml-2">VND</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939]">
                      Ai thanh toán phí?
                    </label>
                    <div className="h-[42px] px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-4">
                      <label className="inline-flex items-center gap-1.5 text-[13px] cursor-pointer text-[#202939]">
                        <input
                          type="radio"
                          name="feePayer"
                          value="RECIPIENT"
                          checked={feePayer === 'RECIPIENT'}
                          onChange={() => setFeePayer('RECIPIENT')}
                          className="accent-[#064343]"
                        />
                        <span>Người nhận trả</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 text-[13px] cursor-pointer text-[#202939]">
                        <input
                          type="radio"
                          name="feePayer"
                          value="SENDER"
                          checked={feePayer === 'SENDER'}
                          onChange={() => setFeePayer('SENDER')}
                          className="accent-[#064343]"
                        />
                        <span>Người chuyển trả</span>
                      </label>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939]">Ghi chú chuyển nhượng</label>
                    <div className="h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center transition-colors focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                      <input
                        type="text"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Nhập ghi chú sang nhượng..."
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
            {/* Khối 1: Thông tin hóa đơn / tóm tắt sang nhượng */}
            <div className="pt-5 px-5 sm:px-6 pb-5">
              <div className="relative flex items-center">
                <div className="absolute -left-5 sm:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-[22px] 2xl:h-[24px] bg-[#064343] rounded-none pointer-events-none" />
                <h3 className="text-[20px] 2xl:text-[22px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
                  Thông tin sang nhượng
                </h3>
              </div>

              <div className="pt-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] text-[#64748B]">Người chuyển</span>
                  <span className="text-[14px] font-medium text-[#202939] text-right truncate max-w-[260px]">
                    {sourceMember ? sourceMember.fullName : 'Chưa chọn'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] text-[#64748B]">Gói tập chuyển</span>
                  <span className="text-[14px] font-medium text-[#202939] text-right truncate max-w-[260px]">
                    {selectedPackage ? selectedPackage.packageName : 'Chưa chọn'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] text-[#64748B]">Người nhận</span>
                  <span className="text-[14px] font-medium text-emerald-800 font-semibold text-right truncate max-w-[260px]">
                    {targetMember ? targetMember.fullName : 'Chưa chọn'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] text-[#64748B]">Hạn gói giữ nguyên</span>
                  <span className="text-[14px] font-medium text-[#202939]">
                    {selectedPackage ? formatDate(selectedPackage.endDate) : 'Chưa chọn'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] text-[#64748B]">Phí sang nhượng</span>
                  <span className="text-[14px] font-semibold text-[#202939]">
                    {numericFee > 0 ? `${formatSalaryNumber(numericFee)} ₫` : 'Miễn phí'}
                  </span>
                </div>

                {numericFee > 0 && (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[13px] text-[#64748B]">Người chịu phí</span>
                    <span className="text-[14px] font-medium text-[#064343]">
                      {feePayer === 'RECIPIENT' ? 'Người nhận trả' : 'Người chuyển trả'}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Line thụt vào giữa Khối 1 và Khối 2 */}
            <div className="px-5 sm:px-6">
              <div className="border-b-[1.5px] border-dashed border-[#E2E8F0]" />
            </div>

            {/* Khối 2: Phương thức thanh toán (chỉ thu nếu phí > 0) */}
            <div className="pt-5 px-5 sm:px-6 pb-5">
              <div className="relative flex items-center">
                <div className="absolute -left-5 sm:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-[22px] 2xl:h-[24px] bg-[#064343] rounded-none pointer-events-none" />
                <h3 className="text-[20px] 2xl:text-[22px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
                  Phương thức thanh toán
                </h3>
              </div>

              <div className="pt-4 space-y-4">
                {numericFee > 0 ? (
                  pendingPayment ? (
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
                                  cashGiven !== '' && Number(cashGiven) >= numericFee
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
                  )
                ) : (
                  <div className="p-3.5 bg-slate-50 rounded-[8px] border border-slate-200 text-[12.5px] text-[#64748B] leading-relaxed">
                    Phí sang nhượng hiện là <strong className="text-[#0F172A]">0 ₫ (miễn phí)</strong>. Không yêu cầu thanh toán hóa đơn.
                  </div>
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
                {formatSalaryNumber(numericFee)} ₫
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
                    setSourceMemberId('');
                    setSelectedPackageId('');
                    setTargetMemberId('');
                  }}
                  disabled={isSubmitting}
                  className="h-[42px] px-4 bg-white hover:bg-slate-50 border border-[#CDD5DF] text-[#525252] text-[14px] font-medium rounded-[8px] transition-colors cursor-pointer inline-flex items-center justify-center disabled:opacity-50"
                >
                  Làm mới
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting || !sourceMemberId || !selectedPackageId || !targetMemberId}
                  className="h-[42px] px-4 bg-[#064343] hover:bg-[#053737] text-white text-[14px] font-medium rounded-[8px] shadow-2xs transition-colors cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang xử lý...</span>
                    </>
                  ) : (
                    <span>
                      {numericFee > 0 && paymentMethod === 'VIETQR'
                        ? 'Tạo giao dịch QR'
                        : 'Xác nhận sang nhượng'}
                    </span>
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

export default PackageTransferForm;
