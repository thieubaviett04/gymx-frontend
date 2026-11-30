'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
import { useRouter, usePathname } from '@/i18n/routing';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus } from 'lucide-react';
import { adminMemberService } from '@/lib/api';
import { useUiStore } from '@/lib/store/uiStore';
import { Alert, Badge } from '@/components/ui';
import { EditPencilIcon, FolderOpenIcon } from '@/components/ui/icons';
import { ConnectionErrorState } from '@/components/shared';
import { formatDate } from '@/lib/utils';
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
  PackagesTab,
  CheckinHistoryTab,
  TransactionHistoryTab,
} from './tabs';
import {
  RenewPackageModal,
  FreezePackageModal,
  TransferPackageModal,
} from './modals';

type TabKey = 'overview' | 'packages' | 'checkins' | 'transactions';

interface MemberDetailPageProps {
  id?: string;
}

export function MemberDetailPage({ id: propId }: MemberDetailPageProps) {
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname() || '';
  const queryClient = useQueryClient();
  const setHeaderRightContent = useUiStore((s) => s.setHeaderRightContent);

  const memberId = propId || (params?.id as string);
  const backPath = pathname.includes('/receptionist')
    ? '/receptionist/members'
    : '/admin/members';

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<UpdateMemberProfileRequest>({});
  const [errors, setErrors] = useState<MemberOverviewErrors>({});
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const registerPackagePath = pathname.includes('/receptionist')
    ? '/receptionist/register-package'
    : '/admin/register-package';

  const goToRegisterPackage = useCallback(() => {
    router.push(`${registerPackagePath}?memberId=${memberId}`);
  }, [router, registerPackagePath, memberId]);
  const [selectedPackage, setSelectedPackage] = useState<MemberPackageDetail | null>(null);
  const [isRenewModalOpen, setIsRenewModalOpen] = useState(false);
  const [isSuspendModalOpen, setIsSuspendModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);

  const {
    data: memberRes,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['admin-member', memberId],
    queryFn: () => adminMemberService.byId(memberId),
    enabled: !!memberId,
  });

  const member: MemberDetail | undefined = memberRes?.data;

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateMemberProfileRequest) =>
      adminMemberService.update(memberId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-member', memberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-members'] });
      setIsEditing(false);
      setErrors({});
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

  const reinstateMutation = useMutation({
    mutationFn: (packageId: string) =>
      adminMemberService.reinstatePackage(memberId, packageId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-member', memberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages', memberId] });
      setToast({ type: 'success', message: 'Khôi phục gói tập thành công' });
    },
    onError: (err: unknown) => {
      setToast({
        type: 'error',
        message: getErrorMessage(err) || 'Có lỗi xảy ra khi khôi phục gói tập',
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

  const startEdit = useCallback(() => {
    if (!member) return;
    setFormData({
      fullName: member.fullName || '',
      phoneNumber: member.phoneNumber || '',
      dateOfBirth: member.dateOfBirth ? member.dateOfBirth.split('T')[0] : '',
      gender: member.gender || '',
      address: member.address || '',
      emergencyContactName: member.emergencyContactName || '',
      emergencyContactPhone: member.emergencyContactPhone || '',
      healthNote: member.healthNote || '',
    });
    setErrors({});
    setIsEditing(true);
  }, [member]);

  const cancelEdit = useCallback(() => {
    setIsEditing(false);
    setErrors({});
  }, []);

  const saveEdit = useCallback(() => {
    const newErrors: MemberOverviewErrors = {};
    if (!formData.fullName?.trim()) {
      newErrors.fullName = 'Họ và tên hội viên không được để trống.';
    }
    if (formData.phoneNumber?.trim() && !/^0\d{9}$/.test(formData.phoneNumber.trim())) {
      newErrors.phoneNumber = 'Số điện thoại phải gồm 10 chữ số bắt đầu bằng 0.';
    }
    if (
      formData.emergencyContactPhone?.trim() &&
      !/^0\d{9}$/.test(formData.emergencyContactPhone.trim())
    ) {
      newErrors.emergencyContactPhone = 'Số điện thoại liên hệ khẩn cấp không hợp lệ.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    updateMutation.mutate({
      fullName: formData.fullName?.trim(),
      phoneNumber: formData.phoneNumber?.trim() || undefined,
      dateOfBirth: formData.dateOfBirth || undefined,
      gender: formData.gender || undefined,
      address: formData.address?.trim() || undefined,
      emergencyContactName: formData.emergencyContactName?.trim() || undefined,
      emergencyContactPhone: formData.emergencyContactPhone?.trim() || undefined,
      healthNote: formData.healthNote?.trim() || undefined,
    });
  }, [formData, updateMutation]);

  const startEditRef = useRef(startEdit);
  startEditRef.current = startEdit;

  const cancelEditRef = useRef(cancelEdit);
  cancelEditRef.current = cancelEdit;

  const saveEditRef = useRef(saveEdit);
  saveEditRef.current = saveEdit;

  useEffect(() => {
    if (activeTab === 'overview' && isEditing) {
      setHeaderRightContent(
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => cancelEditRef.current()}
            disabled={updateMutation.isPending}
            className="h-[40px] 2xl:h-[44px] min-w-[84px] px-4 2xl:px-5 bg-white border border-[#CDD5DF] text-[#525252] text-[13.5px] 2xl:text-[14px] font-normal leading-[20px] rounded-[10px] hover:bg-slate-50 transition-colors cursor-pointer inline-flex items-center justify-center active:scale-[0.98] disabled:opacity-50"
          >
            <span>Hủy</span>
          </button>

          <button
            type="button"
            onClick={() => saveEditRef.current()}
            disabled={updateMutation.isPending}
            className="h-[40px] 2xl:h-[44px] min-w-[120px] px-4 2xl:px-5 bg-[#064343] hover:bg-[#053737] text-white text-[13.5px] 2xl:text-[14px] font-normal leading-[20px] rounded-[10px] shadow-[0px_6px_30px_0px_rgba(175,190,211,0.15)] transition-all cursor-pointer inline-flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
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
    } else if (activeTab === 'overview') {
      setHeaderRightContent(
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => router.push(backPath)}
            className="h-[40px] 2xl:h-[44px] px-4 2xl:px-5 bg-white border border-[#CDD5DF] text-[#525252] text-[13.5px] 2xl:text-[14px] font-normal leading-[20px] rounded-[10px] hover:bg-slate-50 transition-colors cursor-pointer inline-flex items-center justify-center active:scale-[0.98]"
          >
            <span>Quay lại</span>
          </button>

          <button
            type="button"
            onClick={() => startEditRef.current()}
            className="h-[40px] 2xl:h-[44px] px-4 2xl:px-5 bg-[#064343] hover:bg-[#053737] text-white text-[13.5px] 2xl:text-[14px] font-normal leading-[20px] rounded-[10px] shadow-[0px_6px_30px_0px_rgba(175,190,211,0.15)] transition-all cursor-pointer inline-flex items-center gap-2 active:scale-[0.98]"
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
            className="h-[40px] 2xl:h-[44px] px-4 2xl:px-5 bg-white border border-[#CDD5DF] text-[#525252] text-[13.5px] 2xl:text-[14px] font-normal leading-[20px] rounded-[10px] hover:bg-slate-50 transition-colors cursor-pointer inline-flex items-center justify-center active:scale-[0.98]"
          >
            <span>Quay lại</span>
          </button>

          <button
            type="button"
            onClick={goToRegisterPackage}
            className="h-[40px] 2xl:h-[44px] px-4 2xl:px-5 bg-[#064343] hover:bg-[#053737] text-white text-[13.5px] 2xl:text-[14px] font-normal leading-[20px] rounded-[10px] shadow-[0px_6px_30px_0px_rgba(175,190,211,0.15)] transition-all cursor-pointer inline-flex items-center gap-2 active:scale-[0.98]"
          >
            <Plus className="w-[18px] h-[18px] stroke-[2.5]" />
            <span>Đăng ký gói tập</span>
          </button>
        </div>
      );
    } else {
      setHeaderRightContent(
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => router.push(backPath)}
            className="h-[40px] 2xl:h-[44px] px-4 2xl:px-5 bg-white border border-[#CDD5DF] text-[#525252] text-[13.5px] 2xl:text-[14px] font-normal leading-[20px] rounded-[10px] hover:bg-slate-50 transition-colors cursor-pointer inline-flex items-center justify-center active:scale-[0.98]"
          >
            <span>Quay lại</span>
          </button>
        </div>
      );
    }

    return () => {
      setHeaderRightContent(null);
    };
  }, [activeTab, isEditing, updateMutation.isPending, backPath, router, goToRegisterPackage, setHeaderRightContent]);

  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const tabParam = sp.get('tab');
      if (
        tabParam === 'overview' ||
        tabParam === 'packages' ||
        tabParam === 'checkins' ||
        tabParam === 'transactions'
      ) {
        setActiveTab(tabParam);
      }
      const flashMsg = sessionStorage.getItem('gymx_member_flash');
      if (flashMsg) {
        sessionStorage.removeItem('gymx_member_flash');
        setToast({ type: 'success', message: flashMsg });
      }
    } catch {}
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
    setFormData((prev) => ({ ...prev, [field]: value }));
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
      <div className="w-full bg-white rounded-[12px] p-8 border border-[#E2E8F0] shadow-xs flex flex-col items-center justify-center min-h-[460px] gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-[#064343]" />
        <p className="text-[14px] text-[#64748B]">Đang tải thông tin chi tiết hội viên...</p>
      </div>
    );
  }

  if (isError || !member) {
    return (
      <div className="w-full bg-white rounded-[12px] p-8 border border-[#E2E8F0] shadow-xs min-h-[460px] flex flex-col justify-center">
        <ConnectionErrorState onRetry={() => refetch()} />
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

      <div className="relative w-full flex-1 bg-white rounded-[12px] p-5 sm:p-6 2xl:p-[28px_32px] border border-[#E2E8F0] shadow-xs overflow-hidden flex flex-col min-h-[calc(100vh-140px)]">
        <div className="absolute left-0 top-6 2xl:top-7 w-[4px] h-6 bg-[#064343] rounded-none" />

        <div className="flex items-center">
          <h2 className="text-[18px] 2xl:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
            {isEditing ? 'Chỉnh sửa thông tin hội viên' : 'Chi tiết hội viên'}
          </h2>
        </div>

        <div className="w-full flex flex-col xl:flex-row xl:items-center justify-between gap-4 my-6">
          <div className="flex items-center gap-2 overflow-x-auto shrink-0">
            <button
              type="button"
              onClick={() => handleTabChange('overview')}
              className={`px-4 py-2 rounded-[8px] text-[13px] leading-5 font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'overview'
                  ? 'bg-[#064343] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)]'
                  : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#202939] hover:bg-slate-100 font-medium'
              }`}
            >
              Thông tin chung
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('packages')}
              className={`px-4 py-2 rounded-[8px] text-[13px] leading-5 font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'packages'
                  ? 'bg-[#064343] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)]'
                  : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#202939] hover:bg-slate-100 font-medium'
              }`}
            >
              Gói tập &amp; Thẻ
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('checkins')}
              className={`px-4 py-2 rounded-[8px] text-[13px] leading-5 font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'checkins'
                  ? 'bg-[#064343] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)]'
                  : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#202939] hover:bg-slate-100 font-medium'
              }`}
            >
              Lịch sử Check-in
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('transactions')}
              className={`px-4 py-2 rounded-[8px] text-[13px] leading-5 font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'transactions'
                  ? 'bg-[#064343] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)]'
                  : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#202939] hover:bg-slate-100 font-medium'
              }`}
            >
              Lịch sử Giao dịch
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px] justify-start xl:justify-end shrink-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[#64748B] font-medium text-[14px]">Ngày tham gia:</span>
              <span className="text-[#202939] font-medium text-[14px]">
                {formatDate(member.joinedAt)}
              </span>
            </div>

            <div className="hidden sm:block w-[1px] h-4 bg-[#E2E8F0]" />

            <div className="flex items-center gap-2">
              <span className="text-[#64748B] font-medium text-[14px]">Trạng thái:</span>
              <Badge
                variant={getMemberStatusBadgeVariant(member.status)}
                className="text-[13px] font-normal leading-[18px] px-3 py-[4px] rounded-[6px]"
              >
                {MEMBER_STATUS_LABELS[member.status] || member.status}
              </Badge>
            </div>
          </div>
        </div>

        {activeTab === 'overview' && (
          <OverviewTab
            member={member}
            isEditing={isEditing}
            formData={formData}
            errors={errors}
            onChangeField={changeField}
          />
        )}

        {activeTab === 'packages' && (
          <PackagesTab
            memberId={member.id}
            memberName={member.fullName}
            memberCode={member.memberCode}
            hideHeader
            onRenew={(pkg) => {
              setSelectedPackage(pkg);
              setIsRenewModalOpen(true);
            }}
            onSuspend={(pkg) => {
              setSelectedPackage(pkg);
              setIsSuspendModalOpen(true);
            }}
            onReinstate={(pkg) => reinstateMutation.mutate(pkg.id)}
            onTransfer={(pkg) => {
              setSelectedPackage(pkg);
              setIsTransferModalOpen(true);
            }}
            onRegister={goToRegisterPackage}
          />
        )}

        {activeTab === 'checkins' && <CheckinHistoryTab memberId={member.id} />}

        {activeTab === 'transactions' && <TransactionHistoryTab memberId={member.id} />}
      </div>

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
    </div>
  );
}

export default MemberDetailPage;
