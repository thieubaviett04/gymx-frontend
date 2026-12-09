'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  ChevronDown,
  Loader2,
  Search,
  X,
  Banknote,
  QrCode,
  UserPlus,
  Plus,
  AlertCircle,
} from 'lucide-react';
import { Link, useRouter, usePathname } from '@/i18n/routing';
import { useUiStore } from '@/lib/store/uiStore';
import { usePosVatState } from '@/lib/store/settingsStore';
import { adminMemberService, adminMemberPackageService, packageService, paymentService, trainerService, employeeService } from '@/lib/api';
import {
  Alert,
  Badge,
  Checkbox,
  DatePicker,
  Dialog,
  FolderOpenIcon,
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
  VietQRIcon,
} from '@/components/ui';
import { ConnectionErrorState, GatewayPaymentPanel } from '@/components/shared';
import { formatSalaryNumber, formatDate, cn } from '@/lib/utils';
import { getErrorMessage } from '@/lib/utils/error-helper';
import {
  MEMBER_STATUS_LABELS,
  formatMemberGender,
  type MemberDetail,
  type MemberPackageDetail,
  type MemberSummary,
  type RegisterPackageRequest,
} from '@/types/member';
import { isPtPackage, type PackageSummary } from '@/types/package';
import type {
  PaymentGatewayInfo,
  PaymentMethod,
  PaymentNotificationPayload,
} from '@/types/payment';

interface RegisterMemberPackagePageProps {
  id?: string;
  title?: string;
  onSuccess?: () => void;
}

function getDurationDays(pkg: PackageSummary | null): number {
  if (!pkg) return 0;
  if (pkg.durationDays > 0) return pkg.durationDays;
  if (pkg.durationMonths > 0) return pkg.durationMonths * 30;
  return 30;
}

function FormReadOnlyField({
  label,
  labelRight,
  value,
  placeholder = 'Chưa chọn',
  required = false,
  suffix,
  highlight = false,
  className,
}: {
  label: string;
  labelRight?: React.ReactNode;
  value?: string | null;
  placeholder?: string;
  required?: boolean;
  suffix?: string;
  highlight?: boolean;
  className?: string;
}) {
  const hasValue = Boolean(value && value.trim() !== '');
  return (
    <div className={cn('flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0', className)}>
      <div className="flex items-center justify-between gap-2 min-w-0">
        <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1 shrink-0">
          <span>{label}</span>
          {required && <span className="text-[#EE0033]">*</span>}
        </label>
        {labelRight}
      </div>
      <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center justify-between transition-colors">
        <span
          className={cn(
            'text-[13px] min-[1680px]:text-[14px] truncate',
            !hasValue
              ? 'text-slate-400 font-normal'
              : highlight
                ? 'text-[#064343] font-semibold'
                : 'text-[#202939] font-normal'
          )}
          title={hasValue ? value || undefined : undefined}
        >
          {hasValue ? value : placeholder}
        </span>
        {suffix && (
          <div className="flex items-center gap-2 pl-2 select-none shrink-0">
            <div className="w-[1px] h-4 bg-[#CDD5DF]" />
            <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">{suffix}</span>
          </div>
        )}
      </div>
    </div>
  );
}

const VAT_OPTIONS = [
  { value: 0, label: '0%' },
  { value: 5, label: '5%' },
  { value: 8, label: '8%' },
  { value: 10, label: '10%' },
];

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
  const [packageSearch, setPackageSearch] = useState('');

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
    } catch { }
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
  const [selectedPackage, setSelectedPackage] = useState<PackageSummary | null>(null);

  const [startDate, setStartDate] = useState(todayStr);
  const [isActivateNow, setIsActivateNow] = useState(true);
  const [bonusMonths, setBonusMonths] = useState<number | ''>('');
  const [bonusDays, setBonusDays] = useState<number | ''>('');
  const [bonusSessions, setBonusSessions] = useState<number | ''>('');

  const [selectedTrainerId, setSelectedTrainerId] = useState<string>('');
  const [trainerComboboxOpen, setTrainerComboboxOpen] = useState(false);
  const [trainerSearch, setTrainerSearch] = useState('');

  const [salesEmployeeId, setSalesEmployeeId] = useState('');
  const [salesComboboxOpen, setSalesComboboxOpen] = useState(false);
  const [salesSearch, setSalesSearch] = useState('');

  const [customerSignedDate, setCustomerSignedDate] = useState(todayStr);

  const [creatorEmployeeId, setCreatorEmployeeId] = useState('');
  const [creatorComboboxOpen, setCreatorComboboxOpen] = useState(false);
  const [creatorSearch, setCreatorSearch] = useState('');

  const [couponCode, setCouponCode] = useState('');
  const [discountAmount, setDiscountAmount] = useState<number | ''>('');
  const [promotionName, setPromotionName] = useState('');
  const [promotionComboboxOpen, setPromotionComboboxOpen] = useState(false);
  const [promotionSearch, setPromotionSearch] = useState('');
  const [showAddPromoDialog, setShowAddPromoDialog] = useState(false);
  const [newPromoInput, setNewPromoInput] = useState('');
  const [promotionOptions, setPromotionOptions] = useState<string[]>([
    'Ưu đãi khách hàng thân thiết (Giảm 10%)',
    'Chương trình khuyến mãi mùa hè sôi động',
    'Ưu đãi đăng ký gói dài hạn (Tặng 1 tháng)',
    'Voucher chào mừng hội viên mới',
  ]);

  const { applyVat, vatPercent, setApplyVat, setVatPercent, resetVat } = usePosVatState();
  const [vatComboboxOpen, setVatComboboxOpen] = useState(false);
  const [note, setNote] = useState('');

  const [fieldErrors, setFieldErrors] = useState<{
    member?: string;
    package?: string;
    trainer?: string;
    startDate?: string;
  }>({});

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentStep, setPaymentStep] = useState<'invoice' | 'payment'>('invoice');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);
  const [cashGiven, setCashGiven] = useState<number | ''>('');
  const [cashError, setCashError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingPayment, setPendingPayment] = useState<PaymentGatewayInfo | null>(null);
  const [createdPendingPackageId, setCreatedPendingPackageId] = useState<string | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const channelRef = useRef<BroadcastChannel | null>(null);
  const SESSION_STORAGE_KEY = 'gymx_pending_register_package';

  const isPt = useMemo(() => isPtPackage(selectedPackage), [selectedPackage]);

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
      pricePerSession: Number(tr.pricePerSession ?? 0),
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

  const { data: employeesData } = useQuery({
    queryKey: ['employees-sales-active-lookup'],
    queryFn: async () => {
      try {
        const res = await employeeService.list({ pageSize: 100 });
        const raw = res?.data;
        if (Array.isArray(raw)) return raw;
        return (raw as { items?: any[] })?.items || [];
      } catch {
        return [];
      }
    },
  });

  const employeeList = useMemo(() => {
    if (!employeesData) return [];
    return (employeesData as any[]).map((emp) => ({
      id: emp.id,
      fullName: emp.fullName || emp.employeeCode || 'Nhân viên',
      employeeCode: emp.employeeCode || '',
      position: emp.position || '',
    }));
  }, [employeesData]);

  const selectedSales = useMemo(
    () => employeeList.find((e) => e.id === salesEmployeeId) || null,
    [employeeList, salesEmployeeId]
  );

  const filteredSalesEmployees = useMemo(() => {
    if (!salesSearch.trim()) return employeeList;
    const q = salesSearch.toLowerCase();
    return employeeList.filter(
      (emp) =>
        emp.fullName.toLowerCase().includes(q) ||
        emp.employeeCode.toLowerCase().includes(q) ||
        emp.position.toLowerCase().includes(q)
    );
  }, [employeeList, salesSearch]);

  const selectedCreator = useMemo(
    () => employeeList.find((e) => e.id === creatorEmployeeId) || null,
    [employeeList, creatorEmployeeId]
  );

  const filteredCreatorEmployees = useMemo(() => {
    if (!creatorSearch.trim()) return employeeList;
    const q = creatorSearch.toLowerCase();
    return employeeList.filter(
      (emp) =>
        emp.fullName.toLowerCase().includes(q) ||
        emp.employeeCode.toLowerCase().includes(q) ||
        emp.position.toLowerCase().includes(q)
    );
  }, [employeeList, creatorSearch]);

  const filteredPromotions = useMemo(() => {
    if (!promotionSearch.trim()) return promotionOptions;
    const q = promotionSearch.toLowerCase();
    return promotionOptions.filter((item) => item.toLowerCase().includes(q));
  }, [promotionOptions, promotionSearch]);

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
          setIsActivateNow(data.startDate === todayStr);
        }
        if (data.note) {
          setNote(data.note);
        }
        setPaymentMethod('VIETQR');
        setPendingPayment(data.paymentInfo);
        if (data.invoiceNumber) {
          setInvoiceNumber(data.invoiceNumber);
        }
        setPaymentStep('payment');
        setShowPaymentModal(true);
      } else {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch { }
  }, [routeMemberId, todayStr]);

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
        } catch { }
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadPackages() {
      setIsLoadingPackages(true);
      try {
        let items: PackageSummary[] = [];
        try {
          const adminRes = await packageService.adminList({ pageSize: 100 });
          const adminData = (adminRes as any)?.data;
          if (Array.isArray(adminData?.items)) {
            items = adminData.items;
          } else if (Array.isArray(adminData)) {
            items = adminData;
          } else if (Array.isArray((adminRes as any)?.items)) {
            items = (adminRes as any).items;
          }
        } catch {
          items = [];
        }

        if (items.length === 0) {
          try {
            const pubRes = await packageService.getPackages({ pageSize: 100 });
            const pubData = (pubRes as any)?.data;
            if (Array.isArray(pubData?.items)) {
              items = pubData.items;
            } else if (Array.isArray(pubData)) {
              items = pubData;
            } else if (Array.isArray((pubRes as any)?.items)) {
              items = (pubRes as any).items;
            }
          } catch {
            items = [];
          }
        }

        if (cancelled) return;
        const activeItems = items.filter((p) => p.status === 'ACTIVE');
        setPackages(activeItems.length > 0 ? activeItems : items);
      } catch {
        if (!cancelled) {
          setToast({ type: 'error', message: 'Không thể tải danh sách gói tập.' });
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

  const filteredPackages = useMemo(() => {
    if (!packageSearch.trim()) return packages;
    const q = packageSearch.toLowerCase();
    return packages.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.packageCode.toLowerCase().includes(q) ||
        (p.categoryName && p.categoryName.toLowerCase().includes(q))
    );
  }, [packages, packageSearch]);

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
    const extraMonths = Number(bonusMonths) || 0;
    const extraDays = Number(bonusDays) || 0;
    if (extraMonths > 0) {
      end.setMonth(end.getMonth() + extraMonths);
    }
    end.setDate(end.getDate() + durationDays + extraDays);
    const ey = end.getFullYear();
    const em = String(end.getMonth() + 1).padStart(2, '0');
    const ed = String(end.getDate()).padStart(2, '0');
    return `${ey}-${em}-${ed}`;
  }, [startDate, selectedPackage, durationDays, bonusMonths, bonusDays]);

  const hasPtDynamicPricing = Boolean(
    isPt && selectedPackage?.totalSessions && selectedPackage.totalSessions > 0
  );

  const basePrice = useMemo(() => {
    if (!selectedPackage) return 0;
    if (hasPtDynamicPricing) {
      if (selectedTrainer && selectedTrainer.pricePerSession > 0) {
        return selectedPackage.totalSessions! * selectedTrainer.pricePerSession;
      }
      return selectedPackage.price ?? 0;
    }
    return selectedPackage.price ?? 0;
  }, [selectedPackage, hasPtDynamicPricing, selectedTrainer]);
  const discountNum = Number(discountAmount) || 0;
  const effectivePrice = Math.max(0, basePrice - discountNum);

  const vatAmount = useMemo(() => {
    if (!applyVat) return 0;
    const pct = Number(vatPercent) || 10;
    return Math.round(effectivePrice * (pct / 100));
  }, [applyVat, vatPercent, effectivePrice]);

  const finalTotalAmount = useMemo(() => {
    return effectivePrice + vatAmount;
  }, [effectivePrice, vatAmount]);

  const changeAmount = useMemo(() => {
    if (!selectedPackage || cashGiven === '') return 0;
    return Number(cashGiven) - finalTotalAmount;
  }, [cashGiven, selectedPackage, finalTotalAmount]);

  const quickCashOptions = useMemo(() => {
    if (!selectedPackage) return [];
    const p = finalTotalAmount;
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
  }, [selectedPackage, finalTotalAmount]);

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
            amount: gatewayInfo?.amount ?? finalTotalAmount,
            paymentMethod: method,
            cashGiven: currentCash === '' ? 0 : Number(currentCash),
            changeAmount: currentCash === '' ? 0 : Math.max(0, Number(currentCash) - finalTotalAmount),
            qrUrl: qrDataUrl,
            transferContent: content,
            bankName: gatewayInfo ? 'PayOS VietQR' : 'VietQR 24/7',
            accountNo: gatewayInfo ? String(gatewayInfo.orderCode) : '',
            accountName: 'GYMX FITNESS AND YOGA',
            invoiceCode: gatewayInfo?.invoiceNumber,
          },
        });
      } catch { }
    },
    [member, finalTotalAmount]
  );

  useEffect(() => {
    if (showPaymentModal && selectedPackage && member && paymentMethod && paymentMethod !== 'VIETQR') {
      broadcastPaymentPending(selectedPackage, paymentMethod, cashGiven);
    }
  }, [showPaymentModal, selectedPackage, paymentMethod, cashGiven, member, broadcastPaymentPending]);

  const handleSelectMember = (m: MemberSummary) => {
    setSelectedMemberId(m.id);
    setMemberComboboxOpen(false);
    setMemberSearch('');
    setPendingPayment(null);
    setErrorMessage(null);
    setFieldErrors((prev) => ({ ...prev, member: undefined }));
  };

  const handleClearMember = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedMemberId('');
    setPendingPayment(null);
    setErrorMessage(null);
    setFieldErrors((prev) => ({ ...prev, member: undefined }));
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
    setFieldErrors((prev) => ({ ...prev, package: undefined, trainer: undefined }));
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
    setFieldErrors((prev) => ({ ...prev, package: undefined, trainer: undefined }));
  };

  const handleResetForm = () => {
    if (!routeMemberId) {
      setSelectedMemberId('');
    }
    setSelectedPackage(null);
    setSelectedTrainerId('');
    setSalesEmployeeId('');
    setSalesSearch('');
    setCreatorEmployeeId('');
    setCreatorSearch('');
    setCustomerSignedDate(todayStr);
    setStartDate(todayStr);
    setIsActivateNow(true);
    setBonusMonths('');
    setBonusSessions('');
    setCouponCode('');
    setDiscountAmount('');
    setPromotionName('');
    setPromotionSearch('');
    resetVat();
    setNote('');
    setMemberSearch('');
    setPackageSearch('');
    setTrainerSearch('');
    setPaymentMethod(null);
    setCashGiven('');
    setCashError(null);
    setErrorMessage(null);
    setFieldErrors({});
    setPendingPayment(null);
    setShowPaymentModal(false);
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch { }
  };

  const handleOpenPaymentPopup = () => {
    const errors: {
      member?: string;
      package?: string;
      trainer?: string;
      startDate?: string;
    } = {};

    if (!activeMemberId || !member) {
      errors.member = 'Vui lòng chọn hội viên';
    }

    if (!selectedPackage) {
      errors.package = 'Vui lòng chọn gói tập';
    }

    if (isPt && !selectedTrainerId) {
      errors.trainer = 'Vui lòng chọn huấn luyện viên (PT)';
    }

    if (!startDate) {
      errors.startDate = 'Vui lòng chọn ngày bắt đầu hiệu lực';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    if (duplicateActivePackage) {
      setFieldErrors({});
      return;
    }

    setFieldErrors({});
    setCashError(null);
    setErrorMessage(null);
    setPaymentStep('invoice');
    setShowPaymentModal(true);
  };

  const handleCompleteAndNavigate = useCallback(() => {
    handleResetForm();
    if (onSuccess) {
      onSuccess();
    } else {
      router.push('/admin/contracts?tab=list');
    }
  }, [onSuccess, router]);

  const handleCloseDeferredPayment = useCallback(() => {
    setPendingPayment(null);
    setCreatedPendingPackageId(null);
    setShowPaymentModal(false);
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch { }
    if (channelRef.current) {
      try {
        channelRef.current.postMessage({ type: 'RESET_STANDBY' });
      } catch { }
    }
    queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
    queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });

    const deferredMsg = 'Hợp đồng đã được lưu ở trạng thái Chờ thanh toán.';
    setToast({ type: 'success', message: deferredMsg });
    try {
      sessionStorage.setItem('gymx_flash_toast', JSON.stringify({
        type: 'success',
        message: deferredMsg,
      }));
      window.dispatchEvent(new CustomEvent('gymx:flash-toast', {
        detail: { type: 'success', message: deferredMsg },
      }));
    } catch { }

    handleCompleteAndNavigate();
  }, [queryClient, handleCompleteAndNavigate]);

  const handleGatewayPaid = useCallback(
    (payload: PaymentNotificationPayload) => {
      if (!selectedPackage || !member) return;
      const finalInv = payload.invoiceNumber || pendingPayment?.invoiceNumber || invoiceNumber;
      setInvoiceNumber(finalInv);
      setPendingPayment(null);
      setCreatedPendingPackageId(null);
      try {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      } catch { }

      const successMsg = 'Thanh toán VietQR thành công! Hợp đồng gói tập đã được kích hoạt.';
      setToast({
        type: 'success',
        message: successMsg,
      });

      try {
        sessionStorage.setItem('gymx_flash_toast', JSON.stringify({
          type: 'success',
          message: successMsg,
        }));
        window.dispatchEvent(new CustomEvent('gymx:flash-toast', {
          detail: { type: 'success', message: successMsg },
        }));
      } catch { }

      queryClient.invalidateQueries({ queryKey: ['admin-member', activeMemberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages', activeMemberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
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
              amount: payload.amount || finalTotalAmount,
              invoiceCode: finalInv,
            },
          });
        } catch { }
      }

      setShowPaymentModal(false);
      setTimeout(() => {
        handleCompleteAndNavigate();
      }, 800);
    },
    [selectedPackage, member, pendingPayment, invoiceNumber, queryClient, activeMemberId, finalTotalAmount, handleCompleteAndNavigate]
  );

  const handleGatewayCancelled = useCallback(
    (payload?: Partial<PaymentNotificationPayload> | unknown) => {
      const orderCode =
        payload && typeof payload === 'object' && 'orderCode' in payload
          ? (payload as Partial<PaymentNotificationPayload>).orderCode
          : pendingPayment?.orderCode;

      if (orderCode) {
        paymentService.cancel(orderCode).catch(() => { });
      }
      setPendingPayment(null);
      try {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      } catch { }
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages', activeMemberId] });

      if (channelRef.current) {
        try {
          channelRef.current.postMessage({ type: 'RESET_STANDBY' });
        } catch { }
      }

      const isExp =
        payload && typeof payload === 'object' && 'status' in payload
          ? (payload as Partial<PaymentNotificationPayload>).status === 'EXPIRED'
          : false;

      const isFail =
        payload && typeof payload === 'object' && 'status' in payload
          ? (payload as Partial<PaymentNotificationPayload>).status === 'FAILED'
          : false;

      const msg = isExp
        ? 'Mã QR thanh toán đã hết hạn. Vui lòng thử lại.'
        : isFail
          ? 'Thanh toán thất bại. Vui lòng thử lại phương thức khác.'
          : 'Giao dịch thanh toán đã bị hủy.';

      setErrorMessage(msg);
      setToast({ type: 'error', message: msg });

      try {
        window.dispatchEvent(new CustomEvent('gymx:flash-toast', {
          detail: { type: 'error', message: msg },
        }));
      } catch { }
    },
    [queryClient, activeMemberId, pendingPayment]
  );

  const handleSubmitPayment = useCallback(async () => {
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
      return;
    }
    if (!paymentMethod) {
      setErrorMessage('Vui lòng chọn phương thức thanh toán.');
      return;
    }
    if (paymentMethod === 'CASH') {
      if (cashGiven === '' || Number(cashGiven) < finalTotalAmount) {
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
      price: basePrice,
      paymentMethod,
      note: note.trim() || undefined,
      trainerId: isPt && selectedTrainerId ? selectedTrainerId : undefined,
      salesEmployeeId: salesEmployeeId || undefined,
      creatorEmployeeId: creatorEmployeeId || undefined,
      customerSignedDate: customerSignedDate || undefined,
      bonusMonths: !isPt && Number(bonusMonths) > 0 ? Number(bonusMonths) : undefined,
      bonusSessions: isPt && Number(bonusSessions) > 0 ? Number(bonusSessions) : undefined,
      discountAmount: Number(discountAmount) > 0 ? Number(discountAmount) : undefined,
      couponCode: couponCode.trim() || undefined,
      promotionName: promotionName.trim() || undefined,
      applyVat,
      vatPercent: applyVat ? (Number(vatPercent) || 10) : undefined,
    };

    try {
      const res = createdPendingPackageId
        ? await adminMemberPackageService.payPackage(activeMemberId, createdPendingPackageId, {
            amount: finalTotalAmount,
            paymentMethod,
          })
        : await adminMemberService.registerPackage(activeMemberId, payload);
      const created = res?.data;

      if (created?.paymentInfo) {
        if (created.id) {
          setCreatedPendingPackageId(created.id);
        }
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
        } catch { }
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
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-transactions', activeMemberId] });

      if (channelRef.current) {
        try {
          channelRef.current.postMessage({
            type: 'PAYMENT_SUCCESS',
            data: {
              memberName: member.fullName,
              memberCode: member.memberCode || '',
              packageName: selectedPackage.name,
              amount: finalTotalAmount,
              invoiceCode: generatedInv,
            },
          });
        } catch { }
      }

      const successMsg = 'Đăng ký và thanh toán gói tập thành công!';
      setToast({ type: 'success', message: successMsg });
      try {
        sessionStorage.setItem('gymx_flash_toast', JSON.stringify({
          type: 'success',
          message: successMsg,
        }));
        window.dispatchEvent(new CustomEvent('gymx:flash-toast', {
          detail: { type: 'success', message: successMsg },
        }));
      } catch { }

      setShowPaymentModal(false);
      setTimeout(() => {
        handleCompleteAndNavigate();
      }, 800);
    } catch (err: unknown) {
      const msg = getErrorMessage(err) || 'Đăng ký gói tập thất bại.';
      setErrorMessage(msg);
      setToast({ type: 'error', message: msg });
      try {
        window.dispatchEvent(new CustomEvent('gymx:flash-toast', {
          detail: { type: 'error', message: msg },
        }));
      } catch { }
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
    isPt,
    selectedTrainerId,
    salesEmployeeId,
    creatorEmployeeId,
    customerSignedDate,
    bonusMonths,
    bonusDays,
    bonusSessions,
    discountAmount,
    couponCode,
    promotionName,
    applyVat,
    vatPercent,
    finalTotalAmount,
    queryClient,
    broadcastPaymentPending,
    createdPendingPackageId,
    handleCompleteAndNavigate,
  ]);

  if (activeMemberId && isMemberError) {
    return (
      <div className="w-full bg-white rounded-[12px] p-8 border border-[#E2E8F0] min-h-[460px] flex flex-col justify-center">
        <ConnectionErrorState onRetry={() => refetchMember()} />
      </div>
    );
  }

  return (
    <div className="w-full flex-1 flex flex-col min-h-full">
      {typeof document !== 'undefined' && toast && createPortal(
        <div className="fixed top-3.5 md:top-4 left-1/2 lg:left-[calc(50%+130px)] -translate-x-1/2 z-[200] max-w-[90vw] md:max-w-[560px] w-auto pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200">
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
        </div>,
        document.body
      )}

      <div className="bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-8 pt-4 min-[1680px]:pt-6 pb-12 min-[1680px]:pb-16 shadow-xs space-y-4 min-[1680px]:space-y-6 relative overflow-hidden flex-1 min-h-[calc(100vh-140px)] min-[1680px]:min-h-[calc(100vh-150px)] flex flex-col">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-[1680px]:gap-4 pb-3 min-[1680px]:pb-4 border-b border-[#F1F5F9]">
          <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
            <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-8 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none pointer-events-none" />
            <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
              {title}
            </h2>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleResetForm}
              className="h-[34px] min-[1680px]:h-[38px] px-4 min-[1680px]:px-5 min-w-[76px] min-[1680px]:min-w-[80px] bg-white border border-[#CDD5DF] text-[#525252] text-[12.5px] min-[1680px]:text-[13px] font-medium rounded-[8px] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center active:scale-[0.98]"
            >
              Đặt lại
            </button>

            <button
              type="button"
              onClick={handleOpenPaymentPopup}
              className="h-[34px] min-[1680px]:h-[38px] px-4 min-[1680px]:px-5 min-w-[92px] min-[1680px]:min-w-[100px] bg-[#064343] hover:bg-[#053737] text-white text-[12.5px] min-[1680px]:text-[13px] font-normal rounded-[8px] shadow-2xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 active:scale-[0.98]"
            >
              <FolderOpenIcon className="w-4 h-4 text-white" />
              <span>Đăng ký</span>
            </button>
          </div>
        </div>

        <div className="space-y-5 min-[1680px]:space-y-8">
          <section>
            <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <div className="flex items-center justify-between">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                    Chọn hội viên <span className="text-[#EE0033]">*</span>
                  </label>
                  {member && (
                    <button
                      type="button"
                      onClick={() => router.push(`${baseMembersPath}/${member.id}`)}
                      className="text-[11.5px] min-[1680px]:text-[12px] font-medium text-[#064343] hover:underline cursor-pointer"
                    >
                      Xem hồ sơ
                    </button>
                  )}
                </div>
                <Popover open={memberComboboxOpen} onOpenChange={setMemberComboboxOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      role="combobox"
                      aria-expanded={memberComboboxOpen}
                      className={cn(
                        'flex h-[38px] min-[1680px]:h-[42px] w-full items-center justify-between rounded-[8px] border px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] transition-colors outline-none cursor-pointer',
                        fieldErrors.member
                          ? 'border-[#EE464C] bg-[#FFF5F5]'
                          : memberComboboxOpen
                            ? 'border-[#064343] bg-white ring-1 ring-[#064343]'
                            : 'border-slate-200 bg-slate-50 hover:border-[#064343]'
                      )}
                    >
                      <span className={cn('truncate', !member ? 'text-slate-400' : 'text-[#202939] font-medium')}>
                        {member ? member.fullName : 'Chọn hội viên'}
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
                    sideOffset={4}
                    collisionPadding={12}
                    className="w-[var(--radix-popover-trigger-width)] min-w-[300px] p-2 bg-white border border-[#E2E8F0] rounded-[10px] shadow-[0px_10px_30px_rgba(0,0,0,0.12)] z-50"
                  >
                    <div className="h-[34px] min-[1680px]:h-[38px] px-3 mb-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] transition-colors">
                      <Search className="w-4 h-4 text-[#697586] shrink-0" />
                      <input
                        type="text"
                        value={memberSearch}
                        onChange={(e) => setMemberSearch(e.target.value)}
                        placeholder="Tìm theo tên, SĐT hoặc mã hội viên..."
                        className="w-full bg-transparent text-[12.5px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#697586] outline-none"
                        autoFocus
                      />
                    </div>

                    <div className="max-h-[240px] overflow-y-auto space-y-1">
                      {isLoadingMembers ? (
                        <div className="py-6 flex items-center justify-center gap-2 text-[12px] min-[1680px]:text-[13px] text-[#64748B]">
                          <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />
                          <span>Đang tìm hội viên...</span>
                        </div>
                      ) : memberCandidates.length === 0 ? (
                        <div className="py-6 text-center text-[12px] min-[1680px]:text-[13px] text-[#64748B]">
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
                                <p className="text-[12.5px] min-[1680px]:text-[13.5px] font-medium truncate">
                                  {m.fullName}
                                </p>
                                <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] truncate">
                                  {m.memberCode} · {m.phoneNumber || 'Chưa chọn'}
                                </p>
                              </div>
                              {isCurrent && <Check className="w-4 h-4 text-[#064343] shrink-0" />}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </PopoverContent>
                </Popover>

                {fieldErrors.member && (
                  <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
                    {fieldErrors.member}
                  </p>
                )}
              </div>

              <FormReadOnlyField
                label="Mã hội viên"
                value={member?.memberCode}
                placeholder="Chưa chọn"
              />

              <FormReadOnlyField
                label="Số điện thoại"
                value={member?.phoneNumber}
                placeholder="Chưa chọn"
              />

              <FormReadOnlyField
                label="Email"
                value={member?.email}
                placeholder="Chưa chọn"
              />

              <FormReadOnlyField
                label="Giới tính"
                value={member?.gender ? formatMemberGender(member.gender) : ''}
                placeholder="Chưa chọn"
              />

              <FormReadOnlyField
                label="Ngày tham gia"
                value={member?.joinedAt ? formatDate(member.joinedAt) : ''}
                placeholder="Chưa chọn"
              />

              <FormReadOnlyField
                label="Địa chỉ"
                value={member?.address}
                placeholder="Chưa chọn"
              />

              <FormReadOnlyField
                label="Trạng thái hội viên"
                value={member?.status ? (MEMBER_STATUS_LABELS[member.status] || member.status) : ''}
                placeholder="Chưa chọn"
              />
            </div>
          </section>

          <section className="space-y-3 min-[1680px]:space-y-4">
            <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 flex items-center justify-between gap-2 mr-1 sm:mr-3 min-[1680px]:mr-5">
              <h3 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                THÔNG TIN GÓI TẬP &amp; THỜI HẠN
              </h3>
              <div className="flex items-center gap-2.5 select-none">
                <label
                  htmlFor="headerActivateNow"
                  className="text-[12px] min-[1680px]:text-[12.5px] font-medium text-[#202939] cursor-pointer"
                >
                  Kích hoạt ngay
                </label>
                <Switch
                  id="headerActivateNow"
                  checked={isActivateNow}
                  onCheckedChange={(checked) => {
                    const val = Boolean(checked);
                    setIsActivateNow(val);
                    if (val) {
                      setStartDate(todayStr);
                      setFieldErrors((prev) => ({ ...prev, startDate: undefined }));
                    }
                  }}
                />
              </div>
            </div>

            <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                  Gói tập <span className="text-[#EE0033]">*</span>
                </label>
                <Popover open={packageComboboxOpen} onOpenChange={setPackageComboboxOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      role="combobox"
                      aria-expanded={packageComboboxOpen}
                      className={cn(
                        'flex h-[38px] min-[1680px]:h-[42px] w-full items-center justify-between rounded-[8px] border px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] transition-colors outline-none cursor-pointer',
                        fieldErrors.package
                          ? 'border-[#EE464C] bg-[#FFF5F5]'
                          : packageComboboxOpen
                            ? 'border-[#064343] bg-white ring-1 ring-[#064343]'
                            : 'border-slate-200 bg-slate-50 hover:border-[#064343]'
                      )}
                    >
                      <span className={cn('truncate', !selectedPackage && 'text-slate-400')}>
                        {selectedPackage
                          ? `${selectedPackage.name} (${selectedPackage.packageCode})`
                          : 'Chọn'}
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
                    sideOffset={4}
                    collisionPadding={12}
                    className="w-[var(--radix-popover-trigger-width)] min-w-[300px] p-2 bg-white border border-[#E2E8F0] rounded-[10px] shadow-[0px_10px_30px_rgba(0,0,0,0.12)] z-50"
                  >
                    <div className="h-[34px] min-[1680px]:h-[38px] px-3 mb-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] transition-colors">
                      <Search className="w-4 h-4 text-[#697586] shrink-0" />
                      <input
                        type="text"
                        value={packageSearch}
                        onChange={(e) => setPackageSearch(e.target.value)}
                        placeholder="Tìm theo tên hoặc mã gói..."
                        className="w-full bg-transparent text-[12.5px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#697586] outline-none"
                        autoFocus
                      />
                    </div>

                    <div className="max-h-[240px] overflow-y-auto space-y-1">
                      {isLoadingPackages ? (
                        <div className="py-6 flex items-center justify-center gap-2 text-[12px] min-[1680px]:text-[13px] text-[#64748B]">
                          <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />
                          <span>Đang tải danh sách gói...</span>
                        </div>
                      ) : filteredPackages.length === 0 ? (
                        <div className="py-6 text-center text-[12px] min-[1680px]:text-[13px] text-[#64748B]">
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
                                <p className="text-[12.5px] min-[1680px]:text-[13.5px] font-medium truncate">
                                  {pkg.name}
                                </p>
                                <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] truncate">
                                  {pkg.packageCode} · {pkg.totalSessions && pkg.totalSessions > 0 ? `${pkg.totalSessions} buổi · ` : ''}{pkgDays} ngày
                                  {pkg.categoryName ? ` · ${pkg.categoryName}` : ''}
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">
                                  {isPtPackage(pkg) && pkg.totalSessions && pkg.totalSessions > 0 && pkg.price === 0
                                    ? 'Theo giá HLV'
                                    : `${formatSalaryNumber(pkg.price)}đ`}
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

                {fieldErrors.package ? (
                  <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
                    {fieldErrors.package}
                  </p>
                ) : duplicateActivePackage ? (
                  <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#064343] font-normal leading-snug mt-1.5 animate-in fade-in duration-200">
                    Gói tập đang còn hiệu lực đến {formatDate(duplicateActivePackage.endDate)}. Vui lòng{' '}
                    <Link
                      href={`/admin/renewals?memberId=${activeMemberId}&packageId=${duplicateActivePackage.id}`}
                      className="font-semibold text-[#064343] underline underline-offset-2 hover:text-[#053737]"
                    >
                      Gia hạn
                    </Link>
                    .
                  </p>
                ) : null}
              </div>

              <FormReadOnlyField
                label={
                  selectedPackage && isPt && selectedPackage.totalSessions && selectedPackage.totalSessions > 0
                    ? 'Số buổi / Hạn sử dụng'
                    : 'Thời hạn gói'
                }
                value={
                  selectedPackage
                    ? isPt && selectedPackage.totalSessions && selectedPackage.totalSessions > 0
                      ? `${selectedPackage.totalSessions} buổi · ${durationDays} ngày`
                      : String(durationDays)
                    : ''
                }
                placeholder="Chưa chọn"
                suffix={
                  selectedPackage && isPt && selectedPackage.totalSessions && selectedPackage.totalSessions > 0
                    ? undefined
                    : 'Ngày'
                }
              />

              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label htmlFor="registerStartDate" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                  <span>Ngày bắt đầu hiệu lực</span>
                  <span className="text-[#EE0033]">*</span>
                </label>
                <DatePicker
                  id="registerStartDate"
                  value={startDate}
                  minDate={todayDate}
                  onChange={(val) => {
                    setStartDate(val);
                    setIsActivateNow(val === todayStr);
                    setErrorMessage(null);
                    setFieldErrors((prev) => ({ ...prev, startDate: undefined }));
                  }}
                  onFocus={() => setFieldErrors((prev) => ({ ...prev, startDate: undefined }))}
                  hasError={Boolean(fieldErrors.startDate)}
                  placeholder="Chọn ngày bắt đầu"
                  className="h-[38px] min-[1680px]:h-[42px] w-full text-[13px] min-[1680px]:text-[13.5px]"
                />
                {fieldErrors.startDate && (
                  <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
                    {fieldErrors.startDate}
                  </p>
                )}
              </div>

              <FormReadOnlyField
                label="Ngày kết thúc dự kiến"
                value={calculatedEndDate ? formatDate(calculatedEndDate) : ''}
                placeholder="Chưa chọn"
              />

              {isPt ? (
                <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                  <label htmlFor="registerBonusSessions" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center justify-between">
                    <span>Tặng thêm buổi</span>
                    <span className="text-[11px] min-[1680px]:text-[11.5px] text-[#064343] font-medium">Gói PT</span>
                  </label>
                  <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center justify-between transition-colors focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                    <input
                      id="registerBonusSessions"
                      type="number"
                      min={0}
                      value={bonusSessions}
                      onChange={(e) => {
                        const v = e.target.value;
                        setBonusSessions(v === '' ? '' : Math.max(0, parseInt(v, 10) || 0));
                      }}
                      placeholder="0"
                      className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 outline-none"
                    />
                    <div className="flex items-center gap-2 pl-2 select-none shrink-0">
                      <NumberStepper />
                      <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                      <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">Buổi</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                  <label htmlFor="registerBonusMonths" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                    Tặng thêm tháng
                  </label>
                  <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center justify-between transition-colors focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                    <input
                      id="registerBonusMonths"
                      type="number"
                      min={0}
                      value={bonusMonths}
                      onChange={(e) => {
                        const v = e.target.value;
                        setBonusMonths(v === '' ? '' : Math.max(0, parseInt(v, 10) || 0));
                      }}
                      placeholder="0"
                      className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 outline-none"
                    />
                    <div className="flex items-center gap-2 pl-2 select-none shrink-0">
                      <NumberStepper />
                      <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                      <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">Tháng</span>
                    </div>
                  </div>
                </div>
              )}

              {isPt && selectedPackage?.totalSessions && selectedPackage.totalSessions > 0 ? (
                <FormReadOnlyField
                  label="Tổng số buổi tập"
                  value={`${selectedPackage.totalSessions + (Number(bonusSessions) || 0)} buổi${Number(bonusSessions) > 0 ? ` (${selectedPackage.totalSessions} + ${bonusSessions} tặng)` : ''}`}
                  highlight
                />
              ) : (
                <FormReadOnlyField
                  label="Tổng ưu đãi thêm"
                  value={
                    isPt
                      ? (Number(bonusSessions) > 0 ? `+${bonusSessions} buổi` : '')
                      : (Number(bonusMonths) > 0 ? `+${bonusMonths} tháng` : '')
                  }
                  placeholder="Không có"
                />
              )}
            </div>
          </section>

          <section className="space-y-3 min-[1680px]:space-y-4">
            <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 flex items-center justify-between gap-2 mr-1 sm:mr-3 min-[1680px]:mr-5">
              <h3 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                NHÂN VIÊN PHỤ TRÁCH
              </h3>
            </div>

            <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                  Nhân viên tư vấn (Sales)
                </label>
                <Popover open={salesComboboxOpen} onOpenChange={setSalesComboboxOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      role="combobox"
                      aria-expanded={salesComboboxOpen}
                      className={cn(
                        'flex h-[38px] min-[1680px]:h-[42px] w-full items-center justify-between rounded-[8px] border px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] transition-colors outline-none cursor-pointer',
                        salesComboboxOpen
                          ? 'border-[#064343] bg-white ring-1 ring-[#064343]'
                          : 'border-slate-200 bg-slate-50 hover:border-[#064343]'
                      )}
                    >
                      <span className={cn('truncate', !selectedSales ? 'text-slate-400' : 'text-[#202939] font-medium')}>
                        {selectedSales
                          ? `${selectedSales.fullName} (${selectedSales.employeeCode || 'NV'})`
                          : 'Chọn nhân viên tư vấn'}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0 ml-2">
                        {selectedSales && (
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              setSalesEmployeeId('');
                            }}
                            className="p-0.5 rounded-full hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors"
                            title="Bỏ chọn"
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
                    sideOffset={4}
                    collisionPadding={12}
                    className="w-[var(--radix-popover-trigger-width)] min-w-[300px] p-2 bg-white border border-[#E2E8F0] rounded-[10px] shadow-[0px_10px_30px_rgba(0,0,0,0.12)] z-50"
                  >
                    <div className="h-[34px] min-[1680px]:h-[38px] px-3 mb-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] transition-colors">
                      <Search className="w-4 h-4 text-[#697586] shrink-0" />
                      <input
                        type="text"
                        value={salesSearch}
                        onChange={(e) => setSalesSearch(e.target.value)}
                        placeholder="Tìm theo tên hoặc mã nhân viên..."
                        className="w-full bg-transparent text-[12.5px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#697586] outline-none"
                        autoFocus
                      />
                    </div>

                    <div className="max-h-[240px] overflow-y-auto space-y-1">
                      {filteredSalesEmployees.length === 0 ? (
                        <div className="py-6 text-center text-[12px] min-[1680px]:text-[13px] text-[#64748B]">
                          Không tìm thấy nhân viên nào.
                        </div>
                      ) : (
                        filteredSalesEmployees.map((emp) => {
                          const isCurrent = emp.id === salesEmployeeId;
                          return (
                            <button
                              key={emp.id}
                              type="button"
                              onClick={() => {
                                setSalesEmployeeId(emp.id);
                                setSalesComboboxOpen(false);
                                setSalesSearch('');
                              }}
                              className={cn(
                                'w-full px-3 py-2 rounded-[6px] text-left transition-colors cursor-pointer flex items-center justify-between gap-2',
                                isCurrent
                                  ? 'bg-[#E3EDED] text-[#064343]'
                                  : 'bg-white hover:bg-[#F0F5F5] text-[#202939]'
                              )}
                            >
                              <div className="min-w-0">
                                <p className="text-[12.5px] min-[1680px]:text-[13.5px] font-medium truncate">{emp.fullName}</p>
                                <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] truncate">
                                  {emp.employeeCode} {emp.position ? `· ${emp.position}` : ''}
                                </p>
                              </div>
                              {isCurrent && <Check className="w-4 h-4 text-[#064343] shrink-0" />}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </PopoverContent>
                </Popover>
              </div>

              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                  <span>Huấn luyện viên (PT)</span>
                  {isPt && <span className="text-[#EE0033]">*</span>}
                </label>

                {!isPt ? (
                  <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center text-[13px] min-[1680px]:text-[14px] text-slate-400 select-none cursor-not-allowed">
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
                          'flex h-[38px] min-[1680px]:h-[42px] w-full items-center justify-between rounded-[8px] border px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] transition-colors outline-none cursor-pointer',
                          fieldErrors.trainer
                            ? 'border-[#EE464C] bg-[#FFF5F5]'
                            : trainerComboboxOpen
                              ? 'border-[#064343] bg-white ring-1 ring-[#064343]'
                              : 'border-slate-200 bg-slate-50 hover:border-[#064343]'
                        )}
                      >
                        <span className={cn('truncate', !selectedTrainer ? 'text-slate-400' : 'text-[#202939] font-medium')}>
                          {selectedTrainer
                            ? `${selectedTrainer.fullName}${selectedTrainer.pricePerSession > 0 ? ` · ${formatSalaryNumber(selectedTrainer.pricePerSession)}đ/buổi` : ''}`
                            : 'Chọn huấn luyện viên (PT)'}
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
                      sideOffset={4}
                      collisionPadding={12}
                      className="w-[var(--radix-popover-trigger-width)] min-w-[300px] p-2 bg-white border border-[#E2E8F0] rounded-[10px] shadow-[0px_10px_30px_rgba(0,0,0,0.12)] z-50"
                    >
                      <div className="h-[34px] min-[1680px]:h-[38px] px-3 mb-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] transition-colors">
                        <Search className="w-4 h-4 text-[#697586] shrink-0" />
                        <input
                          type="text"
                          value={trainerSearch}
                          onChange={(e) => setTrainerSearch(e.target.value)}
                          placeholder="Tìm theo tên hoặc chuyên môn PT..."
                          className="w-full bg-transparent text-[12.5px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#697586] outline-none"
                          autoFocus
                        />
                      </div>

                      <div className="max-h-[240px] overflow-y-auto space-y-1">
                        {filteredTrainers.length === 0 ? (
                          <div className="py-6 text-center text-[12px] min-[1680px]:text-[13px] text-[#64748B]">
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
                                  setFieldErrors((prev) => ({ ...prev, trainer: undefined }));
                                }}
                                className={cn(
                                  'w-full px-3 py-2 rounded-[6px] text-left transition-colors cursor-pointer flex items-center justify-between gap-2',
                                  isCurrent
                                    ? 'bg-[#E3EDED] text-[#064343]'
                                    : 'bg-white hover:bg-[#F0F5F5] text-[#202939]'
                                )}
                              >
                                <div className="min-w-0">
                                  <p className="text-[12.5px] min-[1680px]:text-[13.5px] font-medium truncate">{tr.fullName}</p>
                                  {tr.specialties && tr.specialties.length > 0 && (
                                    <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] truncate">
                                      {tr.specialties.join(', ')}
                                    </p>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span
                                    className={cn(
                                      'text-[12px] min-[1680px]:text-[12.5px] shrink-0',
                                      tr.pricePerSession > 0 ? 'font-semibold text-[#064343]' : 'text-[#94A3B8]'
                                    )}
                                  >
                                    {tr.pricePerSession > 0
                                      ? `${formatSalaryNumber(tr.pricePerSession)}đ/buổi`
                                      : 'Chưa cài giá'}
                                  </span>
                                  {isCurrent && <Check className="w-4 h-4 text-[#064343] shrink-0" />}
                                </div>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </PopoverContent>
                  </Popover>
                )}
                {fieldErrors.trainer && (
                  <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] font-normal leading-none mt-1.5 animate-in fade-in duration-200">
                    {fieldErrors.trainer}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                  Ngày khách ký
                </label>
                <DatePicker
                  id="registerCustomerSignedDate"
                  value={customerSignedDate}
                  onChange={(val) => setCustomerSignedDate(val)}
                  placeholder="Chọn ngày ký"
                  className="h-[38px] min-[1680px]:h-[42px] w-full text-[13px] min-[1680px]:text-[13.5px]"
                />
              </div>

              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                  Người tạo hợp đồng
                </label>
                <Popover open={creatorComboboxOpen} onOpenChange={setCreatorComboboxOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      role="combobox"
                      aria-expanded={creatorComboboxOpen}
                      className={cn(
                        'flex h-[38px] min-[1680px]:h-[42px] w-full items-center justify-between rounded-[8px] border px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] transition-colors outline-none cursor-pointer',
                        creatorComboboxOpen
                          ? 'border-[#064343] bg-white ring-1 ring-[#064343]'
                          : 'border-slate-200 bg-slate-50 hover:border-[#064343]'
                      )}
                    >
                      <span className={cn('truncate', !selectedCreator ? 'text-slate-400' : 'text-[#202939] font-medium')}>
                        {selectedCreator
                          ? `${selectedCreator.fullName} (${selectedCreator.employeeCode || 'NV'})`
                          : 'Chọn nhân viên tạo hợp đồng'}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0 ml-2">
                        {selectedCreator && (
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              setCreatorEmployeeId('');
                            }}
                            className="p-0.5 rounded-full hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors"
                            title="Bỏ chọn"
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
                    sideOffset={4}
                    collisionPadding={12}
                    className="w-[var(--radix-popover-trigger-width)] min-w-[300px] p-2 bg-white border border-[#E2E8F0] rounded-[10px] shadow-[0px_10px_30px_rgba(0,0,0,0.12)] z-50"
                  >
                    <div className="h-[34px] min-[1680px]:h-[38px] px-3 mb-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] transition-colors">
                      <Search className="w-4 h-4 text-[#697586] shrink-0" />
                      <input
                        type="text"
                        value={creatorSearch}
                        onChange={(e) => setCreatorSearch(e.target.value)}
                        placeholder="Tìm theo tên hoặc mã nhân viên..."
                        className="w-full bg-transparent text-[12.5px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#697586] outline-none"
                        autoFocus
                      />
                    </div>

                    <div className="max-h-[240px] overflow-y-auto space-y-1">
                      {filteredCreatorEmployees.length === 0 ? (
                        <div className="py-6 text-center text-[12px] min-[1680px]:text-[13px] text-[#64748B]">
                          Không tìm thấy nhân viên nào.
                        </div>
                      ) : (
                        filteredCreatorEmployees.map((emp) => {
                          const isCurrent = emp.id === creatorEmployeeId;
                          return (
                            <button
                              key={emp.id}
                              type="button"
                              onClick={() => {
                                setCreatorEmployeeId(emp.id);
                                setCreatorComboboxOpen(false);
                                setCreatorSearch('');
                              }}
                              className={cn(
                                'w-full px-3 py-2 rounded-[6px] text-left transition-colors cursor-pointer flex items-center justify-between gap-2',
                                isCurrent
                                  ? 'bg-[#E3EDED] text-[#064343]'
                                  : 'bg-white hover:bg-[#F0F5F5] text-[#202939]'
                              )}
                            >
                              <div className="min-w-0">
                                <p className="text-[12.5px] min-[1680px]:text-[13.5px] font-medium truncate">{emp.fullName}</p>
                                <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] truncate">
                                  {emp.employeeCode} {emp.position ? `· ${emp.position}` : ''}
                                </p>
                              </div>
                              {isCurrent && <Check className="w-4 h-4 text-[#064343] shrink-0" />}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          </section>

          <section className="space-y-3 min-[1680px]:space-y-4">
            <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5 flex items-center justify-between gap-2 mr-1 sm:mr-3 min-[1680px]:mr-5">
              <h3 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                GIÁ &amp; THANH TOÁN
              </h3>
              <div className="flex items-center gap-2.5 select-none">
                <label
                  htmlFor="headerApplyVat"
                  className="text-[12px] min-[1680px]:text-[12.5px] font-medium text-[#202939] cursor-pointer"
                >
                  Xuất hóa đơn VAT
                </label>
                <Switch
                  id="headerApplyVat"
                  checked={applyVat}
                  onCheckedChange={(checked) => setApplyVat(checked)}
                />
              </div>
            </div>

            <div className="px-1 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 min-[1680px]:gap-x-8 gap-y-3 min-[1680px]:gap-y-5">
              <FormReadOnlyField
                label="Giá gói tập"
                labelRight={
                  hasPtDynamicPricing && selectedTrainer ? (
                    selectedTrainer.pricePerSession > 0 ? (
                      <span className="text-[11px] min-[1680px]:text-[11.5px] text-[#064343] font-medium truncate">
                        {selectedPackage!.totalSessions} buổi × {formatSalaryNumber(selectedTrainer.pricePerSession)} đ/buổi
                      </span>
                    ) : (
                      <span className="text-[11px] min-[1680px]:text-[11.5px] text-amber-600 font-medium truncate">
                        Chưa cài giá/buổi
                      </span>
                    )
                  ) : undefined
                }
                value={
                  hasPtDynamicPricing && !selectedTrainer
                    ? ''
                    : selectedPackage
                      ? formatSalaryNumber(basePrice)
                      : ''
                }
                placeholder={hasPtDynamicPricing && !selectedTrainer ? 'Chọn HLV để tính giá' : 'Chưa chọn'}
                suffix={hasPtDynamicPricing && !selectedTrainer ? undefined : 'VND'}
                highlight={Boolean(selectedPackage) && !(hasPtDynamicPricing && !selectedTrainer)}
              />

              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <label htmlFor="registerDiscountAmount" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                  Giảm giá
                </label>
                <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center justify-between transition-colors focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                  <input
                    id="registerDiscountAmount"
                    type="text"
                    inputMode="numeric"
                    value={discountAmount === '' ? '' : formatSalaryNumber(Number(discountAmount))}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/\D/g, '');
                      setDiscountAmount(raw === '' ? '' : Number(raw));
                    }}
                    placeholder="0"
                    className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 outline-none font-medium"
                  />
                  <div className="flex items-center gap-2 pl-2 select-none shrink-0">
                    <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                    <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">VND</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                <div className="flex items-center justify-between">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                    Chương trình khuyến mãi
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowAddPromoDialog(true)}
                    className="text-[11.5px] min-[1680px]:text-[12px] font-medium text-[#064343] hover:underline flex items-center gap-1 cursor-pointer"
                    title="Thêm khuyến mãi mới"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm mới</span>
                  </button>
                </div>

                <Popover open={promotionComboboxOpen} onOpenChange={setPromotionComboboxOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      role="combobox"
                      aria-expanded={promotionComboboxOpen}
                      className={cn(
                        'flex h-[38px] min-[1680px]:h-[42px] w-full items-center justify-between rounded-[8px] border px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] transition-colors outline-none cursor-pointer',
                        promotionComboboxOpen
                          ? 'border-[#064343] bg-white ring-1 ring-[#064343]'
                          : 'border-slate-200 bg-slate-50 hover:border-[#064343]'
                      )}
                    >
                      <span className={cn('truncate', !promotionName ? 'text-slate-400' : 'text-[#202939] font-medium')}>
                        {promotionName || 'Chọn chương trình khuyến mãi'}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0 ml-2">
                        {promotionName && (
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              setPromotionName('');
                            }}
                            className="p-0.5 rounded-full hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors"
                            title="Bỏ chọn"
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
                    sideOffset={4}
                    collisionPadding={12}
                    className="w-[var(--radix-popover-trigger-width)] min-w-[300px] p-2 bg-white border border-[#E2E8F0] rounded-[10px] shadow-[0px_10px_30px_rgba(0,0,0,0.12)] z-50"
                  >
                    <div className="h-[34px] min-[1680px]:h-[38px] px-3 mb-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] transition-colors">
                      <Search className="w-4 h-4 text-[#697586] shrink-0" />
                      <input
                        type="text"
                        value={promotionSearch}
                        onChange={(e) => setPromotionSearch(e.target.value)}
                        placeholder="Tìm chương trình khuyến mãi..."
                        className="w-full bg-transparent text-[12.5px] min-[1680px]:text-[13.5px] text-[#202939] placeholder:text-[#697586] outline-none"
                        autoFocus
                      />
                    </div>

                    <div className="max-h-[200px] overflow-y-auto space-y-1">
                      {filteredPromotions.length === 0 ? (
                        <div className="py-4 text-center text-[12px] min-[1680px]:text-[13px] text-[#64748B]">
                          Không tìm thấy chương trình phù hợp.
                        </div>
                      ) : (
                        filteredPromotions.map((promo) => {
                          const isCurrent = promo === promotionName;
                          return (
                            <button
                              key={promo}
                              type="button"
                              onClick={() => {
                                setPromotionName(promo);
                                setPromotionComboboxOpen(false);
                                setPromotionSearch('');
                              }}
                              className={cn(
                                'w-full px-3 py-2 rounded-[6px] text-left transition-colors cursor-pointer flex items-center justify-between gap-2',
                                isCurrent
                                  ? 'bg-[#E3EDED] text-[#064343]'
                                  : 'bg-white hover:bg-[#F0F5F5] text-[#202939]'
                              )}
                            >
                              <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-medium truncate">{promo}</span>
                              {isCurrent && <Check className="w-4 h-4 text-[#064343] shrink-0" />}
                            </button>
                          );
                        })
                      )}
                    </div>

                    <div className="pt-2 mt-1 border-t border-[#F1F5F9]">
                      <button
                        type="button"
                        onClick={() => {
                          setPromotionComboboxOpen(false);
                          setShowAddPromoDialog(true);
                        }}
                        className="w-full h-[32px] min-[1680px]:h-[34px] px-3 rounded-[6px] text-[12px] min-[1680px]:text-[13px] font-medium text-[#064343] hover:bg-[#F0F5F5] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Tạo thêm khuyến mãi mới</span>
                      </button>
                    </div>
                  </PopoverContent>
                </Popover>
              </div>

              <FormReadOnlyField
                label="Tổng tiền thanh toán"
                value={selectedPackage ? formatSalaryNumber(finalTotalAmount) : ''}
                placeholder="Chưa chọn"
                suffix="VND"
                highlight={Boolean(selectedPackage)}
              />

              {applyVat && (
                <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0 col-span-1">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                    Mức thuế VAT
                  </label>
                  <Popover open={vatComboboxOpen} onOpenChange={setVatComboboxOpen}>
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        role="combobox"
                        aria-expanded={vatComboboxOpen}
                        className={cn(
                          'flex h-[38px] min-[1680px]:h-[42px] w-full items-center justify-between rounded-[8px] border px-3 min-[1680px]:px-3.5 py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] transition-colors outline-none cursor-pointer',
                          vatComboboxOpen
                            ? 'border-[#064343] bg-white ring-1 ring-[#064343]'
                            : 'border-slate-200 bg-slate-50 hover:border-[#064343]'
                        )}
                      >
                        <span className="truncate text-[#202939] font-medium">
                          {vatPercent}%
                        </span>
                        <ChevronDown className="w-4 h-4 text-[#064343] stroke-[2.2] shrink-0 ml-2" />
                      </button>
                    </PopoverTrigger>

                    <PopoverContent
                      align="start"
                      sideOffset={4}
                      collisionPadding={12}
                      className="w-[var(--radix-popover-trigger-width)] min-w-[180px] p-1.5 bg-white border border-[#E2E8F0] rounded-[10px] shadow-[0px_10px_30px_rgba(0,0,0,0.12)] z-50"
                    >
                      <div className="space-y-1">
                        {VAT_OPTIONS.map((opt) => {
                          const isCurrent = vatPercent === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                setVatPercent(opt.value);
                                setVatComboboxOpen(false);
                              }}
                              className={cn(
                                'w-full px-3 py-2 rounded-[6px] text-left transition-colors cursor-pointer flex items-center justify-between text-[12.5px] min-[1680px]:text-[13.5px]',
                                isCurrent
                                  ? 'bg-[#E3EDED] text-[#064343] font-semibold'
                                  : 'bg-white hover:bg-[#F0F5F5] text-[#202939] font-normal'
                              )}
                            >
                              <span>{opt.label}</span>
                              {isCurrent && <Check className="w-4 h-4 text-[#064343]" />}
                            </button>
                          );
                        })}
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      {showAddPromoDialog && (
        <Dialog
          isOpen={showAddPromoDialog}
          onClose={() => {
            setShowAddPromoDialog(false);
            setNewPromoInput('');
          }}
          size="sm"
          className="max-w-[420px] p-5 min-[1680px]:p-6 bg-white rounded-[12px] shadow-[0px_8px_24px_rgba(0,0,0,0.15)] border border-[#E5E5E5]"
        >
          <div className="space-y-3 min-[1680px]:space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#F1F5F9]">
              <h4 className="text-[15px] min-[1680px]:text-[16px] font-semibold text-[#0A0A0A]">
                Thêm chương trình khuyến mãi
              </h4>
              <button
                type="button"
                onClick={() => {
                  setShowAddPromoDialog(false);
                  setNewPromoInput('');
                }}
                className="p-1 rounded-md text-[#525252] hover:text-[#0A0A0A] hover:bg-[#F5F5F5] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="newPromoNameInput" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                Tên chương trình khuyến mãi <span className="text-[#EE0033]">*</span>
              </label>
              <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] transition-colors">
                <input
                  id="newPromoNameInput"
                  type="text"
                  value={newPromoInput}
                  onChange={(e) => setNewPromoInput(e.target.value)}
                  placeholder="Ví dụ: Giảm giá hè 15%..."
                  className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-slate-400 outline-none"
                  autoFocus
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowAddPromoDialog(false);
                  setNewPromoInput('');
                }}
                className="h-[34px] min-[1680px]:h-[36px] px-3.5 min-[1680px]:px-4 bg-white border border-[#CDD5DF] text-[#525252] text-[12.5px] min-[1680px]:text-[13px] font-medium rounded-[8px] hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  const trimmed = newPromoInput.trim();
                  if (trimmed) {
                    if (!promotionOptions.includes(trimmed)) {
                      setPromotionOptions((prev) => [trimmed, ...prev]);
                    }
                    setPromotionName(trimmed);
                    setNewPromoInput('');
                    setShowAddPromoDialog(false);
                  }
                }}
                disabled={!newPromoInput.trim()}
                className="h-[34px] min-[1680px]:h-[36px] px-3.5 min-[1680px]:px-4 bg-[#064343] hover:bg-[#053737] text-white text-[12.5px] min-[1680px]:text-[13px] font-normal rounded-[8px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                Thêm &amp; chọn
              </button>
            </div>
          </div>
        </Dialog>
      )}

      {showPaymentModal && (
        <Dialog
          isOpen={showPaymentModal}
          onClose={() => {
            if (pendingPayment) {
              handleGatewayCancelled();
            }
            setShowPaymentModal(false);
          }}
          size="xl"
          showCloseButton={false}
          className={cn(
            'max-w-[680px] w-full max-h-[90vh] flex flex-col p-0 overflow-hidden shadow-[0px_8px_30px_rgba(0,0,0,0.12)] border border-[#E2E8F0] rounded-[12px] bg-white',
            paymentStep === 'payment' && !pendingPayment && paymentMethod !== 'CASH' && 'min-h-[360px] min-[1680px]:min-h-[400px]'
          )}
        >
          {paymentStep === 'invoice' ? (
            <>
              <div className="flex items-start justify-between gap-4 px-5 py-3.5 min-[1680px]:px-6 min-[1680px]:pt-5 min-[1680px]:pb-4 border-b border-[#F1F5F9] bg-white shrink-0">
                <div>
                  <h3 className="text-[16px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-tight">
                    Chi tiết hóa đơn
                  </h3>
                  <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] mt-1">
                    Vui lòng kiểm tra lại thông tin hợp đồng trước khi thanh toán
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(false)}
                  className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
                  aria-label="Đóng"
                >
                  <X className="w-5 h-5 text-[#64748B]" />
                </button>
              </div>

              <div className="p-5 min-[1680px]:p-6 overflow-y-auto space-y-3 min-[1680px]:space-y-4 flex-1">
                <div className="space-y-2.5 min-[1680px]:space-y-3.5 text-[12.5px] min-[1680px]:text-[13.5px]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[#64748B]">Hội viên</span>
                    <span className="font-normal text-[#0A0A0A] text-right truncate max-w-[280px]">
                      {member ? `${member.fullName} (${member.memberCode || '—'})` : 'Chưa chọn'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[#64748B]">Gói tập</span>
                    <span className="font-normal text-[#0A0A0A] text-right truncate max-w-[280px]">
                      {selectedPackage ? selectedPackage.name : 'Chưa chọn'}
                    </span>
                  </div>

                  {isPt && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[#64748B]">PT phụ trách</span>
                      <span className="font-normal text-[#0A0A0A] text-right truncate max-w-[280px]">
                        {trainerList.find((t) => t.id === selectedTrainerId)?.fullName || 'Chưa chọn'}
                      </span>
                    </div>
                  )}

                  {isPt && selectedPackage?.totalSessions && selectedPackage.totalSessions > 0 && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[#64748B]">Số buổi gói</span>
                      <span className="font-normal text-[#0A0A0A]">
                        {selectedPackage.totalSessions} buổi
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[#64748B]">Ngày bắt đầu</span>
                    <span className="font-normal text-[#0A0A0A]">
                      {startDate ? formatDate(startDate) : 'Chưa chọn'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[#64748B]">Thời hạn</span>
                    <span className="font-normal text-[#0A0A0A]">
                      {selectedPackage ? `${durationDays} ngày` : 'Chưa chọn'}
                    </span>
                  </div>

                  {!isPt && Number(bonusMonths) > 0 && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[#64748B]">Tặng thêm tháng</span>
                      <span className="font-normal text-[#064343]">
                        +{bonusMonths} tháng
                      </span>
                    </div>
                  )}

                  {isPt && Number(bonusSessions) > 0 && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[#64748B]">Tặng thêm buổi</span>
                      <span className="font-normal text-[#064343]">
                        +{bonusSessions} buổi
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[#64748B]">Ngày kết thúc</span>
                    <span className="font-normal text-[#0A0A0A]">
                      {calculatedEndDate ? formatDate(calculatedEndDate) : 'Chưa chọn'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[#64748B]">Giá niêm yết</span>
                    <span className="font-normal text-[#0A0A0A] text-right">
                      {selectedPackage ? `${formatSalaryNumber(basePrice)} ₫` : '0 ₫'}
                      {hasPtDynamicPricing && selectedTrainer && selectedTrainer.pricePerSession > 0 && (
                        <span className="block text-[11.5px] text-[#64748B]">
                          ({selectedPackage!.totalSessions} buổi × {formatSalaryNumber(selectedTrainer.pricePerSession)} ₫)
                        </span>
                      )}
                    </span>
                  </div>

                  {Number(discountAmount) > 0 && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[#64748B]">Giảm giá</span>
                      <span className="font-normal text-[#EE464C]">
                        -{formatSalaryNumber(Number(discountAmount))} ₫
                      </span>
                    </div>
                  )}

                  {Boolean(couponCode.trim() || promotionName.trim()) && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[#64748B]">Khuyến mãi / Ưu đãi</span>
                      <span className="font-normal text-[#0A0A0A] text-right truncate max-w-[280px]">
                        {[promotionName.trim(), couponCode.trim() ? `(${couponCode.trim()})` : ''].filter(Boolean).join(' ')}
                      </span>
                    </div>
                  )}

                  {applyVat && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[#64748B]">Thuế VAT ({vatPercent}%)</span>
                      <span className="font-normal text-[#0A0A0A]">
                        +{formatSalaryNumber(vatAmount)} ₫
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-5 min-[1680px]:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
                  <span className="text-[12px] min-[1680px]:text-[13px] text-[#64748B]">Tổng thanh toán:</span>
                  <span className="text-[15px] min-[1680px]:text-[16px] font-semibold text-[#064343] leading-none">
                    {selectedPackage ? `${formatSalaryNumber(finalTotalAmount)} ₫` : '0 ₫'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 ml-auto">
                  <button
                    type="button"
                    onClick={() => setShowPaymentModal(false)}
                    className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 min-w-[80px] bg-white border border-[#E2E8F0] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center whitespace-nowrap active:scale-[0.98]"
                  >
                    Đóng
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentStep('payment')}
                    className="h-[36px] min-[1680px]:h-[40px] px-5 min-[1680px]:px-6 min-w-[120px] min-[1680px]:min-w-[130px] bg-[#064343] hover:bg-[#053737] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap active:scale-[0.98]"
                  >
                    <VietQRIcon className="w-4 h-4 text-white" />
                    <span>Thanh toán</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-start justify-between gap-4 px-5 py-3.5 min-[1680px]:px-6 min-[1680px]:pt-5 min-[1680px]:pb-4 border-b border-[#F1F5F9] bg-white shrink-0">
                <div>
                  <h3 className="text-[16px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-tight">
                    Phương thức thanh toán
                  </h3>
                  <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] mt-1">
                    Chọn phương thức để hoàn tất đăng ký hợp đồng
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (pendingPayment) {
                      handleCloseDeferredPayment();
                      return;
                    }
                    setShowPaymentModal(false);
                  }}
                  className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
                  aria-label="Đóng"
                >
                  <X className="w-5 h-5 text-[#64748B]" />
                </button>
              </div>

              <div
                className={cn(
                  'p-5 min-[1680px]:p-6 overflow-y-auto space-y-3 min-[1680px]:space-y-4 flex-1',
                  !pendingPayment && paymentMethod !== 'CASH' && 'min-h-[210px] min-[1680px]:min-h-[250px]'
                )}
              >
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
                    <div className="flex flex-col gap-1.5 w-full">
                      <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#0A0A0A] flex items-center gap-1">
                        Phương thức thanh toán <span className="text-[#EE0033]">*</span>
                      </label>
                      <Select
                        value={paymentMethod || undefined}
                        onValueChange={(val) => {
                          setPaymentMethod(val as PaymentMethod);
                          setCashError(null);
                          setErrorMessage(null);
                        }}
                      >
                        <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 border-[#E2E8F0] rounded-[8px] text-[13px] min-[1680px]:text-[14px] text-[#0A0A0A]">
                          <SelectValue placeholder="Chọn phương thức thanh toán" />
                        </SelectTrigger>
                        <SelectContent className="z-[200]">
                          <SelectItem value="VIETQR">
                            <div className="flex items-center gap-2.5">
                              <VietQRIcon className="w-4 h-4 text-[#064343]" />
                              <span>Chuyển khoản VietQR</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="CASH">
                            <div className="flex items-center gap-2.5">
                              <Banknote className="w-4 h-4 text-[#064343]" />
                              <span>Tiền mặt tại quầy</span>
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {selectedPackage && paymentMethod === 'CASH' && (
                      <div className="space-y-3 min-[1680px]:space-y-4 pt-1">
                        <div className="flex flex-col gap-1.5 min-w-0">
                          <label
                            htmlFor="popupCashGiven"
                            className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#0A0A0A] flex items-center gap-1"
                          >
                            Tiền khách đưa <span className="text-[#EE0033]">*</span>
                          </label>
                          <div
                            className={cn(
                              'h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-white border rounded-[8px] flex items-center transition-colors',
                              cashError
                                ? 'border-[#EE464C] bg-[#FFF5F5] focus-within:border-[#EE464C]'
                                : 'border-[#E2E8F0] focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]'
                            )}
                          >
                            <input
                              id="popupCashGiven"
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
                              className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] font-normal text-[#0A0A0A] placeholder:text-[#94A3B8] outline-none"
                            />
                            <span className="text-[12px] min-[1680px]:text-[13px] font-normal text-[#64748B] ml-2 shrink-0 select-none">
                              VND
                            </span>
                          </div>
                          {cashError && (
                            <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] leading-none mt-0.5">{cashError}</p>
                          )}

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
                                    'h-[28px] min-[1680px]:h-[30px] px-2.5 min-[1680px]:px-3 rounded-[6px] text-[11.5px] min-[1680px]:text-[12px] leading-none font-medium transition-colors cursor-pointer select-none inline-flex items-center justify-center',
                                    cashGiven === amount
                                      ? 'bg-[#064343] text-white shadow-xs'
                                      : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0A0A0A]'
                                  )}
                                >
                                  {formatSalaryNumber(amount)} ₫
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col gap-1.5 min-w-0">
                          <label
                            htmlFor="popupChangeAmount"
                            className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B]"
                          >
                            Tiền thừa trả khách
                          </label>
                          <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-white border border-[#E2E8F0] rounded-[8px] flex items-center">
                            <input
                              id="popupChangeAmount"
                              type="text"
                              readOnly
                              tabIndex={-1}
                              value={
                                cashGiven !== '' && Number(cashGiven) >= finalTotalAmount
                                  ? formatSalaryNumber(changeAmount)
                                  : '0'
                              }
                              className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] font-normal text-[#0A0A0A] outline-none cursor-default select-none"
                            />
                            <span className="text-[12px] min-[1680px]:text-[13px] font-normal text-[#64748B] ml-2 shrink-0 select-none">
                              VND
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-5 min-[1680px]:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
                  <span className="text-[12px] min-[1680px]:text-[13px] text-[#64748B]">Tổng thanh toán:</span>
                  <span className="text-[15px] min-[1680px]:text-[16px] font-semibold text-[#064343] leading-none">
                    {selectedPackage ? `${formatSalaryNumber(finalTotalAmount)} ₫` : '0 ₫'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 ml-auto">
                  {pendingPayment ? (
                    <>
                      <button
                        type="button"
                        onClick={handleCloseDeferredPayment}
                        className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-white border border-[#E2E8F0] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center whitespace-nowrap active:scale-[0.98]"
                      >
                        Đóng chờ thanh toán
                      </button>

                      <button
                        type="button"
                        onClick={() => handleGatewayCancelled()}
                        className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-[#064343] hover:bg-[#053737] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white shadow-xs transition-colors cursor-pointer flex items-center justify-center whitespace-nowrap active:scale-[0.98]"
                      >
                        Đổi phương thức
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setPaymentStep('invoice')}
                        disabled={isSubmitting}
                        className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 min-w-[80px] bg-white border border-[#E2E8F0] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center whitespace-nowrap disabled:opacity-50 active:scale-[0.98]"
                      >
                        Quay lại
                      </button>

                      <button
                        type="button"
                        onClick={handleSubmitPayment}
                        disabled={isSubmitting || !selectedPackage || !member || !paymentMethod}
                        className="h-[36px] min-[1680px]:h-[40px] px-5 min-[1680px]:px-6 min-w-[120px] min-[1680px]:min-w-[130px] bg-[#064343] hover:bg-[#053737] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.98]"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin text-white" />
                            <span>Đang xử lý...</span>
                          </>
                        ) : (
                          <>
                            <VietQRIcon className="w-4 h-4 text-white" />
                            <span>Thanh toán</span>
                          </>
                        )}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </Dialog>
      )}
    </div>
  );
}

export default RegisterMemberPackagePage;
