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
import { NumberStepper, Progress } from '@/components/ui';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { formatDate, formatDateTime, formatVND } from '@/lib/utils/formatters';
import { formatSalaryNumber, cn } from '@/lib/utils';
import { formatPaymentMethodLabel } from '@/lib/payments';
import type {
  AdminMemberPackageDetailDto,
  AdminMemberPackageInvoiceDto,
  AdminMemberPackageSummaryDto,
  MemberPackageFreezeHistoryItemDto,
  MemberPackageRenewalHistoryItemDto,
  TransferTicketSummaryDto,
} from '@/types/memberPackage';
import type { MemberPackageStatus } from '@/types/package';
import { MEMBER_PACKAGE_STATUS_LABELS } from '@/types/member';
import {
  Badge,
  DataTable,
  type ColumnDef,
  Tabs,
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
import { showFlashToast } from '@/lib/payments';
import type { PaymentGatewayInfo, PaymentMethod } from '@/types/payment';
import { GatewayPaymentPanel } from '@/components/shared/GatewayPaymentPanel';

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
    <div className={`flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0 ${className}`}>
      <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] leading-none">
        {label}
      </span>
      <div
        className={`text-[13px] min-[1680px]:text-[14px] leading-relaxed break-words ${isHighlight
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
      <p className="text-[14px] min-[1680px]:text-[15px] text-[#202939] font-medium text-center">
        {title}
      </p>
      {subtitle && (
        <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] text-center mt-1">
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
  { id: 'transfer', label: 'Sang nhượng' },
] as const;

type DetailTabKey = (typeof DETAIL_TABS)[number]['id'];

const getTodayLocalStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function MemberPackageDetailSlidePanel({
  packageId,
  isOpen,
  onClose,
  onNavigateAction,
}: MemberPackageDetailSlidePanelProps) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<DetailTabKey>('general');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [isActivating, setIsActivating] = useState(false);
  const [activateModalOpen, setActivateModalOpen] = useState(false);
  const [activateDate, setActivateDate] = useState(getTodayLocalStr);
  const [activateDateError, setActivateDateError] = useState<string | null>(null);
  const [reinstateModalOpen, setReinstateModalOpen] = useState(false);
  const [reinstateDate, setReinstateDate] = useState(getTodayLocalStr);
  const [reinstateDateError, setReinstateDateError] = useState<string | null>(null);
  const [isReinstating, setIsReinstating] = useState(false);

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
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [gatewayPaymentInfo, setGatewayPaymentInfo] = useState<PaymentGatewayInfo | null>(null);
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);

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
  const { data: transferHistory = [], isLoading: isLoadingTransfers } = useQuery<TransferTicketSummaryDto[]>({
    queryKey: ['member-package-transfer-history', packageId],
    queryFn: async () => {
      if (!packageId) return [];
      const res = await adminMemberPackageService.getTransferTickets({
        memberPackageId: packageId,
        page: 1,
        pageSize: 50,
      });
      const payload = res as unknown as { data?: { items?: TransferTicketSummaryDto[] }; items?: TransferTicketSummaryDto[] };
      return payload?.data?.items ?? payload?.items ?? [];
    },
    enabled: Boolean(packageId && isOpen && activeTab === 'transfer'),
  });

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

  const handlePaymentSuccessCleanup = async () => {
    if (!pkg) return;
    await queryClient.invalidateQueries({ queryKey: ['admin-member-package-detail', packageId] });
    await queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
    await queryClient.invalidateQueries({ queryKey: ['admin-member-transactions'] });
    await queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
    setGatewayPaymentInfo(null);
    setShowPaymentModal(false);
    showFlashToast('success', `Thanh toán hợp đồng "${pkg.contractNumber || pkg.packageName}" thành công!`);
    onClose();
  };

  const handleDeferPaymentClose = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin-member-package-detail', packageId] });
    await queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
    await queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
    setGatewayPaymentInfo(null);
    setPaymentError(null);
    setShowPaymentModal(false);
    showFlashToast('success', 'Hợp đồng đang ở trạng thái Chờ thanh toán.');
  };

  const handleSubmitPayment = async () => {
    if (!pkg || !pkg.memberId) return;
    setPaymentError(null);
    if (paymentMethod === 'CASH') {
      if (cashGiven === '' || Number(cashGiven) < remainingDebtAmount) {
        const msg = 'Số tiền khách đưa phải lớn hơn hoặc bằng số tiền cần thanh toán';
        setCashError(msg);
        showFlashToast('error', msg);
        return;
      }
    }
    setIsSubmittingPayment(true);
    try {
      const res = await adminMemberPackageService.payPackage(pkg.memberId, pkg.id, {
        paymentMethod,
        paymentDate: paymentMethod === 'CASH' ? paymentDate : undefined,
        cashGiven: paymentMethod === 'CASH' ? Number(cashGiven) : undefined,
      });
      const resObj = res as unknown as { data?: { paymentInfo?: PaymentGatewayInfo } };
      const info = resObj?.data?.paymentInfo ?? (resObj as unknown as { paymentInfo?: PaymentGatewayInfo })?.paymentInfo;
      if (paymentMethod === 'VIETQR' && info) {
        setGatewayPaymentInfo(info);
        await queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
        return;
      }
      await handlePaymentSuccessCleanup();
    } catch {
      const msg = 'Không thể khởi tạo thanh toán. Vui lòng thử lại.';
      setPaymentError(msg);
      showFlashToast('error', msg);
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

  const handleOpenActivateModal = () => {
    setActivateDate(getTodayLocalStr());
    setActivateDateError(null);
    setActivateModalOpen(true);
  };

  const handleConfirmActivate = async () => {
    if (!pkg || !pkg.memberId) return;
    const todayStr = getTodayLocalStr();
    if (!activateDate) {
      setActivateDateError('Vui lòng chọn ngày kích hoạt.');
      return;
    }
    if (activateDate < todayStr) {
      setActivateDateError('Ngày kích hoạt không được trước ngày hôm nay.');
      return;
    }
    const maxIso = pkg.startDate?.slice(0, 10);
    if (maxIso && maxIso >= todayStr && activateDate > maxIso) {
      setActivateDateError('Ngày kích hoạt không được vượt quá ngày bắt đầu hợp đồng.');
      return;
    }
    setActivateDateError(null);
    setIsActivating(true);
    try {
      await adminMemberPackageService.activatePackage(pkg.memberId, pkg.id, activateDate);
      await queryClient.invalidateQueries({ queryKey: ['admin-member-package-detail', packageId] });
      await queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      setActivateModalOpen(false);
      window.dispatchEvent(
        new CustomEvent('gymx:flash-toast', {
          detail: {
            type: 'success',
            message: `Kích hoạt hợp đồng "${pkg.contractNumber || pkg.packageName}" thành công!`,
          },
        })
      );
      onClose();
    } catch {
      setActivateDateError('Không thể kích hoạt hợp đồng. Vui lòng thử lại.');
    } finally {
      setIsActivating(false);
    }
  };

  const handleOpenReinstateModal = () => {
    const todayStr = getTodayLocalStr();
    const minIso = pkg?.freezeStartDate?.slice(0, 10);
    const maxIso = pkg?.frozenUntil?.slice(0, 10);
    let initial = todayStr;
    if (minIso && initial < minIso) initial = minIso;
    if (maxIso && initial > maxIso) initial = maxIso;
    setReinstateDate(initial);
    setReinstateDateError(null);
    setReinstateModalOpen(true);
  };

  const handleConfirmReinstate = async () => {
    if (!pkg || !pkg.memberId) return;
    const minIso = pkg.freezeStartDate?.slice(0, 10);
    const maxIso = pkg.frozenUntil?.slice(0, 10);
    if (!reinstateDate) {
      setReinstateDateError('Vui lòng chọn ngày mở bảo lưu.');
      return;
    }
    if (minIso && reinstateDate < minIso) {
      setReinstateDateError('Ngày mở bảo lưu không được trước ngày bắt đầu bảo lưu.');
      return;
    }
    if (maxIso && reinstateDate > maxIso) {
      setReinstateDateError('Ngày mở bảo lưu không được vượt quá ngày tập lại dự kiến.');
      return;
    }
    setReinstateDateError(null);
    setIsReinstating(true);
    try {
      await adminMemberPackageService.reinstatePackage(pkg.memberId, pkg.id, reinstateDate);
      await queryClient.invalidateQueries({ queryKey: ['admin-member-package-detail', packageId] });
      await queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-freeze-tickets'] });
      setReinstateModalOpen(false);
      window.dispatchEvent(
        new CustomEvent('gymx:flash-toast', {
          detail: {
            type: 'success',
            message: `Mở bảo lưu hợp đồng "${pkg.contractNumber || pkg.packageName}" thành công!`,
          },
        })
      );
      onClose();
    } catch {
      setReinstateDateError('Không thể mở bảo lưu hợp đồng. Vui lòng thử lại.');
    } finally {
      setIsReinstating(false);
    }
  };

  const todayVnStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  const parseUtcYmd = (value?: string | null): number | null => {
    if (!value) return null;
    const parts = value.slice(0, 10).split('-').map(Number);
    if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
    return Date.UTC(parts[0], parts[1] - 1, parts[2]);
  };

  let progressPercent = 0;
  let progressRatioText = '—';

  const startUtcMs = parseUtcYmd(pkg?.startDate);
  const endUtcMs = parseUtcYmd(pkg?.endDate);
  const todayUtcMs = parseUtcYmd(todayVnStr);
  const effectiveDaysRemaining = (() => {
    if (!pkg) return null;
    if (pkg.status === 'CANCELLED' || pkg.status === 'TRANSFERRED_OUT') return 0;
    if (pkg.status === 'SUSPENDED') return pkg.daysRemaining ?? 0;
    if (startUtcMs !== null && endUtcMs !== null && todayUtcMs !== null) {
      const dayMs = 1000 * 60 * 60 * 24;
      if (startUtcMs > todayUtcMs) {
        return Math.max(0, Math.round((endUtcMs - startUtcMs) / dayMs));
      }
      return Math.max(0, Math.round((endUtcMs - todayUtcMs) / dayMs));
    }
    return pkg.daysRemaining ?? null;
  })();

  if (hasTotalSessions) {
    progressPercent = Math.min(100, Math.max(0, Math.round((usedSessions / totalSessions) * 100)));
    progressRatioText = `${usedSessions}/${totalSessions} Buổi`;
  } else if (startUtcMs !== null && endUtcMs !== null) {
    const dayMs = 1000 * 60 * 60 * 24;
    const spanDays = Math.max(1, Math.round((endUtcMs - startUtcMs) / dayMs));
    const isSuspended = pkg?.status === 'SUSPENDED';
    const freezeStartUtcMs = parseUtcYmd(pkg?.freezeStartDate);
    const frozenUntilUtcMs = parseUtcYmd(pkg?.frozenUntil);
    const frozenDays =
      isSuspended && freezeStartUtcMs !== null && frozenUntilUtcMs !== null
        ? Math.max(0, Math.round((frozenUntilUtcMs - freezeStartUtcMs) / dayMs))
        : 0;
    const activeTotalDays = Math.max(1, spanDays - frozenDays);
    const referenceMs =
      isSuspended && freezeStartUtcMs !== null
        ? freezeStartUtcMs
        : (todayUtcMs ?? Date.now());
    const elapsedDays = Math.min(activeTotalDays, Math.max(0, Math.round((referenceMs - startUtcMs) / dayMs)));
    progressPercent = Math.min(100, Math.max(0, Math.round((elapsedDays / activeTotalDays) * 100)));
    progressRatioText = `${elapsedDays}/${activeTotalDays} Ngày`;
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
          className="text-[12.5px] min-[1680px]:text-[13px] font-normal text-[#064343] hover:underline whitespace-nowrap"
        >
          {inv.invoiceNumber}
        </Link>
      ),
    },
    {
      key: 'referenceType',
      header: 'Nguồn thu',
      width: 'w-[22%]',
      pr: 'pr-2',
      render: (inv) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] font-normal text-[#202939] truncate block" title={inv.referenceType || 'Gói tập'}>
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
        <span className="font-semibold text-[12.5px] min-[1680px]:text-[13px] text-[#202939]">
          {formatVND(inv.amount)}
        </span>
      ),
    },
    {
      key: 'paymentMethod',
      header: 'Phương thức',
      width: 'w-[21%]',
      pr: 'pr-4',
      className: 'whitespace-nowrap',
      render: (inv) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] font-normal text-[#202939]">
          {formatPaymentMethodLabel(inv.paymentMethod)}
        </span>
      ),
    },
    {
      key: 'paidAt',
      header: 'Thời gian',
      width: 'w-[22%]',
      className: 'whitespace-nowrap',
      render: (inv) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B]">
          {inv.paidAt ? formatDateTime(inv.paidAt) : formatDateTime(inv.issuedAt)}
        </span>
      ),
    },
  ];

  const renewalColumns: ColumnDef<MemberPackageRenewalHistoryItemDto>[] = [
    {
      key: 'ticketCode',
      header: 'Mã phiếu',
      width: 'w-[25%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (r) => (
        <Link
          href={`/admin/renewals?tab=list&ticketId=${r.id}`}
          onClick={onClose}
          className="font-normal text-[12.5px] min-[1680px]:text-[13px] text-[#064343] hover:underline whitespace-nowrap"
        >
          {r.ticketCode || `#${r.renewalNumber}`}
        </Link>
      ),
    },
    {
      key: 'previousEndDate',
      header: 'Hạn cũ',
      width: 'w-[14%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (r) => (
        <span className="font-normal text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] whitespace-nowrap">
          {formatDate(r.previousEndDate)}
        </span>
      ),
    },
    {
      key: 'newEndDate',
      header: 'Hạn mới',
      width: 'w-[14%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (r) => (
        <span className="font-normal text-[12.5px] min-[1680px]:text-[13px] text-[#011010] whitespace-nowrap">
          {formatDate(r.newEndDate)}
        </span>
      ),
    },
    {
      key: 'addedDuration',
      header: 'Gia hạn thêm',
      width: 'w-[17%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (r) => (
        <span className="font-normal text-[12.5px] min-[1680px]:text-[13px] text-[#011010] whitespace-nowrap">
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
      key: 'renewalFee',
      header: 'Phí gia hạn',
      width: 'w-[15%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (r) => (
        <span className="font-normal text-[12.5px] min-[1680px]:text-[13px] text-[#011010] whitespace-nowrap">
          {formatVND(r.renewalFee)}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Ngày gia hạn',
      width: 'w-[15%]',
      className: 'whitespace-nowrap',
      render: (r) => (
        <span className="font-normal text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] whitespace-nowrap">
          {formatDate(r.createdAt)}
        </span>
      ),
    },
  ];

  const freezeColumns: ColumnDef<MemberPackageFreezeHistoryItemDto>[] = [
    {
      key: 'ticketCode',
      header: 'Mã phiếu',
      width: 'w-[24%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (f) => (
        <Link
          href={`/admin/freezes?tab=list&ticketId=${f.id}`}
          onClick={onClose}
          className="font-normal text-[12.5px] min-[1680px]:text-[13px] text-[#064343] hover:underline whitespace-nowrap"
        >
          {f.ticketCode || `#${f.freezeNumber}`}
        </Link>
      ),
    },
    {
      key: 'freezeStartDate',
      header: 'Từ ngày',
      width: 'w-[14%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (f) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#011010] whitespace-nowrap">
          {formatDate(f.freezeStartDate)}
        </span>
      ),
    },
    {
      key: 'resumeDate',
      header: 'Tập lại dự kiến',
      width: 'w-[16%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (f) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#011010] whitespace-nowrap">
          {formatDate(f.resumeDate)}
        </span>
      ),
    },
    {
      key: 'actualResumeDate',
      header: 'Mở lại thực tế',
      width: 'w-[16%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (f) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] whitespace-nowrap">
          {f.actualResumeDate ? formatDate(f.actualResumeDate) : '—'}
        </span>
      ),
    },
    {
      key: 'freezeDays',
      header: 'Số ngày',
      width: 'w-[13%]',
      pr: 'pr-3',
      align: 'center',
      className: 'whitespace-nowrap',
      render: (f) => (
        <span className="font-medium text-[12.5px] min-[1680px]:text-[13px] text-[#011010] whitespace-nowrap">
          {f.freezeDays} ngày
        </span>
      ),
    },
    {
      key: 'freezeFee',
      header: 'Phí bảo lưu',
      width: 'w-[17%]',
      className: 'whitespace-nowrap',
      render: (f) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#011010] whitespace-nowrap">
          {f.freezeFee > 0 ? formatVND(f.freezeFee) : 'Miễn phí'}
        </span>
      ),
    },
  ];

  const transferColumns: ColumnDef<TransferTicketSummaryDto>[] = [
    {
      key: 'ticketCode',
      header: 'Mã phiếu',
      width: 'w-[24%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (t) => (
        <Link
          href={`/admin/transfers?tab=list&ticketId=${t.id}`}
          onClick={onClose}
          className="font-normal text-[12.5px] min-[1680px]:text-[13px] text-[#064343] hover:underline whitespace-nowrap"
        >
          {t.ticketCode}
        </Link>
      ),
    },
    {
      key: 'transferDate',
      header: 'Ngày chuyển',
      width: 'w-[14%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (t) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#011010] whitespace-nowrap">
          {formatDate(t.transferDate)}
        </span>
      ),
    },
    {
      key: 'sourceMemberName',
      header: 'Người chuyển',
      width: 'w-[18%]',
      pr: 'pr-3',
      truncate: true,
      render: (t) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#011010] truncate block" title={t.sourceMemberName}>
          {t.sourceMemberName}
        </span>
      ),
    },
    {
      key: 'targetMemberName',
      header: 'Người nhận',
      width: 'w-[18%]',
      pr: 'pr-3',
      truncate: true,
      render: (t) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#011010] truncate block" title={t.targetMemberName}>
          {t.targetMemberName}
        </span>
      ),
    },
    {
      key: 'remainingDays',
      header: 'Thời gian',
      width: 'w-[12%]',
      pr: 'pr-3',
      className: 'whitespace-nowrap',
      render: (t) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#011010] whitespace-nowrap">
          {t.remainingDays} ngày
        </span>
      ),
    },
    {
      key: 'totalAmount',
      header: 'Phí chuyển',
      width: 'w-[14%]',
      className: 'whitespace-nowrap',
      render: (t) => (
        <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#011010] whitespace-nowrap">
          {t.totalAmount > 0 ? formatVND(t.totalAmount) : 'Miễn phí'}
        </span>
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
        className="w-full sm:w-[820px] min-[1680px]:w-[950px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
      >
        <div className="pt-4 pb-3 min-[1680px]:pt-6 min-[1680px]:pb-4 pr-4 sm:pr-6 pl-0 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 shrink-0 bg-white border-b border-[#F1F5F9]">
          <div className="flex items-center min-h-[24px] min-[1680px]:min-h-[28px] border-l-[4px] border-[#064343] pl-4 min-[1680px]:pl-5 min-w-0">
            <h2 className="text-[17px] min-[1680px]:text-[22px] font-bold text-[#011010] leading-snug tracking-[-0.025em]">
              {isEditing ? 'Chỉnh sửa hợp đồng' : 'Chi tiết hợp đồng'}
            </h2>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4 shrink-0 ml-auto">
            {statusBadge && (
              <div className="flex items-center gap-2">
                <span className="text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#64748B] hidden sm:inline">Trạng thái:</span>
                <Badge variant={statusBadge.variant}>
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
          <div className="px-4 sm:px-5 min-[1680px]:px-6 py-3 min-[1680px]:py-5 shrink-0 bg-white">
            <Tabs
              tabs={DETAIL_TABS as unknown as { id: DetailTabKey; label: string }[]}
              activeTab={activeTab}
              onChange={(tab) => setActiveTab(tab as DetailTabKey)}
              className="gap-1.5 min-[1680px]:gap-2"
            />
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-4 sm:px-5 min-[1680px]:px-6 pt-1 pb-6 min-[1680px]:pb-8 space-y-5 min-[1680px]:space-y-8">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 text-[#64748B]">
              <Loader2 className="w-8 h-8 animate-spin text-[#064343] mb-3" />
              <p className="text-[13px] min-[1680px]:text-[14px]">Đang tải dữ liệu chi tiết hợp đồng...</p>
            </div>
          ) : !pkg ? (
            <TabEmptyState
              title="Không tìm thấy thông tin gói tập"
              subtitle="Dữ liệu gói tập không tồn tại hoặc đã bị xóa khỏi hệ thống."
            />
          ) : isEditing ? (
            <div className="space-y-5 min-[1680px]:space-y-6 pt-2 min-[1680px]:pt-3">
              <div className="bg-white">
                <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
                  <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    ĐIỀU CHỈNH THỜI HẠN &amp; HỢP ĐỒNG
                  </h4>
                </div>

                <div className="px-2 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 md:grid-cols-3 gap-x-4 min-[1680px]:gap-x-6 gap-y-3.5 min-[1680px]:gap-y-5">
                  <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                    <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] flex items-center gap-1">
                      Ngày bắt đầu áp dụng <span className="text-[#EE0033]">*</span>
                    </label>
                    <DatePicker
                      value={editForm.startDate}
                      onChange={(val) => setEditForm((prev) => ({ ...prev, startDate: val }))}
                      placeholder="Chọn ngày bắt đầu"
                      className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px]"
                    />
                  </div>

                  <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                    <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                      Nhân viên bán hàng
                    </label>
                    <Select
                      value={editForm.salesEmployeeId || 'NONE'}
                      onValueChange={(val) => setEditForm((prev) => ({ ...prev, salesEmployeeId: val === 'NONE' ? '' : val }))}
                    >
                      <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] bg-slate-50 border-slate-200 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]">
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
                    <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                      <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                        PT phụ trách
                      </label>
                      <Select
                        value={editForm.trainerId || 'NONE'}
                        onValueChange={(val) => setEditForm((prev) => ({ ...prev, trainerId: val === 'NONE' ? '' : val }))}
                      >
                        <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] bg-slate-50 border-slate-200 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343]">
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
                    <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                      <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                        Tặng thêm tháng (Gói tháng)
                      </label>
                      <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 rounded-[8px] flex items-center justify-between transition-colors border bg-slate-50 border-slate-200 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                        <input
                          type="number"
                          min="0"
                          value={editForm.bonusMonths || ''}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, bonusMonths: Number(e.target.value) || 0 }))}
                          placeholder="0"
                          className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                        />
                        <div className="flex items-center gap-2 pl-2 select-none shrink-0">
                          <NumberStepper />
                          <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                          <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">
                            tháng
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                      <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                        Tặng thêm buổi (Gói PT)
                      </label>
                      <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 rounded-[8px] flex items-center justify-between transition-colors border bg-slate-50 border-slate-200 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                        <input
                          type="number"
                          min="0"
                          value={editForm.bonusSessions || ''}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, bonusSessions: Number(e.target.value) || 0 }))}
                          placeholder="0"
                          className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                        />
                        <div className="flex items-center gap-2 pl-2 select-none shrink-0">
                          <NumberStepper />
                          <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                          <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">
                            buổi
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                    <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                      Ngày hợp đồng
                    </label>
                    <DatePicker
                      value={editForm.contractDate}
                      onChange={(val) => setEditForm((prev) => ({ ...prev, contractDate: val }))}
                      placeholder="Chọn ngày hợp đồng"
                      className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px]"
                    />
                  </div>

                  <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                    <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                      Ngày khách ký hợp đồng
                    </label>
                    <DatePicker
                      value={editForm.customerSignedDate}
                      onChange={(val) => setEditForm((prev) => ({ ...prev, customerSignedDate: val }))}
                      placeholder="Chọn ngày ký"
                      className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px]"
                    />
                  </div>

                  {!isPaid && (
                    <>
                      <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                        <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                          Chương trình khuyến mãi
                        </label>

                        <Popover open={promotionComboboxOpen} onOpenChange={setPromotionComboboxOpen}>
                          <PopoverTrigger asChild>
                            <button
                              type="button"
                              role="combobox"
                              aria-expanded={promotionComboboxOpen}
                              className={cn(
                                'flex h-[38px] min-[1680px]:h-[42px] w-full items-center justify-between rounded-[8px] border px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] transition-colors outline-none cursor-pointer',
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
                                      <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-medium truncate">{promo}</span>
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
                        <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939]">
                          Số tiền giảm trực tiếp (VND)
                        </label>
                        <div className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-2 rounded-[8px] flex items-center justify-between transition-colors border border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                          <input
                            type="text"
                            value={editForm.discountAmount ? formatSalaryNumber(editForm.discountAmount) : ''}
                            onChange={(e) => {
                              const raw = e.target.value.replace(/\D/g, '');
                              setEditForm((prev) => ({ ...prev, discountAmount: raw ? Number(raw) : 0 }));
                            }}
                            placeholder="0"
                            className="w-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                          />
                          <div className="flex items-center gap-2 pl-2 select-none shrink-0">
                            <div className="w-[1px] h-4 bg-[#CDD5DF]" />
                            <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#064343]">
                              VND
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                        <div className="flex items-center justify-between">
                          <label htmlFor="editApplyVat" className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] cursor-pointer">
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
                          <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 text-[13px] min-[1680px]:text-[14px] text-[#2F3D50] bg-slate-50 border-slate-200 focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343] disabled:opacity-50 disabled:cursor-not-allowed">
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
                <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
                  <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    THÔNG TIN HỘI VIÊN
                  </h4>
                </div>
                <div className="px-2 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-4 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-8">
                  <InfoItem label="Họ và tên" value={pkg.memberName} />
                  <InfoItem label="Mã hội viên" value={pkg.memberCode} isHighlight />
                  <InfoItem label="Số điện thoại" value={pkg.memberPhone || '—'} />
                  {detailData?.memberDateOfBirth && (
                    <InfoItem label="Ngày sinh" value={formatDate(detailData.memberDateOfBirth)} />
                  )}
                </div>
              </div>

              <div className="bg-white rounded-xl">
                <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
                  <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    GÓI TẬP &amp; THỜI HẠN
                  </h4>
                </div>
                <div className="px-2 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-4 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-8">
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
                  <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                    <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] leading-none">
                      Tiến độ sử dụng
                    </span>
                    <div className="flex items-center gap-2.5 pt-0.5">
                      <div className="w-[60px] sm:w-[70px] bg-[#E2E8F0] h-2 rounded-full overflow-hidden shrink-0">
                        <div
                          className="h-full rounded-full bg-[#00a676] transition-all duration-300"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                      <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-semibold text-[#011010] whitespace-nowrap">
                        {progressRatioText}
                      </span>
                    </div>
                  </div>

                  <InfoItem
                    label="Thời hạn còn lại"
                    value={
                      effectiveDaysRemaining !== null ? (
                        pkg.status === 'CANCELLED'
                          ? 'Đã hủy'
                          : pkg.status === 'TRANSFERRED_OUT'
                            ? 'Đã chuyển nhượng'
                            : pkg.status === 'SUSPENDED'
                              ? `Còn ${Math.max(0, effectiveDaysRemaining)} ngày (Tạm dừng${pkg.frozenUntil ? ` đến ${formatDate(pkg.frozenUntil)}` : ''})`
                              : startUtcMs !== null && todayUtcMs !== null && startUtcMs > todayUtcMs
                                ? `Chưa bắt đầu (Còn ${Math.max(0, effectiveDaysRemaining)} ngày)`
                                : effectiveDaysRemaining > 0
                                  ? `Còn ${effectiveDaysRemaining} ngày`
                                  : 'Đã hết hạn'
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
                    <div className="sm:col-span-3 pt-3 border-t border-[#F1F5F9] flex flex-col gap-1 min-[1680px]:gap-1.5">
                      <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] leading-none">
                        Trợ giảng / HLV kèm
                      </span>
                      <span className="text-[13px] min-[1680px]:text-[14px] leading-relaxed font-medium text-[#011010]">
                        {assistantTrainers.map((t) => t.trainerName).join(', ')}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {pkg.transferredToMemberId && (
                <div className="bg-white rounded-xl">
                  <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
                    <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                      THÔNG TIN CHUYỂN NHƯỢNG
                    </h4>
                  </div>
                  <div className="px-2 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-4 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-8">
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
                  <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
                    <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                      QUYỀN LỢI &amp; PHẠM VI SỬ DỤNG
                    </h4>
                  </div>
                  <div className="px-2 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-4 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-8">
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
                <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
                  <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    HỢP ĐỒNG &amp; KÝ KẾT
                  </h4>
                </div>
                <div className="px-2 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-4 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-8">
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
                  <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
                    <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                      THÔNG TIN XUẤT HÓA ĐƠN CÔNG TY
                    </h4>
                  </div>
                  <div className="px-2 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-4 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-8">
                    <InfoItem label="Mã số thuế" value={companyInvoice.taxCode} isHighlight />
                    <InfoItem label="Tên công ty" value={companyInvoice.companyName} />
                    <InfoItem label="Email nhận hóa đơn" value={companyInvoice.email} />
                    <InfoItem label="Địa chỉ xuất hóa đơn" value={companyInvoice.address} className="sm:col-span-3" />
                  </div>
                </div>
              )}
            </>
          ) : activeTab === 'payment' ? (
            <div className="space-y-5 min-[1680px]:space-y-6">
              {pkg?.status === 'PENDING_PAYMENT' && (
                <div className="bg-white rounded-xl">
                  <div className="border-b border-[#F1F5F9] pb-2 mb-3.5 min-[1680px]:mb-4">
                    <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                      THÔNG TIN HÓA ĐƠN CHỜ THANH TOÁN
                    </h4>
                  </div>
                  <div className="px-2 sm:px-3 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-4 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-8">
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
                  <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    LỊCH SỬ BIÊN LAI THANH TOÁN ({invoices.filter((inv) => inv.status === 'PAID').length})
                  </h4>
                </div>

                <DataTable<AdminMemberPackageInvoiceDto>
                  columns={invoiceColumns}
                  data={invoices.filter((inv) => inv.status === 'PAID')}
                  keyExtractor={(inv, idx) => inv.id || inv.invoiceId || inv.invoiceNumber || String(idx)}
                  rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
                  tableClassName="w-full min-w-[540px] sm:min-w-full"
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
            <div className="space-y-3.5 min-[1680px]:space-y-4">
              <div className="border-b border-[#F1F5F9] pb-2">
                <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  LỊCH SỬ GIA HẠN HỢP ĐỒNG ({renewalHistory.length})
                </h4>
              </div>

              <DataTable<MemberPackageRenewalHistoryItemDto>
                columns={renewalColumns}
                data={renewalHistory}
                keyExtractor={(r) => r.id}
                rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
                tableClassName="w-full min-w-[540px] sm:min-w-full"
                emptyState={
                  <TabEmptyState
                    title="Chưa có lịch sử gia hạn"
                    subtitle="Hợp đồng này chưa có lần gia hạn thời hạn hoặc số buổi nào."
                  />
                }
              />
            </div>
          ) : activeTab === 'freeze' ? (
            <div className="space-y-3.5 min-[1680px]:space-y-4">
              <div className="border-b border-[#F1F5F9] pb-2">
                <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  DANH SÁCH CÁC LẦN BẢO LƯU ({freezeHistory.length})
                </h4>
              </div>

              <DataTable<MemberPackageFreezeHistoryItemDto>
                columns={freezeColumns}
                data={freezeHistory}
                keyExtractor={(f) => f.id}
                rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
                tableClassName="w-full min-w-[540px] sm:min-w-full"
                emptyState={
                  <TabEmptyState
                    title="Chưa có lịch sử bảo lưu"
                    subtitle="Hợp đồng này chưa có yêu cầu tạm dừng bảo lưu nào."
                  />
                }
              />
            </div>
          ) : (
            <div className="space-y-3.5 min-[1680px]:space-y-4">
              <div className="border-b border-[#F1F5F9] pb-2">
                <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  LỊCH SỬ SANG NHƯỢNG ({transferHistory.length})
                </h4>
              </div>

              {isLoadingTransfers ? (
                <div className="py-10 flex items-center justify-center gap-2 text-[#64748B] text-[12.5px] min-[1680px]:text-[13px]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />
                  <span>Đang tải lịch sử sang nhượng...</span>
                </div>
              ) : (
                <DataTable<TransferTicketSummaryDto>
                  columns={transferColumns}
                  data={transferHistory}
                  keyExtractor={(t) => t.id}
                  rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
                  tableClassName="w-full min-w-[540px] sm:min-w-full"
                  emptyState={
                    <TabEmptyState
                      title="Chưa có lịch sử sang nhượng"
                      subtitle="Hợp đồng này chưa có giao dịch sang nhượng nào."
                    />
                  }
                />
              )}
            </div>
          )}
        </div>

        <div className="min-h-[64px] min-[1680px]:min-h-[76px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-nowrap items-center justify-end gap-1.5 min-[1680px]:gap-2.5 shrink-0 overflow-hidden">
          {isEditing ? (
            <>
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={isSavingEdit}
                className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-5 bg-white border border-[#E2E8F0] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium leading-[20px] text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center shrink-0 whitespace-nowrap disabled:opacity-50"
              >
                <span className="truncate">Hủy bỏ</span>
              </button>

              <button
                type="button"
                onClick={handleSaveEdit}
                disabled={isSavingEdit}
                title="Lưu thay đổi"
                className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-5 min-w-0 bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSavingEdit ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white shrink-0" />
                    <span className="truncate">Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <FolderOpenIcon className="w-4 h-4 text-white shrink-0" />
                    <span className="truncate">Lưu thay đổi</span>
                  </>
                )}
              </button>
            </>
          ) : (
            <>
              {pkg && pkg.status !== 'CANCELLED' && pkg.status !== 'TRANSFERRED_OUT' && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateAction?.('cancel', pkg);
                  }}
                  title="Hủy hợp đồng"
                  className="h-[36px] min-[1680px]:h-[40px] px-2.5 min-[1680px]:px-3.5 min-w-0 bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 text-[12.5px] min-[1680px]:text-[13px] font-medium leading-[20px] rounded-[10px] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <TrashBinIcon className="w-4 h-4 text-rose-600 shrink-0" color="currentColor" />
                  <span className="truncate">Hủy hợp đồng</span>
                </button>
              )}

              {pkg && (
                <button
                  type="button"
                  onClick={handlePrintContract}
                  title="In hợp đồng"
                  className="h-[36px] min-[1680px]:h-[40px] px-2.5 min-[1680px]:px-3.5 min-w-0 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#202939] text-[12.5px] min-[1680px]:text-[13px] font-medium leading-[20px] rounded-[10px] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <ContractDocumentIcon className="w-4 h-4 text-[#202939] shrink-0" />
                  <span className="truncate">In hợp đồng</span>
                </button>
              )}

              {pkg && pkg.status === 'ACTIVE' && !isFutureStartDate(pkg.startDate) && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateAction?.('transfer', pkg);
                  }}
                  title="Chuyển nhượng"
                  className="h-[36px] min-[1680px]:h-[40px] px-2.5 min-[1680px]:px-3.5 min-w-0 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#202939] text-[12.5px] min-[1680px]:text-[13px] font-medium leading-[20px] rounded-[10px] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <ContractLoopIcon className="w-4 h-4 text-[#202939] shrink-0" />
                  <span className="truncate">Chuyển nhượng</span>
                </button>
              )}

              {pkg && pkg.status === 'ACTIVE' && !isFutureStartDate(pkg.startDate) && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateAction?.('freeze', pkg);
                  }}
                  title="Bảo lưu"
                  className="h-[36px] min-[1680px]:h-[40px] px-2.5 min-[1680px]:px-3.5 min-w-0 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#202939] text-[12.5px] min-[1680px]:text-[13px] font-medium leading-[20px] rounded-[10px] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <ContractPauseIcon className="w-4 h-4 text-[#202939] shrink-0" />
                  <span className="truncate">Bảo lưu</span>
                </button>
              )}

              {pkg && pkg.status === 'ACTIVE' && !isFutureStartDate(pkg.startDate) && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateAction?.('renew', pkg);
                  }}
                  title="Gia hạn"
                  className="h-[36px] min-[1680px]:h-[40px] px-2.5 min-[1680px]:px-3.5 min-w-0 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#202939] text-[12.5px] min-[1680px]:text-[13px] font-medium leading-[20px] rounded-[10px] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <ContractReloadIcon className="w-4 h-4 text-[#202939] shrink-0" />
                  <span className="truncate">Gia hạn</span>
                </button>
              )}

              {pkg && (pkg.status === 'PENDING' || (pkg.status === 'ACTIVE' && isFutureStartDate(pkg.startDate)) || pkg.status === 'PENDING_PAYMENT') && (
                <button
                  type="button"
                  onClick={handleStartEdit}
                  title="Chỉnh sửa"
                  className="h-[36px] min-[1680px]:h-[40px] px-2.5 min-[1680px]:px-3.5 min-w-0 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#202939] text-[12.5px] min-[1680px]:text-[13px] font-medium leading-[20px] rounded-[10px] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <EditPencilIcon className="w-4 h-4 shrink-0" color="#202939" />
                  <span className="truncate">Chỉnh sửa</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="h-[36px] min-[1680px]:h-[40px] px-3 min-[1680px]:px-4 bg-white border border-[#E2E8F0] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium leading-[20px] text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center shrink-0 whitespace-nowrap"
              >
                <span>Đóng</span>
              </button>

              {pkg && pkg.status === 'PENDING_PAYMENT' && (
                <button
                  type="button"
                  onClick={() => {
                    setGatewayPaymentInfo(null);
                    setPaymentError(null);
                    setCashError(null);
                    setShowPaymentModal(true);
                  }}
                  title="Thanh toán"
                  className="h-[36px] min-[1680px]:h-[40px] px-3 min-[1680px]:px-4.5 min-w-0 bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer flex items-center justify-center gap-1.5 active:scale-[0.98]"
                >
                  <VietQRIcon className="w-4 h-4 text-white shrink-0" />
                  <span className="truncate">Thanh toán</span>
                </button>
              )}

              {pkg && (pkg.status === 'PENDING' || (pkg.status === 'ACTIVE' && isFutureStartDate(pkg.startDate))) && (
                <button
                  type="button"
                  disabled={isActivating}
                  onClick={handleOpenActivateModal}
                  title="Kích hoạt"
                  className="h-[36px] min-[1680px]:h-[40px] px-3 min-[1680px]:px-4.5 min-w-0 bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50 active:scale-[0.98]"
                >
                  {isActivating ? <Loader2 className="w-4 h-4 animate-spin text-white shrink-0" /> : <Power className="w-4 h-4 text-white stroke-[2.2] shrink-0" />}
                  <span className="truncate">Kích hoạt</span>
                </button>
              )}

              {pkg && pkg.status === 'SUSPENDED' && (
                <button
                  type="button"
                  onClick={handleOpenReinstateModal}
                  title="Mở bảo lưu"
                  className="h-[36px] min-[1680px]:h-[40px] px-3 min-[1680px]:px-4.5 min-w-0 bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer flex items-center justify-center gap-1.5 active:scale-[0.98]"
                >
                  <ContractReloadIcon className="w-4 h-4 text-white shrink-0" />
                  <span className="truncate">Mở bảo lưu</span>
                </button>
              )}

              {pkg && pkg.status === 'EXPIRED' && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateAction?.('renew', pkg);
                  }}
                  title="Gia hạn"
                  className="h-[36px] min-[1680px]:h-[40px] px-3 min-[1680px]:px-4.5 min-w-0 bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer flex items-center justify-center gap-1.5 active:scale-[0.98]"
                >
                  <ContractReloadIcon className="w-4 h-4 text-white shrink-0" />
                  <span className="truncate">Gia hạn</span>
                </button>
              )}

              {pkg && pkg.status === 'ACTIVE' && !isFutureStartDate(pkg.startDate) && (
                <button
                  type="button"
                  onClick={handleStartEdit}
                  title="Chỉnh sửa"
                  className="h-[36px] min-[1680px]:h-[40px] px-3 min-[1680px]:px-4.5 min-w-0 bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer flex items-center justify-center gap-1.5 active:scale-[0.98]"
                >
                  <EditPencilIcon className="w-4 h-4 shrink-0" color="#FFFFFF" />
                  <span className="truncate">Chỉnh sửa</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {showPaymentModal && (
        <Dialog
          isOpen={showPaymentModal}
          onClose={() => {
            if (gatewayPaymentInfo) {
              void handleDeferPaymentClose();
              return;
            }
            setGatewayPaymentInfo(null);
            setPaymentError(null);
            setShowPaymentModal(false);
          }}
          size="xl"
          showCloseButton={false}
          className="max-w-[680px] w-full rounded-[12px] p-0 overflow-visible"
        >
          <div className="flex items-start justify-between gap-4 px-5 py-3.5 min-[1680px]:px-6 min-[1680px]:pt-5 min-[1680px]:pb-4 border-b border-[#F1F5F9] bg-white rounded-t-[12px]">
            <div>
              <h3 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-tight">
                Phương thức thanh toán
              </h3>
              <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] mt-1">
                Chọn phương thức để hoàn tất thanh toán hợp đồng
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (gatewayPaymentInfo) {
                  void handleDeferPaymentClose();
                  return;
                }
                setGatewayPaymentInfo(null);
                setPaymentError(null);
                setShowPaymentModal(false);
              }}
              className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-5 h-5 text-[#64748B]" />
            </button>
          </div>

          <div className={cn('p-5 min-[1680px]:p-6 space-y-3 min-[1680px]:space-y-4', !gatewayPaymentInfo && paymentMethod === 'VIETQR' && 'min-h-[160px] min-[1680px]:min-h-[175px]')}>
            {!gatewayPaymentInfo && (
              <div className="flex flex-col gap-1.5 w-full">
                <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#0A0A0A] flex items-center gap-1">
                  Phương thức thanh toán <span className="text-[#EE0033]">*</span>
                </label>
                <Select
                  value={paymentMethod}
                  onValueChange={(val) => {
                    setPaymentMethod(val as PaymentMethod);
                    setCashError(null);
                    setPaymentError(null);
                  }}
                >
                  <SelectTrigger className="h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 bg-white border-[#E2E8F0] rounded-[8px] text-[13px] min-[1680px]:text-[14px] text-[#0A0A0A]">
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
            )}

            {paymentError && (
              <p className="text-[12px] min-[1680px]:text-[12.5px] text-[#EE464C]">{paymentError}</p>
            )}

            {paymentMethod === 'VIETQR' ? (
              gatewayPaymentInfo ? (
                <GatewayPaymentPanel
                  paymentInfo={gatewayPaymentInfo}
                  onPaid={handlePaymentSuccessCleanup}
                  onCancelled={(payload) => {
                    const isExp = payload?.status === 'EXPIRED';
                    const msg = isExp
                      ? 'Mã QR thanh toán đã hết hạn. Vui lòng tạo mã mới hoặc đổi phương thức.'
                      : 'Giao dịch QR chưa hoàn tất. Bạn có thể tạo mã mới hoặc đổi phương thức.';
                    setPaymentError(msg);
                    showFlashToast('error', msg);
                    setGatewayPaymentInfo(null);
                  }}
                />
              ) : null
            ) : (
              <div className="space-y-3 min-[1680px]:space-y-4 pt-1">
                <div className="flex flex-col gap-1.5 min-w-0">
                  <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#0A0A0A] flex items-center gap-1">
                    Ngày thanh toán <span className="text-[#EE0033]">*</span>
                  </label>
                  <DatePicker
                    value={paymentDate}
                    onChange={(val) => setPaymentDate(val || getTodayLocalStr())}
                    className="bg-white h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px]"
                  />
                </div>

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
                        cashGiven !== '' && Number(cashGiven) >= remainingDebtAmount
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

          </div>

          <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-5 min-[1680px]:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 rounded-b-[12px]">
            <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
              <span className="text-[12px] min-[1680px]:text-[13px] text-[#64748B]">Tổng thanh toán:</span>
              <span className="text-[15px] min-[1680px]:text-[16px] font-semibold text-[#064343] leading-none">
                {formatVND(remainingDebtAmount)}
              </span>
            </div>

            {gatewayPaymentInfo ? (
              <div className="flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 ml-auto">
                <button
                  type="button"
                  onClick={() => void handleDeferPaymentClose()}
                  className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-white border border-[#E2E8F0] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Đóng chờ thanh toán
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGatewayPaymentInfo(null);
                    setPaymentError(null);
                  }}
                  className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-[#064343] hover:bg-[#053737] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white shadow-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  Đổi phương thức
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setGatewayPaymentInfo(null);
                    setPaymentError(null);
                    setShowPaymentModal(false);
                  }}
                  disabled={isSubmittingPayment}
                  className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-white border border-[#E2E8F0] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  Đóng chờ thanh toán
                </button>
                <button
                  type="button"
                  onClick={handleSubmitPayment}
                  disabled={isSubmittingPayment}
                  className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-60"
                >
                  {isSubmittingPayment ? (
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
              </div>
            )}
          </div>
        </Dialog>
      )}

      {activateModalOpen && pkg && (
        <Dialog
          isOpen={activateModalOpen}
          onClose={() => !isActivating && setActivateModalOpen(false)}
          size="md"
          showCloseButton={false}
          className="max-w-[460px] w-full p-0 overflow-visible shadow-[0px_8px_30px_rgba(0,0,0,0.12)] border border-[#E2E8F0] rounded-[16px] bg-white"
        >
          <div className="flex items-start justify-between gap-4 px-5 py-3.5 min-[1680px]:px-6 min-[1680px]:pt-5 min-[1680px]:pb-4 border-b border-[#F1F5F9]">
            <div>
              <h3 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-tight">
                Xác nhận kích hoạt hợp đồng
              </h3>
              <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] mt-1">
                Chọn ngày bắt đầu kích hoạt gói tập cho hội viên {pkg.memberName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivateModalOpen(false)}
              disabled={isActivating}
              className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5 text-[#64748B]" />
            </button>
          </div>

          <div className="p-5 min-[1680px]:p-6 space-y-3 min-[1680px]:space-y-4">
            <div className="space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                Ngày kích hoạt <span className="text-red-500">*</span>
              </label>
              <DatePicker
                value={activateDate}
                onChange={(val) => {
                  setActivateDate(val || getTodayLocalStr());
                  if (activateDateError) setActivateDateError(null);
                }}
                className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px]"
                disabledDays={(date) => {
                  const y = date.getFullYear();
                  const m = String(date.getMonth() + 1).padStart(2, '0');
                  const d = String(date.getDate()).padStart(2, '0');
                  const iso = `${y}-${m}-${d}`;
                  const todayStr = getTodayLocalStr();
                  const maxIso = pkg.startDate?.slice(0, 10);
                  if (iso < todayStr) return true;
                  if (maxIso && maxIso >= todayStr && iso > maxIso) return true;
                  return false;
                }}
              />
              {activateDateError && (
                <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] leading-none pt-1">{activateDateError}</p>
              )}
            </div>
          </div>

          <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-5 min-[1680px]:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 rounded-b-[16px]">
            <button
              type="button"
              onClick={() => setActivateModalOpen(false)}
              disabled={isActivating}
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-white border border-[#E2E8F0] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={isActivating}
              onClick={handleConfirmActivate}
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              {isActivating ? 'Đang xử lý...' : 'Xác nhận kích hoạt'}
            </button>
          </div>
        </Dialog>
      )}

      {reinstateModalOpen && pkg && (
        <Dialog
          isOpen={reinstateModalOpen}
          onClose={() => !isReinstating && setReinstateModalOpen(false)}
          size="md"
          showCloseButton={false}
          className="max-w-[460px] w-full p-0 overflow-visible shadow-[0px_8px_30px_rgba(0,0,0,0.12)] border border-[#E2E8F0] rounded-[16px] bg-white"
        >
          <div className="flex items-start justify-between gap-4 px-5 py-3.5 min-[1680px]:px-6 min-[1680px]:pt-5 min-[1680px]:pb-4 border-b border-[#F1F5F9]">
            <div>
              <h3 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-tight">
                Xác nhận mở bảo lưu
              </h3>
              <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] mt-1">
                Chọn ngày mở lại gói tập cho hội viên {pkg.memberName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReinstateModalOpen(false)}
              disabled={isReinstating}
              className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5 text-[#64748B]" />
            </button>
          </div>

          <div className="p-5 min-[1680px]:p-6 space-y-3 min-[1680px]:space-y-4">
            <div className="space-y-1.5">
              <label className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                Ngày mở bảo lưu <span className="text-red-500">*</span>
              </label>
              <DatePicker
                value={reinstateDate}
                onChange={(val) => {
                  setReinstateDate(val || getTodayLocalStr());
                  if (reinstateDateError) setReinstateDateError(null);
                }}
                className="h-[38px] min-[1680px]:h-[42px] text-[13px] min-[1680px]:text-[14px]"
                disabledDays={(date) => {
                  const y = date.getFullYear();
                  const m = String(date.getMonth() + 1).padStart(2, '0');
                  const d = String(date.getDate()).padStart(2, '0');
                  const iso = `${y}-${m}-${d}`;
                  const minIso = pkg.freezeStartDate?.slice(0, 10);
                  const maxIso = pkg.frozenUntil?.slice(0, 10);
                  if (minIso && iso < minIso) return true;
                  if (maxIso && iso > maxIso) return true;
                  return false;
                }}
              />
              {reinstateDateError && (
                <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#EE464C] leading-none pt-1">{reinstateDateError}</p>
              )}
            </div>
          </div>

          <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-5 min-[1680px]:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 rounded-b-[16px]">
            <button
              type="button"
              onClick={() => setReinstateModalOpen(false)}
              disabled={isReinstating}
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-white border border-[#E2E8F0] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={isReinstating}
              onClick={handleConfirmReinstate}
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              {isReinstating ? 'Đang xử lý...' : 'Xác nhận mở bảo lưu'}
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}

export default MemberPackageDetailSlidePanel;
