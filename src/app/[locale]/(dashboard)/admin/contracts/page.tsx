'use client';

import React, { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useRouter } from '@/i18n/routing';
import { FileText, PlusCircle } from 'lucide-react';
import {
  MemberPackageDetailSlidePanel,
  MemberPackagesTable,
  MemberPackageTopTabs,
} from '@/components/admin/member-packages';
import { RegisterMemberPackagePage } from '@/components/admin/members/RegisterMemberPackagePage';
import type { AdminMemberPackageSummaryDto } from '@/types/memberPackage';

export default function ContractsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'list' ? 'list' : 'form';
  const preselectedMemberId = searchParams.get('memberId') || undefined;

  const [activeTab, setActiveTab] = useState<'form' | 'list'>(initialTab);
  const [selectedDetailPackageId, setSelectedDetailPackageId] = useState<string | null>(null);

  const handleNavigateAction = (
    action: 'renew' | 'freeze' | 'reinstate' | 'transfer',
    pkg: AdminMemberPackageSummaryDto
  ) => {
    switch (action) {
      case 'renew':
        router.push(`/admin/renewals?memberId=${pkg.memberId}&packageId=${pkg.id}`);
        break;
      case 'freeze':
        router.push(`/admin/freezes?memberId=${pkg.memberId}&packageId=${pkg.id}`);
        break;
      case 'transfer':
        router.push(`/admin/transfers?memberId=${pkg.memberId}&packageId=${pkg.id}`);
        break;
      case 'reinstate':
        router.push(`/admin/freezes?tab=list`);
        break;
    }
  };

  return (
    <div className="w-full flex-1 flex flex-col min-h-[calc(100vh-140px)] space-y-5">
      {/* Top Tab Bar chuẩn giao diện KPI */}
      <MemberPackageTopTabs
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        tab1Title="Hợp đồng gói tập"
        tab2Title="Danh sách hợp đồng"
        tab1Icon={PlusCircle}
        tab2Icon={FileText}
      />

      {/* Nội dung Tab */}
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

      {/* Màn Chi tiết Hợp đồng / Gói tập chuẩn Figma 1532:10845 */}
      <MemberPackageDetailSlidePanel
        packageId={selectedDetailPackageId}
        isOpen={Boolean(selectedDetailPackageId)}
        onClose={() => setSelectedDetailPackageId(null)}
        onNavigateAction={handleNavigateAction}
      />
    </div>
  );
}
