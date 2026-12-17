'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
import { useRouter, usePathname } from '@/i18n/routing';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus } from 'lucide-react';
import { adminMemberService } from '@/lib/api';
import { useUiStore } from '@/lib/store/uiStore';
import { Alert, Badge, ConfirmDialog, DataTable, Skeleton, type ColumnDef } from '@/components/ui';
import { EditPencilIcon, FolderOpenIcon, TrashBinIcon, UnlockKeyIcon } from '@/components/ui/icons';
import { ConnectionErrorState } from '@/components/shared';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import {
  MemberPackagesTable,
  MemberPackageDetailSlidePanel,
} from '@/components/admin/member-packages';
import { MemberFaceEnrollmentModal } from './modals/MemberFaceEnrollmentModal';
import type { AdminMemberPackageSummaryDto } from '@/types/memberPackage';
import { formatDate, formatDateTime } from '@/lib/utils';
import { getErrorMessage } from '@/lib/utils/error-helper';
import {
  MEMBER_STATUS_LABELS,
  getMemberStatusBadgeVariant,
  type MemberDetail,
  type MemberPackageDetail,
  type UpdateMemberProfileRequest,
  type RenewPackageRequest,
  type FreezePackageRequest,
  type TransferPackageRequest,
} from '@/types/member';
import {
  OverviewTab,
  type MemberOverviewErrors,
  CheckinHistoryTab,
  TransactionHistoryTab,
  MemberViolationsTab,
} from './tabs';
import {
  RenewPackageModal,
  FreezePackageModal,
  TransferPackageModal,
  UnlockMemberDialog,
} from './modals';

type TabKey = 'overview' | 'packages' | 'biometrics' | 'checkins' | 'transactions' | 'violations';

interface MemberDetailPageProps {
  id?: string;
  initialEditing?: boolean;
}

function mapMemberToFormData(member: MemberDetail): UpdateMemberProfileRequest {
  return {
    fullName: member.fullName || '',
    phoneNumber: member.phoneNumber || '',
    dateOfBirth: member.dateOfBirth ? member.dateOfBirth.split('T')[0] : '',
    gender: member.gender || '',
    nationalId: member.nationalId || '',
    province: member.province || '',
    ward: member.ward || '',
    address: member.address || '',
    customerSource: member.customerSource || '',
    emergencyContactName: member.emergencyContactName || '',
    emergencyContactPhone: member.emergencyContactPhone || '',
    emergencyContactRelation: member.emergencyContactRelation || '',
    healthNote: member.healthNote || '',
  };
}

export function MemberDetailPage({ id: propId, initialEditing = false }: MemberDetailPageProps) {
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname() || '';
  const queryClient = useQueryClient();
  const setHeaderRightContent = useUiStore((s) => s.setHeaderRightContent);

  const memberId = propId || (params?.id as string);
  const isEditRoute = pathname.includes('/edit');
  const backPath = pathname.includes('/receptionist')
    ? '/receptionist/members'
    : '/admin/members';

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [isEditing, setIsEditing] = useState<boolean>(Boolean(initialEditing || isEditRoute));
  const [formData, setFormData] = useState<UpdateMemberProfileRequest>({});
  const [hasEditedForm, setHasEditedForm] = useState(false);
  const [errors, setErrors] = useState<MemberOverviewErrors>({});
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const registerPackagePath = pathname.includes('/receptionist')
    ? '/receptionist/register-package'
    : '/admin/register-package';

  const goToRegisterPackage = useCallback(() => {
    router.push(`${registerPackagePath}?memberId=${memberId}`);
  }, [router, registerPackagePath, memberId]);
  const [selectedPackage, setSelectedPackage] = useState<MemberPackageDetail | null>(null);
  const [selectedContractId, setSelectedContractId] = useState<string | null>(null);
  const [isRenewModalOpen, setIsRenewModalOpen] = useState(false);
  const [isSuspendModalOpen, setIsSuspendModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);

  const {
    data: memberRes,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['admin-member', memberId],
    queryFn: () => adminMemberService.byId(memberId),
    enabled: !!memberId,
  });

  const member: MemberDetail | undefined = memberRes?.data;
  const isAdminPortal = !pathname.includes('/receptionist');
  const [isFaceModalOpen, setIsFaceModalOpen] = useState(false);
  const [isUnlockModalOpen, setIsUnlockModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const { data: faceDetailRes, isLoading: isFaceLoading } = useQuery({
    queryKey: ['admin-member-face', memberId],
    queryFn: () => adminMemberService.getFaceDetail(memberId),
    enabled: !!memberId && activeTab === 'biometrics',
  });
  const faceDetail = faceDetailRes?.data;
  const hasFaceEnrolled = Boolean(faceDetail?.hasFaceEnrolled ?? member?.hasFaceEnrolled);

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateMemberProfileRequest) =>
      adminMemberService.update(memberId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-member', memberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-members'] });
      setErrors({});
      setHasEditedForm(false);
      if (isEditRoute) {
        try {
          sessionStorage.setItem('gymx_member_flash', 'Cập nhật thông tin hội viên thành công');
        } catch {}
        router.push(`${backPath}/${memberId}`);
        return;
      }
      setIsEditing(false);
      setToast({ type: 'success', message: 'Cập nhật thông tin hội viên thành công' });
    },
    onError: (err: unknown) => {
      setToast({
        type: 'error',
        message: getErrorMessage(err) || 'Có lỗi xảy ra khi cập nhật thông tin',
      });
    },
  });

  const renewMutation = useMutation({
    mutationFn: (payload: RenewPackageRequest) =>
      adminMemberService.renewPackage(memberId, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-member', memberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages', memberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-transactions', memberId] });

      if (!res?.data?.paymentInfo) {
        setIsRenewModalOpen(false);
        setSelectedPackage(null);
        setToast({ type: 'success', message: 'Gia hạn gói tập thành công' });
      }
    },
    onError: (err: unknown) => {
      setToast({
        type: 'error',
        message: getErrorMessage(err) || 'Có lỗi xảy ra khi gia hạn gói tập',
      });
    },
  });

  const suspendMutation = useMutation({
    mutationFn: (payload: FreezePackageRequest) => {
      if (!selectedPackage) throw new Error('No package selected');
      return adminMemberService.suspendPackage(memberId, selectedPackage.id, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-member', memberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages', memberId] });
      setIsSuspendModalOpen(false);
      setSelectedPackage(null);
      setToast({ type: 'success', message: 'Bảo lưu gói tập thành công' });
    },
    onError: (err: unknown) => {
      setToast({
        type: 'error',
        message: getErrorMessage(err) || 'Có lỗi xảy ra khi bảo lưu gói tập',
      });
    },
  });

  const transferMutation = useMutation({
    mutationFn: (payload: TransferPackageRequest) => {
      if (!selectedPackage) throw new Error('No package selected');
      return adminMemberService.transferPackage(memberId, selectedPackage.id, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-member', memberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages', memberId] });
      setIsTransferModalOpen(false);
      setSelectedPackage(null);
      setToast({ type: 'success', message: 'Chuyển nhượng gói tập thành công' });
    },
    onError: (err: unknown) => {
      setToast({
        type: 'error',
        message: getErrorMessage(err) || 'Có lỗi xảy ra khi chuyển nhượng gói tập',
      });
    },
  });

  const unlockMutation = useMutation({
    mutationFn: (effectiveDate: string) =>
      adminMemberService.changeStatus(memberId, 'ACTIVE', effectiveDate),
    onSuccess: (_res, effectiveDate) => {
      queryClient.invalidateQueries({ queryKey: ['admin-member', memberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-members'] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages', memberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-violations', memberId] });
      queryClient.invalidateQueries({ queryKey: ['member-violations-list'] });
      queryClient.invalidateQueries({ queryKey: ['member-violations-members-lookup'] });
      setIsUnlockModalOpen(false);

      const now = new Date();
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
        now.getDate()
      ).padStart(2, '0')}`;

      if (effectiveDate > todayStr) {
        const [y, m, d] = effectiveDate.split('-');
        setToast({
          type: 'success',
          message: `Đã hẹn ngày mở khóa tài khoản hội viên vào ${d}/${m}/${y}.`,
        });
        return;
      }

      setToast({
        type: 'success',
        message: 'Đã mở khóa tài khoản và khôi phục các gói tập cho hội viên.',
      });
    },
    onError: (err: unknown) => {
      setToast({
        type: 'error',
        message: getErrorMessage(err) || 'Không thể mở khóa tài khoản hội viên.',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => adminMemberService.delete(memberId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-members'] });
      queryClient.invalidateQueries({ queryKey: ['admin-member', memberId] });
      setIsDeleteModalOpen(false);
      try {
        sessionStorage.setItem('gymx_member_flash', 'Xóa hội viên thành công');
      } catch {}
      router.push(backPath);
    },
    onError: (err: unknown) => {
      const status = (err as { response?: { status?: number } })?.response?.status;
      const msg =
        status === 409
          ? 'Hội viên vẫn còn gói tập đang hoạt động hoặc bảo lưu, không thể xóa!'
          : getErrorMessage(err) || 'Không thể xóa hội viên.';
      setIsDeleteModalOpen(false);
      setToast({
        type: 'error',
        message: msg,
      });
    },
  });

  const effectiveFormData: UpdateMemberProfileRequest =
    isEditing && !hasEditedForm && member ? mapMemberToFormData(member) : formData;

  const startEdit = useCallback(() => {
    if (!member) return;
    setFormData(mapMemberToFormData(member));
    setHasEditedForm(true);
    setErrors({});
    setIsEditing(true);
  }, [member]);

  const cancelEdit = useCallback(() => {
    setErrors({});
    setHasEditedForm(false);
    if (isEditRoute) {
      router.push(`${backPath}/${memberId}`);
      return;
    }
    setIsEditing(false);
  }, [backPath, isEditRoute, memberId, router]);

  const saveEdit = useCallback(() => {
    const currentData = effectiveFormData;
    const newErrors: MemberOverviewErrors = {};
    if (!currentData.fullName?.trim()) {
      newErrors.fullName = 'Họ và tên hội viên không được để trống.';
    }
    if (currentData.phoneNumber?.trim() && !/^0\d{9}$/.test(currentData.phoneNumber.trim())) {
      newErrors.phoneNumber = 'Số điện thoại phải gồm 10 chữ số bắt đầu bằng 0.';
    }
    if (
      currentData.emergencyContactPhone?.trim() &&
      !/^0\d{9}$/.test(currentData.emergencyContactPhone.trim())
    ) {
      newErrors.emergencyContactPhone = 'Số điện thoại liên hệ khẩn cấp không hợp lệ.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    updateMutation.mutate({
      fullName: currentData.fullName?.trim(),
      phoneNumber: currentData.phoneNumber?.trim() || undefined,
      dateOfBirth: currentData.dateOfBirth || undefined,
      gender: currentData.gender || undefined,
      nationalId: currentData.nationalId?.trim() || undefined,
      province: currentData.province || undefined,
      ward: currentData.ward || undefined,
      address: currentData.address?.trim() || undefined,
      customerSource: currentData.customerSource || undefined,
      emergencyContactName: currentData.emergencyContactName?.trim() || undefined,
      emergencyContactPhone: currentData.emergencyContactPhone?.trim() || undefined,
      emergencyContactRelation: currentData.emergencyContactRelation || undefined,
      healthNote: currentData.healthNote?.trim() || undefined,
    });
  }, [effectiveFormData, updateMutation]);

  const startEditRef = useRef(startEdit);
  const cancelEditRef = useRef(cancelEdit);
  const saveEditRef = useRef(saveEdit);

  useEffect(() => {
    startEditRef.current = startEdit;
    cancelEditRef.current = cancelEdit;
    saveEditRef.current = saveEdit;
  });

  useEffect(() => {
    if (activeTab === 'overview' && isEditing) {
      setHeaderRightContent(
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => cancelEditRef.current()}
            disabled={updateMutation.isPending}
            className="h-[38px] min-[1680px]:h-[44px] min-w-[80px] min-[1680px]:min-w-[84px] px-3.5 min-[1680px]:px-5 bg-white border border-[#CDD5DF] text-[#525252] text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] rounded-[10px] hover:bg-slate-50 transition-colors cursor-pointer inline-flex items-center justify-center active:scale-[0.98] disabled:opacity-50"
          >
            <span>Hủy</span>
          </button>

          <button
            type="button"
            onClick={() => saveEditRef.current()}
            disabled={updateMutation.isPending}
            className="h-[38px] min-[1680px]:h-[44px] min-w-[110px] min-[1680px]:min-w-[120px] px-3.5 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] text-white text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] rounded-[10px] shadow-[0px_6px_30px_0px_rgba(175,190,211,0.15)] transition-all cursor-pointer inline-flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {updateMutation.isPending ? (
              <Loader2 className="w-[18px] h-[18px] animate-spin text-white" />
            ) : (
              <FolderOpenIcon className="w-[18px] h-[18px] text-white" />
            )}
            <span>{updateMutation.isPending ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
          </button>
        </div>
      );
    } else if (member?.status === 'SUSPENDED' && isAdminPortal) {
      setHeaderRightContent(
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => router.push(backPath)}
            className="h-[38px] min-[1680px]:h-[44px] min-w-[80px] min-[1680px]:min-w-[84px] px-3.5 min-[1680px]:px-5 bg-white border border-[#CDD5DF] text-[#525252] text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] rounded-[10px] hover:bg-slate-50 transition-colors cursor-pointer inline-flex items-center justify-center active:scale-[0.98]"
          >
            <span>Hủy</span>
          </button>

          <button
            type="button"
            onClick={() => setIsUnlockModalOpen(true)}
            className="h-[38px] min-[1680px]:h-[44px] px-3.5 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] text-white text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] rounded-[10px] shadow-[0px_6px_30px_0px_rgba(175,190,211,0.15)] transition-all cursor-pointer inline-flex items-center gap-2 active:scale-[0.98]"
          >
            <UnlockKeyIcon className="w-[18px] h-[18px]" color="#FFFFFF" />
            <span>Mở khóa</span>
          </button>
        </div>
      );
    } else if (member?.status === 'INACTIVE') {
      setHeaderRightContent(
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => router.push(backPath)}
            className="h-[38px] min-[1680px]:h-[44px] px-3.5 min-[1680px]:px-5 bg-white border border-[#CDD5DF] text-[#525252] text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] rounded-[10px] hover:bg-slate-50 transition-colors cursor-pointer inline-flex items-center justify-center active:scale-[0.98]"
          >
            <span>Quay lại</span>
          </button>

          {isAdminPortal && (
            <button
              type="button"
              disabled={deleteMutation.isPending}
              onClick={() => setIsDeleteModalOpen(true)}
              className="h-[38px] min-[1680px]:h-[44px] px-3.5 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] text-white text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] rounded-[10px] shadow-[0px_6px_30px_0px_rgba(175,190,211,0.15)] transition-all cursor-pointer inline-flex items-center gap-2 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <TrashBinIcon className="w-[18px] h-[18px]" color="#FFFFFF" />
              <span>Xóa hội viên</span>
            </button>
          )}
        </div>
      );
    } else if (activeTab === 'overview') {
      setHeaderRightContent(
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => router.push(backPath)}
            className="h-[38px] min-[1680px]:h-[44px] px-3.5 min-[1680px]:px-5 bg-white border border-[#CDD5DF] text-[#525252] text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] rounded-[10px] hover:bg-slate-50 transition-colors cursor-pointer inline-flex items-center justify-center active:scale-[0.98]"
          >
            <span>Quay lại</span>
          </button>

          <button
            type="button"
            onClick={() => startEditRef.current()}
            className="h-[38px] min-[1680px]:h-[44px] px-3.5 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] text-white text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] rounded-[10px] shadow-[0px_6px_30px_0px_rgba(175,190,211,0.15)] transition-all cursor-pointer inline-flex items-center gap-2 active:scale-[0.98]"
          >
            <EditPencilIcon className="w-[18px] h-[18px]" color="#FFFFFF" />
            <span>Chỉnh sửa</span>
          </button>
        </div>
      );
    } else if (activeTab === 'packages') {
      setHeaderRightContent(
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => router.push(backPath)}
            className="h-[38px] min-[1680px]:h-[44px] px-3.5 min-[1680px]:px-5 bg-white border border-[#CDD5DF] text-[#525252] text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] rounded-[10px] hover:bg-slate-50 transition-colors cursor-pointer inline-flex items-center justify-center active:scale-[0.98]"
          >
            <span>Quay lại</span>
          </button>

          <button
            type="button"
            onClick={goToRegisterPackage}
            className="h-[38px] min-[1680px]:h-[44px] px-3.5 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] text-white text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] rounded-[10px] shadow-[0px_6px_30px_0px_rgba(175,190,211,0.15)] transition-all cursor-pointer inline-flex items-center gap-2 active:scale-[0.98]"
          >
            <Plus className="w-[18px] h-[18px] stroke-[2.5]" />
            <span>Đăng ký gói tập</span>
          </button>
        </div>
      );
    } else if (activeTab === 'biometrics') {
      setHeaderRightContent(
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => router.push(backPath)}
            className="h-[38px] min-[1680px]:h-[44px] px-3.5 min-[1680px]:px-5 bg-white border border-[#CDD5DF] text-[#525252] text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] rounded-[10px] hover:bg-slate-50 transition-colors cursor-pointer inline-flex items-center justify-center active:scale-[0.98]"
          >
            <span>Quay lại</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFaceModalOpen(true)}
            className="h-[38px] min-[1680px]:h-[44px] px-3.5 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] text-white text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] rounded-[10px] shadow-[0px_6px_30px_0px_rgba(175,190,211,0.15)] transition-all cursor-pointer inline-flex items-center gap-2 active:scale-[0.98]"
          >
            {member?.hasFaceEnrolled ? (
              <>
                <EditPencilIcon className="w-[18px] h-[18px]" color="#FFFFFF" />
                <span>Cập nhật FaceID</span>
              </>
            ) : (
              <>
                <Plus className="w-[18px] h-[18px] stroke-[2.5]" />
                <span>Thêm FaceID</span>
              </>
            )}
          </button>
        </div>
      );
    } else {
      setHeaderRightContent(
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => router.push(backPath)}
            className="h-[38px] min-[1680px]:h-[44px] px-3.5 min-[1680px]:px-5 bg-white border border-[#CDD5DF] text-[#525252] text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] rounded-[10px] hover:bg-slate-50 transition-colors cursor-pointer inline-flex items-center justify-center active:scale-[0.98]"
          >
            <span>Quay lại</span>
          </button>
        </div>
      );
    }

    return () => {
      setHeaderRightContent(null);
    };
  }, [activeTab, isEditing, updateMutation.isPending, deleteMutation.isPending, backPath, router, goToRegisterPackage, setHeaderRightContent, member?.hasFaceEnrolled, member?.memberCode, member?.status, isAdminPortal]);

  useEffect(() => {
    let tabToSelect: TabKey | null = null;
    let flashMsg: string | null = null;
    try {
      const sp = new URLSearchParams(window.location.search);
      const tabParam = sp.get('tab');
      if (
        tabParam === 'overview' ||
        tabParam === 'packages' ||
        tabParam === 'biometrics' ||
        tabParam === 'checkins' ||
        tabParam === 'transactions' ||
        tabParam === 'violations'
      ) {
        tabToSelect = tabParam;
      }
      flashMsg = sessionStorage.getItem('gymx_member_flash');
      if (flashMsg) {
        sessionStorage.removeItem('gymx_member_flash');
      }
    } catch {}

    if (!tabToSelect && !flashMsg) return;

    const timer = setTimeout(() => {
      if (tabToSelect) setActiveTab(tabToSelect);
      if (flashMsg) setToast({ type: 'success', message: flashMsg });
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const changeField = <K extends keyof UpdateMemberProfileRequest>(
    field: K,
    value: UpdateMemberProfileRequest[K]
  ) => {
    setHasEditedForm(true);
    setFormData((prev) => {
      const base = !hasEditedForm && member ? mapMemberToFormData(member) : prev;
      return { ...base, [field]: value };
    });
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleTabChange = (tab: TabKey) => {
    setActiveTab(tab);
    if (isEditing) {
      setIsEditing(false);
      setErrors({});
    }
  };

  if (isLoading) {
    return (
      <div className="w-full bg-white rounded-[12px] p-4 sm:p-6 min-[1680px]:p-8 border border-[#E2E8F0] shadow-xs min-[1680px]:min-h-[58vh] space-y-4 min-[1680px]:space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-7 w-44" />
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-28" />
            <Skeleton className="h-9 w-24" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-9 w-28 rounded-[8px]" />
          ))}
        </div>
        <div className="space-y-3 min-[1680px]:space-y-4 pt-2">
          <Skeleton className="h-4 w-40" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 min-[1680px]:gap-5">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-[38px] min-[1680px]:h-[42px] w-full rounded-[8px]" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (isError || !member) {
    return (
      <div className="w-full bg-white rounded-[12px] p-5 sm:p-6 min-[1680px]:p-8 border border-[#E2E8F0] shadow-xs flex flex-col justify-center">
        <ConnectionErrorState
          error={error}
          variant={!isError && !member ? 'not-found' : undefined}
          resourceLabel="hồ sơ hội viên"
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  return (
    <div className="w-full flex-1 flex flex-col min-h-full">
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

      <div
        className={`relative w-full flex-1 min-h-[calc(100vh-140px)] min-[1680px]:min-h-[calc(100vh-150px)] bg-white rounded-[12px] px-4 sm:px-5 min-[1680px]:px-8 pt-4 min-[1680px]:pt-6 border border-[#E2E8F0] shadow-xs overflow-visible flex flex-col ${
          activeTab === 'overview' ? 'pb-12 min-[1680px]:pb-20' : 'pb-8 min-[1680px]:pb-10'
        }`}
      >
        <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
          <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-8 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none pointer-events-none" />
          <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
            {isEditing ? 'Chỉnh sửa thông tin hội viên' : 'Chi tiết hội viên'}
          </h2>
        </div>

        <div className="w-full flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 my-3.5 min-[1680px]:my-5">
          <div className="flex flex-wrap items-center gap-1.5 min-[1680px]:gap-2 min-w-0 max-w-full">
            <button
              type="button"
              onClick={() => handleTabChange('overview')}
              className={`h-[32px] min-[1680px]:h-[36px] inline-flex items-center px-2.5 min-[1680px]:px-4 rounded-[7px] min-[1680px]:rounded-[8px] text-[12px] min-[1680px]:text-[13px] leading-4 min-[1680px]:leading-5 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'overview'
                  ? 'bg-[#064343] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] font-semibold'
                  : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#202939] hover:bg-slate-100 font-medium'
              }`}
            >
              Thông tin chung
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('packages')}
              className={`h-[32px] min-[1680px]:h-[36px] inline-flex items-center px-2.5 min-[1680px]:px-4 rounded-[7px] min-[1680px]:rounded-[8px] text-[12px] min-[1680px]:text-[13px] leading-4 min-[1680px]:leading-5 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'packages'
                  ? 'bg-[#064343] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] font-semibold'
                  : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#202939] hover:bg-slate-100 font-medium'
              }`}
            >
              Hợp đồng gói tập
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('checkins')}
              className={`h-[32px] min-[1680px]:h-[36px] inline-flex items-center px-2.5 min-[1680px]:px-4 rounded-[7px] min-[1680px]:rounded-[8px] text-[12px] min-[1680px]:text-[13px] leading-4 min-[1680px]:leading-5 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'checkins'
                  ? 'bg-[#064343] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] font-semibold'
                  : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#202939] hover:bg-slate-100 font-medium'
              }`}
            >
              Lịch sử Check-in
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('biometrics')}
              className={`h-[32px] min-[1680px]:h-[36px] inline-flex items-center px-2.5 min-[1680px]:px-4 rounded-[7px] min-[1680px]:rounded-[8px] text-[12px] min-[1680px]:text-[13px] leading-4 min-[1680px]:leading-5 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'biometrics'
                  ? 'bg-[#064343] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] font-semibold'
                  : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#202939] hover:bg-slate-100 font-medium'
              }`}
            >
              Sinh trắc &amp; Truy cập
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('transactions')}
              className={`h-[32px] min-[1680px]:h-[36px] inline-flex items-center px-2.5 min-[1680px]:px-4 rounded-[7px] min-[1680px]:rounded-[8px] text-[12px] min-[1680px]:text-[13px] leading-4 min-[1680px]:leading-5 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'transactions'
                  ? 'bg-[#064343] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] font-semibold'
                  : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#202939] hover:bg-slate-100 font-medium'
              }`}
            >
              Lịch sử Giao dịch
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('violations')}
              className={`h-[32px] min-[1680px]:h-[36px] inline-flex items-center px-2.5 min-[1680px]:px-4 rounded-[7px] min-[1680px]:rounded-[8px] text-[12px] min-[1680px]:text-[13px] leading-4 min-[1680px]:leading-5 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'violations'
                  ? 'bg-[#064343] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] font-semibold'
                  : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#202939] hover:bg-slate-100 font-medium'
              }`}
            >
              Vi phạm
            </button>
          </div>

          <div className="min-h-[32px] min-[1680px]:min-h-[36px] flex flex-wrap items-center gap-x-3.5 min-[1680px]:gap-x-5 gap-y-1.5 text-[12.5px] min-[1680px]:text-[14px] shrink-0">
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-[#64748B] font-medium">Ngày tham gia:</span>
              <span className="text-[#202939] font-medium tabular-nums">
                {formatDate(member.joinedAt)}
              </span>
            </div>

            <div className="hidden sm:block w-[1px] h-3.5 min-[1680px]:h-4 bg-[#E2E8F0]" />

            <div className="flex items-center gap-2 whitespace-nowrap">
              <span className="text-[#64748B] font-medium">Trạng thái:</span>
              <Badge variant={getMemberStatusBadgeVariant(member.status)}>
                {MEMBER_STATUS_LABELS[member.status] || member.status}
              </Badge>
            </div>
          </div>
        </div>

        {activeTab === 'overview' && (
          <OverviewTab
            member={member}
            isEditing={isEditing}
            formData={effectiveFormData}
            errors={errors}
            onChangeField={changeField}
          />
        )}

        {activeTab === 'packages' && (
          <div className="flex-1 flex flex-col space-y-3 min-[1680px]:space-y-4">
            <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5">
              <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                DANH SÁCH HỢP ĐỒNG GÓI TẬP
              </h4>
            </div>
            <MemberPackagesTable
              embedded
              lockedSearch={member.memberCode}
              onSelectPackage={(pkg: AdminMemberPackageSummaryDto) => setSelectedContractId(pkg.id)}
              onQuickAction={(action, pkg) => {
                const base = pathname.includes('/receptionist') ? '/receptionist' : '/admin';
                const routeMap: Record<string, string> = {
                  renew: `${base}/renewals?memberId=${member.id}&packageId=${pkg.id}`,
                  freeze: `${base}/freezes?memberId=${member.id}&packageId=${pkg.id}`,
                  transfer: `${base}/transfers?memberId=${member.id}&packageId=${pkg.id}`,
                };
                if (routeMap[action]) {
                  router.push(routeMap[action]);
                }
              }}
            />
          </div>
        )}

        {activeTab === 'checkins' && (
          <div className="flex-1 flex flex-col space-y-3 min-[1680px]:space-y-4">
            <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5">
              <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                LỊCH SỬ ĐI TẬP &amp; CHECK-IN
              </h4>
            </div>
            <CheckinHistoryTab memberId={member.id} />
          </div>
        )}

        {activeTab === 'transactions' && <TransactionHistoryTab memberId={member.id} />}

        {activeTab === 'biometrics' && (
          <div className="flex-1 flex flex-col space-y-4 min-[1680px]:space-y-6">
            <div className="border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5">
              <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                SINH TRẮC HỌC &amp; ĐỊNH DANH TRUY CẬP
              </h4>
            </div>
            {!hasFaceEnrolled && !isFaceLoading ? (
              <div className="flex-1 flex flex-col items-center justify-center">
                <TicketEmptyState
                  illustration="users"
                  size="sm"
                  title="Chưa có dữ liệu sinh trắc học"
                  subtitle="Hội viên chưa đăng ký khuôn mặt để check-in tự động."
                />
              </div>
            ) : (
              <DataTable
                columns={[
                  {
                    key: 'stt',
                    header: 'STT',
                    width: 'w-[5%]',
                    render: () => 1,
                  },
                  {
                    key: 'type',
                    header: 'Loại sinh trắc học',
                    width: 'w-[18%]',
                    truncate: true,
                    render: () => <span>Khuôn mặt FaceID</span>,
                  },
                  {
                    key: 'externalFaceId',
                    header: 'Mã định danh',
                    width: 'w-[15%]',
                    truncate: true,
                    render: () =>
                      faceDetail?.externalFaceId ? (
                        <span
                          className="text-[12.5px] min-[1680px]:text-[14px] font-normal text-[#202939] truncate block"
                          title={faceDetail.externalFaceId}
                        >
                          {faceDetail.externalFaceId}
                        </span>
                      ) : (
                        <span className="text-[#9EA5C0]">—</span>
                      ),
                  },
                  {
                    key: 'provider',
                    header: 'Hệ thống',
                    width: 'w-[11%]',
                    truncate: true,
                    render: () =>
                      faceDetail?.provider === 'FACE_PLUS_PLUS'
                        ? 'Face++ AI'
                        : faceDetail?.provider || 'Face++ AI',
                  },
                  {
                    key: 'enrolledByName',
                    header: 'Người đăng ký',
                    width: 'w-[14%]',
                    truncate: true,
                    render: () => faceDetail?.enrolledByName || 'Hệ thống',
                  },
                  {
                    key: 'enrolledAt',
                    header: 'Ngày đăng ký',
                    width: 'w-[13%]',
                    className: 'whitespace-nowrap',
                    render: () =>
                      faceDetail?.enrolledAt ? formatDateTime(faceDetail.enrolledAt) : '—',
                  },
                  {
                    key: 'updatedAt',
                    header: 'Cập nhật gần nhất',
                    width: 'w-[13%]',
                    className: 'whitespace-nowrap',
                    render: () =>
                      faceDetail?.updatedAt
                        ? formatDateTime(faceDetail.updatedAt)
                        : faceDetail?.enrolledAt
                        ? formatDateTime(faceDetail.enrolledAt)
                        : '—',
                  },
                  {
                    key: 'status',
                    header: 'Tình trạng',
                    width: 'w-[11%]',
                    render: () => {
                      const isActiveFace = (faceDetail?.status || 'ACTIVE').toUpperCase() === 'ACTIVE';
                      return (
                        <span
                          className={`inline-flex items-center gap-1.5 min-[1680px]:gap-2 max-w-full overflow-hidden text-[12.5px] min-[1680px]:text-[13.5px] font-medium whitespace-nowrap ${
                            isActiveFace ? 'text-[#064343]' : 'text-[#F97316]'
                          }`}
                          title={isActiveFace ? 'Đang hoạt động' : 'Ngưng hoạt động'}
                        >
                          <span
                            className={`w-2 h-2 min-[1680px]:w-2.5 min-[1680px]:h-2.5 rounded-full shrink-0 ${
                              isActiveFace ? 'bg-[#064343]' : 'bg-[#F97316]'
                            }`}
                          />
                          <span className="truncate min-w-0 flex-1">{isActiveFace ? 'Đang hoạt động' : 'Ngưng hoạt động'}</span>
                        </span>
                      );
                    },
                  },
                ] satisfies ColumnDef<{ id: string }>[]}
                data={[{ id: member.id }]}
                keyExtractor={(item) => item.id}
                isLoading={isFaceLoading}
              />
            )}
          </div>
        )}

        {activeTab === 'violations' && (
          <MemberViolationsTab
            memberId={member.id}
            canReview={!pathname.includes('/receptionist')}
            onSuccessFeedback={(msg) => setToast({ type: 'success', message: msg })}
            onErrorFeedback={(msg) => setToast({ type: 'error', message: msg })}
          />
        )}
      </div>

      <MemberPackageDetailSlidePanel
        packageId={selectedContractId}
        isOpen={Boolean(selectedContractId)}
        onClose={() => setSelectedContractId(null)}
        onNavigateAction={(action, pkg) => {
          const base = pathname.includes('/receptionist') ? '/receptionist' : '/admin';
          const routeMap: Record<string, string> = {
            renew: `${base}/renewals?memberId=${member.id}&packageId=${pkg.id}`,
            freeze: `${base}/freezes?memberId=${member.id}&packageId=${pkg.id}`,
            transfer: `${base}/transfers?memberId=${member.id}&packageId=${pkg.id}`,
            cancel: `${base}/cancellations?memberId=${member.id}&packageId=${pkg.id}`,
          };
          setSelectedContractId(null);
          if (routeMap[action]) {
            router.push(routeMap[action]);
          }
        }}
      />

      <RenewPackageModal
        open={isRenewModalOpen}
        pkg={selectedPackage}
        memberName={member.fullName}
        memberCode={member.memberCode}
        onClose={() => {
          setIsRenewModalOpen(false);
          setSelectedPackage(null);
        }}
        onSubmit={async (payload) => {
          const res = await renewMutation.mutateAsync(payload);
          return res?.data;
        }}
        onPaymentSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['admin-member', memberId] });
          queryClient.invalidateQueries({ queryKey: ['admin-member-packages', memberId] });
          queryClient.invalidateQueries({ queryKey: ['admin-member-transactions', memberId] });
          setToast({ type: 'success', message: 'Thanh toán và gia hạn gói tập thành công' });
        }}
        isLoading={renewMutation.isPending}
      />

      <FreezePackageModal
        open={isSuspendModalOpen}
        pkg={selectedPackage}
        onClose={() => {
          setIsSuspendModalOpen(false);
          setSelectedPackage(null);
        }}
        onSubmit={async (payload) => {
          await suspendMutation.mutateAsync(payload);
        }}
        isLoading={suspendMutation.isPending}
      />

      <TransferPackageModal
        open={isTransferModalOpen}
        pkg={selectedPackage}
        currentMemberId={member.id}
        onClose={() => {
          setIsTransferModalOpen(false);
          setSelectedPackage(null);
        }}
        onSubmit={async (payload) => {
          await transferMutation.mutateAsync(payload);
        }}
        isLoading={transferMutation.isPending}
      />

      <MemberFaceEnrollmentModal
        isOpen={isFaceModalOpen}
        onClose={() => setIsFaceModalOpen(false)}
        isUpdate={Boolean(member?.hasFaceEnrolled)}
        member={
          member
            ? {
                id: member.id,
                memberCode: member.memberCode,
                fullName: member.fullName,
                avatarUrl: member.avatarUrl,
              }
            : null
        }
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['admin-member', memberId] });
          queryClient.invalidateQueries({ queryKey: ['admin-member-face', memberId] });
          queryClient.invalidateQueries({ queryKey: ['admin-members'] });
          setToast({
            type: 'success',
            message: member?.hasFaceEnrolled
              ? 'Cập nhật khuôn mặt (FaceID) thành công'
              : 'Đăng ký khuôn mặt (FaceID) thành công',
          });
        }}
      />

      {member && isUnlockModalOpen && (
        <UnlockMemberDialog
          key={`${member.id}-${member.violationSuspendedUntil ?? 'none'}`}
          isOpen={isUnlockModalOpen}
          member={member}
          isSubmitting={unlockMutation.isPending}
          onClose={() => setIsUnlockModalOpen(false)}
          onConfirm={async (effectiveDate) => {
            await unlockMutation.mutateAsync(effectiveDate);
          }}
        />
      )}

      {member && (
        <ConfirmDialog
          isOpen={isDeleteModalOpen}
          size="sm"
          onClose={() => {
            if (deleteMutation.isPending) return;
            setIsDeleteModalOpen(false);
          }}
          onConfirm={() => {
            deleteMutation.mutate();
          }}
          state="delete"
          title="Xác nhận xóa hội viên"
          description={
            <span>
              Bạn có chắc muốn xóa hội viên{' '}
              <span className="text-[#064343] font-medium">
                &quot;{member.fullName} ({member.memberCode})&quot;
              </span>{' '}
              chứ? Hành động này sẽ khóa tài khoản và không thể hoàn tác nếu không có gói hoạt động.
            </span>
          }
          confirmText="Xác nhận xóa"
          cancelText="Hủy bỏ"
          isLoading={deleteMutation.isPending}
        />
      )}
    </div>
  );
}

export default MemberDetailPage;
