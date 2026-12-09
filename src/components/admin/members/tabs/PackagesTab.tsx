'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRouter, usePathname, Link } from '@/i18n/routing';
import { useRoleBasePath } from '@/lib/hooks';
import {
  RefreshCw,
  SnowflakeIcon,
  ArrowRightLeft,
  RotateCcw,
  Plus,
  Package as PackageIcon,
} from 'lucide-react';
import { adminMemberService } from '@/lib/api';
import { DataTable, StatusDot, type ColumnDef } from '@/components/ui';
import { ConnectionErrorState } from '@/components/shared';
import {
  MEMBER_PACKAGE_STATUS_LABELS,
  getMemberPackageStatusBadgeVariant,
  type MemberPackageDetail,
} from '@/types/member';
import { formatDate, formatSalaryNumber } from '@/lib/utils';

interface PackagesTabProps {
  memberId: string;
  memberName?: string;
  memberCode?: string;
  hideHeader?: boolean;
  onRenew: (pkg: MemberPackageDetail) => void;
  onSuspend: (pkg: MemberPackageDetail) => void;
  onReinstate: (pkg: MemberPackageDetail) => void;
  onTransfer: (pkg: MemberPackageDetail) => void;
  onRegister?: () => void;
}

export function PackagesTab({
  memberId,
  hideHeader = false,
  onRenew,
  onSuspend,
  onReinstate,
  onTransfer,
  onRegister,
}: PackagesTabProps) {
  const router = useRouter();
  const pathname = usePathname() || '';
  const { basePath } = useRoleBasePath();
  const registerPackagePath = `${basePath}/register-package`;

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
      router.push(`${registerPackagePath}?memberId=${memberId}`);
    }
  };

  if (isError) {
    return (
      <div className="min-h-[220px] flex flex-col justify-center">
        <ConnectionErrorState onRetry={() => refetch()} />
      </div>
    );
  }

  if (!isLoading && packages.length === 0) {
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
      </div>
    );
  }

  const columns: ColumnDef<MemberPackageDetail>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[5%]',
      render: (_pkg, idx) => idx + 1,
    },
    {
      key: 'packageCode',
      header: 'Mã gói',
      width: 'w-[10%]',
      truncate: true,
      render: (pkg) => (
        <Link
          href={`${basePath}/contracts?tab=list&contractId=${pkg.id}`}
          className="text-[#064343] font-normal hover:underline truncate block"
          title={pkg.packageCode}
        >
          {pkg.packageCode}
        </Link>
      ),
    },
    {
      key: 'packageName',
      header: 'Tên gói tập',
      width: 'w-[20%]',
      truncate: true,
      pr: 'pr-3',
      render: (pkg) => {
        const isPaused = pkg.status === 'SUSPENDED' || pkg.status === 'FROZEN';
        const isTransferred = pkg.status === 'TRANSFERRED_OUT' || pkg.status === 'TRANSFERRED';
        const freezeInfo =
          isPaused && (pkg.frozenFrom || pkg.frozenUntil)
            ? ` (Bảo lưu${pkg.frozenFrom ? ` từ ${formatDate(pkg.frozenFrom)}` : ''}${pkg.frozenUntil ? ` đến ${formatDate(pkg.frozenUntil)}` : ''}${pkg.freezeReason ? ` - ${pkg.freezeReason}` : ''})`
            : '';
        const transferInfo =
          isTransferred && pkg.transferredToMemberName
            ? ` (Chuyển sang ${pkg.transferredToMemberName})`
            : '';
        return (
          <span title={`${pkg.packageName}${freezeInfo}${transferInfo}`}>
            {pkg.packageName}
          </span>
        );
      },
    },
    {
      key: 'startDate',
      header: 'Bắt đầu',
      width: 'w-[10%]',
      className: 'whitespace-nowrap',
      render: (pkg) => formatDate(pkg.startDate),
    },
    {
      key: 'endDate',
      header: 'Kết thúc',
      width: 'w-[10%]',
      className: 'whitespace-nowrap',
      render: (pkg) => formatDate(pkg.endDate),
    },
    {
      key: 'sessions',
      header: 'Buổi tập',
      width: 'w-[10%]',
      className: 'whitespace-nowrap',
      render: (pkg) =>
        pkg.totalSessions !== null && pkg.totalSessions !== undefined
          ? `${pkg.usedSessions ?? 0}/${pkg.totalSessions} buổi`
          : 'Không giới hạn',
    },
    {
      key: 'price',
      header: 'Giá gói',
      width: 'w-[11%]',
      className: 'whitespace-nowrap',
      render: (pkg) => (
        <span className="text-[#064343] font-medium">
          {formatSalaryNumber(pkg.price)} ₫
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Tình trạng',
      width: 'w-[12%]',
      pr: 'pr-2',
      render: (pkg) => (
        <StatusDot variant={getMemberPackageStatusBadgeVariant(pkg.status)}>
          {MEMBER_PACKAGE_STATUS_LABELS[pkg.status as keyof typeof MEMBER_PACKAGE_STATUS_LABELS] || pkg.status}
        </StatusDot>
      ),
    },
    {
      key: 'actions',
      header: 'Hành động',
      width: 'w-[12%]',
      headerClassName: 'pl-[15px]',
      render: (pkg) => {
        const isActive = pkg.status === 'ACTIVE';
        const isPaused = pkg.status === 'SUSPENDED' || pkg.status === 'FROZEN';

        if (!isActive && !isPaused) {
          return <span className="text-[#9EA5C0]">—</span>;
        }

        return (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onRenew(pkg)}
              title="Gia hạn gói tập"
              aria-label="Gia hạn gói tập"
              className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center text-[#064343] hover:bg-[#064343]/10 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-[16px] h-[16px]" />
            </button>

            {isActive && (
              <button
                type="button"
                onClick={() => onSuspend(pkg)}
                title="Bảo lưu gói tập"
                aria-label="Bảo lưu gói tập"
                className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center text-blue-600 hover:bg-blue-500/10 transition-colors cursor-pointer"
              >
                <SnowflakeIcon className="w-[16px] h-[16px]" />
              </button>
            )}

            {isPaused && !pkg.freezeReason?.startsWith('Tạm ngưng dịch vụ ') && (
              <button
                type="button"
                onClick={() => onReinstate(pkg)}
                title="Khôi phục gói tập"
                aria-label="Khôi phục gói tập"
                className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center text-emerald-600 hover:bg-emerald-500/10 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-[16px] h-[16px]" />
              </button>
            )}

            <button
              type="button"
              onClick={() => onTransfer(pkg)}
              title="Chuyển nhượng gói tập"
              aria-label="Chuyển nhượng gói tập"
              className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center text-[#FFB800] hover:bg-[#FFB800]/15 transition-colors cursor-pointer"
            >
              <ArrowRightLeft className="w-[16px] h-[16px]" />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      {!hideHeader && (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-[15px] font-bold text-[#011010]">Gói tập của hội viên</h3>
            {!isLoading && (
              <span className="text-[12px] bg-slate-100 text-slate-700 font-bold px-2.5 py-0.5 rounded-full border border-slate-200">
                {packages.length}
              </span>
            )}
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
      )}

      <DataTable
        columns={columns}
        data={packages}
        isLoading={isLoading}
        keyExtractor={(pkg) => pkg.id}
        skeletonRowCount={4}
      />
    </div>
  );
}

export default PackagesTab;
