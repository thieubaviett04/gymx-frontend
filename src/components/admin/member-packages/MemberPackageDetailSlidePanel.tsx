'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@/i18n/routing';
import {
  X,
  Loader2,
  CreditCard,
  CheckCircle2,
  Power,
  Banknote,
  ExternalLink,
  Copy,
  Check,
  Timer,
  RotateCw,
  AlertTriangle,
  Plus,
  Search,
  ChevronDown,
} from 'lucide-react';
import { Progress } from '@/components/ui';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { formatDate, formatDateTime, formatVND } from '@/lib/utils/formatters';
import { formatSalaryNumber, cn } from '@/lib/utils';
import { formatPaymentMethodLabel } from '@/lib/payments';
import type {
  AdminMemberPackageDetailDto,
  AdminMemberPackageInvoiceDto,
  AdminMemberPackageSummaryDto,
  MemberPackageCheckinItemDto,
  MemberPackageFreezeHistoryItemDto,
  MemberPackageRenewalHistoryItemDto,
} from '@/types/memberPackage';
import type { MemberPackageStatus } from '@/types/package';
import { MEMBER_PACKAGE_STATUS_LABELS } from '@/types/member';
import {
  Badge,
  DataTable,
  type ColumnDef,
  Tabs,
  ConfirmDialog,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DatePicker,
  Textarea,
  EditPencilIcon,
  FolderOpenIcon,
  TrashBinIcon,
  ContractReloadIcon,
  ContractLoopIcon,
  ContractPauseIcon,
  ContractDocumentIcon,
  VietQRIcon,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  Switch,
} from '@/components/ui';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { employeeService, trainerService } from '@/lib/api';
import type { PaymentMethod } from '@/types/payment';

export type MemberPackageActionType =
  | 'renew'
  | 'freeze'
  | 'reinstate'
  | 'activate'
  | 'transfer'
  | 'edit'
  | 'pay'
  | 'print'
  | 'cancel';

interface MemberPackageDetailSlidePanelProps {
  packageId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onNavigateAction?: (action: MemberPackageActionType, pkg: AdminMemberPackageSummaryDto) => void;
}

export function isFutureStartDate(startDate?: string | null) {
  if (!startDate) return false;
  const target = new Date(startDate);
  target.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return target.getTime() > today.getTime();
}

export function getPackageStatusBadgeConfig(
  status: MemberPackageStatus | string,
  daysRemaining?: number | null,
  startDate?: string | null
) {
  const norm = (status || '').toUpperCase() as MemberPackageStatus;
  if (
    norm === 'PENDING' ||
    (norm === 'ACTIVE' && isFutureStartDate(startDate))
  ) {
    return {
      label: 'Chưa kích hoạt',
      variant: 'upcoming' as const,
    };
  }
  switch (norm) {
    case 'ACTIVE':
      if (daysRemaining !== undefined && daysRemaining !== null && daysRemaining <= 7 && daysRemaining > 0) {
        return {
          label: `Sắp hết hạn (${daysRemaining} ngày)`,
          variant: 'inactive' as const,
        };
      }
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.ACTIVE || 'Đang hiệu lực',
        variant: 'active' as const,
      };
    case 'PENDING_PAYMENT':
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.PENDING_PAYMENT || 'Chờ thanh toán',
        variant: 'inactive' as const,
      };
    case 'SUSPENDED':
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.SUSPENDED || 'Đang bảo lưu',
        variant: 'processing' as const,
      };
    case 'EXPIRED':
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.EXPIRED || 'Đã hết hạn',
        variant: 'muted' as const,
      };
    case 'CANCELLED':
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.CANCELLED || 'Đã hủy',
        variant: 'destructive' as const,
      };
    case 'TRANSFERRED_OUT':
      return {
        label: MEMBER_PACKAGE_STATUS_LABELS.TRANSFERRED_OUT || 'Đã chuyển nhượng',
        variant: 'planning' as const,
      };
    default:
      return {
        label: status,
        variant: 'secondary' as const,
      };
  }
}

function InfoItem({
  label,
  value,
  isHighlight = false,
  className = '',
}: {
  label: string;
  value?: React.ReactNode;
  isHighlight?: boolean;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-1.5 min-w-0 ${className}`}>
      <span className="text-[13px] font-medium text-[#64748B] leading-none">
        {label}
      </span>
      <div
        className={`text-[14px] leading-relaxed break-words ${isHighlight
          ? 'font-semibold text-[#064343]'
          : 'font-medium text-[#011010]'
          }`}
      >
        {value || '—'}
      </div>
    </div>
  );
}

function TabEmptyState({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="w-full flex flex-col items-center justify-center py-12 sm:py-16">
      <img
        src="/images/empty-rating.svg"
        alt={title}
        className="w-[104px] h-[121px] object-contain mb-4"
      />
      <p className="text-[15px] text-[#202939] font-medium text-center">
        {title}
      </p>
      {subtitle && (
        <p className="text-[13px] text-[#64748B] text-center mt-1">
          {subtitle}
        </p>
      )}
    </div>
  );
}

const DETAIL_TABS = [
  { id: 'general', label: 'Thông tin chung' },
  { id: 'contract_benefits', label: 'Hợp đồng & Quyền lợi' },
  { id: 'payment', label: 'Hóa đơn & Thanh toán' },
  { id: 'renewal', label: 'Lịch sử gia hạn' },
  { id: 'freeze', label: 'Lịch sử bảo lưu' },
  { id: 'checkin', label: 'Lịch sử check-in' },
] as const;

type DetailTabKey = (typeof DETAIL_TABS)[number]['id'];

export function MemberPackageDetailSlidePanel({
  packageId,
  isOpen,
  onClose,
  onNavigateAction,
}: MemberPackageDetailSlidePanelProps) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<DetailTabKey>('general');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [isCancelConfirmOpen, setIsCancelConfirmOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isActivating, setIsActivating] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    startDate: '',
    trainerId: '',
    salesEmployeeId: '',
    contractDate: '',
    bonusMonths: 0,
    bonusDays: 0,
    bonusSessions: 0,
    discountAmount: 0,
    discountPercent: 0,
    couponCode: '',
    promotionName: '',
    customerSignedDate: '',
    applyVat: false,
    vatPercent: 10,
    paymentMethod: 'VIETQR' as PaymentMethod,
    note: '',
    terms: '',
  });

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

  const filteredPromotions = useMemo(() => {
    if (!promotionSearch.trim()) return promotionOptions;
    const q = promotionSearch.toLowerCase();
    return promotionOptions.filter((item) => item.toLowerCase().includes(q));
  }, [promotionOptions, promotionSearch]);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('VIETQR');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [cashGiven, setCashGiven] = useState<number | ''>('');
  const [cashError, setCashError] = useState<string | null>(null);
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const [qrTimeLeft, setQrTimeLeft] = useState<number>(60);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    if (!showPaymentModal || paymentMethod !== 'VIETQR') return;
    setQrTimeLeft(60);
    const timer = setInterval(() => {
      setQrTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [showPaymentModal, paymentMethod]);

  const handleCopy = (text: string, field: string) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  const { data: trainersData } = useQuery({
    queryKey: ['admin-trainers-list'],
    queryFn: async () => {
      const res = await trainerService.list({ pageSize: 100 });
      const raw = res?.data;
      if (Array.isArray(raw)) return raw;
      if (raw && typeof raw === 'object' && 'items' in raw && Array.isArray((raw as { items: unknown[] }).items)) {
        return (raw as { items: unknown[] }).items;
      }
      return [];
    },
    enabled: isOpen,
  });

  const { data: employeesData } = useQuery({
    queryKey: ['admin-employees-sales-lookup'],
    queryFn: async () => {
      try {
        const res = await employeeService.list({ pageSize: 100 });
        const raw = res?.data;
        if (Array.isArray(raw)) return raw;
        return (raw as { items?: Array<{ id: string; fullName?: string; employeeCode?: string }> })?.items || [];
      } catch {
        return [];
      }
    },
    enabled: isOpen,
  });

  const { data: detailData, isLoading } = useQuery({
    queryKey: ['admin-member-package-detail', packageId],
    queryFn: async () => {
      if (!packageId) return null;
      const res = await adminMemberPackageService.getMemberPackageDetail(packageId);
      return res.data as AdminMemberPackageDetailDto;
    },
    enabled: isOpen && Boolean(packageId),
  });

  const pkg = detailData?.package;
  const invoices = detailData?.invoices || [];
  const freezeHistory = detailData?.freezeHistory || [];
  const renewalHistory = detailData?.renewalHistory || [];
  const checkinHistory = detailData?.checkinHistory || [];
  const usageBenefits = detailData?.usageBenefits;
  const freezeLifecycle = detailData?.freezeLifecycle;
  const contractHistorySummary = detailData?.contractHistorySummary;
  const companyInvoice = detailData?.companyInvoice;
  const assistantTrainers = detailData?.assistantTrainers || [];

  const statusBadge = pkg ? getPackageStatusBadgeConfig(pkg.status, pkg.daysRemaining, pkg.startDate) : null;

  const totalSessions = pkg?.totalSessions ?? usageBenefits?.contractSessions ?? null;
  const usedSessions = pkg?.usedSessions ?? checkinHistory.length ?? 0;
  const hasTotalSessions = totalSessions !== null && totalSessions !== undefined && totalSessions > 0;
  const paymentSummary = detailData?.paymentSummary;
  const remainingDebtAmount = paymentSummary?.remainingDebt || pkg?.price || 0;
  const isPaid = pkg?.status !== 'PENDING_PAYMENT' || (paymentSummary?.remainingDebt !== undefined && paymentSummary.remainingDebt <= 0);

  useEffect(() => {
    setIsEditing(false);
  }, [packageId, isOpen]);

  useEffect(() => {
    if (pkg) {
      if (pkg.promotionName && !promotionOptions.includes(pkg.promotionName)) {
        setPromotionOptions((prev) => [pkg.promotionName!, ...prev]);
      }
      setEditForm({
        startDate: pkg.startDate ? pkg.startDate.substring(0, 10) : '',
        trainerId: pkg.trainerId || '',
        salesEmployeeId: pkg.salesEmployeeId || '',
        contractDate: pkg.contractDate ? pkg.contractDate.substring(0, 10) : '',
        bonusMonths: pkg.bonusMonths || 0,
        bonusDays: pkg.bonusDays || 0,
        bonusSessions: pkg.bonusSessions || 0,
        discountAmount: pkg.discountAmount || 0,
        discountPercent: pkg.discountPercent || 0,
        couponCode: pkg.couponCode || '',
        promotionName: pkg.promotionName || '',
        customerSignedDate: pkg.customerSignedDate ? pkg.customerSignedDate.substring(0, 10) : '',
        applyVat: detailData?.vatPercent !== undefined && detailData.vatPercent > 0,
        vatPercent: detailData?.vatPercent || 10,
        paymentMethod: (invoices[0]?.paymentMethod as PaymentMethod) || 'VIETQR',
        note: pkg.note || '',
        terms: pkg.terms || '',
      });
    }
  }, [pkg]);

  const quickCashOptions = useMemo(() => {
    const total = remainingDebtAmount;
    if (total <= 0) return [];
    const set = new Set<number>();
    set.add(total);
    const roundUpTo50k = Math.ceil(total / 50000) * 50000;
    if (roundUpTo50k > total) set.add(roundUpTo50k);
    const roundUpTo100k = Math.ceil(total / 100000) * 100000;
    if (roundUpTo100k > total) set.add(roundUpTo100k);
    const roundUpTo500k = Math.ceil(total / 500000) * 500000;
    if (roundUpTo500k > total) set.add(roundUpTo500k);
    const popularDenominations = [500000, 1000000, 2000000, 3000000, 5000000, 10000000];
    for (const d of popularDenominations) {
      if (d > total && set.size < 5) set.add(d);
    }
    return Array.from(set).sort((a, b) => a - b).slice(0, 5);
  }, [remainingDebtAmount]);

  const changeAmount = useMemo(() => {
    if (cashGiven === '' || Number(cashGiven) < remainingDebtAmount) return 0;
    return Number(cashGiven) - remainingDebtAmount;
  }, [cashGiven, remainingDebtAmount]);

  if (!isOpen || !packageId) return null;

  const handleStartEdit = () => {
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
  };

  const handleClose = () => {
    setIsEditing(false);
    onClose();
  };

  const handleSaveEdit = async () => {
    if (!pkg || !pkg.memberId) return;
    setIsSavingEdit(true);
    try {
      await adminMemberPackageService.updatePackage(pkg.memberId, pkg.id, {
        startDate: editForm.startDate || undefined,
        trainerId: editForm.trainerId || null,
        salesEmployeeId: editForm.salesEmployeeId || null,
        contractDate: editForm.contractDate || null,
        bonusMonths: Number(editForm.bonusMonths) || 0,
        bonusDays: Number(editForm.bonusDays) || 0,
        bonusSessions: Number(editForm.bonusSessions) || 0,
        discountAmount: Number(editForm.discountAmount) || 0,
        discountPercent: Number(editForm.discountPercent) || 0,
        couponCode: editForm.couponCode || null,
        promotionName: editForm.promotionName || null,
        customerSignedDate: editForm.customerSignedDate || null,
        applyVat: editForm.applyVat,
        vatPercent: editForm.applyVat ? Number(editForm.vatPercent) || 10 : 0,
        paymentMethod: editForm.paymentMethod || null,
        note: editForm.note || null,
        terms: editForm.terms || null,
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-member-package-detail', packageId] });
      await queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      setIsEditing(false);
      window.dispatchEvent(
        new CustomEvent('gymx:flash-toast', {
          detail: {
            type: 'success',
            message: `Cập nhật hợp đồng "${pkg.contractNumber || pkg.packageName}" thành công!`,
          },
        })
      );
      onClose();
    } catch {
      setIsEditing(false);
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleSubmitPayment = async () => {
    if (!pkg || !pkg.memberId) return;
    if (paymentMethod === 'CASH') {
      if (cashGiven === '' || Number(cashGiven) < remainingDebtAmount) {
        setCashError('Số tiền khách đưa phải lớn hơn hoặc bằng số tiền cần thanh toán');
        return;
      }
    }
    setIsSubmittingPayment(true);
    try {
      await adminMemberPackageService.payPackage(pkg.memberId, pkg.id, {
        paymentMethod,
        paymentDate: paymentMethod === 'CASH' ? paymentDate : undefined,
        cashGiven: paymentMethod === 'CASH' ? Number(cashGiven) : undefined,
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-member-package-detail', packageId] });
      await queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      setShowPaymentModal(false);
    } catch {
      setShowPaymentModal(false);
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  const handlePrintContract = () => {
    if (onNavigateAction && pkg) {
      onNavigateAction('print', pkg);
    }
    window.print();
  };

  const handleConfirmCancel = async () => {
    if (!pkg) return;
    setIsCancelling(true);
    try {
      if (pkg.memberId) {
        await adminMemberPackageService.cancelPackage(pkg.memberId, pkg.id);
        queryClient.invalidateQueries({ queryKey: ['admin-member-package-detail', packageId] });
        queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      }
      if (onNavigateAction) {
        onNavigateAction('cancel', pkg);
      }
      setIsCancelConfirmOpen(false);
      onClose();
    } catch {
      if (onNavigateAction) {
        onNavigateAction('cancel', pkg);
      }
      setIsCancelConfirmOpen(false);
      onClose();
    } finally {
      setIsCancelling(false);
    }
  };

  const handleActivatePackage = async () => {
    if (!pkg || !pkg.memberId) return;
    setIsActivating(true);
    try {
      await adminMemberPackageService.activatePackage(pkg.memberId, pkg.id);
      queryClient.invalidateQueries({ queryKey: ['admin-member-package-detail', packageId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      if (onNavigateAction) {
        onNavigateAction('activate', pkg);
      }
    } finally {
      setIsActivating(false);
    }
  };

  let progressPercent = 0;
  let progressRatioText = '—';

  if (hasTotalSessions) {
    progressPercent = Math.min(100, Math.max(0, Math.round((usedSessions / totalSessions) * 100)));
    progressRatioText = `${usedSessions}/${totalSessions} Buổi`;
  } else if (pkg?.startDate && pkg?.endDate) {
    const startMs = new Date(pkg.startDate).getTime();
    const endMs = new Date(pkg.endDate).getTime();
    const totalDays = Math.max(1, Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)));
    const nowMs = Date.now();
    const elapsedDays = Math.min(totalDays, Math.max(0, Math.round((nowMs - startMs) / (1000 * 60 * 60 * 24))));
    progressPercent = Math.min(100, Math.max(0, Math.round((elapsedDays / totalDays) * 100)));
    progressRatioText = `${elapsedDays}/${totalDays} Ngày`;
  }

  const bonusTimeText = (pkg?.bonusMonths ?? 0) > 0
    ? `${pkg?.bonusMonths} tháng`
    : ((pkg?.bonusDays ?? 0) > 0 ? `${pkg?.bonusDays} ngày` : '—');

  const bonusSessionsText = (pkg?.bonusSessions ?? 0) > 0
    ? `${pkg?.bonusSessions} buổi`
    : '—';

  const invoiceColumns: ColumnDef<AdminMemberPackageInvoiceDto>[] = [
    {
      key: 'invoiceNumber',
      header: 'Mã hóa đơn',
      width: 'w-[19%]',
      pr: 'pr-2',
      className: 'whitespace-nowrap',
      render: (inv) => (
        <Link
          href={`/admin/finance?tab=receipts&search=${encodeURIComponent(inv.invoiceNumber)}&status=ALL&open=1`}
          onClick={onClose}
          className="text-[13px] font-normal text-[#064343] hover:underline whitespace-nowrap"
        >
          {inv.invoiceNumber}
        </Link>
      ),
    },
    {
      key: 'referenceType',
      header: 'Nội dung',
      width: 'w-[22%]',
      pr: 'pr-2',
      render: (inv) => (
        <span className="text-[13px] font-normal text-[#202939] truncate block" title={inv.referenceType || 'Gói tập'}>
          {inv.referenceType === 'PACKAGE'
            ? 'Đăng ký gói tập'
            : inv.referenceType === 'PT_SESSION'
              ? 'Gói PT'
              : inv.referenceType === 'PACKAGE_RENEWAL'
                ? 'Gia hạn gói tập'
                : inv.referenceType === 'PACKAGE_FREEZE'
                  ? 'Phí bảo lưu'
                  : inv.referenceType === 'PACKAGE_TRANSFER'
                    ? 'Phí sang nhượng'
                    : inv.referenceType === 'PACKAGE_CANCELLATION'
                      ? 'Phí hủy hợp đồng'
                      : (inv.referenceType || 'Gói tập')}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Số tiền',
      width: 'w-[16%]',
      pr: 'pr-2',
      className: 'whitespace-nowrap',
      render: (inv) => (
        <span className="font-semibold text-[13px] text-[#202939]">
          {formatVND(inv.amount)}
        </span>
      ),
    },
    {
      key: 'paymentMethod',
      header: 'Phương thức',
      width: 'w-[24%]',
      pr: 'pr-4',
      className: 'whitespace-nowrap',
      render: (inv) => (
        <span className="text-[13px] font-normal text-[#202939]">
          {formatPaymentMethodLabel(inv.paymentMethod)}
        </span>
      ),
    },
    {
      key: 'paidAt',
      header: 'Thời gian',
      width: 'w-[19%]',
      className: 'whitespace-nowrap',
      render: (inv) => (
        <span className="text-[13px] text-[#64748B]">
          {inv.paidAt ? formatDateTime(inv.paidAt) : formatDateTime(inv.issuedAt)}
        </span>
      ),
    },
  ];

  const renewalColumns: ColumnDef<MemberPackageRenewalHistoryItemDto>[] = [
    {
      key: 'renewalNumber',
      header: 'Lần GH',
      width: 'w-[10%]',
      align: 'center',
      render: (r) => (
        <span className="font-normal text-[13px] text-[#064343] whitespace-nowrap">
          #{r.renewalNumber}
        </span>
      ),
    },
    {
      key: 'previousEndDate',
      header: 'Hạn cũ',
      width: 'w-[14%]',
      render: (r) => (
        <span className="font-normal text-[13px] text-[#64748B] whitespace-nowrap">
          {formatDate(r.previousEndDate)}
        </span>
      ),
    },
    {
      key: 'newEndDate',
      header: 'Hạn mới',
      width: 'w-[14%]',
      render: (r) => (
        <span className="font-normal text-[13px] text-[#011010] whitespace-nowrap">
          {formatDate(r.newEndDate)}
        </span>
      ),
    },
    {
      key: 'addedDuration',
      header: 'Gia hạn thêm',
      width: 'w-[15%]',
      render: (r) => (
        <span className="font-normal text-[13px] text-[#011010] whitespace-nowrap">
          {r.addedMonths > 0
            ? `${r.addedMonths} tháng${r.addedDays > 0 ? ` ${r.addedDays} ngày` : ''}`
            : r.addedSessions > 0
            ? `${r.addedSessions} buổi`
            : r.addedDays > 0
            ? `${r.addedDays} ngày`
            : '—'}
        </span>
      ),
    },
    {
      key: 'addedSessions',
      header: 'Buổi thêm',
      width: 'w-[12%]',
      render: (r) => (
        <span className="font-normal text-[13px] text-[#011010] whitespace-nowrap">
          {r.addedSessions > 0 ? `+${r.addedSessions}` : '—'}
        </span>
      ),
    },
    {
      key: 'renewalFee',
      header: 'Phí gia hạn',
      width: 'w-[15%]',
      render: (r) => (
        <span className="font-normal text-[13px] text-[#011010] whitespace-nowrap">
          {formatVND(r.renewalFee)}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Ngày gia hạn',
      width: 'w-[20%]',
      render: (r) => (
        <span className="font-normal text-[13px] text-[#64748B] whitespace-nowrap">
          {formatDateTime(r.createdAt)}
        </span>
      ),
    },
  ];

  const freezeColumns: ColumnDef<MemberPackageFreezeHistoryItemDto>[] = [
    {
      key: 'freezeNumber',
      header: 'Lần BL',
      width: 'w-[9%]',
      align: 'center',
      render: (f) => (
        <span className="font-semibold text-[13px] text-[#064343]">
          #{f.freezeNumber}
        </span>
      ),
    },
    {
      key: 'freezeStartDate',
      header: 'Từ ngày',
      width: 'w-[13%]',
      render: (f) => (
        <span className="text-[13px] text-[#011010]">
          {formatDate(f.freezeStartDate)}
        </span>
      ),
    },
    {
      key: 'resumeDate',
      header: 'Đến ngày dự kiến',
      width: 'w-[14%]',
      render: (f) => (
        <span className="text-[13px] text-[#011010]">
          {formatDate(f.resumeDate)}
        </span>
      ),
    },
    {
      key: 'actualResumeDate',
      header: 'Mở lại thực tế',
      width: 'w-[13%]',
      render: (f) => (
        <span className="text-[13px] text-[#64748B]">
          {f.actualResumeDate ? formatDate(f.actualResumeDate) : '—'}
        </span>
      ),
    },
    {
      key: 'freezeDays',
      header: 'Số ngày',
      width: 'w-[10%]',
      align: 'center',
      render: (f) => (
        <span className="font-medium text-[13px] text-[#011010]">
          {f.freezeDays} ngày
        </span>
      ),
    },
    {
      key: 'freezeFee',
      header: 'Phí bảo lưu',
      width: 'w-[13%]',
      render: (f) => (
        <span className="text-[13px] text-[#011010]">
          {f.freezeFee > 0 ? formatVND(f.freezeFee) : 'Miễn phí'}
        </span>
      ),
    },
    {
      key: 'reason',
      header: 'Lý do',
      width: 'w-[16%]',
      render: (f) => (
        <span className="text-[13px] text-[#64748B] line-clamp-1" title={f.reason || ''}>
          {f.reason || '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: 'w-[12%]',
      align: 'center',
      render: (f) => {
        const isOngoing = f.status === 'Đang bảo lưu';
        return (
          <Badge
            variant={isOngoing ? 'processing' : 'active'}
            className="text-[11.5px] font-normal leading-[16px] px-2.5 py-[2px] rounded-[6px]"
          >
            {f.status}
          </Badge>
        );
      },
    },
  ];

  const checkinColumns: ColumnDef<MemberPackageCheckinItemDto>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[6%]',
      align: 'center',
      render: (_: unknown, idx: number) => idx + 1,
    },
    {
      key: 'checkinDate',
      header: 'Ngày tập',
      width: 'w-[14%]',
      render: (c) => (
        <span className="font-medium text-[13px] text-[#011010]">
          {formatDate(c.checkinDate)}
        </span>
      ),
    },
    {
      key: 'checkinTime',
      header: 'Giờ vào',
      width: 'w-[11%]',
      align: 'center',
      render: (c) => (
        <span className="font-semibold text-[13px] text-[#064343]">
          {c.checkinTime}
        </span>
      ),
    },
    {
      key: 'checkoutTime',
      header: 'Giờ ra',
      width: 'w-[11%]',
      align: 'center',
      render: (c) => (
        <span className="text-[13px] text-[#64748B]">
          {c.checkoutTime || '—'}
        </span>
      ),
    },
    {
      key: 'branchName',
      header: 'Chi nhánh',
      width: 'w-[18%]',
      render: (c) => (
        <span className="text-[13px] text-[#011010]">
          {c.branchName || detailData?.branchName || '—'}
        </span>
      ),
    },
    {
      key: 'trainerName',
      header: 'PT phụ trách',
      width: 'w-[16%]',
      render: (c) => (
        <span className="text-[13px] text-[#011010]">
          {c.trainerName || '—'}
        </span>
      ),
    },
    {
      key: 'method',
      header: 'Hình thức',
      width: 'w-[12%]',
      render: (c) => (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11.5px] font-medium bg-slate-100 text-slate-700">
          {c.method}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: 'w-[12%]',
      align: 'center',
      render: (c) => (
        <Badge
          variant={c.isValid ? 'active' : 'destructive'}
          className="text-[11.5px] font-normal leading-[16px] px-2.5 py-[2px] rounded-[6px]"
        >
          {c.isValid ? 'Thành công' : 'Thất bại'}
        </Badge>
      ),
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chi tiết hợp đồng"
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200"
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[950px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
      >
        <div className="pt-6 pb-4 pr-6 pl-0 flex items-center justify-between shrink-0 bg-white border-b border-[#F1F5F9]">
          <div className="flex items-center h-[28px] border-l-[4px] border-[#064343] pl-5">
            <h2 className="text-[20px] sm:text-[22px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
              {isEditing ? 'Chỉnh sửa hợp đồng' : 'Chi tiết hợp đồng'}
            </h2>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            {statusBadge && (
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-medium text-[#64748B] hidden sm:inline">Trạng thái:</span>
                <Badge
                  variant={statusBadge.variant}
                  className="text-[13px] font-normal leading-[16px] px-2.5 py-[3px] rounded-[6px]"
                >
                  {statusBadge.label}
                </Badge>
              </div>
            )}

            <div className="hidden sm:block w-[1px] h-4 bg-[#E2E8F0]" />

            <button
              type="button"
              onClick={handleClose}
              className="w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#E5E5E5] text-[#525252] flex items-center justify-center transition-colors cursor-pointer ml-1"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {!isEditing && (
          <div className="px-6 py-5 shrink-0 bg-white">
            <Tabs
              tabs={DETAIL_TABS as unknown as { id: DetailTabKey; label: string }[]}
              activeTab={activeTab}
              onChange={(tab) => setActiveTab(tab as DetailTabKey)}
              tabClassName="px-3.5 py-2 text-[13px] font-medium whitespace-nowrap"
              className="gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
            />
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 pt-1 pb-8 space-y-8">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 text-[#64748B]">
              <Loader2 className="w-8 h-8 animate-spin text-[#064343] mb-3" />
              <p className="text-[14px]">Đang tải dữ liệu chi tiết hợp đồng...</p>
            </div>
          ) : !pkg ? (
            <TabEmptyState
              title="Không tìm thấy thông tin gói tập"
              subtitle="Dữ liệu gói tập không tồn tại hoặc đã bị xóa khỏi hệ thống."
            />
          ) : isEditing ? (
            <div className="space-y-6 pt-3">
              <div className="bg-white">
                <div className="border-b border-[#F1F5F9] pb-2 mb-4">
                  <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    ĐIỀU CHỈNH THỜI HẠN &amp; HỢP ĐỒNG
                  </h4>
                </div>

                <div className="px-5 grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-5">
                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939] flex items-center gap-1">
                      Ngày bắt đầu áp dụng <span className="text-[#EE0033]">*</span>
                    </label>
                    <DatePicker
                      value={editForm.startDate}
                      onChange={(val) => setEditForm((prev) => ({ ...prev, startDate: val }))}
                      placeholder="Chọn ngày bắt đầu"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939]">
                      Nhân viên bán hàng
                    </label>
                    <Select
                      value={editForm.salesEmployeeId || 'NONE'}
                      onValueChange={(val) => setEditForm((prev) => ({ ...prev, salesEmployeeId: val === 'NONE' ? '' : val }))}
                    >
                      <SelectTrigger className="h-[42px] w-full rounded-[8px] px-3.5 py-2 text-[14px] text-[#2F3D50] bg-slate-50 border-slate-200 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]">
                        <SelectValue placeholder="Chọn nhân viên bán" />
                      </SelectTrigger>
                      <SelectContent className="z-[200]">
                        <SelectItem value="NONE">Chưa chọn nhân viên</SelectItem>
                        {(employeesData as Array<{ id: string; fullName?: string; employeeCode?: string }>)?.map((emp) => (
                          <SelectItem key={emp.id} value={emp.id}>
                            {emp.fullName || emp.employeeCode || 'Nhân viên'} {emp.employeeCode ? `(${emp.employeeCode})` : ''}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {detailData?.packageType === 'PT' && (
                    <div className="flex flex-col gap-1.5 min-w-0">
                      <label className="text-[13px] font-medium text-[#202939]">
                        PT phụ trách
                      </label>
                      <Select
                        value={editForm.trainerId || 'NONE'}
                        onValueChange={(val) => setEditForm((prev) => ({ ...prev, trainerId: val === 'NONE' ? '' : val }))}
                      >
                        <SelectTrigger className="h-[42px] w-full rounded-[8px] px-3.5 py-2 text-[14px] text-[#2F3D50] bg-slate-50 border-slate-200 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]">
                          <SelectValue placeholder="Chọn huấn luyện viên" />
                        </SelectTrigger>
                        <SelectContent className="z-[200]">
                          <SelectItem value="NONE">Chưa phân công PT</SelectItem>
                          {(trainersData as Array<{ id: string; fullName: string; trainerCode?: string }>)?.map((t) => (
                            <SelectItem key={t.id} value={t.id}>
                              {t.fullName} {t.trainerCode ? `(${t.trainerCode})` : ''}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {detailData?.packageType !== 'PT' ? (
                    <div className="flex flex-col gap-1.5 min-w-0">
                      <label className="text-[13px] font-medium text-[#202939]">
                        Tặng thêm tháng (Gói tháng)
                      </label>
                      <div className="h-[42px] px-3.5 py-2 rounded-[8px] flex items-center justify-between transition-colors border bg-slate-50 border-slate-200 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                        <input
                          type="number"
                          min="0"
                          value={editForm.bonusMonths || ''}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, bonusMonths: Number(e.target.value) || 0 }))}
                          placeholder="0"
                          className="w-full bg-transparent text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                        />
                        <div className="flex items-center gap-2 pl-2 select-none shrink-0">
                          <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                          <span className="text-[13px] font-semibold text-[#064343]">
                            tháng
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1.5 min-w-0">
                      <label className="text-[13px] font-medium text-[#202939]">
                        Tặng thêm buổi (Gói PT)
                      </label>
                      <div className="h-[42px] px-3.5 py-2 rounded-[8px] flex items-center justify-between transition-colors border bg-slate-50 border-slate-200 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                        <input
                          type="number"
                          min="0"
                          value={editForm.bonusSessions || ''}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, bonusSessions: Number(e.target.value) || 0 }))}
                          placeholder="0"
                          className="w-full bg-transparent text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                        />
                        <div className="flex items-center gap-2 pl-2 select-none shrink-0">
                          <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                          <span className="text-[13px] font-semibold text-[#064343]">
                            buổi
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939]">
                      Ngày hợp đồng
                    </label>
                    <DatePicker
                      value={editForm.contractDate}
                      onChange={(val) => setEditForm((prev) => ({ ...prev, contractDate: val }))}
                      placeholder="Chọn ngày hợp đồng"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label className="text-[13px] font-medium text-[#202939]">
                      Ngày khách ký hợp đồng
                    </label>
                    <DatePicker
                      value={editForm.customerSignedDate}
                      onChange={(val) => setEditForm((prev) => ({ ...prev, customerSignedDate: val }))}
                      placeholder="Chọn ngày ký"
                    />
                  </div>

                  {!isPaid && (
                    <>
                      <div className="flex flex-col gap-1.5 min-w-0">
                        <label className="text-[13px] font-medium text-[#202939]">
                          Chương trình khuyến mãi
                        </label>

                        <Popover open={promotionComboboxOpen} onOpenChange={setPromotionComboboxOpen}>
                          <PopoverTrigger asChild>
                            <button
                              type="button"
                              role="combobox"
                              aria-expanded={promotionComboboxOpen}
                              className={cn(
                                'flex h-[42px] w-full items-center justify-between rounded-[8px] border px-3.5 py-2 text-[14px] text-[#2F3D50] transition-colors outline-none cursor-pointer',
                                promotionComboboxOpen
                                  ? 'border-[#064343] bg-white ring-1 ring-[#064343]'
                                  : 'border-slate-200 bg-slate-50 hover:border-[#064343]'
                              )}
                            >
                              <span className={cn('truncate', !editForm.promotionName ? 'text-slate-400' : 'text-[#202939] font-medium')}>
                                {editForm.promotionName || 'Chọn chương trình khuyến mãi'}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0 ml-2">
                                {editForm.promotionName && (
                                  <span
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setEditForm((prev) => ({ ...prev, promotionName: '' }));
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
                            className="w-[var(--radix-popover-trigger-width)] min-w-[300px] p-2 bg-white border border-[#E2E8F0] rounded-[10px] shadow-[0px_10px_30px_rgba(0,0,0,0.12)] z-[250]"
                          >
                            <div className="h-[38px] px-3 mb-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343] transition-colors">
                              <Search className="w-4 h-4 text-[#697586] shrink-0" />
                              <input
                                type="text"
                                value={promotionSearch}
                                onChange={(e) => setPromotionSearch(e.target.value)}
                                placeholder="Tìm chương trình khuyến mãi..."
                                className="w-full bg-transparent text-[13.5px] text-[#202939] placeholder:text-[#697586] outline-none"
                                autoFocus
                              />
                            </div>

                            <div className="max-h-[200px] overflow-y-auto space-y-1">
                              {filteredPromotions.length === 0 ? (
                                <div className="py-4 text-center text-[13px] text-[#64748B]">
                                  Không tìm thấy chương trình phù hợp.
                                </div>
                              ) : (
                                filteredPromotions.map((promo) => {
                                  const isCurrent = promo === editForm.promotionName;
                                  return (
                                    <button
                                      key={promo}
                                      type="button"
                                      onClick={() => {
                                        setEditForm((prev) => ({ ...prev, promotionName: promo }));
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
                                      <span className="text-[13.5px] font-medium truncate">{promo}</span>
                                      {isCurrent && <Check className="w-4 h-4 text-[#064343] shrink-0" />}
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
                          Số tiền giảm trực tiếp (VND)
                        </label>
                        <div className="h-[42px] px-3.5 py-2 rounded-[8px] flex items-center justify-between transition-colors border border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                          <input
                            type="text"
                            value={editForm.discountAmount ? formatSalaryNumber(editForm.discountAmount) : ''}
                            onChange={(e) => {
                              const raw = e.target.value.replace(/\D/g, '');
                              setEditForm((prev) => ({ ...prev, discountAmount: raw ? Number(raw) : 0 }));
                            }}
                            placeholder="0"
                            className="w-full bg-transparent text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                          />
                          <div className="flex items-center gap-2 pl-2 select-none shrink-0">
                            <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                            <span className="text-[13px] font-semibold text-[#064343]">
                              VND
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1.5 min-w-0">
                        <div className="flex items-center justify-between">
                          <label htmlFor="editApplyVat" className="text-[13px] font-medium text-[#202939] cursor-pointer">
                            Xuất hóa đơn VAT
                          </label>
                          <Switch
                            id="editApplyVat"
                            checked={editForm.applyVat}
                            onCheckedChange={(checked) => setEditForm((prev) => ({ ...prev, applyVat: checked }))}
                          />
                        </div>

                        <Select
                          value={String(editForm.vatPercent)}
                          onValueChange={(val) => setEditForm((prev) => ({ ...prev, vatPercent: Number(val) }))}
                          disabled={!editForm.applyVat}
                        >
                          <SelectTrigger className="h-[42px] w-full rounded-[8px] px-3.5 py-2 text-[14px] text-[#2F3D50] bg-slate-50 border-slate-200 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343] disabled:opacity-50 disabled:cursor-not-allowed">
                            <SelectValue placeholder="Chọn mức thuế VAT" />
                          </SelectTrigger>
                          <SelectContent className="z-[200]">
                            <SelectItem value="0">0%</SelectItem>
                            <SelectItem value="5">5%</SelectItem>
                            <SelectItem value="10">10%</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          ) : activeTab === 'general' ? (
            <>
              <div className="bg-white rounded-xl">
                <div className="border-b border-[#F1F5F9] pb-2 mb-4">
                  <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    THÔNG TIN HỘI VIÊN
                  </h4>
                </div>
                <div className="px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-7 sm:gap-y-8">
                  <InfoItem label="Họ và tên" value={pkg.memberName} />
                  <InfoItem label="Mã hội viên" value={pkg.memberCode} isHighlight />
                  <InfoItem label="Số điện thoại" value={pkg.memberPhone || '—'} />
                  {detailData?.memberDateOfBirth && (
                    <InfoItem label="Ngày sinh" value={formatDate(detailData.memberDateOfBirth)} />
                  )}
                </div>
              </div>

              <div className="bg-white rounded-xl">
                <div className="border-b border-[#F1F5F9] pb-2 mb-4">
                  <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    GÓI TẬP &amp; THỜI HẠN
                  </h4>
                </div>
                <div className="px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-7 sm:gap-y-8">
                  <InfoItem label="Tên gói tập" value={pkg.packageName} isHighlight />
                  <InfoItem label="Mã gói tập" value={pkg.packageCode} isHighlight />
                  <InfoItem
                    label="Loại hình gói tập"
                    value={
                      detailData?.packageType === 'PT'
                        ? 'Gói Huấn luyện viên (PT)'
                        : (pkg.categoryName || 'Gói thường')
                    }
                  />

                  <InfoItem
                    label="Giá niêm yết"
                    value={formatVND(pkg.price)}
                    isHighlight
                  />
                  <InfoItem label="Ngày bắt đầu" value={formatDate(pkg.startDate)} />
                  <InfoItem label="Ngày kết thúc" value={formatDate(pkg.endDate)} />

                  <InfoItem
                    label="Thời gian tặng thêm"
                    value={bonusTimeText}
                  />
                  <InfoItem
                    label="Buổi tập tặng thêm"
                    value={bonusSessionsText}
                  />
                  <div className="flex flex-col gap-1.5 min-w-0">
                    <span className="text-[13px] font-medium text-[#64748B] leading-none">
                      Tiến độ sử dụng
                    </span>
                    <div className="flex items-center gap-2.5 pt-0.5">
                      <div className="w-[60px] sm:w-[70px] bg-[#E2E8F0] h-2 rounded-full overflow-hidden shrink-0">
                        <div
                          className="h-full rounded-full bg-[#00a676] transition-all duration-300"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                      <span className="text-[13.5px] font-semibold text-[#011010] whitespace-nowrap">
                        {progressRatioText}
                      </span>
                    </div>
                  </div>

                  <InfoItem
                    label="Thời hạn còn lại"
                    value={
                      pkg.daysRemaining !== null ? (
                        pkg.daysRemaining > 0 ? `Còn ${pkg.daysRemaining} ngày` : 'Đã hết hạn'
                      ) : (
                        '—'
                      )
                    }
                  />
                  <InfoItem
                    label="PT phụ trách"
                    value={pkg.trainerName || '—'}
                  />
                  <InfoItem
                    label="Chi nhánh áp dụng"
                    value={detailData?.branchName || 'Tất cả chi nhánh'}
                  />

                  {assistantTrainers.length > 0 && (
                    <div className="sm:col-span-3 pt-3 border-t border-[#F1F5F9] flex flex-col gap-1.5">
                      <span className="text-[13px] font-medium text-[#64748B] leading-none">
                        Trợ giảng / HLV kèm
                      </span>
                      <span className="text-[14px] leading-relaxed font-medium text-[#011010]">
                        {assistantTrainers.map((t) => t.trainerName).join(', ')}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {pkg.transferredToMemberId && (
                <div className="bg-white rounded-xl">
                  <div className="border-b border-[#F1F5F9] pb-2 mb-4">
                    <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                      THÔNG TIN CHUYỂN NHƯỢNG
                    </h4>
                  </div>
                  <div className="px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-7 sm:gap-y-8">
                    <InfoItem
                      label="Chuyển nhượng sang"
                      value={`${pkg.transferredToMemberName || 'Hội viên'} (${pkg.transferredToMemberCode || ''})`}
                      isHighlight
                    />
                    <InfoItem
                      label="Thời gian chuyển"
                      value={pkg.transferredAt ? formatDateTime(pkg.transferredAt) : '—'}
                    />
                    <InfoItem
                      label="Phí chuyển nhượng"
                      value={pkg.transferFee ? formatVND(pkg.transferFee) : 'Miễn phí'}
                    />
                  </div>
                </div>
              )}
            </>
          ) : activeTab === 'contract_benefits' ? (
            <>
              {usageBenefits && (
                <div className="bg-white rounded-xl">
                  <div className="border-b border-[#F1F5F9] pb-2 mb-4">
                    <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                      QUYỀN LỢI &amp; PHẠM VI SỬ DỤNG
                    </h4>
                  </div>
                  <div className="px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-7 sm:gap-y-8">
                    <InfoItem label="Hình thức gói" value={usageBenefits.packageMode} />
                    <InfoItem label="Đơn vị tính" value={usageBenefits.packageUnit} />
                    <InfoItem label="Khung giờ áp dụng" value={usageBenefits.applicableTimeSlots} />
                    <InfoItem label="Khu vực áp dụng" value={usageBenefits.applicableAreas} />
                    <InfoItem label="Ngày áp dụng trong tuần" value={usageBenefits.applicableDays} />
                    <InfoItem label="Phạm vi chi nhánh" value={usageBenefits.applicableBranches} />
                  </div>
                </div>
              )}

              <div className="bg-white rounded-xl">
                <div className="border-b border-[#F1F5F9] pb-2 mb-4">
                  <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    HỢP ĐỒNG &amp; KÝ KẾT
                  </h4>
                </div>
                <div className="px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-7 sm:gap-y-8">
                  <InfoItem
                    label="Số hợp đồng"
                    value={pkg.contractNumber || '—'}
                    isHighlight
                  />
                  <InfoItem
                    label="Ngày lập hợp đồng"
                    value={pkg.contractDate ? formatDate(pkg.contractDate) : formatDate(pkg.createdDate)}
                  />
                  <InfoItem
                    label="Trạng thái ký"
                    value={contractHistorySummary?.signStatus || (pkg.customerSignedDate ? 'Đã ký' : 'Chưa ký')}
                  />

                  <InfoItem
                    label="Ngày khách ký"
                    value={pkg.customerSignedDate ? formatDate(pkg.customerSignedDate) : 'Chưa ký'}
                  />
                  <InfoItem
                    label="Nhân viên phụ trách"
                    value={pkg.salesEmployeeName || 'Lễ tân hệ thống'}
                  />
                  <InfoItem
                    label="Ưu đãi / Khuyến mãi"
                    value={
                      [
                        pkg.promotionName,
                        pkg.couponCode ? `Mã: ${pkg.couponCode}` : '',
                        ((pkg.discountAmount ?? 0) > 0)
                          ? (((pkg.discountPercent ?? 0) > 0)
                            ? `Giảm ${pkg.discountPercent}% (${formatVND(pkg.discountAmount ?? 0)})`
                            : `Giảm ${formatVND(pkg.discountAmount ?? 0)}`)
                          : '',
                        (pkg.bonusMonths ?? 0) > 0 ? `Tặng ${pkg.bonusMonths} tháng` : '',
                        (pkg.bonusSessions ?? 0) > 0 ? `Tặng ${pkg.bonusSessions} buổi` : '',
                      ]
                        .filter(Boolean)
                        .join(' · ') || '—'
                    }
                  />

                  <InfoItem
                    label="Giá niêm yết"
                    value={formatVND(pkg.price)}
                  />
                  <InfoItem
                    label="Thuế VAT"
                    value={
                      detailData?.vatPercent !== undefined && detailData?.vatPercent !== null && detailData.vatPercent > 0
                        ? `${detailData.vatPercent}% (${formatVND(detailData.vatAmount || 0)})`
                        : '0%'
                    }
                  />
                  <InfoItem
                    label="Tổng tiền thanh toán"
                    value={formatVND(detailData?.totalAmountWithVat || pkg.price)}
                    isHighlight
                  />
                </div>
              </div>

              {companyInvoice && (companyInvoice.taxCode || companyInvoice.companyName) && (
                <div className="bg-white rounded-xl">
                  <div className="border-b border-[#F1F5F9] pb-2 mb-4">
                    <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                      THÔNG TIN XUẤT HÓA ĐƠN CÔNG TY
                    </h4>
                  </div>
                  <div className="px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-7 sm:gap-y-8">
                    <InfoItem label="Mã số thuế" value={companyInvoice.taxCode} isHighlight />
                    <InfoItem label="Tên công ty" value={companyInvoice.companyName} />
                    <InfoItem label="Email nhận hóa đơn" value={companyInvoice.email} />
                    <InfoItem label="Địa chỉ xuất hóa đơn" value={companyInvoice.address} className="sm:col-span-3" />
                  </div>
                </div>
              )}
            </>
          ) : activeTab === 'payment' ? (
            <div className="space-y-6">
              {pkg?.status === 'PENDING_PAYMENT' && (
                <div className="bg-white rounded-xl">
                  <div className="border-b border-[#F1F5F9] pb-2 mb-4">
                    <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                      THÔNG TIN HÓA ĐƠN CHỜ THANH TOÁN
                    </h4>
                  </div>
                  <div className="px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-7 sm:gap-y-8">
                    <InfoItem
                      label="Mã hóa đơn"
                      value={invoices.find((i) => i.status !== 'PAID')?.invoiceNumber || invoices[0]?.invoiceNumber || pkg?.contractNumber}
                      isHighlight
                    />
                    <InfoItem
                      label="Ngày tạo hóa đơn"
                      value={invoices[0]?.issuedAt ? formatDateTime(invoices[0].issuedAt) : (pkg?.createdDate ? formatDateTime(pkg.createdDate) : '—')}
                    />
                    <InfoItem
                      label="Số tiền cần thanh toán"
                      value={formatVND(paymentSummary?.remainingDebt || pkg?.price || 0)}
                      isHighlight
                    />
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <div className="border-b border-[#F1F5F9] pb-2">
                  <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    LỊCH SỬ BIÊN LAI THANH TOÁN ({invoices.filter((inv) => inv.status === 'PAID').length})
                  </h4>
                </div>

                <DataTable<AdminMemberPackageInvoiceDto>
                  columns={invoiceColumns}
                  data={invoices.filter((inv) => inv.status === 'PAID')}
                  keyExtractor={(inv, idx) => inv.id || inv.invoiceId || inv.invoiceNumber || String(idx)}
                  rowHeightClass="h-[43px]"
                  tableClassName="min-w-full"
                  emptyState={
                    <TabEmptyState
                      title="Chưa có lịch sử biên lai hóa đơn"
                      subtitle="Chưa có biên lai thanh toán thành công nào cho hợp đồng này."
                    />
                  }
                />
              </div>
            </div>
          ) : activeTab === 'renewal' ? (
            <div className="space-y-4">
              <div className="border-b border-[#F1F5F9] pb-2">
                <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  LỊCH SỬ GIA HẠN HỢP ĐỒNG ({renewalHistory.length})
                </h4>
              </div>

              <DataTable<MemberPackageRenewalHistoryItemDto>
                columns={renewalColumns}
                data={renewalHistory}
                keyExtractor={(r) => r.id}
                rowHeightClass="h-[43px]"
                tableClassName="min-w-full"
                emptyState={
                  <TabEmptyState
                    title="Chưa có lịch sử gia hạn"
                    subtitle="Hợp đồng này chưa có lần gia hạn thời hạn hoặc số buổi nào."
                  />
                }
              />
            </div>
          ) : activeTab === 'freeze' ? (
            <div className="space-y-4">
              <div className="border-b border-[#F1F5F9] pb-2">
                <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  DANH SÁCH CÁC LẦN BẢO LƯU ({freezeHistory.length})
                </h4>
              </div>

              <DataTable<MemberPackageFreezeHistoryItemDto>
                columns={freezeColumns}
                data={freezeHistory}
                keyExtractor={(f) => f.id}
                rowHeightClass="h-[43px]"
                tableClassName="min-w-full"
                emptyState={
                  <TabEmptyState
                    title="Chưa có lịch sử bảo lưu"
                    subtitle="Hợp đồng này chưa có yêu cầu tạm dừng bảo lưu nào."
                  />
                }
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="border-b border-[#F1F5F9] pb-2">
                <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  LỊCH SỬ ĐI TẬP &amp; CHECK-IN ({checkinHistory.length})
                </h4>
              </div>

              <DataTable<MemberPackageCheckinItemDto>
                columns={checkinColumns}
                data={checkinHistory}
                keyExtractor={(c) => c.id}
                rowHeightClass="h-[43px]"
                tableClassName="min-w-full"
                emptyState={
                  <TabEmptyState
                    title="Chưa có lịch sử check-in"
                    subtitle="Chưa có lượt điểm danh tập luyện nào được ghi nhận cho gói tập này."
                  />
                }
              />
            </div>
          )}
        </div>

        <div className="h-[80px] px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-end gap-2 sm:gap-2.5 shrink-0 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {isEditing ? (
            <>
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={isSavingEdit}
                className="h-[40px] px-5 bg-white border border-[#E2E8F0] rounded-[10px] text-[13px] font-medium leading-[20px] text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center shrink-0 whitespace-nowrap disabled:opacity-50"
              >
                Hủy bỏ
              </button>

              <button
                type="button"
                onClick={handleSaveEdit}
                disabled={isSavingEdit}
                className="h-[40px] px-5 min-w-[120px] bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[13px] font-medium leading-[20px] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSavingEdit ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <FolderOpenIcon className="w-4 h-4 text-white" />
                    <span>Lưu thay đổi</span>
                  </>
                )}
              </button>
            </>
          ) : (
            <>
              {pkg && pkg.status !== 'CANCELLED' && (
                <button
                  type="button"
                  onClick={() => setIsCancelConfirmOpen(true)}
                  className="h-[40px] px-3.5 bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 text-[13px] font-medium leading-[20px] rounded-[10px] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs shrink-0 whitespace-nowrap"
                >
                  <TrashBinIcon className="w-4 h-4 text-rose-600" color="currentColor" />
                  <span>Hủy hợp đồng</span>
                </button>
              )}

              {pkg && (
                <button
                  type="button"
                  onClick={handlePrintContract}
                  className="h-[40px] px-3.5 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#202939] text-[13px] font-medium leading-[20px] rounded-[10px] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs shrink-0 whitespace-nowrap"
                >
                  <ContractDocumentIcon className="w-4 h-4 text-[#202939]" />
                  <span>In hợp đồng</span>
                </button>
              )}

              {pkg && pkg.status === 'ACTIVE' && !isFutureStartDate(pkg.startDate) && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateAction?.('transfer', pkg);
                  }}
                  className="h-[40px] px-3.5 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#202939] text-[13px] font-medium leading-[20px] rounded-[10px] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs shrink-0 whitespace-nowrap"
                >
                  <ContractLoopIcon className="w-4 h-4 text-[#202939]" />
                  <span>Chuyển nhượng</span>
                </button>
              )}

              {pkg && pkg.status === 'ACTIVE' && !isFutureStartDate(pkg.startDate) && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateAction?.('freeze', pkg);
                  }}
                  className="h-[40px] px-3.5 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#202939] text-[13px] font-medium leading-[20px] rounded-[10px] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs shrink-0 whitespace-nowrap"
                >
                  <ContractPauseIcon className="w-4 h-4 text-[#202939]" />
                  <span>Bảo lưu</span>
                </button>
              )}

              {pkg && pkg.status === 'ACTIVE' && !isFutureStartDate(pkg.startDate) && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateAction?.('renew', pkg);
                  }}
                  className="h-[40px] px-3.5 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#202939] text-[13px] font-medium leading-[20px] rounded-[10px] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs shrink-0 whitespace-nowrap"
                >
                  <ContractReloadIcon className="w-4 h-4 text-[#202939]" />
                  <span>Gia hạn</span>
                </button>
              )}

              {pkg && (pkg.status === 'PENDING' || (pkg.status === 'ACTIVE' && isFutureStartDate(pkg.startDate)) || pkg.status === 'PENDING_PAYMENT') && (
                <button
                  type="button"
                  onClick={handleStartEdit}
                  className="h-[40px] px-3.5 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#202939] text-[13px] font-medium leading-[20px] rounded-[10px] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs shrink-0 whitespace-nowrap"
                >
                  <EditPencilIcon className="w-4 h-4" color="#202939" />
                  <span>Chỉnh sửa</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="h-[40px] px-4 min-w-[72px] bg-white border border-[#E2E8F0] rounded-[10px] text-[13px] font-medium leading-[20px] text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center shrink-0 whitespace-nowrap"
              >
                <span>Đóng</span>
              </button>

              {pkg && pkg.status === 'PENDING_PAYMENT' && (
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(true)}
                  className="h-[40px] px-4.5 min-w-[120px] bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[13px] font-medium leading-[20px] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer flex items-center justify-center gap-2 shrink-0 whitespace-nowrap active:scale-[0.98]"
                >
                  <VietQRIcon className="w-4 h-4 text-white" />
                  <span>Thanh toán</span>
                </button>
              )}

              {pkg && (pkg.status === 'PENDING' || (pkg.status === 'ACTIVE' && isFutureStartDate(pkg.startDate))) && (
                <button
                  type="button"
                  disabled={isActivating}
                  onClick={handleActivatePackage}
                  className="h-[40px] px-4.5 min-w-[110px] bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[13px] font-medium leading-[20px] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer flex items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:opacity-50 active:scale-[0.98]"
                >
                  {isActivating ? <Loader2 className="w-4 h-4 animate-spin text-white" /> : <Power className="w-4 h-4 text-white stroke-[2.2]" />}
                  <span>Kích hoạt</span>
                </button>
              )}

              {pkg && pkg.status === 'SUSPENDED' && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateAction?.('reinstate', pkg);
                  }}
                  className="h-[40px] px-4.5 min-w-[120px] bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[13px] font-medium leading-[20px] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer flex items-center justify-center gap-2 shrink-0 whitespace-nowrap active:scale-[0.98]"
                >
                  <ContractReloadIcon className="w-4 h-4 text-white" />
                  <span>Mở bảo lưu</span>
                </button>
              )}

              {pkg && pkg.status === 'EXPIRED' && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateAction?.('renew', pkg);
                  }}
                  className="h-[40px] px-4.5 min-w-[110px] bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[13px] font-medium leading-[20px] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer flex items-center justify-center gap-2 shrink-0 whitespace-nowrap active:scale-[0.98]"
                >
                  <ContractReloadIcon className="w-4 h-4 text-white" />
                  <span>Gia hạn</span>
                </button>
              )}

              {pkg && pkg.status === 'ACTIVE' && !isFutureStartDate(pkg.startDate) && (
                <button
                  type="button"
                  onClick={handleStartEdit}
                  className="h-[40px] px-4.5 min-w-[110px] bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[13px] font-medium leading-[20px] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap active:scale-[0.98]"
                >
                  <EditPencilIcon className="w-4 h-4" color="#FFFFFF" />
                  <span>Chỉnh sửa</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {showPaymentModal && (
        <Dialog isOpen={showPaymentModal} onClose={() => setShowPaymentModal(false)} size="lg">
          <DialogHeader>
            <DialogTitle className="text-[18px] font-bold text-[#011010]">
              Phương thức thanh toán
            </DialogTitle>
            <DialogDescription className="text-[13px] text-[#64748B]">
              Chọn phương thức để hoàn tất thanh toán hợp đồng
            </DialogDescription>
          </DialogHeader>

          <div className="px-6 pb-6 pt-1 space-y-4">
            <div className="flex flex-col gap-1.5 w-full">
              <label className="text-[13px] font-medium text-[#0A0A0A] flex items-center gap-1">
                Phương thức thanh toán <span className="text-[#EE0033]">*</span>
              </label>
              <Select
                value={paymentMethod}
                onValueChange={(val) => {
                  setPaymentMethod(val as PaymentMethod);
                  setCashError(null);
                }}
              >
                <SelectTrigger className="h-[42px] px-3.5 border-[#E2E8F0] rounded-[8px] text-[14px] text-[#0A0A0A]">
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

            {paymentMethod === 'VIETQR' ? (
              <div className="space-y-4 pt-1">
                <div className="flex flex-col items-center justify-center pt-1 pb-1">
                  <p className="text-[12.5px] text-[#64748B] text-center mb-3 leading-snug">
                    Mở ứng dụng Ngân hàng hoặc Ví điện tử để quét mã thanh toán
                  </p>

                  <div className="p-3.5 bg-white rounded-[14px] border border-[#E2E8F0] relative overflow-hidden flex flex-col items-center">
                    <img
                      src={`https://img.vietqr.io/image/970422-0989867777-compact2.png?amount=${remainingDebtAmount}&addInfo=${encodeURIComponent(invoices[0]?.invoiceNumber || pkg?.contractNumber || 'GymX')}&accountName=GYMX%20FITNESS`}
                      alt="VietQR PayOS"
                      className="w-[220px] h-[220px] object-contain rounded-[6px]"
                    />

                    {qrTimeLeft <= 0 && (
                      <div className="absolute inset-0 bg-white/95 backdrop-blur-[2px] flex flex-col items-center justify-center p-3 text-center z-10 transition-all rounded-[14px]">
                        <div className="w-10 h-10 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-500 mb-2">
                          <AlertTriangle className="w-5 h-5" />
                        </div>
                        <p className="text-[13px] font-bold text-slate-900 leading-tight">
                          Mã QR đã hết hạn
                        </p>
                        <p className="text-[11px] text-[#64748B] mt-1 mb-3 max-w-[180px] leading-snug">
                          Thời gian quét mã thanh toán (60s) đã kết thúc. Vui lòng tạo mã mới.
                        </p>
                        <button
                          type="button"
                          onClick={() => setQrTimeLeft(60)}
                          className="px-3.5 py-1.5 bg-[#064343] hover:bg-[#053737] text-white text-[12px] font-semibold rounded-[8px] transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                          <span>Tạo mã QR mới</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="w-full max-w-[240px] space-y-1.5 mt-3 mb-1">
                    <div className="flex items-center justify-between text-[12px]">
                      <Timer
                        className={cn(
                          'w-4 h-4 transition-colors',
                          qrTimeLeft <= 0 || qrTimeLeft <= 15
                            ? 'text-rose-500 animate-pulse'
                            : 'text-[#064343]'
                        )}
                      />
                      <span
                        className={cn(
                          'font-semibold text-[13px] px-2 py-0.5 rounded-[4px] transition-colors',
                          qrTimeLeft <= 0
                            ? 'bg-rose-100 text-rose-700 font-bold'
                            : qrTimeLeft <= 15
                            ? 'bg-rose-50 text-rose-600 font-bold animate-pulse'
                            : 'bg-[#F0F5F5] text-[#064343]'
                        )}
                      >
                        {String(Math.floor(qrTimeLeft / 60)).padStart(2, '0')}:{String(qrTimeLeft % 60).padStart(2, '0')}
                      </span>
                    </div>
                    <Progress
                      value={(qrTimeLeft / 60) * 100}
                      className="h-1.5 bg-slate-100"
                      indicatorClassName={
                        qrTimeLeft <= 0 || qrTimeLeft <= 15
                          ? 'bg-rose-500'
                          : qrTimeLeft <= 30
                          ? 'bg-amber-500'
                          : 'bg-[#064343]'
                      }
                    />
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t border-dashed border-[#E2E8F0]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[13px] text-[#64748B]">Số tiền thanh toán</span>
                    <span className="text-[14px] font-medium text-[#202939]">
                      {formatSalaryNumber(remainingDebtAmount)} ₫
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[13px] text-[#64748B]">Mã đơn hàng</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(invoices[0]?.invoiceNumber || pkg?.contractNumber || 'GymX', 'orderCode')}
                      className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#202939] hover:text-[#064343] cursor-pointer"
                      title="Sao chép mã đơn"
                    >
                      <span>#{invoices[0]?.invoiceNumber || pkg?.contractNumber || 'GymX'}</span>
                      {copiedField === 'orderCode' ? (
                        <Check className="w-3.5 h-3.5 text-[#06D7A0] shrink-0" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[13px] text-[#64748B]">Mã hóa đơn</span>
                    <span className="text-[14px] font-medium text-[#202939]">
                      {invoices[0]?.invoiceNumber || pkg?.contractNumber || '—'}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4 pt-1">
                <div className="flex flex-col gap-1.5 min-w-0">
                  <label className="text-[13px] font-medium text-[#0A0A0A] flex items-center gap-1">
                    Ngày thanh toán <span className="text-[#EE0033]">*</span>
                  </label>
                  <input
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="h-[42px] px-3.5 bg-white border border-[#E2E8F0] rounded-[8px] text-[14px] text-[#0A0A0A] outline-none focus:border-[#064343] focus:ring-1 focus:ring-[#064343]"
                  />
                </div>

                <div className="flex flex-col gap-1.5 min-w-0">
                  <label
                    htmlFor="popupCashGiven"
                    className="text-[13px] font-medium text-[#0A0A0A] flex items-center gap-1"
                  >
                    Tiền khách đưa <span className="text-[#EE0033]">*</span>
                  </label>
                  <div
                    className={cn(
                      'h-[42px] px-3.5 bg-white border rounded-[8px] flex items-center transition-colors',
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
                      }}
                      placeholder="0"
                      className="w-full bg-transparent text-[14px] font-normal text-[#0A0A0A] placeholder:text-[#94A3B8] outline-none"
                    />
                    <span className="text-[13px] font-normal text-[#64748B] ml-2 shrink-0 select-none">
                      VND
                    </span>
                  </div>
                  {cashError && (
                    <p className="text-[12px] text-[#EE464C] leading-none mt-0.5">{cashError}</p>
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
                          }}
                          className={cn(
                            'h-[30px] px-3 rounded-[6px] text-[12px] leading-none font-medium transition-colors cursor-pointer select-none inline-flex items-center justify-center',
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
                    className="text-[13px] font-medium text-[#64748B]"
                  >
                    Tiền thừa trả khách
                  </label>
                  <div className="h-[42px] px-3.5 bg-white border border-[#E2E8F0] rounded-[8px] flex items-center">
                    <input
                      id="popupChangeAmount"
                      type="text"
                      readOnly
                      tabIndex={-1}
                      value={
                        cashGiven !== '' && Number(cashGiven) >= remainingDebtAmount
                          ? formatSalaryNumber(changeAmount)
                          : '0'
                      }
                      className="w-full bg-transparent text-[14px] font-normal text-[#0A0A0A] outline-none cursor-default select-none"
                    />
                    <span className="text-[13px] font-normal text-[#64748B] ml-2 shrink-0 select-none">
                      VND
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="h-[60px] pt-4 flex items-center justify-between border-t border-[#E2E8F0]">
              <div className="flex items-center gap-2">
                <span className="text-[13px] text-[#64748B]">Tổng thanh toán:</span>
                <span className="text-[16px] font-semibold text-[#064343] leading-none">
                  {formatVND(remainingDebtAmount)}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(false)}
                  disabled={isSubmittingPayment}
                  className="h-[38px] px-4 bg-white border border-[#E2E8F0] rounded-[8px] text-[13px] font-medium text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleSubmitPayment}
                  disabled={isSubmittingPayment}
                  className="h-[38px] px-5 bg-[#064343] hover:bg-[#053737] rounded-[8px] text-[13px] font-medium text-white shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isSubmittingPayment ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>Đang xử lý...</span>
                    </>
                  ) : (
                    <>
                      {paymentMethod === 'VIETQR' ? (
                        <VietQRIcon className="w-4 h-4 text-white" />
                      ) : (
                        <Banknote className="w-4 h-4 text-white" />
                      )}
                      <span>Thanh toán</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </Dialog>
      )}

      {isCancelConfirmOpen && (
        <ConfirmDialog
          isOpen={isCancelConfirmOpen}
          onClose={() => setIsCancelConfirmOpen(false)}
          onConfirm={handleConfirmCancel}
          title="Xác nhận hủy hợp đồng"
          description={`Bạn có chắc chắn muốn hủy hợp đồng "${pkg?.contractNumber || pkg?.packageName}" của hội viên ${pkg?.memberName}? Thao tác này sẽ chuyển trạng thái hợp đồng sang Đã hủy.`}
          confirmText="Hủy hợp đồng"
          cancelText="Đóng"
          isLoading={isCancelling}
        />
      )}
    </div>
  );
}

export default MemberPackageDetailSlidePanel;
