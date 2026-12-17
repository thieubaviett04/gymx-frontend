'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Banknote,
  Check,
  CreditCard,
  Dumbbell,
  Loader2,
  QrCode,
  Search,
  User,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { adminMemberService, packageService, paymentService, trainerService } from '@/lib/api';
import { formatDate, formatPhoneNumber, formatVND } from '@/lib/utils/formatters';
import { formatSalaryNumber } from '@/lib/utils';
import { DatePicker } from '@/components/ui';
import { GatewayPaymentPanel } from '@/components/shared/GatewayPaymentPanel';
import { MemberPackageAutoPreviewBar } from './MemberPackageAutoPreviewBar';
import { cn } from '@/lib/utils';
import type { MemberSummary, RegisterPackageRequest } from '@/types/member';
import type { PackageSummary } from '@/types/package';
import type { PaymentGatewayInfo, PaymentMethod, PaymentNotificationPayload } from '@/types/payment';
import type { TrainerProfile } from '@/types/trainer';
import { getErrorMessage } from '@/lib/utils/error-helper';

interface ContractRegisterFormProps {
  onSuccess?: () => void;
  preselectedMemberId?: string;
  preselectedPackageId?: string;
}

function getDurationDays(pkg: PackageSummary | null): number {
  if (!pkg) return 0;
  if (pkg.durationDays && pkg.durationDays > 0) return pkg.durationDays;
  if (pkg.durationMonths && pkg.durationMonths > 0) return pkg.durationMonths * 30;
  return 30;
}

export function isPersonalTrainerPackage(pkg: PackageSummary | null): boolean {
  if (!pkg) return false;
  const catName = (pkg.categoryName || '').toLowerCase();
  const catCode = (pkg.categoryCode || '').toLowerCase();
  const name = (pkg.name || '').toLowerCase();
  const code = (pkg.packageCode || '').toLowerCase();

  return (
    catName.includes('pt') ||
    catName.includes('huấn luyện') ||
    catName.includes('huan luyen') ||
    catCode.includes('pt') ||
    name.includes('pt ') ||
    name.startsWith('pt') ||
    name.includes('personal trainer') ||
    name.includes('1-1') ||
    name.includes('1 kèm 1') ||
    code.startsWith('pt') ||
    code.includes('pt')
  );
}

export function ContractRegisterForm({
  onSuccess,
  preselectedMemberId,
  preselectedPackageId,
}: ContractRegisterFormProps) {
  const queryClient = useQueryClient();

  const todayDate = useMemo(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }, []);

  const [selectedMemberId, setSelectedMemberId] = useState<string>(preselectedMemberId || '');
  const [selectedPackage, setSelectedPackage] = useState<PackageSummary | null>(null);
  const [selectedTrainerId, setSelectedTrainerId] = useState<string>('');
  const [startDate, setStartDate] = useState<string>(todayDate);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>('VIETQR');
  const [cashGiven, setCashGiven] = useState<number | ''>('');
  const [cashError, setCashError] = useState<string | null>(null);
  const [note, setNote] = useState<string>('');

  const [pendingPayment, setPendingPayment] = useState<PaymentGatewayInfo | null>(null);
  const [createdPendingPackageId, setCreatedPendingPackageId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const isPt = useMemo(() => isPersonalTrainerPackage(selectedPackage), [selectedPackage]);

  // Fetch danh sách Huấn luyện viên (PT)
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
    enabled: isPt,
  });

  const trainerList = useMemo(() => {
    if (!trainersData) return [];
    return trainersData.map((tr) => ({
      id: tr.id,
      fullName: tr.user?.fullName || 'Huấn luyện viên',
      email: tr.user?.email || '',
      specialties: tr.specialties || [],
      yearsOfExperience: tr.yearsOfExperience || 0,
    }));
  }, [trainersData]);

  const selectedTrainer = useMemo(() => {
    if (!selectedTrainerId) return null;
    return trainerList.find((t) => t.id === selectedTrainerId) || null;
  }, [selectedTrainerId, trainerList]);

  // Search state cho combobox hội viên
  const [memberSearch, setMemberSearch] = useState('');
  const [isMemberDropdownOpen, setIsMemberDropdownOpen] = useState(false);

  // Fetch danh sách hội viên
  const { data: membersData, isLoading: isLoadingMembers } = useQuery({
    queryKey: ['admin-members-lookup', memberSearch],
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

  // Fetch danh sách gói tập
  const { data: packagesData, isLoading: isLoadingPackages } = useQuery({
    queryKey: ['admin-packages-active'],
    queryFn: async () => {
      const res = await packageService.getPackages({ pageSize: 100 });
      return (res?.data as { items?: PackageSummary[] })?.items || [];
    },
  });

  const packageList: PackageSummary[] = useMemo(() => {
    if (!packagesData) return [];
    return packagesData.filter((p) => p.status === 'ACTIVE' || !p.status);
  }, [packagesData]);

  // Tìm hội viên đã chọn
  const selectedMember = useMemo(() => {
    if (!selectedMemberId) return null;
    return memberList.find((m) => m.id === selectedMemberId) || null;
  }, [selectedMemberId, memberList]);

  // Tự động chọn gói tập nếu có preselectedPackageId
  useEffect(() => {
    if (preselectedPackageId && packageList.length > 0 && !selectedPackage) {
      const found = packageList.find((p) => p.id === preselectedPackageId);
      if (found) setSelectedPackage(found);
    }
  }, [preselectedPackageId, packageList, selectedPackage]);

  // Tính ngày kết thúc dự kiến
  const durationDays = useMemo(() => getDurationDays(selectedPackage), [selectedPackage]);

  const calculatedEndDate = useMemo(() => {
    if (!startDate || !selectedPackage || durationDays <= 0) return '';
    const [y, m, d] = startDate.split('-').map(Number);
    const start = new Date(y, m - 1, d);
    if (isNaN(start.getTime())) return '';

    const end = new Date(start);
    end.setDate(end.getDate() + durationDays);
    const ey = end.getFullYear();
    const em = String(end.getMonth() + 1).padStart(2, '0');
    const ed = String(end.getDate()).padStart(2, '0');
    return `${ey}-${em}-${ed}`;
  }, [startDate, selectedPackage, durationDays]);

  // Tính tiền thừa khi chọn tiền mặt
  const changeAmount = useMemo(() => {
    if (!selectedPackage || cashGiven === '') return 0;
    return Number(cashGiven) - selectedPackage.price;
  }, [cashGiven, selectedPackage]);

  // Nút chọn nhanh số tiền
  const quickCashOptions = useMemo(() => {
    if (!selectedPackage) return [];
    const p = selectedPackage.price;
    const options: number[] = [p];
    const roundNext100k = Math.ceil(p / 100000) * 100000;
    if (roundNext100k > p && !options.includes(roundNext100k)) options.push(roundNext100k);
    const roundNext500k = Math.ceil(p / 500000) * 500000;
    if (roundNext500k > p && !options.includes(roundNext500k)) options.push(roundNext500k);
    return options;
  }, [selectedPackage]);

  // Xử lý khi thanh toán QR thành công
  const handleGatewayPaid = useCallback(
    (payload: PaymentNotificationPayload) => {
      setPendingPayment(null);
      setCreatedPendingPackageId(null);
      setToastMessage({ type: 'success', text: 'Thanh toán thành công. Gói tập đã được kích hoạt!' });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      queryClient.invalidateQueries({ queryKey: ['admin-members'] });

      // Reset form
      setSelectedPackage(null);
      setSelectedTrainerId('');
      setCashGiven('');
      setNote('');
      onSuccess?.();
    },
    [queryClient, onSuccess]
  );

  // Xử lý khi hủy thanh toán QR
  const handleGatewayCancelled = useCallback(
    (payload?: Partial<PaymentNotificationPayload>) => {
      const orderCode = payload?.orderCode || pendingPayment?.orderCode;
      if (orderCode) {
        paymentService.cancel(orderCode).catch(() => {});
      }
      setPendingPayment(null);
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      const msg =
        payload?.status === 'EXPIRED'
          ? 'Mã QR thanh toán đã hết hạn. Vui lòng tạo mã mới hoặc đổi phương thức.'
          : 'Giao dịch QR chưa hoàn tất. Bạn có thể tạo mã mới hoặc đổi phương thức.';
      setToastMessage({
        type: 'error',
        text: msg,
      });
      window.dispatchEvent(new CustomEvent('gymx:flash-toast', { detail: { type: 'error', message: msg } }));
    },
    [pendingPayment, queryClient]
  );

  // Gửi Form Đăng Ký
  const handleSubmit = async () => {
    if (!selectedMemberId) {
      setToastMessage({ type: 'error', text: 'Vui lòng chọn hội viên đăng ký gói.' });
      return;
    }
    if (!selectedPackage) {
      setToastMessage({ type: 'error', text: 'Vui lòng chọn gói tập.' });
      return;
    }
    if (!startDate) {
      setToastMessage({ type: 'error', text: 'Vui lòng chọn ngày bắt đầu hiệu lực.' });
      return;
    }
    if (isPt && !selectedTrainerId) {
      setToastMessage({
        type: 'error',
        text: 'Vui lòng chọn huấn luyện viên phụ trách cho gói PT này.',
      });
      return;
    }
    if (!paymentMethod) {
      setToastMessage({ type: 'error', text: 'Vui lòng chọn phương thức thanh toán.' });
      return;
    }
    if (paymentMethod === 'CASH') {
      if (cashGiven === '' || Number(cashGiven) < selectedPackage.price) {
        setCashError('Số tiền khách đưa chưa đủ để thanh toán.');
        return;
      }
    }

    setCashError(null);
    setIsSubmitting(true);

    const payload: RegisterPackageRequest = {
      packageId: selectedPackage.id,
      startDate,
      price: selectedPackage.price,
      paymentMethod,
      note: note.trim() || undefined,
      trainerId: isPt && selectedTrainerId ? selectedTrainerId : undefined,
    };

    try {
      const res = createdPendingPackageId
        ? await adminMemberPackageService.payPackage(selectedMemberId, createdPendingPackageId, {
            amount: selectedPackage.price,
            paymentMethod,
          })
        : await adminMemberPackageService.registerPackage(selectedMemberId, payload);
      const created = res.data;

      // Nếu Backend trả về paymentInfo (PayOS VietQR)
      if (created?.paymentInfo) {
        if (created.id) {
          setCreatedPendingPackageId(created.id);
        }
        setPendingPayment(created.paymentInfo);
        setToastMessage({
          type: 'success',
          text: `Đã tạo giao dịch #${created.paymentInfo.orderCode}. Vui lòng quét mã QR để thanh toán.`,
        });
        return;
      }

      // Nếu thanh toán CASH hoặc kích hoạt tức thì
      setCreatedPendingPackageId(null);
      setToastMessage({ type: 'success', text: 'Đăng ký hợp đồng gói tập thành công!' });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      queryClient.invalidateQueries({ queryKey: ['admin-members'] });

      setSelectedPackage(null);
      setCashGiven('');
      setNote('');
      onSuccess?.();
    } catch (err: unknown) {
      const msg = getErrorMessage(err) || 'Đăng ký hợp đồng thất bại. Vui lòng thử lại.';
      setToastMessage({ type: 'error', text: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full space-y-4">
      {/* Toast thông báo */}
      {toastMessage && (
        <div
          className={cn(
            'p-3.5 rounded-[10px] text-[13.5px] font-medium flex items-center justify-between gap-3 animate-in fade-in duration-200',
            toastMessage.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border border-rose-200 text-rose-800'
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

      {/* Grid 2 cột: Form & Tổng kết thanh toán */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Cột Trái (8/12): Form thao tác */}
        <div className="relative overflow-hidden lg:col-span-7 xl:col-span-8 bg-white rounded-[12px] border border-[#EAEDF2] px-4 sm:px-5 min-[1680px]:px-6 pt-4 min-[1680px]:pt-6 pb-4 min-[1680px]:pb-6 shadow-xs space-y-4 min-[1680px]:space-y-5">
          <div className="pb-3 min-[1680px]:pb-4 border-b border-[#F1F5F9]">
            <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
              <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none pointer-events-none" />
              <h3 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
                Thông tin đăng ký hợp đồng
              </h3>
            </div>
          </div>

          {/* Chọn Hội viên */}
          <div className="space-y-1.5 relative">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
              Hội viên <span className="text-[#EE0033]">*</span>
            </label>

            {selectedMember ? (
              <div className="h-[38px] min-[1680px]:h-[44px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center justify-between gap-2 overflow-hidden min-w-0">
                <div className="flex items-center gap-2 min-[1680px]:gap-2.5 min-w-0 flex-1 overflow-hidden">
                  <div className="w-6 h-6 min-[1680px]:w-7 min-[1680px]:h-7 rounded-full bg-[#064343]/10 text-[#064343] shrink-0 flex items-center justify-center font-bold text-[11px] min-[1680px]:text-[12px]">
                    {selectedMember.fullName.charAt(0)}
                  </div>
                  <span className="text-[13px] min-[1680px]:text-[14px] font-semibold text-[#0F172A] truncate">
                    {selectedMember.fullName}
                  </span>
                  <span className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] truncate">
                    ({selectedMember.memberCode} {selectedMember.phoneNumber && `• ${selectedMember.phoneNumber}`})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedMemberId('')}
                  className="p-1 text-slate-400 hover:text-rose-600 rounded-full hover:bg-slate-200 transition-colors cursor-pointer"
                  title="Chọn lại hội viên"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="relative">
                <div className="h-[38px] min-[1680px]:h-[44px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] transition-colors">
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
                    className="w-full bg-transparent text-[12.5px] min-[1680px]:text-[13.5px] text-[#0F172A] placeholder:text-[#94A3B8] outline-none"
                  />
                  {isLoadingMembers && <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />}
                </div>

                {/* Dropdown danh sách kết quả */}
                {isMemberDropdownOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-20"
                      onClick={() => setIsMemberDropdownOpen(false)}
                    />
                    <div className="absolute left-0 right-0 top-[42px] min-[1680px]:top-[48px] z-30 max-h-[220px] overflow-y-auto bg-white border border-[#E2E8F0] rounded-[8px] shadow-lg divide-y divide-slate-100">
                      {memberList.length === 0 ? (
                        <div className="p-3 text-center text-[12px] min-[1680px]:text-[12.5px] text-[#64748B]">
                          Không tìm thấy hội viên phù hợp.
                        </div>
                      ) : (
                        memberList.map((m) => (
                          <div
                            key={m.id}
                            onClick={() => {
                              setSelectedMemberId(m.id);
                              setIsMemberDropdownOpen(false);
                            }}
                            className="p-2 min-[1680px]:p-2.5 px-3 hover:bg-[#F0F5F5] cursor-pointer flex items-center justify-between text-[12.5px] min-[1680px]:text-[13px] transition-colors"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-[#0F172A] truncate">{m.fullName}</p>
                              <p className="text-[11px] min-[1680px]:text-[11.5px] text-[#64748B] truncate">
                                {m.memberCode} • {m.phoneNumber || 'Chưa có SĐT'}
                              </p>
                            </div>
                            <span className="text-[11px] min-[1680px]:text-[11.5px] text-[#064343] font-medium shrink-0 ml-2">Chọn</span>
                          </div>
                        ))
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Chọn Gói tập */}
          <div className="space-y-1.5">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
              Gói tập áp dụng <span className="text-[#EE0033]">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[240px] min-[1680px]:max-h-[260px] overflow-y-auto p-1 border border-slate-100 rounded-[10px] bg-slate-50/50">
              {isLoadingPackages ? (
                <div className="col-span-2 py-6 text-center text-[12.5px] min-[1680px]:text-[13px] text-[#64748B]">
                  Đang tải danh sách gói tập...
                </div>
              ) : packageList.length === 0 ? (
                <div className="col-span-2 py-6 text-center text-[12.5px] min-[1680px]:text-[13px] text-[#64748B]">
                  Hiện chưa có gói tập nào đang áp dụng.
                </div>
              ) : (
                packageList.map((pkg) => {
                  const isSelected = selectedPackage?.id === pkg.id;
                  return (
                    <div
                      key={pkg.id}
                      onClick={() => setSelectedPackage(pkg)}
                      className={cn(
                        'p-2.5 min-[1680px]:p-3 rounded-[8px] border transition-all cursor-pointer flex flex-col justify-between text-left select-none',
                        isSelected
                          ? 'border-[#064343] bg-[#F0F5F5] ring-1 ring-[#064343]'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-[12.5px] min-[1680px]:text-[13.5px] text-[#0F172A] leading-tight">
                          {pkg.name}
                        </span>
                        {isSelected && <Check className="w-4 h-4 text-[#064343] shrink-0" />}
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-2 pt-1 border-t border-slate-100">
                        <span className="text-[11px] min-[1680px]:text-[11.5px] text-[#64748B]">
                          {pkg.durationMonths ? `${pkg.durationMonths} tháng` : `${pkg.durationDays} ngày`}
                        </span>
                        <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-extrabold text-[#064343]">
                          {formatVND(pkg.price)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Chọn Huấn luyện viên (PT) phụ trách - Chỉ hiển thị khi chọn gói PT */}
          {isPt && (
            <div className="space-y-2 p-3 min-[1680px]:p-4 bg-emerald-50/50 border border-emerald-200/80 rounded-[10px] animate-in fade-in duration-200">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[12px] min-[1680px]:text-[13px] font-bold text-[#064343] flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-[#064343]" />
                  <span>Huấn luyện viên phụ trách</span>
                  <span className="text-[#EE0033]">*</span>
                </label>
                <span className="px-2 py-0.5 rounded-full text-[10.5px] min-[1680px]:text-[11px] font-bold bg-emerald-100 text-emerald-800">
                  Gói PT 1-1
                </span>
              </div>
              <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B]">
                Gói tập này là gói huấn luyện cá nhân (PT). Vui lòng chọn huấn luyện viên phụ trách trực tiếp cho hội viên.
              </p>

              {isLoadingTrainers ? (
                <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-white border border-slate-200 rounded-[8px] flex items-center gap-2 text-[12px] min-[1680px]:text-[13px] text-[#64748B]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />
                  <span>Đang tải danh sách huấn luyện viên...</span>
                </div>
              ) : (
                <select
                  value={selectedTrainerId}
                  onChange={(e) => setSelectedTrainerId(e.target.value)}
                  className="w-full h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-white border border-slate-200 rounded-[8px] text-[12.5px] min-[1680px]:text-[13.5px] text-[#0F172A] font-semibold outline-none focus:border-[#064343] focus:ring-1 focus:ring-[#064343] transition-colors cursor-pointer"
                >
                  <option value="">-- Chọn huấn luyện viên --</option>
                  {trainerList.map((tr) => (
                    <option key={tr.id} value={tr.id}>
                      {tr.fullName} {tr.specialties && tr.specialties.length > 0 ? `• Chuyên môn: ${tr.specialties.join(', ')}` : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Ngày bắt đầu & Ngày kết thúc */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-[1680px]:gap-4">
            <div className="space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                Ngày bắt đầu hiệu lực <span className="text-[#EE0033]">*</span>
              </label>
              <DatePicker
                id="contractStartDate"
                value={startDate}
                minDate={new Date()}
                onChange={(val) => setStartDate(val)}
                className="h-[38px] min-[1680px]:h-[42px] w-full text-[13px] min-[1680px]:text-[13.5px]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                Ngày kết thúc dự kiến
              </label>
              <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[12.5px] min-[1680px]:text-[13.5px] font-semibold text-[#0F172A]">
                {calculatedEndDate ? formatDate(calculatedEndDate) : '—'}
              </div>
            </div>
          </div>

          {/* Auto-preview bar cho Hợp đồng */}
          {selectedPackage && (
            <MemberPackageAutoPreviewBar
              title="Xem trước thời hạn hợp đồng"
              items={[
                {
                  label: 'Ngày bắt đầu',
                  value: formatDate(startDate),
                  badge: 'Bắt đầu',
                },
                ...(isPt
                  ? [
                      {
                        label: 'Huấn luyện viên phụ trách',
                        value: selectedTrainer ? selectedTrainer.fullName : 'Chưa chọn huấn luyện viên',
                        subText: selectedTrainer?.specialties?.join(', ') || undefined,
                        badge: '1-1',
                        highlight: Boolean(selectedTrainerId),
                      },
                    ]
                  : [
                      {
                        label: 'Thời hạn gói',
                        value: `${durationDays} ngày`,
                        subText: selectedPackage.name,
                      },
                    ]),
                {
                  label: 'Hết hạn dự kiến',
                  value: calculatedEndDate ? formatDate(calculatedEndDate) : '—',
                  highlight: true,
                  badge: 'Mới',
                },
              ]}
              note={
                isPt
                  ? 'Gói tập kèm huấn luyện viên. Hội viên sẽ được huấn luyện viên trực tiếp hướng dẫn theo lịch.'
                  : 'Ngày hết hạn được tính tự động dựa trên thời hạn quy định của gói tập.'
              }
            />
          )}

          {/* Ghi chú */}
          <div className="space-y-1.5">
            <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
              Ghi chú hợp đồng
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Nhập ghi chú cho hợp đồng (nếu có)..."
              className="w-full h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[12.5px] min-[1680px]:text-[13.5px] text-[#0F172A] placeholder:text-[#94A3B8] outline-none focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343] transition-colors"
            />
          </div>
        </div>

        {/* Cột Phải (5/12): Phương thức thanh toán & Xác nhận */}
        <div className="relative overflow-hidden lg:col-span-5 xl:col-span-4 bg-white rounded-[12px] border border-[#EAEDF2] px-4 sm:px-5 min-[1680px]:px-6 pt-4 min-[1680px]:pt-6 pb-5 min-[1680px]:pb-6 shadow-xs space-y-4">
          <div className="pb-3 border-b border-[#F1F5F9]">
            <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
              <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none pointer-events-none" />
              <h3 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
                Phương thức thanh toán
              </h3>
            </div>
          </div>

          {pendingPayment ? (
            <div className="space-y-3">
              <GatewayPaymentPanel
                paymentInfo={pendingPayment}
                onPaid={handleGatewayPaid}
                onCancelled={handleGatewayCancelled}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setPendingPayment(null);
                    setCreatedPendingPackageId(null);
                    queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
                    queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
                    const msg = 'Hợp đồng đã được lưu ở trạng thái Chờ thanh toán.';
                    setToastMessage({ type: 'success', text: msg });
                    window.dispatchEvent(new CustomEvent('gymx:flash-toast', { detail: { type: 'success', message: msg } }));
                    onSuccess?.();
                  }}
                  className="w-full h-[36px] min-[1680px]:h-[40px] rounded-[8px] bg-white border border-[#CDD5DF] hover:bg-slate-50 text-[12.5px] min-[1680px]:text-[13.5px] font-medium text-[#525252] transition-colors cursor-pointer"
                >
                  Đóng chờ thanh toán
                </button>
                <button
                  type="button"
                  onClick={() => handleGatewayCancelled()}
                  className="w-full h-[36px] min-[1680px]:h-[40px] rounded-[8px] bg-[#064343] hover:bg-[#053737] text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-white transition-colors cursor-pointer"
                >
                  Đổi phương thức
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3 min-[1680px]:space-y-3.5">
              {/* Radio Phương thức */}
              <div className="space-y-2">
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
                      onClick={() => setPaymentMethod(opt.value as PaymentMethod)}
                      className={cn(
                        'w-full p-2.5 min-[1680px]:p-3 rounded-[10px] border transition-all cursor-pointer flex items-center justify-between gap-3 text-left select-none',
                        isSelected
                          ? 'bg-[#F0F5F5] border-[#064343]/40 shadow-2xs'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className={cn(
                            'w-7 h-7 min-[1680px]:w-8 min-[1680px]:h-8 rounded-[7px] flex items-center justify-center shrink-0',
                            isSelected ? 'bg-[#064343] text-white' : 'bg-slate-100 text-slate-500'
                          )}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-[12.5px] min-[1680px]:text-[13px] font-bold text-[#0F172A] leading-tight">
                            {opt.title}
                          </p>
                          <p className="text-[10.5px] min-[1680px]:text-[11px] text-[#64748B] mt-0.5">{opt.desc}</p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          'w-4 h-4 rounded-full flex items-center justify-center border',
                          isSelected ? 'border-[#064343] bg-white' : 'border-slate-300'
                        )}
                      >
                        {isSelected && <span className="w-2 h-2 rounded-full bg-[#064343]" />}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Nhập tiền mặt nếu chọn CASH */}
              {paymentMethod === 'CASH' && selectedPackage && (
                <div className="space-y-3 pt-1 border-t border-slate-100">
                  <div className="space-y-1">
                    <label className="text-[12px] min-[1680px]:text-[12.5px] font-medium text-[#202939]">
                      Tiền khách đưa <span className="text-[#EE0033]">*</span>
                    </label>
                    <div className="h-[38px] min-[1680px]:h-[40px] px-3 bg-white border border-slate-200 rounded-[8px] flex items-center">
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
                        className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] font-bold text-[#064343] outline-none"
                      />
                      <span className="text-[11.5px] min-[1680px]:text-[12px] font-bold text-[#064343] ml-2 select-none">
                        VND
                      </span>
                    </div>
                    {cashError && (
                      <p className="text-[11px] min-[1680px]:text-[11.5px] text-[#EE464C] leading-none mt-1">{cashError}</p>
                    )}

                    {/* Quick cash pills */}
                    {quickCashOptions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {quickCashOptions.map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => {
                              setCashGiven(amt);
                              setCashError(null);
                            }}
                            className={cn(
                              'h-[26px] min-[1680px]:h-[28px] px-2 min-[1680px]:px-2.5 rounded-[6px] text-[11px] min-[1680px]:text-[11.5px] font-medium leading-none transition-colors cursor-pointer inline-flex items-center justify-center',
                              cashGiven === amt
                                ? 'bg-[#064343] text-white'
                                : 'bg-[#F0F5F5] text-[#334155] hover:bg-[#E3EDED]'
                            )}
                          >
                            {formatSalaryNumber(amt)} ₫
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="text-[12px] min-[1680px]:text-[12.5px] font-medium text-[#202939]">
                      Tiền thừa trả khách
                    </label>
                    <div className="h-[38px] min-[1680px]:h-[40px] px-3 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center">
                      <span className="text-[13px] min-[1680px]:text-[14px] font-bold text-[#064343]">
                        {cashGiven !== '' && Number(cashGiven) >= selectedPackage.price
                          ? formatSalaryNumber(changeAmount)
                          : '0'}
                      </span>
                      <span className="text-[11.5px] min-[1680px]:text-[12px] font-bold text-[#064343] ml-auto select-none">
                        VND
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Tổng thanh toán */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-semibold text-[#64748B]">Tổng tiền:</span>
                <span className="text-[18px] min-[1680px]:text-[20px] font-bold text-[#064343]">
                  {selectedPackage ? formatVND(selectedPackage.price) : '0 ₫'}
                </span>
              </div>

              {/* Nút gửi */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedPackage(null)}
                  disabled={isSubmitting}
                  className="h-[38px] min-[1680px]:h-[44px] bg-white hover:bg-slate-50 border border-slate-200 text-[#202939] text-[13px] min-[1680px]:text-[14px] font-medium rounded-[8px] transition-colors cursor-pointer flex items-center justify-center disabled:opacity-50"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting || !selectedPackage || !selectedMemberId}
                  className="h-[38px] min-[1680px]:h-[44px] bg-[#064343] hover:bg-[#053737] text-white text-[13px] min-[1680px]:text-[14px] font-normal rounded-[8px] transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang xử lý...</span>
                    </>
                  ) : (
                    <span>Đăng ký &amp; duyệt</span>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ContractRegisterForm;
