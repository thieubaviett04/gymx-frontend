'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useRouter } from '@/i18n/routing';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus } from 'lucide-react';
import { adminMemberService } from '@/lib/api';
import { useUiStore } from '@/lib/store/uiStore';
import { Alert, Badge } from '@/components/ui';
import { EditPencilIcon } from '@/components/ui/icons';
import { ConnectionErrorState } from '@/components/shared';
import { formatDateTime } from '@/lib/utils';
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
  PackagesTab,
  CheckinHistoryTab,
  TransactionHistoryTab,
} from './tabs';
import {
  EditMemberModal,
  RegisterPackageModal,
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
  const queryClient = useQueryClient();
  const setHeaderRightContent = useUiStore((s) => s.setHeaderRightContent);

  const memberId = propId || (params?.id as string);

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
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
      setIsEditModalOpen(false);
      setToast({ type: 'success', message: 'Cập nhật thông tin hội viên thành công' });
    },
    onError: (err: any) => {
      setToast({
        type: 'error',
        message: err?.response?.data?.message || 'Có lỗi xảy ra khi cập nhật thông tin',
      });
    },
  });

  const renewMutation = useMutation({
    mutationFn: (payload: RenewPackageRequest) =>
      adminMemberService.renewPackage(memberId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-member', memberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages', memberId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-transactions', memberId] });
      setIsRenewModalOpen(false);
      setSelectedPackage(null);
      setToast({ type: 'success', message: 'Gia hạn gói tập thành công' });
    },
    onError: (err: any) => {
      setToast({
        type: 'error',
        message: err?.response?.data?.message || 'Có lỗi xảy ra khi gia hạn gói tập',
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
    onError: (err: any) => {
      setToast({
        type: 'error',
        message: err?.response?.data?.message || 'Có lỗi xảy ra khi bảo lưu gói tập',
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
    onError: (err: any) => {
      setToast({
        type: 'error',
        message: err?.response?.data?.message || 'Có lỗi xảy ra khi khôi phục gói tập',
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
    onError: (err: any) => {
      setToast({
        type: 'error',
        message: err?.response?.data?.message || 'Có lỗi xảy ra khi chuyển nhượng gói tập',
      });
    },
  });

  useEffect(() => {
    setHeaderRightContent(
      <div className="hidden lg:flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.push(typeof window !== 'undefined' && window.location.pathname.includes('/receptionist') ? '/receptionist/members' : '/admin/members')}
          className="h-[40px] px-4 bg-white border border-[#CDD5DF] text-[#525252] text-[13px] font-medium rounded-[8px] hover:bg-slate-50 transition-colors cursor-pointer inline-flex items-center justify-center active:scale-[0.98]"
        >
          <span>Quay lại</span>
        </button>

        <button
          type="button"
          onClick={() => setIsEditModalOpen(true)}
          className="h-[40px] px-4 bg-white border border-[#CDD5DF] hover:bg-slate-50 text-[#011010] text-[13px] font-medium rounded-[8px] transition-all cursor-pointer inline-flex items-center gap-2 active:scale-[0.98]"
        >
          <EditPencilIcon className="w-4 h-4" color="#011010" />
          <span>Chỉnh sửa</span>
        </button>

        <button
          type="button"
          onClick={() => setIsRegisterModalOpen(true)}
          className="h-[40px] px-4 bg-[#064343] hover:bg-[#053737] text-white text-[13px] font-medium rounded-[8px] shadow-xs transition-all cursor-pointer inline-flex items-center gap-2 active:scale-[0.98]"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Đăng ký gói tập</span>
        </button>
      </div>
    );

    return () => {
      setHeaderRightContent(null);
    };
  }, [router, setHeaderRightContent]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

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
        <div className="fixed top-3.5 md:top-4 left-1/2 lg:left-[calc(50%+130px)] -translate-x-1/2 z-[100] max-w-[500px] w-auto pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200">
          <Alert
            size="sm"
            variant={toast.type === 'success' ? 'success' : 'danger'}
            onClose={() => setToast(null)}
            className="w-auto min-w-[280px] max-w-[500px] shadow-[0px_8px_24px_rgba(0,0,0,0.15)] border border-[#E5E5E5] bg-white"
          >
            <p className="text-[13px] font-normal text-[#202939] leading-snug whitespace-nowrap">
              {toast.message}
            </p>
          </Alert>
        </div>
      )}

      <div className="relative w-full flex-1 bg-white rounded-[12px] p-6 sm:p-[28px_32px] border border-[#E2E8F0] shadow-xs overflow-hidden flex flex-col min-h-[calc(100vh-140px)]">
        <div className="absolute left-0 top-7 w-[4px] h-6 bg-[#064343] rounded-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#F1F5F9]">
          <div className="flex items-center">
            <h2 className="text-[18px] sm:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
              Chi tiết hội viên
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => router.push(typeof window !== 'undefined' && window.location.pathname.includes('/receptionist') ? '/receptionist/members' : '/admin/members')}
              className="h-[36px] sm:h-[40px] px-3.5 sm:px-4 bg-white border border-[#CDD5DF] text-[#525252] text-[13px] font-medium rounded-[8px] hover:bg-slate-50 transition-colors inline-flex items-center justify-center active:scale-[0.98]"
            >
              <span>Quay lại</span>
            </button>
            <button
              type="button"
              onClick={() => setIsEditModalOpen(true)}
              className="h-[36px] sm:h-[40px] px-3.5 sm:px-4 bg-white border border-[#CDD5DF] hover:bg-slate-50 text-[#011010] text-[13px] font-medium rounded-[8px] transition-all inline-flex items-center gap-1.5 active:scale-[0.98]"
            >
              <EditPencilIcon className="w-4 h-4" color="#011010" />
              <span>Chỉnh sửa</span>
            </button>
            <button
              type="button"
              onClick={() => setIsRegisterModalOpen(true)}
              className="h-[36px] sm:h-[40px] px-3.5 sm:px-4 bg-[#064343] hover:bg-[#053737] text-white text-[13px] font-medium rounded-[8px] shadow-xs transition-all inline-flex items-center gap-1.5 active:scale-[0.98]"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Đăng ký gói tập</span>
            </button>
          </div>
        </div>

        <div className="w-full flex flex-col xl:flex-row xl:items-center justify-between gap-4 my-6">
          <div className="flex items-center gap-2 overflow-x-auto shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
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
              onClick={() => setActiveTab('packages')}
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
              onClick={() => setActiveTab('checkins')}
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
              onClick={() => setActiveTab('transactions')}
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
              <span className="text-[#64748B] font-medium text-[14px]">Mã hội viên:</span>
              <span className="font-semibold text-[14px] text-[#064343]">
                {member.memberCode}
              </span>
            </div>

            <div className="hidden sm:block w-[1px] h-4 bg-[#E2E8F0]" />

            <div className="flex items-center gap-1.5">
              <span className="text-[#64748B] font-medium text-[14px]">Số điện thoại:</span>
              <span className="text-[#202939] font-medium text-[14px]">
                {member.phoneNumber || '—'}
              </span>
            </div>

            <div className="hidden sm:block w-[1px] h-4 bg-[#E2E8F0]" />

            <div className="flex items-center gap-1.5">
              <span className="text-[#64748B] font-medium text-[14px]">Ngày tham gia:</span>
              <span className="text-[#202939] font-medium text-[14px]">
                {formatDateTime(member.joinedAt)}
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

        {activeTab === 'overview' && <OverviewTab member={member} />}

        {activeTab === 'packages' && (
          <PackagesTab
            memberId={member.id}
            memberName={member.fullName}
            memberCode={member.memberCode}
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
            onRegister={() => setIsRegisterModalOpen(true)}
          />
        )}

        {activeTab === 'checkins' && <CheckinHistoryTab memberId={member.id} />}

        {activeTab === 'transactions' && <TransactionHistoryTab memberId={member.id} />}
      </div>

      <EditMemberModal
        open={isEditModalOpen}
        member={member}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={async (payload) => {
          await updateMutation.mutateAsync(payload);
        }}
        isLoading={updateMutation.isPending}
      />

      <RegisterPackageModal
        open={isRegisterModalOpen}
        memberId={member.id}
        memberName={member.fullName}
        memberCode={member.memberCode}
        onClose={() => setIsRegisterModalOpen(false)}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['admin-member', memberId] });
          queryClient.invalidateQueries({ queryKey: ['admin-member-packages', memberId] });
          queryClient.invalidateQueries({ queryKey: ['admin-member-transactions', memberId] });
          setIsRegisterModalOpen(false);
          setToast({ type: 'success', message: 'Đăng ký gói tập mới thành công' });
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
          await renewMutation.mutateAsync(payload);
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
