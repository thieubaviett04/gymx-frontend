'use client';

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, usePathname } from '@/i18n/routing';
import { useUiStore } from '@/lib/store/uiStore';
import { usePosVatState } from '@/lib/store/settingsStore';
import { useIsDeskReceptionistAccount } from '@/components/shared';
import {
  adminMemberService,
  adminMemberPackageService,
  electronicContractService,
  packageService,
  paymentService,
  trainerService,
  employeeService,
} from '@/lib/api';
import { useContractSigningSync } from '@/lib/hooks';
import type { ElectronicContractSummary } from '@/types/electronicContract';
import { getErrorMessage } from '@/lib/utils/error-helper';
import type {
  MemberDetail,
  MemberPackageDetail,
  MemberSummary,
  RegisterPackageRequest,
} from '@/types/member';
import { isPtPackage, type PackageSummary } from '@/types/package';
import type {
  PaymentGatewayInfo,
  PaymentMethod,
  PaymentNotificationPayload,
} from '@/types/payment';

export interface TrainerOption {
  id: string;
  fullName: string;
  specialties: string[];
  pricePerSession: number;
}

export interface EmployeeOption {
  id: string;
  fullName: string;
  employeeCode: string;
  position: string;
}

export interface RegisterFieldErrors {
  member?: string;
  package?: string;
  trainer?: string;
  startDate?: string;
  creator?: string;
}

export interface RegisterToast {
  type: 'success' | 'error';
  message: string;
}

export const SESSION_STORAGE_KEY = 'gymx_pending_register_package';

export const VAT_OPTIONS = [
  { value: 0, label: '0%' },
  { value: 5, label: '5%' },
  { value: 8, label: '8%' },
  { value: 10, label: '10%' },
];

export const DEFAULT_PROMOTION_OPTIONS: string[] = [
  'Ưu đãi khách hàng thân thiết (Giảm 10%)',
  'Chương trình khuyến mãi mùa hè sôi động',
  'Ưu đãi đăng ký gói dài hạn (Tặng 1 tháng)',
  'Voucher chào mừng hội viên mới',
];

export function getDurationDays(pkg: PackageSummary | null): number {
  if (!pkg) return 0;
  if (pkg.durationDays > 0) return pkg.durationDays;
  if (pkg.durationMonths > 0) return pkg.durationMonths * 30;
  return 30;
}

function formatDateToYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function calculateEndDate(
  startDate: string,
  selectedPackage: PackageSummary | null,
  durationDays: number,
  bonusMonths: number | ''
): string {
  if (!startDate || !selectedPackage || durationDays <= 0) return '';
  const [y, m, d] = startDate.split('-').map(Number);
  const start = new Date(y, m - 1, d);
  if (isNaN(start.getTime())) return '';

  const end = new Date(start);
  const extraMonths = Number(bonusMonths) || 0;
  if (extraMonths > 0) end.setMonth(end.getMonth() + extraMonths);
  end.setDate(end.getDate() + durationDays);
  return formatDateToYmd(end);
}

function calculatePackagePricing(params: {
  selectedPackage: PackageSummary | null;
  selectedTrainer: TrainerOption | null;
  discountAmount: number | '';
  applyVat: boolean;
  vatPercent: number;
}) {
  const { selectedPackage, selectedTrainer, discountAmount, applyVat, vatPercent } = params;
  const isPt = isPtPackage(selectedPackage);
  const hasPtDynamicPricing = Boolean(
    isPt && selectedPackage?.totalSessions && selectedPackage.totalSessions > 0
  );

  let basePrice = 0;
  if (selectedPackage) {
    if (hasPtDynamicPricing && selectedTrainer && selectedTrainer.pricePerSession > 0) {
      basePrice = selectedPackage.totalSessions! * selectedTrainer.pricePerSession;
    } else {
      basePrice = selectedPackage.price ?? 0;
    }
  }

  const discountNum = Number(discountAmount) || 0;
  const effectivePrice = Math.max(0, basePrice - discountNum);
  const vatAmount = applyVat ? Math.round(effectivePrice * ((Number(vatPercent) || 10) / 100)) : 0;
  const finalTotalAmount = effectivePrice + vatAmount;

  return { isPt, hasPtDynamicPricing, basePrice, vatAmount, finalTotalAmount };
}

function getQuickCashOptions(selectedPackage: PackageSummary | null, finalTotalAmount: number): number[] {
  if (!selectedPackage) return [];
  const p = finalTotalAmount;
  const options: number[] = [p];
  const roundNext100k = Math.ceil(p / 100000) * 100000;
  if (roundNext100k > p && !options.includes(roundNext100k)) options.push(roundNext100k);
  const roundNext500k = Math.ceil(p / 500000) * 500000;
  if (roundNext500k > p && !options.includes(roundNext500k)) options.push(roundNext500k);
  for (const d of [500000, 1000000, 2000000, 5000000]) {
    if (d > p && !options.includes(d) && options.length < 4) options.push(d);
  }
  return options;
}

function isStoredPendingPaymentValid(data: {
  paymentInfo?: { expiresAt?: number | string; expireAt?: number | string; expiredAt?: number | string };
  savedAt?: number;
}): boolean {
  if (!data?.paymentInfo) return false;
  const exp = data.paymentInfo.expiresAt ?? data.paymentInfo.expireAt ?? data.paymentInfo.expiredAt;
  if (typeof exp === 'number') {
    const expMs =
      exp > 1_000_000_000_000
        ? exp
        : exp > 1_000_000_000
          ? exp * 1000
          : (data.savedAt || Date.now()) + exp * 1000;
    return expMs > Date.now();
  }
  if (typeof exp === 'string') {
    const dt = new Date(exp).getTime();
    return !isNaN(dt) && dt > Date.now();
  }
  return Boolean(data.savedAt && data.savedAt + 60_000 > Date.now());
}

function extractItemsFromResponse<T>(res: unknown): T[] {
  const data = (res as { data?: unknown })?.data;
  if (Array.isArray((data as { items?: T[] })?.items)) return (data as { items: T[] }).items;
  if (Array.isArray(data)) return data as T[];
  if (Array.isArray((res as { items?: T[] })?.items)) return (res as { items: T[] }).items;
  return [];
}

function emitFlashToast(type: 'success' | 'error', message: string, persist = false): void {
  try {
    if (persist) sessionStorage.setItem('gymx_flash_toast', JSON.stringify({ type, message }));
    window.dispatchEvent(new CustomEvent('gymx:flash-toast', { detail: { type, message } }));
  } catch { }
}

export function useRegisterMemberPackage(propId?: string, onSuccess?: () => void) {
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname() || '';
  const queryClient = useQueryClient();
  const setHeaderRightContent = useUiStore((s) => s.setHeaderRightContent);
  const isDeskAccount = useIsDeskReceptionistAccount();

  const routeMemberId = propId || (params?.id as string) || '';
  const [selectedMemberId, setSelectedMemberId] = useState<string>(routeMemberId);
  const [memberComboboxOpen, setMemberComboboxOpen] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');
  const [packageComboboxOpen, setPackageComboboxOpen] = useState(false);
  const [packageSearch, setPackageSearch] = useState('');

  const baseMembersPath = pathname.includes('/receptionist') ? '/receptionist/members' : '/admin/members';

  useEffect(() => {
    if (routeMemberId) {
      setSelectedMemberId(routeMemberId);
      return;
    }
    try {
      const qMemberId = new URLSearchParams(window.location.search).get('memberId');
      if (qMemberId) setSelectedMemberId(qMemberId);
    } catch { }
  }, [routeMemberId]);

  const activeMemberId = selectedMemberId;
  const todayDate = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);
  const todayStr = useMemo(() => formatDateToYmd(todayDate), [todayDate]);

  const [packages, setPackages] = useState<PackageSummary[]>([]);
  const [isLoadingPackages, setIsLoadingPackages] = useState(true);
  const [selectedPackage, setSelectedPackage] = useState<PackageSummary | null>(null);
  const [startDate, setStartDate] = useState(todayStr);
  const [isActivateNow, setIsActivateNow] = useState(true);
  const [bonusMonths, setBonusMonths] = useState<number | ''>('');
  const [bonusSessions, setBonusSessions] = useState<number | ''>('');

  const [selectedTrainerId, setSelectedTrainerId] = useState('');
  const [salesEmployeeId, setSalesEmployeeId] = useState('');
  const [creatorEmployeeId, setCreatorEmployeeId] = useState('');

  const [couponCode, setCouponCode] = useState('');
  const [discountAmount, setDiscountAmount] = useState<number | ''>('');
  const [promotionName, setPromotionName] = useState('');
  const [promotionOptions, setPromotionOptions] = useState<string[]>(DEFAULT_PROMOTION_OPTIONS);
  const { applyVat, vatPercent, setApplyVat, setVatPercent, resetVat } = usePosVatState();
  const [note, setNote] = useState('');
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentStep, setPaymentStep] = useState<'invoice' | 'signing' | 'payment'>('invoice');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);
  const [cashGiven, setCashGiven] = useState<number | ''>('');
  const [cashError, setCashError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isInitiatingSigning, setIsInitiatingSigning] = useState(false);
  const [isResendingSigningLink, setIsResendingSigningLink] = useState(false);
  const [electronicContract, setElectronicContract] = useState<ElectronicContractSummary | null>(null);
  const [pendingPayment, setPendingPayment] = useState<PaymentGatewayInfo | null>(null);
  const [createdPendingPackageId, setCreatedPendingPackageId] = useState<string | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [toast, setToast] = useState<RegisterToast | null>(null);

  const channelRef = useRef<BroadcastChannel | null>(null);

  const { data: trainersData } = useQuery({
    queryKey: ['trainers-active-lookup-admin-page'],
    queryFn: async () => {
      try {
        return extractItemsFromResponse<Record<string, any>>(await trainerService.list({ pageSize: 100 }));
      } catch {
        return [];
      }
    },
  });

  const trainerList: TrainerOption[] = useMemo(
    () =>
      (trainersData || []).map((tr) => ({
        id: tr.id,
        fullName: tr.user?.fullName || tr.fullName || 'Huấn luyện viên',
        specialties: tr.specialties || (tr.specializationName ? [tr.specializationName] : []),
        pricePerSession: Number(tr.pricePerSession ?? 0),
      })),
    [trainersData]
  );

  const selectedTrainer = useMemo(
    () => trainerList.find((t) => t.id === selectedTrainerId) || null,
    [trainerList, selectedTrainerId]
  );

  const { data: employeesData } = useQuery({
    queryKey: ['employees-lookup', 'RECEPTIONIST,TRAINER'],
    queryFn: async () => {
      try {
        const res = await employeeService.lookup('RECEPTIONIST,TRAINER');
        return res?.data ?? [];
      } catch {
        return [];
      }
    },
  });

  const employeeList: EmployeeOption[] = useMemo(
    () =>
      (employeesData || []).map((emp) => ({
        id: emp.userId,
        fullName: emp.fullName || emp.employeeCode || 'Nhân viên',
        employeeCode: emp.employeeCode || '',
        position: emp.position || '',
      })),
    [employeesData]
  );

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (isStoredPendingPaymentValid(data)) {
        if (data.memberId && !routeMemberId) setSelectedMemberId(data.memberId);
        if (data.selectedPackage) setSelectedPackage(data.selectedPackage);
        if (data.startDate) {
          setStartDate(data.startDate);
          setIsActivateNow(data.startDate === todayStr);
        }
        if (data.note) setNote(data.note);
        setPaymentMethod('VIETQR');
        setPendingPayment(data.paymentInfo);
        if (data.invoiceNumber) setInvoiceNumber(data.invoiceNumber);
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
    queryFn: () => adminMemberService.list({ search: memberSearch.trim() || undefined, pageSize: 15 }),
    enabled: memberComboboxOpen,
  });
  const memberCandidates: MemberSummary[] = memberListRes?.data?.items ?? [];

  const { data: memberRes, isError: isMemberError, refetch: refetchMember } = useQuery({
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
      try {
        channelRef.current?.postMessage({ type: 'RESET_STANDBY' });
        channelRef.current?.close();
      } catch { }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadPackages() {
      setIsLoadingPackages(true);
      try {
        let items: PackageSummary[] = [];
        try {
          items = extractItemsFromResponse<PackageSummary>(await packageService.adminList({ pageSize: 100 }));
        } catch {
          items = [];
        }
        if (items.length === 0) {
          try {
            items = extractItemsFromResponse<PackageSummary>(await packageService.getPackages({ pageSize: 100 }));
          } catch {
            items = [];
          }
        }
        if (cancelled) return;
        const activeItems = items.filter((p) => p.status === 'ACTIVE');
        setPackages(activeItems.length > 0 ? activeItems : items);
      } catch {
        if (!cancelled) setToast({ type: 'error', message: 'Không thể tải danh sách gói tập.' });
      } finally {
        if (!cancelled) setIsLoadingPackages(false);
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
        (mp) => mp.packageId === selectedPackage.id && (mp.status === 'ACTIVE' || mp.status === 'SUSPENDED')
      ) || null
    );
  }, [existingMemberPackages, selectedPackage, activeMemberId]);

  const durationDays = useMemo(() => getDurationDays(selectedPackage), [selectedPackage]);
  const calculatedEndDate = useMemo(
    () => calculateEndDate(startDate, selectedPackage, durationDays, bonusMonths),
    [startDate, selectedPackage, durationDays, bonusMonths]
  );

  const { isPt, hasPtDynamicPricing, basePrice, vatAmount, finalTotalAmount } = useMemo(
    () =>
      calculatePackagePricing({
        selectedPackage,
        selectedTrainer,
        discountAmount,
        applyVat,
        vatPercent,
      }),
    [selectedPackage, selectedTrainer, discountAmount, applyVat, vatPercent]
  );

  const changeAmount = useMemo(() => {
    if (!selectedPackage || cashGiven === '') return 0;
    return Number(cashGiven) - finalTotalAmount;
  }, [cashGiven, selectedPackage, finalTotalAmount]);

  const quickCashOptions = useMemo(
    () => getQuickCashOptions(selectedPackage, finalTotalAmount),
    [selectedPackage, finalTotalAmount]
  );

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
    setFieldErrors((prev) => ({ ...prev, member: undefined }));
  };

  const handleClearMember = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedMemberId('');
    setPendingPayment(null);
    setFieldErrors((prev) => ({ ...prev, member: undefined }));
  };

  const handleSelectPackage = (pkg: PackageSummary) => {
    setSelectedPackage(pkg);
    setSelectedTrainerId('');
    setPackageComboboxOpen(false);
    setPackageSearch('');
    setCashGiven('');
    setCashError(null);
    setPendingPayment(null);
    setFieldErrors((prev) => ({ ...prev, package: undefined, trainer: undefined }));
  };

  const handleClearPackage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedPackage(null);
    setSelectedTrainerId('');
    setCashGiven('');
    setCashError(null);
    setPendingPayment(null);
    setFieldErrors((prev) => ({ ...prev, package: undefined, trainer: undefined }));
  };

  const handleResetForm = useCallback(() => {
    if (!routeMemberId) setSelectedMemberId('');
    setSelectedPackage(null);
    setSelectedTrainerId('');
    setSalesEmployeeId('');
    setCreatorEmployeeId('');
    setStartDate(todayStr);
    setIsActivateNow(true);
    setBonusMonths('');
    setBonusSessions('');
    setCouponCode('');
    setDiscountAmount('');
    setPromotionName('');
    resetVat();
    setNote('');
    setMemberSearch('');
    setPackageSearch('');
    setPaymentMethod(null);
    setCashGiven('');
    setCashError(null);
    setFieldErrors({});
    setPendingPayment(null);
    setCreatedPendingPackageId(null);
    setElectronicContract(null);
    setShowPaymentModal(false);
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch { }
  }, [routeMemberId, todayStr, resetVat]);

  const handleOpenPaymentPopup = () => {
    const errors: RegisterFieldErrors = {};
    if (!activeMemberId || !member) errors.member = 'Vui lòng chọn hội viên';
    if (!selectedPackage) errors.package = 'Vui lòng chọn gói tập';
    if (isPt && !selectedTrainerId) errors.trainer = 'Vui lòng chọn huấn luyện viên (PT)';
    if (!startDate) errors.startDate = 'Vui lòng chọn ngày bắt đầu hiệu lực';
    if (isDeskAccount && !creatorEmployeeId) errors.creator = 'Vui lòng chọn người tạo hợp đồng';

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
    setPaymentStep('invoice');
    setShowPaymentModal(true);
  };

  const handleCompleteAndNavigate = useCallback(() => {
    handleResetForm();
    if (onSuccess) onSuccess();
    else router.push('/admin/contracts?tab=list');
  }, [handleResetForm, onSuccess, router]);

  useContractSigningSync({
    memberPackageId: createdPendingPackageId,
    enabled: showPaymentModal && paymentStep === 'signing' && Boolean(createdPendingPackageId),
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
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      if (createdPendingPackageId) {
        queryClient.invalidateQueries({ queryKey: ['admin-electronic-contract', createdPendingPackageId] });
      }
      const signedMsg = `Hội viên ${payload.memberFullName} đã ký số hợp đồng ${payload.contractNumber}! Đã mở khóa Thanh toán.`;
      setToast({ type: 'success', message: signedMsg });
      emitFlashToast('success', signedMsg);
      try {
        channelRef.current?.postMessage({
          type: 'CONTRACT_SIGNED',
          data: payload,
        });
      } catch {}
      setPaymentStep('payment');
    },
  });

  const handleStartElectronicSigning = useCallback(async () => {
    if (!activeMemberId || !member || !selectedPackage || !startDate || (isPt && !selectedTrainerId)) {
      return;
    }

    if (electronicContract && createdPendingPackageId) {
      setPaymentStep(electronicContract.status === 'SIGNED' ? 'payment' : 'signing');
      return;
    }

    setIsInitiatingSigning(true);
    const payload: RegisterPackageRequest = {
      packageId: selectedPackage.id,
      startDate,
      price: basePrice,
      paymentMethod: paymentMethod || 'VIETQR',
      note: note.trim() || undefined,
      trainerId: isPt && selectedTrainerId ? selectedTrainerId : undefined,
      salesEmployeeId: salesEmployeeId || undefined,
      creatorEmployeeId: creatorEmployeeId || undefined,
      bonusMonths: !isPt && Number(bonusMonths) > 0 ? Number(bonusMonths) : undefined,
      bonusSessions: isPt && Number(bonusSessions) > 0 ? Number(bonusSessions) : undefined,
      discountAmount: Number(discountAmount) > 0 ? Number(discountAmount) : undefined,
      couponCode: couponCode.trim() || undefined,
      promotionName: promotionName.trim() || undefined,
      applyVat,
      vatPercent: applyVat ? (Number(vatPercent) || 10) : undefined,
      requireElectronicSignature: true,
    };

    try {
      const response = await adminMemberService.registerPackage(activeMemberId, payload);
      const created = response?.data;
      if (!created?.id || !created.electronicContract) {
        throw new Error('Không thể khởi tạo hợp đồng điện tử cho gói tập này.');
      }

      setCreatedPendingPackageId(created.id);
      setElectronicContract(created.electronicContract);
      setPaymentStep('signing');
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });

      try {
        channelRef.current?.postMessage({
          type: 'CONTRACT_SIGNING',
          data: {
            memberPackageId: created.id,
            electronicContractId: created.electronicContract.id,
            contractNumber: created.electronicContract.contractNumber,
            memberFullName: member.fullName,
            memberCode: member.memberCode || '',
            packageName: selectedPackage.name,
            finalTotalAmount,
            signingUrl: created.electronicContract.signingUrl || '',
            expiresAtUtc: created.electronicContract.signingTokenExpiresAtUtc,
          },
        });
      } catch {}

      const infoMsg = `Đã gửi Email mời ký hợp đồng ${created.electronicContract.contractNumber} tới ${created.electronicContract.memberEmail}.`;
      setToast({ type: 'success', message: infoMsg });
      emitFlashToast('success', infoMsg);
    } catch (error: unknown) {
      const message = getErrorMessage(error) || 'Không thể khởi tạo hợp đồng điện tử.';
      setToast({ type: 'error', message });
      emitFlashToast('error', message);
    } finally {
      setIsInitiatingSigning(false);
    }
  }, [
    activeMemberId,
    member,
    selectedPackage,
    startDate,
    isPt,
    selectedTrainerId,
    electronicContract,
    createdPendingPackageId,
    basePrice,
    paymentMethod,
    note,
    salesEmployeeId,
    creatorEmployeeId,
    bonusMonths,
    bonusSessions,
    discountAmount,
    couponCode,
    promotionName,
    applyVat,
    vatPercent,
    finalTotalAmount,
    queryClient,
  ]);

  const handleResendElectronicSigningLink = useCallback(async () => {
    if (!createdPendingPackageId || !member || !selectedPackage) return;
    setIsResendingSigningLink(true);
    try {
      const response = await electronicContractService.resendSigningLink(createdPendingPackageId);
      if (response.data) {
        setElectronicContract(response.data);
        try {
          channelRef.current?.postMessage({
            type: 'CONTRACT_SIGNING',
            data: {
              memberPackageId: createdPendingPackageId,
              electronicContractId: response.data.id,
              contractNumber: response.data.contractNumber,
              memberFullName: member.fullName,
              memberCode: member.memberCode || '',
              packageName: selectedPackage.name,
              finalTotalAmount,
              signingUrl: response.data.signingUrl || '',
              expiresAtUtc: response.data.signingTokenExpiresAtUtc,
            },
          });
        } catch {}
        const msg = `Đã gửi lại liên kết ký mới tới ${response.data.memberEmail}.`;
        setToast({ type: 'success', message: msg });
        emitFlashToast('success', msg);
      }
    } catch (error: unknown) {
      const msg = getErrorMessage(error) || 'Không thể gửi lại liên kết ký.';
      setToast({ type: 'error', message: msg });
      emitFlashToast('error', msg);
    } finally {
      setIsResendingSigningLink(false);
    }
  }, [createdPendingPackageId, member, selectedPackage, finalTotalAmount]);

  const handleCloseDeferredSigning = useCallback(() => {
    setPendingPayment(null);
    setCreatedPendingPackageId(null);
    setElectronicContract(null);
    setShowPaymentModal(false);
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      channelRef.current?.postMessage({ type: 'RESET_STANDBY' });
    } catch {}

    queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
    const deferredMsg = 'Hợp đồng đã được lưu ở trạng thái Chờ hội viên ký điện tử.';
    setToast({ type: 'success', message: deferredMsg });
    emitFlashToast('success', deferredMsg, true);
    handleCompleteAndNavigate();
  }, [queryClient, handleCompleteAndNavigate]);

  const handleCloseDeferredPayment = useCallback(() => {
    setPendingPayment(null);
    setCreatedPendingPackageId(null);
    setShowPaymentModal(false);
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      channelRef.current?.postMessage({ type: 'RESET_STANDBY' });
    } catch { }

    queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
    queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });

    const deferredMsg = 'Hợp đồng đã được lưu ở trạng thái Chờ thanh toán.';
    setToast({ type: 'success', message: deferredMsg });
    emitFlashToast('success', deferredMsg, true);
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
      setToast({ type: 'success', message: successMsg });
      emitFlashToast('success', successMsg, true);

      queryClient.invalidateQueries({ queryKey: ['admin-member', activeMemberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages', activeMemberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-transactions', activeMemberId] });

      try {
        channelRef.current?.postMessage({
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

      setShowPaymentModal(false);
      setTimeout(() => handleCompleteAndNavigate(), 800);
    },
    [selectedPackage, member, pendingPayment, invoiceNumber, queryClient, activeMemberId, finalTotalAmount, handleCompleteAndNavigate]
  );

  const handleGatewayCancelled = useCallback(
    (payload?: Partial<PaymentNotificationPayload> | unknown) => {
      const orderCode =
        payload && typeof payload === 'object' && 'orderCode' in payload
          ? (payload as Partial<PaymentNotificationPayload>).orderCode
          : pendingPayment?.orderCode;

      if (orderCode) paymentService.cancel(orderCode).catch(() => { });
      setPendingPayment(null);
      try {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
        channelRef.current?.postMessage({ type: 'RESET_STANDBY' });
      } catch { }
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages', activeMemberId] });

      const status =
        payload && typeof payload === 'object' && 'status' in payload
          ? (payload as Partial<PaymentNotificationPayload>).status
          : undefined;

      const msg =
        status === 'EXPIRED'
          ? 'Mã QR thanh toán đã hết hạn. Vui lòng thử lại.'
          : status === 'FAILED'
            ? 'Thanh toán thất bại. Vui lòng thử lại phương thức khác.'
            : 'Giao dịch thanh toán đã bị hủy.';

      setToast({ type: 'error', message: msg });
      emitFlashToast('error', msg);
    },
    [queryClient, activeMemberId, pendingPayment]
  );

  const handleSubmitPayment = useCallback(async () => {
    if (!activeMemberId || !member || !selectedPackage || !startDate || (isPt && !selectedTrainerId) || !paymentMethod) {
      return;
    }
    if (paymentMethod === 'CASH' && (cashGiven === '' || Number(cashGiven) < finalTotalAmount)) {
      setCashError('Số tiền khách đưa chưa đủ để thanh toán.');
      return;
    }

    setCashError(null);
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
        if (created.id) setCreatedPendingPackageId(created.id);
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
        setToast({ type: 'success', message: `Đã tạo giao dịch #${created.paymentInfo.orderCode}.` });
        return;
      }

      const generatedInv = `INV-${Date.now().toString().slice(-8)}`;
      setInvoiceNumber(generatedInv);

      queryClient.invalidateQueries({ queryKey: ['admin-member', activeMemberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages', activeMemberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-transactions', activeMemberId] });

      try {
        channelRef.current?.postMessage({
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

      const successMsg = 'Đăng ký và thanh toán gói tập thành công!';
      setToast({ type: 'success', message: successMsg });
      emitFlashToast('success', successMsg, true);
      setShowPaymentModal(false);
      setTimeout(() => handleCompleteAndNavigate(), 800);
    } catch (err: unknown) {
      const msg = getErrorMessage(err) || 'Đăng ký gói tập thất bại.';
      setToast({ type: 'error', message: msg });
      emitFlashToast('error', msg);
    } finally {
      setIsSubmitting(false);
    }
  }, [
    activeMemberId, member, selectedPackage, startDate, basePrice, paymentMethod, cashGiven, note,
    isPt, selectedTrainerId, salesEmployeeId, creatorEmployeeId,
    bonusMonths, bonusSessions, discountAmount, couponCode, promotionName,
    applyVat, vatPercent, finalTotalAmount, queryClient, broadcastPaymentPending,
    createdPendingPackageId, handleCompleteAndNavigate,
  ]);

  return {
    router,
    baseMembersPath,
    activeMemberId,
    todayDate,
    todayStr,
    member,
    isMemberError,
    refetchMember,
    memberCandidates,
    isLoadingMembers,
    memberComboboxOpen,
    setMemberComboboxOpen,
    memberSearch,
    setMemberSearch,
    handleSelectMember,
    handleClearMember,
    selectedPackage,
    filteredPackages,
    isLoadingPackages,
    packageComboboxOpen,
    setPackageComboboxOpen,
    packageSearch,
    setPackageSearch,
    handleSelectPackage,
    handleClearPackage,
    duplicateActivePackage,
    isPt,
    hasPtDynamicPricing,
    durationDays,
    startDate,
    setStartDate,
    isActivateNow,
    setIsActivateNow,
    calculatedEndDate,
    bonusMonths,
    setBonusMonths,
    bonusSessions,
    setBonusSessions,
    trainerList,
    selectedTrainerId,
    setSelectedTrainerId,
    selectedTrainer,
    employeeList,
    salesEmployeeId,
    setSalesEmployeeId,
    creatorEmployeeId,
    setCreatorEmployeeId,
    isDeskAccount,
    couponCode,
    discountAmount,
    setDiscountAmount,
    promotionName,
    setPromotionName,
    promotionOptions,
    setPromotionOptions,
    applyVat,
    setApplyVat,
    vatPercent,
    setVatPercent,
    basePrice,
    vatAmount,
    finalTotalAmount,
    fieldErrors,
    setFieldErrors,
    showPaymentModal,
    setShowPaymentModal,
    paymentStep,
    setPaymentStep,
    paymentMethod,
    setPaymentMethod,
    cashGiven,
    setCashGiven,
    cashError,
    setCashError,
    quickCashOptions,
    changeAmount,
    isSubmitting,
    isInitiatingSigning,
    isResendingSigningLink,
    electronicContract,
    pendingPayment,
    toast,
    setToast,
    handleResetForm,
    handleOpenPaymentPopup,
    handleStartElectronicSigning,
    handleResendElectronicSigningLink,
    handleCloseDeferredSigning,
    handleCloseDeferredPayment,
    handleGatewayPaid,
    handleGatewayCancelled,
    handleSubmitPayment,
    broadcastPaymentPending,
  };
}
