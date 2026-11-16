'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, RefreshCw, SnowflakeIcon, ArrowRightLeft, Plus, Package as PackageIcon } from 'lucide-react';
import { adminMemberService } from '@/lib/api';
import { Badge } from '@/components/ui';
import { ConnectionErrorState } from '@/components/shared';
import {
  MEMBER_PACKAGE_STATUS_LABELS,
  getMemberPackageStatusBadgeVariant,
  type MemberPackageDetail,
} from '@/types/member';
import { formatDate, formatSalaryNumber } from '@/lib/utils';
import { RegisterPackageModal } from '../modals/RegisterPackageModal';

interface PackagesTabProps {
  memberId: string;
  memberName?: string;
  memberCode?: string;
  onRenew: (pkg: MemberPackageDetail) => void;
  onSuspend: (pkg: MemberPackageDetail) => void;
  onReinstate: (pkg: MemberPackageDetail) => void;
  onTransfer: (pkg: MemberPackageDetail) => void;
  onRegister?: () => void;
}

export function PackagesTab({
  memberId,
  memberName,
  memberCode,
  onRenew,
  onSuspend,
  onReinstate,
  onTransfer,
  onRegister,
}: PackagesTabProps) {
  const queryClient = useQueryClient();
  const [isInternalRegisterOpen, setIsInternalRegisterOpen] = useState(false);

  const { data: res, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-member-packages', memberId],
    queryFn: () => adminMemberService.packages(memberId),
    enabled: !!memberId,
  });

  const packages: MemberPackageDetail[] = res?.data ?? [];

  const handleOpenRegister = () => {
    if (onRegister) {
      onRegister();
    } else {
      setIsInternalRegisterOpen(true);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[220px] gap-3">
        <Loader2 className="w-6 h-6 animate-spin text-[#064343]" />
        <p className="text-[13px] text-[#64748B]">Đang tải danh sách gói tập...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-[220px] flex flex-col justify-center">
        <ConnectionErrorState onRetry={() => refetch()} />
      </div>
    );
  }

  if (packages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[260px] p-8 text-center bg-[#F8FAFC] rounded-[12px] border border-dashed border-[#CBD5E1]">
        <div className="w-12 h-12 rounded-full bg-[#064343]/10 text-[#064343] flex items-center justify-center mb-3">
          <PackageIcon className="w-6 h-6" />
        </div>
        <h4 className="text-[15px] font-bold text-[#011010]">Hội viên chưa có gói tập nào</h4>
        <p className="text-[13px] text-[#64748B] max-w-sm mt-1 mb-5">
          Đăng ký gói tập mới ngay để kích hoạt quyền vào phòng tập và phân bổ buổi tập cho hội viên.
        </p>
        <button
          type="button"
          onClick={handleOpenRegister}
          className="h-[40px] px-5 bg-[#064343] hover:bg-[#053737] text-white text-[13px] font-semibold rounded-[8px] inline-flex items-center gap-2 transition-all shadow-xs cursor-pointer active:scale-[0.98]"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Đăng ký gói tập ngay</span>
        </button>

        <RegisterPackageModal
          open={isInternalRegisterOpen}
          memberId={memberId}
          memberName={memberName}
          memberCode={memberCode}
          onClose={() => setIsInternalRegisterOpen(false)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['admin-member', memberId] });
            queryClient.invalidateQueries({ queryKey: ['admin-member-packages', memberId] });
            queryClient.invalidateQueries({ queryKey: ['admin-member-transactions', memberId] });
            setIsInternalRegisterOpen(false);
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-2">
          <h3 className="text-[15px] font-bold text-[#011010]">Gói tập của hội viên</h3>
          <span className="text-[12px] bg-slate-100 text-slate-700 font-bold px-2.5 py-0.5 rounded-full border border-slate-200">
            {packages.length}
          </span>
        </div>

        <button
          type="button"
          onClick={handleOpenRegister}
          className="h-[38px] px-4 bg-[#064343] hover:bg-[#053737] text-white text-[13px] font-semibold rounded-[8px] inline-flex items-center gap-2 transition-all shadow-xs cursor-pointer active:scale-[0.98]"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Đăng ký gói tập</span>
        </button>
      </div>

      <div className="flex flex-col gap-3.5">
        {packages.map((pkg) => {
          const isActive = pkg.status === 'ACTIVE';
          const isFrozen = pkg.status === 'FROZEN';
          return (
            <div
              key={pkg.id}
              className="border border-[#E2E8F0] rounded-[12px] p-5 bg-white hover:border-[#064343]/30 transition-colors shadow-xs"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
                <div className="flex flex-col gap-1">
                  <span className="text-[15px] font-bold text-[#011010]">{pkg.packageName}</span>
                  <span className="text-[12px] text-[#64748B] font-mono">{pkg.packageCode}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge
                    variant={getMemberPackageStatusBadgeVariant(pkg.status)}
                    className="text-[12px] font-normal px-2.5 py-[3px] rounded-[6px]"
                  >
                    {MEMBER_PACKAGE_STATUS_LABELS[pkg.status as keyof typeof MEMBER_PACKAGE_STATUS_LABELS] || pkg.status}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[11px] text-[#64748B] uppercase tracking-wide font-medium">Bắt đầu</span>
                  <span className="text-[13px] font-medium text-[#202939]">{formatDate(pkg.startDate)}</span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[11px] text-[#64748B] uppercase tracking-wide font-medium">Kết thúc</span>
                  <span className="text-[13px] font-semibold text-[#202939]">{formatDate(pkg.endDate)}</span>
                </div>
                {pkg.totalSessions !== null && pkg.totalSessions !== undefined && (
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[11px] text-[#64748B] uppercase tracking-wide font-medium">Buổi tập</span>
                    <span className="text-[13px] font-medium text-[#202939]">
                      {pkg.usedSessions ?? 0} / {pkg.totalSessions} buổi
                    </span>
                  </div>
                )}
                <div className="flex flex-col gap-0.5">
                  <span className="text-[11px] text-[#64748B] uppercase tracking-wide font-medium">Giá gói</span>
                  <span className="text-[13px] font-extrabold text-[#064343]">{formatSalaryNumber(pkg.price)} ₫</span>
                </div>
              </div>

              {isFrozen && pkg.frozenFrom && (
                <div className="mb-4 px-3 py-2 bg-blue-50 rounded-[8px] border border-blue-100">
                  <p className="text-[12px] text-blue-700">
                    Đang bảo lưu từ {formatDate(pkg.frozenFrom)}
                    {pkg.frozenUntil ? ` đến ${formatDate(pkg.frozenUntil)}` : ''} — {pkg.freezeReason || ''}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#F1F5F9]">
                {(isActive || isFrozen) && (
                  <button
                    type="button"
                    onClick={() => onRenew(pkg)}
                    className="h-[34px] px-3.5 bg-[#064343] hover:bg-[#053737] text-white text-[12px] font-normal rounded-[8px] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Gia hạn</span>
                  </button>
                )}
                {isActive && (
                  <button
                    type="button"
                    onClick={() => onSuspend(pkg)}
                    className="h-[34px] px-3.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-[12px] font-normal rounded-[8px] border border-blue-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <SnowflakeIcon className="w-3.5 h-3.5" />
                    <span>Bảo lưu</span>
                  </button>
                )}
                {isFrozen && (
                  <button
                    type="button"
                    onClick={() => onReinstate(pkg)}
                    className="h-[34px] px-3.5 bg-green-50 hover:bg-green-100 text-green-700 text-[12px] font-normal rounded-[8px] border border-green-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Khôi phục</span>
                  </button>
                )}
                {(isActive || isFrozen) && (
                  <button
                    type="button"
                    onClick={() => onTransfer(pkg)}
                    className="h-[34px] px-3.5 bg-orange-50 hover:bg-orange-100 text-orange-700 text-[12px] font-normal rounded-[8px] border border-orange-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    <span>Chuyển nhượng</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <RegisterPackageModal
        open={isInternalRegisterOpen}
        memberId={memberId}
        memberName={memberName}
        memberCode={memberCode}
        onClose={() => setIsInternalRegisterOpen(false)}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['admin-member', memberId] });
          queryClient.invalidateQueries({ queryKey: ['admin-member-packages', memberId] });
          queryClient.invalidateQueries({ queryKey: ['admin-member-transactions', memberId] });
          setIsInternalRegisterOpen(false);
        }}
      />
    </div>
  );
}

export default PackagesTab;
