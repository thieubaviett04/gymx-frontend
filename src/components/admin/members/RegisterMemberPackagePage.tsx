'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Printer,
  Copy,
  AlertCircle,
  AlertTriangle,
  Search,
  Plus,
  UserCheck,
  UserPlus,
  X,
  Banknote,
  QrCode,
} from 'lucide-react';
import { useRouter, usePathname } from '@/i18n/routing';
import { useUiStore } from '@/lib/store/uiStore';
import { adminMemberService, packageService, paymentService, trainerService } from '@/lib/api';
import type { TrainerProfile } from '@/types/trainer';
import {
  Alert,
  Badge,
  DatePicker,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { ConnectionErrorState, GatewayPaymentPanel } from '@/components/shared';
import { formatPaymentMethodLabel } from '@/lib/payments';
import { formatSalaryNumber, formatDate, cn } from '@/lib/utils';
import { getErrorMessage } from '@/lib/utils/error-helper';
import {
  MEMBER_STATUS_LABELS,
  formatMemberGender,
  getMemberStatusBadgeVariant,
  type MemberDetail,
  type MemberPackageDetail,
  type MemberSummary,
  type RegisterPackageRequest,
} from '@/types/member';
import type { PackageSummary } from '@/types/package';
import type {
  PaymentGatewayInfo,
  PaymentMethod,
  PaymentMethodType,
  PaymentNotificationPayload,
} from '@/types/payment';

interface RegisterMemberPackagePageProps {
  id?: string;
  title?: string;
  onSuccess?: () => void;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getDurationDays(pkg: PackageSummary | null): number {
  if (!pkg) return 0;
  if (pkg.durationDays > 0) return pkg.durationDays;
  if (pkg.durationMonths > 0) return pkg.durationMonths * 30;
  return 30;
}

function FormReadOnlyField({
  label,
  value,
  placeholder = 'Chưa chọn',
  required = false,
  suffix,
  highlight = false,
  className,
}: {
  label: string;
  value?: string | null;
  placeholder?: string;
  required?: boolean;
  suffix?: string;
  highlight?: boolean;
  className?: string;
}) {
  const hasValue = Boolean(value && value.trim() !== '');
  return (
    <div className={cn('flex flex-col gap-1.5 min-w-0', className)}>
      <label className="text-[13px] font-medium text-[#202939] flex items-center gap-1">
        <span>{label}</span>
        {required && <span className="text-[#EE0033]">*</span>}
      </label>
      <div className="h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center justify-between gap-2 text-[14px]">
        <span
          className={cn(
            'truncate',
            !hasValue
              ? 'text-[#697586] font-normal'
              : highlight
              ? 'text-[#064343] font-semibold'
              : 'text-[#202939] font-normal'
          )}
          title={hasValue ? value || undefined : undefined}
        >
          {hasValue ? value : placeholder}
        </span>
        {suffix && <span className="text-[13px] text-[#64748B] shrink-0">{suffix}</span>}
      </div>
    </div>
  );
}

export function RegisterMemberPackagePage({
  id: propId,
  title = 'Hợp đồng gói tập',
  onSuccess,
}: RegisterMemberPackagePageProps) {
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname() || '';
  const queryClient = useQueryClient();
  const setHeaderRightContent = useUiStore((s) => s.setHeaderRightContent);

  const routeMemberId = propId || (params?.id as string) || '';
  const [selectedMemberId, setSelectedMemberId] = useState<string>(routeMemberId);
  const [memberComboboxOpen, setMemberComboboxOpen] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');

  const [packageComboboxOpen, setPackageComboboxOpen] = useState(false);

  const isReceptionist = pathname.includes('/receptionist');
  const baseMembersPath = isReceptionist ? '/receptionist/members' : '/admin/members';
  const createMemberPath = `${baseMembersPath}/create`;

  useEffect(() => {
    if (routeMemberId) {
      setSelectedMemberId(routeMemberId);
      return;
    }
    try {
      const sp = new URLSearchParams(window.location.search);
      const qMemberId = sp.get('memberId');
      if (qMemberId) {
        setSelectedMemberId(qMemberId);
      }
    } catch {}
  }, [routeMemberId]);

  const activeMemberId = selectedMemberId;

  const todayDate = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const todayStr = useMemo(() => {
    const y = todayDate.getFullYear();
    const m = String(todayDate.getMonth() + 1).padStart(2, '0');
    const d = String(todayDate.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, [todayDate]);

  const [packages, setPackages] = useState<PackageSummary[]>([]);
  const [isLoadingPackages, setIsLoadingPackages] = useState(true);
  const [packageSearch, setPackageSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedPackage, setSelectedPackage] = useState<PackageSummary | null>(null);
  const [selectedTrainerId, setSelectedTrainerId] = useState<string>('');
  const [trainerComboboxOpen, setTrainerComboboxOpen] = useState(false);
  const [trainerSearch, setTrainerSearch] = useState('');
  const [startDate, setStartDate] = useState(todayStr);
  const [note, setNote] = useState('');

  const isPt = useMemo(() => {
    if (!selectedPackage) return false;
    const catName = (selectedPackage.categoryName || '').toLowerCase();
    const name = (selectedPackage.name || '').toLowerCase();
    const code = (selectedPackage.packageCode || '').toLowerCase();
    return catName.includes('pt') || name.includes('pt') || code.includes('pt');
  }, [selectedPackage]);

  const { data: trainersData } = useQuery({
    queryKey: ['trainers-active-lookup-admin-page'],
    queryFn: async () => {
      try {
        const res = await trainerService.list({ pageSize: 100 });
        const raw = res?.data;
        if (Array.isArray(raw)) return raw;
        return (raw as { items?: any[] })?.items || [];
      } catch {
        return [];
      }
    },
  });

  const trainerList = useMemo(() => {
    if (!trainersData) return [];
    return (trainersData as any[]).map((tr) => ({
      id: tr.id,
      fullName: tr.user?.fullName || tr.fullName || 'Huấn luyện viên',
      specialties: tr.specialties || (tr.specializationName ? [tr.specializationName] : []),
    }));
  }, [trainersData]);

  const selectedTrainer = useMemo(
    () => trainerList.find((t) => t.id === selectedTrainerId) || null,
    [trainerList, selectedTrainerId]
  );

  const filteredTrainers = useMemo(() => {
    if (!trainerSearch.trim()) return trainerList;
    const q = trainerSearch.toLowerCase();
    return trainerList.filter(
      (tr) =>
        tr.fullName.toLowerCase().includes(q) ||
        (tr.specialties && tr.specialties.some((s: string) => s.toLowerCase().includes(q)))
    );
  }, [trainerList, trainerSearch]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);
  const [cashGiven, setCashGiven] = useState<number | ''>('');
  const [cashError, setCashError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingPayment, setPendingPayment] = useState<PaymentGatewayInfo | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const channelRef = useRef<BroadcastChannel | null>(null);
  const SESSION_STORAGE_KEY = 'gymx_pending_register_package';

  // Khôi phục phiên QR thanh toán nếu lễ tân chuyển trang rồi quay lại trong vòng 60s
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!data?.paymentInfo) return;

      const exp = data.paymentInfo.expiresAt ?? data.paymentInfo.expireAt ?? data.paymentInfo.expiredAt;
      let isStillValid = false;
      if (typeof exp === 'number') {
        const expMs = exp > 1_000_000_000_000 ? exp : exp > 1_000_000_000 ? exp * 1000 : (data.savedAt || Date.now()) + exp * 1000;
        isStillValid = expMs > Date.now();
      } else if (typeof exp === 'string') {
        const dt = new Date(exp).getTime();
        isStillValid = !isNaN(dt) && dt > Date.now();
      } else if (data.savedAt) {
        isStillValid = data.savedAt + 60_000 > Date.now();
      }

      if (isStillValid) {
        if (data.memberId && !routeMemberId) {
          setSelectedMemberId(data.memberId);
        }
        if (data.selectedPackage) {
          setSelectedPackage(data.selectedPackage);
        }
        if (data.startDate) {
          setStartDate(data.startDate);
        }
        if (data.note) {
          setNote(data.note);
        }
        setPaymentMethod('VIETQR');
        setPendingPayment(data.paymentInfo);
        if (data.invoiceNumber) {
          setInvoiceNumber(data.invoiceNumber);
        }
      } else {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {}
  }, [routeMemberId]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    setHeaderRightContent(null);
    return () => setHeaderRightContent(null);
  }, [setHeaderRightContent]);

  const { data: memberListRes, isLoading: isLoadingMembers } = useQuery({
    queryKey: ['admin-members-picker', memberSearch],
    queryFn: () =>
      adminMemberService.list({
        search: memberSearch.trim() || undefined,
        pageSize: 15,
      }),
    enabled: memberComboboxOpen,
  });

  const memberCandidates: MemberSummary[] = memberListRes?.data?.items ?? [];

  const {
    data: memberRes,
    isLoading: isLoadingMember,
    isError: isMemberError,
    refetch: refetchMember,
  } = useQuery({
    queryKey: ['admin-member', activeMemberId],
    queryFn: () => adminMemberService.byId(activeMemberId),
    enabled: !!activeMemberId,
  });

  const member: MemberDetail | undefined = activeMemberId ? memberRes?.data : undefined;

  const { data: memberPackagesRes } = useQuery({
    queryKey: ['admin-member-packages', activeMemberId],
    queryFn: () => adminMemberService.packages(activeMemberId),
    enabled: !!activeMemberId,
  });

  const existingMemberPackages: MemberPackageDetail[] = activeMemberId
    ? (memberPackagesRes?.data ?? [])
    : [];

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        channelRef.current = new BroadcastChannel('gymx_pos_display');
      } catch {
        channelRef.current = null;
      }
    }
    return () => {
      if (channelRef.current) {
        try {
          channelRef.current.postMessage({ type: 'RESET_STANDBY' });
          channelRef.current.close();
        } catch {}
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadPackages() {
      setIsLoadingPackages(true);
      setErrorMessage(null);
      try {
        let items: PackageSummary[] = [];
        try {
          const res = await packageService.getPackages({ pageSize: 100 });
          if (res?.data && Array.isArray((res.data as { items?: PackageSummary[] }).items)) {
            items = (res.data as { items: PackageSummary[] }).items;
          } else if (res && Array.isArray(res.data)) {
            items = res.data as PackageSummary[];
          }
        } catch {
          items = [];
        }

        if (items.length === 0) {
          const adminRes = await packageService.adminList({ pageSize: 100 });
          items = (adminRes?.data as { items?: PackageSummary[] })?.items || [];
        }

        if (cancelled) return;
        const activeItems = items.filter((p) => p.status === 'ACTIVE');
        setPackages(activeItems.length > 0 ? activeItems : items);
      } catch {
        if (!cancelled) {
          setErrorMessage('Không thể tải danh sách gói tập. Vui lòng thử lại sau.');
        }
      } finally {
        if (!cancelled) {
          setIsLoadingPackages(false);
        }
      }
    }

    loadPackages();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const categories = useMemo(() => {
    return Array.from(
      new Set(
        packages
          .map((p) => p.categoryName?.trim())
          .filter((name): name is string => Boolean(name))
      )
    );
  }, [packages]);

  const filteredPackages = useMemo(() => {
    return packages.filter((p) => {
      const matchesCat =
        selectedCategory === 'ALL' ||
        (p.categoryName?.trim() || '') === selectedCategory;
      if (!matchesCat) return false;
      if (!packageSearch.trim()) return true;
      const q = packageSearch.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.packageCode.toLowerCase().includes(q) ||
        (p.categoryName && p.categoryName.toLowerCase().includes(q))
      );
    });
  }, [packages, selectedCategory, packageSearch]);

  const duplicateActivePackage = useMemo(() => {
    if (!selectedPackage || !activeMemberId) return null;
    return (
      existingMemberPackages.find(
        (mp) =>
          mp.packageId === selectedPackage.id &&
          (mp.status === 'ACTIVE' || mp.status === 'SUSPENDED')
      ) || null
    );
  }, [existingMemberPackages, selectedPackage, activeMemberId]);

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

  const changeAmount = useMemo(() => {
    if (!selectedPackage || cashGiven === '') return 0;
    return Number(cashGiven) - selectedPackage.price;
  }, [cashGiven, selectedPackage]);

  const quickCashOptions = useMemo(() => {
    if (!selectedPackage) return [];
    const p = selectedPackage.price;
    const options: number[] = [p];
    const roundNext100k = Math.ceil(p / 100000) * 100000;
    if (roundNext100k > p && !options.includes(roundNext100k)) {
      options.push(roundNext100k);
    }
    const roundNext500k = Math.ceil(p / 500000) * 500000;
    if (roundNext500k > p && !options.includes(roundNext500k)) {
      options.push(roundNext500k);
    }
    const standardDenominations = [500000, 1000000, 2000000, 5000000];
    for (const d of standardDenominations) {
      if (d > p && !options.includes(d) && options.length < 4) {
        options.push(d);
      }
    }
    return options;
  }, [selectedPackage]);

  const broadcastPaymentPending = useCallback(
    (
      pkg: PackageSummary | null,
      method: PaymentMethod,
      currentCash: number | '',
      gatewayInfo?: PaymentGatewayInfo | null,
      qrDataUrl?: string
    ) => {
      if (!channelRef.current || !pkg || !member) return;
      try {
        const code = member.memberCode ? member.memberCode.trim().toUpperCase() : 'DK';
        const content = gatewayInfo ? `Đơn #${gatewayInfo.orderCode}` : `GYMX ${code} ${pkg.packageCode}`;

        channelRef.current.postMessage({
          type: 'PAYMENT_PENDING',
          data: {
            orderCode: gatewayInfo?.orderCode,
            memberName: member.fullName,
            memberCode: member.memberCode,
            packageName: pkg.name,
            packageCode: pkg.packageCode,
            amount: gatewayInfo?.amount ?? pkg.price,
            paymentMethod: method,
            cashGiven: currentCash === '' ? 0 : Number(currentCash),
            changeAmount: currentCash === '' ? 0 : Math.max(0, Number(currentCash) - pkg.price),
            qrUrl: qrDataUrl,
            transferContent: content,
            bankName: gatewayInfo ? 'PayOS VietQR' : 'VietQR 24/7',
            accountNo: gatewayInfo ? String(gatewayInfo.orderCode) : '',
            accountName: 'GYMX FITNESS AND YOGA',
            invoiceCode: gatewayInfo?.invoiceNumber,
          },
        });
      } catch {}
    },
    [member]
  );

  useEffect(() => {
    if (selectedPackage && member && paymentMethod && paymentMethod !== 'VIETQR') {
      broadcastPaymentPending(selectedPackage, paymentMethod, cashGiven);
    }
  }, [selectedPackage, paymentMethod, cashGiven, member, broadcastPaymentPending]);

  const handleCopy = (text: string, field: string) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  const handleSelectMember = (m: MemberSummary) => {
    setSelectedMemberId(m.id);
    setMemberComboboxOpen(false);
    setMemberSearch('');
    setPendingPayment(null);
    setErrorMessage(null);
  };

  const handleClearMember = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedMemberId('');
    setPendingPayment(null);
    setErrorMessage(null);
  };

  const handleSelectPackage = (pkg: PackageSummary) => {
    setSelectedPackage(pkg);
    setSelectedTrainerId('');
    setTrainerComboboxOpen(false);
    setTrainerSearch('');
    setPackageComboboxOpen(false);
    setPackageSearch('');
    setCashGiven('');
    setCashError(null);
    setPendingPayment(null);
    setErrorMessage(null);
  };

  const handleClearPackage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedPackage(null);
    setSelectedTrainerId('');
    setTrainerComboboxOpen(false);
    setTrainerSearch('');
    setCashGiven('');
    setCashError(null);
    setPendingPayment(null);
    setErrorMessage(null);
  };

  const handleGatewayPaid = useCallback(
    (payload: PaymentNotificationPayload) => {
      if (!selectedPackage || !member) return;
      const finalInv = payload.invoiceNumber || pendingPayment?.invoiceNumber || invoiceNumber;
      setInvoiceNumber(finalInv);
      setPendingPayment(null);
      try {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      } catch {}
      setToast({
        type: 'success',
        message: 'Thanh toán thành công.',
      });

      queryClient.invalidateQueries({ queryKey: ['admin-member', activeMemberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages', activeMemberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-transactions', activeMemberId] });

      if (channelRef.current) {
        try {
          channelRef.current.postMessage({
            type: 'PAYMENT_SUCCESS',
            data: {
              orderCode: payload.orderCode,
              memberName: member.fullName,
              memberCode: member.memberCode || '',
              packageName: selectedPackage.name,
              amount: payload.amount || selectedPackage.price,
              invoiceCode: finalInv,
            },
          });
        } catch {}
      }

      setSelectedPackage(null);
      setPaymentMethod(null);
      setCashGiven('');
      setCashError(null);
      setErrorMessage(null);
      setNote('');

      window.scrollTo({ top: 0, behavior: 'smooth' });
      onSuccess?.();
    },
    [selectedPackage, member, pendingPayment, invoiceNumber, queryClient, activeMemberId, onSuccess]
  );

  const handleGatewayCancelled = useCallback(
    (payload?: Partial<PaymentNotificationPayload> | unknown) => {
      const orderCode =
        payload && typeof payload === 'object' && 'orderCode' in payload
          ? (payload as Partial<PaymentNotificationPayload>).orderCode
          : pendingPayment?.orderCode;

      if (orderCode) {
        paymentService.cancel(orderCode).catch(() => {});
      }
      setPendingPayment(null);
      try {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      } catch {}
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages', activeMemberId] });

      if (channelRef.current) {
        try {
          channelRef.current.postMessage({ type: 'RESET_STANDBY' });
        } catch {}
      }

      const isExp =
        payload && typeof payload === 'object' && 'status' in payload
          ? (payload as Partial<PaymentNotificationPayload>).status === 'EXPIRED'
          : false;

      const msg = isExp ? 'Mã QR thanh toán đã hết hạn.' : 'Giao dịch thanh toán đã bị hủy.';
      setErrorMessage(null);
      setToast({ type: 'error', message: msg });
    },
    [queryClient, activeMemberId, pendingPayment]
  );

  const handleSubmit = useCallback(async () => {
    if (!activeMemberId || !member) {
      setErrorMessage('Vui lòng chọn hội viên trước khi đăng ký gói tập.');
      return;
    }
    if (!selectedPackage) {
      setErrorMessage('Vui lòng chọn gói tập trước khi thanh toán.');
      return;
    }
    if (!startDate) {
      setErrorMessage('Vui lòng chọn ngày bắt đầu hiệu lực.');
      return;
    }
    if (isPt && !selectedTrainerId) {
      setErrorMessage('Vui lòng chọn huấn luyện viên (PT) phụ trách.');
      setToast({ type: 'error', message: 'Vui lòng chọn huấn luyện viên (PT) phụ trách cho gói PT này.' });
      return;
    }
    if (!paymentMethod) {
      setErrorMessage('Vui lòng chọn phương thức thanh toán.');
      return;
    }
    if (paymentMethod === 'CASH') {
      if (cashGiven === '' || Number(cashGiven) < selectedPackage.price) {
        setCashError('Số tiền khách đưa chưa đủ để thanh toán.');
        setErrorMessage('Vui lòng kiểm tra lại số tiền khách đưa.');
        return;
      }
    }

    setCashError(null);
    setErrorMessage(null);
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
      const res = await adminMemberService.registerPackage(activeMemberId, payload);
      const created = res?.data;

      if (created?.paymentInfo) {
        setInvoiceNumber(created.paymentInfo.invoiceNumber || '');
        setPendingPayment(created.paymentInfo);
        try {
          sessionStorage.setItem(
            SESSION_STORAGE_KEY,
            JSON.stringify({
              memberId: activeMemberId,
              selectedPackage,
              startDate,
              note,
              paymentInfo: created.paymentInfo,
              invoiceNumber: created.paymentInfo.invoiceNumber || '',
              savedAt: Date.now(),
            })
          );
        } catch {}
        broadcastPaymentPending(selectedPackage, 'VIETQR', '', created.paymentInfo);
        setToast({
          type: 'success',
          message: `Đã tạo giao dịch #${created.paymentInfo.orderCode}.`,
        });
        return;
      }

      const generatedInv = `INV-${Date.now().toString().slice(-8)}`;
      setInvoiceNumber(generatedInv);

      queryClient.invalidateQueries({ queryKey: ['admin-member', activeMemberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages', activeMemberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-transactions', activeMemberId] });

      if (channelRef.current) {
        try {
          channelRef.current.postMessage({
            type: 'PAYMENT_SUCCESS',
            data: {
              memberName: member.fullName,
              memberCode: member.memberCode || '',
              packageName: selectedPackage.name,
              amount: selectedPackage.price,
              invoiceCode: generatedInv,
            },
          });
        } catch {}
      }

      setToast({ type: 'success', message: 'Đăng ký gói tập thành công.' });

      setSelectedPackage(null);
      setPaymentMethod(null);
      setCashGiven('');
      setCashError(null);
      setErrorMessage(null);
      setNote('');

      window.scrollTo({ top: 0, behavior: 'smooth' });
      onSuccess?.();
    } catch (err: unknown) {
      const msg = getErrorMessage(err) || 'Đăng ký gói tập thất bại.';
      setErrorMessage(null);
      setToast({ type: 'error', message: msg });
    } finally {
      setIsSubmitting(false);
    }
  }, [
    activeMemberId,
    member,
    selectedPackage,
    startDate,
    paymentMethod,
    cashGiven,
    note,
    queryClient,
    broadcastPaymentPending,
  ]);

  const handleBack = useCallback(() => {
    if (activeMemberId) {
      router.push(`${baseMembersPath}/${activeMemberId}?tab=packages`);
    } else {
      router.push(baseMembersPath);
    }
  }, [activeMemberId, router, baseMembersPath]);

  if (activeMemberId && isMemberError) {
    return (
      <div className="w-full bg-white rounded-[12px] p-8 border border-[#E2E8F0] min-h-[460px] flex flex-col justify-center">
        <ConnectionErrorState onRetry={() => refetchMember()} />
      </div>
    );
  }

  return (
    <div className="w-full flex-1 flex flex-col min-h-[calc(100vh-140px)]">
      {toast && (
        <div className="fixed top-3.5 md:top-4 left-1/2 lg:left-[calc(50%+130px)] -translate-x-1/2 z-[100] max-w-[90vw] md:max-w-[560px] w-auto pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200">
          <Alert
            size="sm"
            variant={toast.type === 'success' ? 'success' : 'danger'}
            onClose={() => setToast(null)}
            className="w-auto min-w-[280px] max-w-[90vw] md:max-w-[560px] shadow-[0px_8px_24px_rgba(0,0,0,0.15)] border border-[#E5E5E5] bg-white pr-3"
          >
            <p className="text-[13px] font-normal text-[#202939] leading-snug break-words">
              {toast.message}
            </p>
          </Alert>
        </div>
      )}

      <div className="w-full flex-1 flex flex-col lg:flex-row gap-4 items-stretch min-h-full">
        <div className="relative flex-1 min-w-0 bg-white rounded-[12px] p-5 sm:p-6 2xl:p-[28px_32px] border border-[#E2E8F0] shadow-xs overflow-hidden flex flex-col min-h-full">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-7">
            <div className="relative flex items-center">
              <div className="absolute -left-5 sm:-left-6 2xl:-left-[32px] top-1/2 -translate-y-1/2 w-[4px] h-[22px] 2xl:h-[24px] bg-[#064343] rounded-none pointer-events-none" />
              <h2 className="text-[18px] 2xl:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
                {title}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => router.push(createMemberPath)}
              className="h-[40px] 2xl:h-[42px] px-4 bg-[#064343] hover:bg-[#053737] text-white text-[13.5px] 2xl:text-[14px] font-medium rounded-[10px] shadow-[0px_6px_30px_0px_rgba(175,190,211,0.15)] transition-all cursor-pointer inline-flex items-center justify-center gap-2 active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              <span>Thêm hội viên mới</span>
            </button>
          </div>

          <div className="flex flex-col space-y-8 flex-1">
            <section className="bg-white">
              <div className="border-b border-[#F1F5F9] pb-2.5 mb-5 flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  THÔNG TIN HỘI VIÊN
                </h4>
                <div className="flex items-center gap-3">
                  {isLoadingMember && activeMemberId && (
                    <span className="inline-flex items-center gap-1.5 text-[12px] text-[#64748B]">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#064343]" />
                      <span>Đang tải thông tin...</span>
                    </span>
                  )}
                  {member && !isLoadingMember && (
                    <button
                      type="button"
                      onClick={() => router.push(`${baseMembersPath}/${member.id}`)}
                      className="text-[12.5px] font-medium text-[#064343] hover:underline cursor-pointer"
                    >
                      Xem hồ sơ
                    </button>
                  )}
                </div>
              </div>

              <div className="px-1 sm:px-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-5 gap-y-4">
                  {/* Hàng 1 - Cột 1: Chọn hội viên */}
                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939] flex items-center gap-1">
                      Chọn hội viên <span className="text-[#EE0033]">*</span>
                    </label>
                    <Popover open={memberComboboxOpen} onOpenChange={setMemberComboboxOpen}>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          role="combobox"
                          aria-expanded={memberComboboxOpen}
                          className={cn(
                            'flex h-[42px] w-full items-center justify-between rounded-[8px] border px-3.5 py-2 text-[14px] text-[#2F3D50] shadow-2xs transition-colors outline-none cursor-pointer',
                            memberComboboxOpen
                              ? 'border-[#064343] bg-white ring-1 ring-[#064343]'
                              : 'border-slate-200 bg-slate-50 hover:border-[#064343]'
                          )}
                        >
                          <span className={cn('truncate', !member && 'text-[#697586]')}>
                            {member
                              ? `${member.fullName} · ${member.memberCode || 'Chưa chọn'}${member.phoneNumber ? ` · ${member.phoneNumber}` : ''}`
                              : 'Chọn hội viên...'}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0 ml-2">
                            {member && (
                              <span
                                onClick={handleClearMember}
                                className="p-0.5 rounded-full hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors"
                                title="Bỏ chọn hội viên"
                              >
                                <X className="w-3.5 h-3.5" />
                              </span>
                            )}
                            <ChevronDown className="w-4 h-4 text-[#064343] stroke-[2.2]" />
                          </div>
                        </button>
                      </PopoverTrigger>

                      <PopoverContent
                        align="start"
                        side="bottom"
                        sideOffset={6}
                        avoidCollisions={false}
                        className="w-[var(--radix-popover-trigger-width)] min-w-[300px] p-2 bg-white border border-[#E2E8F0] rounded-[10px] shadow-[0px_10px_30px_rgba(0,0,0,0.12)] z-50"
                      >
                        <div className="h-[38px] px-3 mb-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] transition-colors">
                          <Search className="w-4 h-4 text-[#697586] shrink-0" />
                          <input
                            type="text"
                            value={memberSearch}
                            onChange={(e) => setMemberSearch(e.target.value)}
                            placeholder="Tìm theo tên, SĐT hoặc mã hội viên..."
                            className="w-full bg-transparent text-[13.5px] text-[#202939] placeholder:text-[#697586] outline-none"
                            autoFocus
                          />
                        </div>

                        <div className="max-h-[240px] overflow-y-auto space-y-1">
                          {isLoadingMembers ? (
                            <div className="py-6 flex items-center justify-center gap-2 text-[13px] text-[#64748B]">
                              <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />
                              <span>Đang tìm hội viên...</span>
                            </div>
                          ) : memberCandidates.length === 0 ? (
                            <div className="py-6 text-center text-[13px] text-[#64748B]">
                              Không tìm thấy hội viên phù hợp.
                            </div>
                          ) : (
                            memberCandidates.map((m) => {
                              const isCurrent = m.id === activeMemberId;
                              return (
                                <button
                                  key={m.id}
                                  type="button"
                                  onClick={() => handleSelectMember(m)}
                                  className={cn(
                                    'w-full px-3 py-2 rounded-[6px] text-left transition-colors cursor-pointer flex items-center justify-between gap-2',
                                    isCurrent
                                      ? 'bg-[#E3EDED] text-[#064343]'
                                      : 'bg-white hover:bg-[#F0F5F5] text-[#202939]'
                                  )}
                                >
                                  <div className="min-w-0">
                                    <p className="text-[13.5px] font-medium truncate">
                                      {m.fullName}
                                    </p>
                                    <p className="text-[12px] text-[#64748B] truncate">
                                      {m.memberCode} · {m.phoneNumber || 'Chưa chọn'}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <Badge
                                      variant={getMemberStatusBadgeVariant(m.status)}
                                      className="text-[11px] px-2 py-0.5"
                                    >
                                      {MEMBER_STATUS_LABELS[m.status] || m.status}
                                    </Badge>
                                    {isCurrent && <Check className="w-4 h-4 text-[#064343]" />}
                                  </div>
                                </button>
                              );
                            })
                          )}
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>

                  {/* Hàng 1 - Cột 2: Mã hội viên */}
                  <FormReadOnlyField
                    label="Mã hội viên"
                    value={member?.memberCode}
                    placeholder="Chưa chọn"
                  />

                  {/* Hàng 1 - Cột 3: Số điện thoại */}
                  <FormReadOnlyField
                    label="Số điện thoại"
                    value={member?.phoneNumber}
                    placeholder="Chưa chọn"
                  />

                  {/* Hàng 2 - Cột 1: Email */}
                  <FormReadOnlyField
                    label="Email"
                    value={member?.email}
                    placeholder="Chưa chọn"
                  />

                  {/* Hàng 2 - Cột 2: Giới tính */}
                  <FormReadOnlyField
                    label="Giới tính"
                    value={member?.gender ? formatMemberGender(member.gender) : ''}
                    placeholder="Chưa chọn"
                  />

                  {/* Hàng 2 - Cột 3: Ngày tham gia */}
                  <FormReadOnlyField
                    label="Ngày tham gia"
                    value={member?.joinedAt ? formatDate(member.joinedAt) : ''}
                    placeholder="Chưa chọn"
                  />

                  {/* Hàng 3 - Cột 1: Địa chỉ */}
                  <FormReadOnlyField
                    label="Địa chỉ"
                    value={member?.address}
                    placeholder="Chưa chọn"
                  />

                  {/* Hàng 3 - Cột 2: Ghi chú (bằng kích thước 1 cột chuẩn) */}
                  <div className="flex flex-col gap-1.5 min-w-0 col-span-1">
                    <label htmlFor="registerNote" className="text-[13px] font-medium text-[#202939]">
                      Ghi chú
                    </label>
                    <div className="h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center transition-colors focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                      <input
                        id="registerNote"
                        type="text"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Nhập ghi chú hợp đồng..."
                        className="w-full bg-transparent text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                      />
                    </div>
                  </div>

                  {/* Hàng 3 - Cột 3: Giữ chỗ cân đối lưới 3 cột */}
                  <div className="hidden xl:block col-span-1" />
                </div>
              </div>
            </section>

            <section className="bg-white">
              <div className="border-b border-[#F1F5F9] pb-2.5 mb-5 flex items-center justify-between gap-2">
                <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  GÓI TẬP &amp; THỜI HẠN
                </h4>
                <span className="text-[12.5px] text-[#64748B]">
                  Còn <span className="text-[#064343] font-semibold">{filteredPackages.length}</span> gói đang mở bán
                </span>
              </div>

              <div className="px-1 sm:px-3 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-5 gap-y-4">
                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939] flex items-center gap-1">
                      Gói tập <span className="text-[#EE0033]">*</span>
                    </label>
                    <Popover open={packageComboboxOpen} onOpenChange={setPackageComboboxOpen}>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          role="combobox"
                          aria-expanded={packageComboboxOpen}
                          className={cn(
                            'flex h-[42px] w-full items-center justify-between rounded-[8px] border px-3.5 py-2 text-[14px] text-[#2F3D50] shadow-2xs transition-colors outline-none cursor-pointer',
                            packageComboboxOpen
                              ? 'border-[#064343] bg-white ring-1 ring-[#064343]'
                              : 'border-slate-200 bg-slate-50 hover:border-[#064343]'
                          )}
                        >
                          <span className={cn('truncate', !selectedPackage && 'text-[#697586]')}>
                            {selectedPackage
                              ? `${selectedPackage.name} (${selectedPackage.packageCode})`
                              : 'Chọn gói tập...'}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0 ml-2">
                            {selectedPackage && (
                              <span
                                onClick={handleClearPackage}
                                className="p-0.5 rounded-full hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors"
                                title="Bỏ chọn gói tập"
                              >
                                <X className="w-3.5 h-3.5" />
                              </span>
                            )}
                            <ChevronDown className="w-4 h-4 text-[#064343] stroke-[2.2]" />
                          </div>
                        </button>
                      </PopoverTrigger>

                      <PopoverContent
                        align="start"
                        side="bottom"
                        sideOffset={6}
                        avoidCollisions={false}
                        className="w-[var(--radix-popover-trigger-width)] min-w-[300px] p-2 bg-white border border-[#E2E8F0] rounded-[10px] shadow-[0px_10px_30px_rgba(0,0,0,0.12)] z-50"
                      >
                        <div className="h-[38px] px-3 mb-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] transition-colors">
                          <Search className="w-4 h-4 text-[#697586] shrink-0" />
                          <input
                            type="text"
                            value={packageSearch}
                            onChange={(e) => setPackageSearch(e.target.value)}
                            placeholder="Tìm theo tên hoặc mã gói..."
                            className="w-full bg-transparent text-[13.5px] text-[#202939] placeholder:text-[#697586] outline-none"
                            autoFocus
                          />
                        </div>

                        <div className="max-h-[240px] overflow-y-auto space-y-1">
                          {isLoadingPackages ? (
                            <div className="py-6 flex items-center justify-center gap-2 text-[13px] text-[#64748B]">
                              <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />
                              <span>Đang tải danh sách gói...</span>
                            </div>
                          ) : filteredPackages.length === 0 ? (
                            <div className="py-6 text-center text-[13px] text-[#64748B]">
                              Không tìm thấy gói tập phù hợp.
                            </div>
                          ) : (
                            filteredPackages.map((pkg) => {
                              const isCurrent = selectedPackage?.id === pkg.id;
                              const pkgDays = getDurationDays(pkg);
                              return (
                                <button
                                  key={pkg.id}
                                  type="button"
                                  onClick={() => handleSelectPackage(pkg)}
                                  className={cn(
                                    'w-full px-3 py-2 rounded-[6px] text-left transition-colors cursor-pointer flex items-center justify-between gap-2',
                                    isCurrent
                                      ? 'bg-[#E3EDED] text-[#064343]'
                                      : 'bg-white hover:bg-[#F0F5F5] text-[#202939]'
                                  )}
                                >
                                  <div className="min-w-0">
                                    <p className="text-[13.5px] font-medium truncate">
                                      {pkg.name}
                                    </p>
                                    <p className="text-[12px] text-[#64748B] truncate">
                                      {pkg.packageCode} · {pkgDays} ngày
                                      {pkg.categoryName ? ` · ${pkg.categoryName}` : ''}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <span className="text-[13px] font-semibold text-[#064343]">
                                      {formatSalaryNumber(pkg.price)}đ
                                    </span>
                                    {isCurrent && <Check className="w-4 h-4 text-[#064343]" />}
                                  </div>
                                </button>
                              );
                            })
                          )}
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939]">
                      Danh mục gói tập
                    </label>
                    <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                      <SelectTrigger className="h-[42px] w-full rounded-[8px] border-slate-200 bg-slate-50 px-3.5 py-2 text-[14px] text-[#202939] shadow-none focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]">
                        <SelectValue placeholder="Tất cả danh mục" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">Tất cả danh mục</SelectItem>
                        {categories.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <FormReadOnlyField
                    label="Mã gói tập"
                    value={selectedPackage?.packageCode}
                    placeholder="Chưa chọn"
                  />

                  <FormReadOnlyField
                    label="Số tháng"
                    value={selectedPackage ? String(selectedPackage.durationMonths || 0) : ''}
                    placeholder="Chưa chọn"
                    suffix={selectedPackage ? 'tháng' : undefined}
                  />

                  <FormReadOnlyField
                    label="Số ngày"
                    value={selectedPackage ? String(durationDays) : ''}
                    placeholder="Chưa chọn"
                    suffix={selectedPackage ? 'ngày' : undefined}
                  />

                  <FormReadOnlyField
                    label="Giá gói"
                    value={selectedPackage ? formatSalaryNumber(selectedPackage.price) : ''}
                    placeholder="Chưa chọn"
                    suffix={selectedPackage ? '₫' : undefined}
                    highlight={Boolean(selectedPackage)}
                  />

                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939] flex items-center gap-1">
                      Ngày bắt đầu hiệu lực <span className="text-[#EE0033]">*</span>
                    </label>
                    <DatePicker
                      id="registerStartDate"
                      value={startDate}
                      minDate={todayDate}
                      onChange={(val) => {
                        setStartDate(val);
                        setErrorMessage(null);
                      }}
                      placeholder="Chọn ngày bắt đầu"
                      className="h-[42px] w-full"
                    />
                  </div>

                  <FormReadOnlyField
                    label="Ngày kết thúc dự kiến"
                    value={calculatedEndDate ? formatDate(calculatedEndDate) : ''}
                    placeholder="Chưa chọn"
                  />

                  {/* Cột 3: Huấn luyện viên phụ trách - Combobox chuẩn hoá */}
                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939] flex items-center gap-1">
                      <span>Huấn luyện viên phụ trách</span>
                      {isPt && <span className="text-[#EE0033]">*</span>}
                    </label>

                    {!isPt ? (
                      <div className="h-[42px] px-3.5 py-2 bg-slate-100/70 border border-slate-200 rounded-[8px] flex items-center text-[13.5px] text-[#94A3B8] select-none cursor-not-allowed">
                        Không áp dụng gói thường
                      </div>
                    ) : (
                      <Popover open={trainerComboboxOpen} onOpenChange={setTrainerComboboxOpen}>
                        <PopoverTrigger asChild>
                          <button
                            type="button"
                            role="combobox"
                            aria-expanded={trainerComboboxOpen}
                            className={cn(
                              'flex h-[42px] w-full items-center justify-between rounded-[8px] border px-3.5 py-2 text-[14px] text-[#2F3D50] shadow-2xs transition-colors outline-none cursor-pointer',
                              trainerComboboxOpen
                                ? 'border-[#064343] bg-white ring-1 ring-[#064343]'
                                : selectedTrainerId
                                ? 'border-[#064343] bg-white'
                                : 'border-slate-200 bg-slate-50 hover:border-[#064343]'
                            )}
                          >
                            <span className={cn('truncate', !selectedTrainer && 'text-[#697586]')}>
                              {selectedTrainer
                                ? `${selectedTrainer.fullName}${selectedTrainer.specialties && selectedTrainer.specialties.length > 0 ? ` · ${selectedTrainer.specialties.join(', ')}` : ''}`
                                : 'Chọn huấn luyện viên...'}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0 ml-2">
                              {selectedTrainer && (
                                <span
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedTrainerId('');
                                  }}
                                  className="p-0.5 rounded-full hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors"
                                  title="Bỏ chọn PT"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </span>
                              )}
                              <ChevronDown className="w-4 h-4 text-[#064343] stroke-[2.2]" />
                            </div>
                          </button>
                        </PopoverTrigger>

                        <PopoverContent
                          align="start"
                          side="bottom"
                          sideOffset={6}
                          avoidCollisions={false}
                          className="w-[var(--radix-popover-trigger-width)] min-w-[300px] p-2 bg-white border border-[#E2E8F0] rounded-[10px] shadow-[0px_10px_30px_rgba(0,0,0,0.12)] z-50"
                        >
                          <div className="h-[38px] px-3 mb-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] transition-colors">
                            <Search className="w-4 h-4 text-[#697586] shrink-0" />
                            <input
                              type="text"
                              value={trainerSearch}
                              onChange={(e) => setTrainerSearch(e.target.value)}
                              placeholder="Tìm theo tên hoặc chuyên môn PT..."
                              className="w-full bg-transparent text-[13.5px] text-[#202939] placeholder:text-[#697586] outline-none"
                              autoFocus
                            />
                          </div>

                          <div className="max-h-[240px] overflow-y-auto space-y-1">
                            {filteredTrainers.length === 0 ? (
                              <div className="py-6 text-center text-[13px] text-[#64748B]">
                                Không tìm thấy huấn luyện viên nào.
                              </div>
                            ) : (
                              filteredTrainers.map((tr) => {
                                const isCurrent = tr.id === selectedTrainerId;
                                return (
                                  <button
                                    key={tr.id}
                                    type="button"
                                    onClick={() => {
                                      setSelectedTrainerId(tr.id);
                                      setTrainerComboboxOpen(false);
                                      setTrainerSearch('');
                                    }}
                                    className={cn(
                                      'w-full px-3 py-2 rounded-[6px] text-left transition-colors cursor-pointer flex items-center justify-between gap-2',
                                      isCurrent
                                        ? 'bg-[#E3EDED] text-[#064343]'
                                        : 'bg-white hover:bg-[#F0F5F5] text-[#202939]'
                                    )}
                                  >
                                    <div className="min-w-0">
                                      <p className="text-[13.5px] font-medium truncate">{tr.fullName}</p>
                                      {tr.specialties && tr.specialties.length > 0 && (
                                        <p className="text-[12px] text-[#64748B] truncate">
                                          {tr.specialties.join(', ')}
                                        </p>
                                      )}
                                    </div>
                                    {isCurrent && <Check className="w-4 h-4 text-[#064343] shrink-0" />}
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </PopoverContent>
                      </Popover>
                    )}
                  </div>
                </div>

                {duplicateActivePackage && (
                  <div className="flex items-start gap-2.5 rounded-[8px] border border-[#F59E0B]/40 bg-[#FFFBEB] px-3.5 py-2.5 text-[12.5px] text-[#92400E]">
                    <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                    <p className="text-[12.5px] leading-snug">
                      Hội viên hiện đang có gói{' '}
                      <span className="font-semibold">{duplicateActivePackage.packageName}</span>{' '}
                      ({duplicateActivePackage.status === 'ACTIVE' ? 'Đang hiệu lực' : 'Đang bảo lưu'} đến{' '}
                      {formatDate(duplicateActivePackage.endDate)}). Nếu muốn cộng tiếp thời hạn, bạn có thể chọn <span className="font-semibold">Gia hạn</span> trong hồ sơ hội viên.
                    </p>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>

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
                    {member ? member.fullName : 'Chưa chọn'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] text-[#64748B]">Gói tập</span>
                  <span className="text-[14px] font-medium text-[#202939] text-right truncate max-w-[260px]">
                    {selectedPackage ? selectedPackage.name : 'Chưa chọn'}
                  </span>
                </div>

                {isPt && (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[13px] text-[#64748B]">PT phụ trách</span>
                    <span className="text-[14px] font-semibold text-[#064343] text-right truncate max-w-[260px]">
                      {trainerList.find((t) => t.id === selectedTrainerId)?.fullName || 'Chưa chọn'}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] text-[#64748B]">Ngày bắt đầu</span>
                  <span className="text-[14px] font-medium text-[#202939]">
                    {startDate ? formatDate(startDate) : 'Chưa chọn'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] text-[#64748B]">Thời hạn</span>
                  <span className="text-[14px] font-medium text-[#202939]">
                    {selectedPackage ? `${durationDays} ngày` : 'Chưa chọn'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] text-[#64748B]">Ngày kết thúc</span>
                  <span className="text-[14px] font-medium text-[#202939]">
                    {calculatedEndDate ? formatDate(calculatedEndDate) : 'Chưa chọn'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] text-[#64748B]">Giá gói tập</span>
                  <span className="text-[14px] font-medium text-[#202939]">
                    {selectedPackage ? `${formatSalaryNumber(selectedPackage.price)} ₫` : '0 ₫'}
                  </span>
                </div>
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
                    onQrReady={(qrUrl) =>
                      broadcastPaymentPending(
                        selectedPackage,
                        'VIETQR',
                        '',
                        pendingPayment,
                        qrUrl
                      )
                    }
                  />
                ) : (
                  <>
                    {/* Questionnaire Choice Cards */}
                    <div className="space-y-2.5">
                      {(
                        [
                          {
                            value: 'VIETQR',
                            title: 'Chuyển khoản VietQR',
                            desc: 'Quét mã VietQR qua PayOS, tự động kích hoạt tức thì',
                            Icon: QrCode,
                          },
                          {
                            value: 'CASH',
                            title: 'Tiền mặt tại quầy',
                            desc: 'Thu tiền trực tiếp tại quầy và tính tiền thừa cho khách',
                            Icon: Banknote,
                          },
                        ] as const
                      ).map((opt) => {
                        const isSelected = paymentMethod === opt.value;
                        const Icon = opt.Icon;
                        return (
                          <div
                            key={opt.value}
                            role="radio"
                            aria-checked={isSelected}
                            tabIndex={0}
                            onClick={() => {
                              setPaymentMethod(opt.value);
                              setCashError(null);
                              setErrorMessage(null);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === ' ' || e.key === 'Enter') {
                                e.preventDefault();
                                setPaymentMethod(opt.value);
                                setCashError(null);
                                setErrorMessage(null);
                              }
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
                              {isSelected && (
                                <span className="w-2 h-2 rounded-full bg-[#064343]" />
                              )}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {selectedPackage && paymentMethod === 'CASH' && (
                      <div className="pt-1 space-y-3.5">
                        {/* Row 1: Tiền khách đưa */}
                        <div className="flex flex-col gap-1.5 min-w-0">
                          <label
                            htmlFor="cashGiven"
                            className="text-[13px] font-medium text-[#202939] flex items-center gap-1"
                          >
                            Tiền khách đưa <span className="text-[#EE0033]">*</span>
                          </label>
                          <div
                            className={cn(
                              'h-[42px] px-3.5 bg-white border rounded-[8px] flex items-center transition-colors',
                              cashError
                                ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                                : 'border-slate-200 focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                            )}
                          >
                            <input
                              id="cashGiven"
                              type="text"
                              inputMode="numeric"
                              value={cashGiven === '' ? '' : formatSalaryNumber(Number(cashGiven))}
                              onChange={(e) => {
                                const raw = e.target.value.replace(/\D/g, '');
                                setCashGiven(raw === '' ? '' : Number(raw));
                                setCashError(null);
                                setErrorMessage(null);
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

                          {/* Nút gợi ý số tiền nhanh (bỏ text 'Gợi ý nhanh:') */}
                          {quickCashOptions.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2 pt-0.5">
                              {quickCashOptions.map((amount) => (
                                <button
                                  key={amount}
                                  type="button"
                                  onClick={() => {
                                    setCashGiven(amount);
                                    setCashError(null);
                                    setErrorMessage(null);
                                  }}
                                  className={cn(
                                    'h-[32px] px-3.5 rounded-[8px] text-[12.5px] leading-none font-medium transition-colors cursor-pointer select-none inline-flex items-center justify-center',
                                    cashGiven === amount
                                      ? 'bg-[#064343] text-white'
                                      : 'bg-[#F0F5F5] text-[#334155] hover:bg-[#E3EDED] hover:text-[#064343]'
                                  )}
                                >
                                  {formatSalaryNumber(amount)} ₫
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Row 2: Tiền thừa trả khách */}
                        <div className="flex flex-col gap-1.5 min-w-0">
                          <label
                            htmlFor="changeAmount"
                            className="text-[13px] font-medium text-[#202939]"
                          >
                            Tiền thừa trả khách
                          </label>
                          <div className="h-[42px] px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center">
                            <input
                              id="changeAmount"
                              type="text"
                              readOnly
                              tabIndex={-1}
                              value={
                                cashGiven !== '' && Number(cashGiven) >= selectedPackage.price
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

                    {!selectedPackage && (
                      <p className="text-[12.5px] text-[#64748B]">
                        Vui lòng chọn gói tập ở cột bên trái để hiển thị thông tin thanh toán chi tiết.
                      </p>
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

          <div className="p-5 sm:p-6 pt-4 mt-auto">
            <div className="mb-5 flex items-center justify-between gap-3">
              <span className="text-[14px] font-medium text-[#64748B]">Tổng thanh toán</span>
              <span className="text-[18px] font-bold text-[#064343] leading-none">
                {selectedPackage ? `${formatSalaryNumber(selectedPackage.price)} ₫` : '0 ₫'}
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
                  Hủy
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={isSubmitting}
                  className="h-[42px] px-4 bg-white hover:bg-slate-50 border border-[#CDD5DF] text-[#525252] text-[14px] font-medium rounded-[8px] transition-colors cursor-pointer inline-flex items-center justify-center disabled:opacity-50"
                >
                  Quay lại
                </button>

                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting || isLoadingPackages || !selectedPackage || !member || !paymentMethod}
                  className="h-[42px] px-4 bg-[#064343] hover:bg-[#053737] text-white text-[14px] font-medium rounded-[8px] shadow-2xs transition-colors cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang xử lý...</span>
                    </>
                  ) : (
                    <span>
                      {paymentMethod === 'VIETQR' ? 'Tạo giao dịch QR' : 'Xác nhận'}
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

export default RegisterMemberPackagePage;
