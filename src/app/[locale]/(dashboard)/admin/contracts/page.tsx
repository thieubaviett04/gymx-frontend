'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from '@/i18n/routing';
import { useRoleBasePath } from '@/lib/hooks';
import { PopFileCheckIcon, PopFilePlusIcon } from '@/components/ui/icons';
import {
  extractPagedTotal,
  MemberPackageDetailSlidePanel,
  MemberPackagesTable,
  MemberPackageTopTabs,
} from '@/components/admin/member-packages';
import { RegisterMemberPackagePage } from '@/components/admin/members/RegisterMemberPackagePage';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import type { AdminMemberPackageSummaryDto } from '@/types/memberPackage';

export default function ContractsPage() {
  const router = useRouter();
  const { basePath } = useRoleBasePath();
  const searchParams = useSearchParams();
  const contractIdParam = searchParams.get('contractId');
  const initialTab = searchParams.get('tab') === 'list' || Boolean(contractIdParam) ? 'list' : 'form';
  const preselectedMemberId = searchParams.get('memberId') || undefined;

  const [activeTab, setActiveTab] = useState<'form' | 'list'>(initialTab);
  const [selectedDetailPackageId, setSelectedDetailPackageId] = useState<string | null>(contractIdParam || null);

  const { data: contractStats } = useQuery({
    queryKey: ['admin-member-packages', 'top-stats'],
    queryFn: async () => {
      const [allRes, activeRes, pendingRes] = await Promise.all([
        adminMemberPackageService.getMemberPackages({ page: 1, pageSize: 1 }),
        adminMemberPackageService.getMemberPackages({ status: 'ACTIVE', page: 1, pageSize: 1 }),
        adminMemberPackageService.getMemberPackages({ status: 'PENDING_PAYMENT', page: 1, pageSize: 1 }),
      ]);
      return {
        total: extractPagedTotal(allRes),
        active: extractPagedTotal(activeRes),
        pending: extractPagedTotal(pendingRes),
      };
    },
  });

  useEffect(() => {
    if (contractIdParam) {
      setActiveTab('list');
      setSelectedDetailPackageId(contractIdParam);
    }
  }, [contractIdParam]);

  const handleNavigateAction = (
    action: string,
    pkg: AdminMemberPackageSummaryDto
  ) => {
    switch (action) {
      case 'renew':
        router.push(`${basePath}/renewals?memberId=${pkg.memberId}&packageId=${pkg.id}`);
        break;
      case 'freeze':
        router.push(`${basePath}/freezes?memberId=${pkg.memberId}&packageId=${pkg.id}`);
        break;
      case 'transfer':
        router.push(`${basePath}/transfers?memberId=${pkg.memberId}&packageId=${pkg.id}`);
        break;
      case 'reinstate':
        router.push(`${basePath}/freezes?tab=list`);
        break;
      case 'cancel':
        router.push(`${basePath}/cancellations?memberId=${pkg.memberId}&packageId=${pkg.id}`);
        break;
      case 'edit':
        setActiveTab('form');
        break;
      case 'print':
        window.print();
        break;
      default:
        break;
    }
  };

  return (
    <div className="w-full flex-1 flex flex-col min-[1680px]:min-h-[calc(100vh-140px)] space-y-3.5 min-[1680px]:space-y-5">
      <MemberPackageTopTabs
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        tab1Title="Tạo hợp đồng mới"
        tab2Title="Danh sách hợp đồng"
        tab1Icon={PopFilePlusIcon}
        tab2Icon={PopFileCheckIcon}
        stats={[
          { label: 'Tổng hợp đồng', value: contractStats?.total ?? '—', tone: 'primary' },
          { label: 'Đang hiệu lực', value: contractStats?.active ?? '—', tone: 'success' },
          { label: 'Chờ thanh toán', value: contractStats?.pending ?? '—', tone: 'warning' },
        ]}
      />

      <div className="w-full flex-1 flex flex-col">
        {activeTab === 'form' ? (
          <RegisterMemberPackagePage
            title="Hợp đồng gói tập"
            id={preselectedMemberId}
            onSuccess={() => setActiveTab('list')}
          />
        ) : (
          <MemberPackagesTable
            title="Danh sách hợp đồng"
            subtitle="Danh sách các hợp đồng và gói tập của hội viên trong hệ thống"
            onSelectPackage={(pkg) => setSelectedDetailPackageId(pkg.id)}
            onQuickAction={handleNavigateAction}
          />
        )}
      </div>

      <MemberPackageDetailSlidePanel
        packageId={selectedDetailPackageId}
        isOpen={Boolean(selectedDetailPackageId)}
        onClose={() => setSelectedDetailPackageId(null)}
        onNavigateAction={handleNavigateAction}
      />
    </div>
  );
}
