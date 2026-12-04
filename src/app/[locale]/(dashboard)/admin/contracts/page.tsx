'use client';

import React, { useState, useEffect } from 'react';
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
  const contractIdParam = searchParams.get('contractId');
  const initialTab = searchParams.get('tab') === 'list' || Boolean(contractIdParam) ? 'list' : 'form';
  const preselectedMemberId = searchParams.get('memberId') || undefined;

  const [activeTab, setActiveTab] = useState<'form' | 'list'>(initialTab);
  const [selectedDetailPackageId, setSelectedDetailPackageId] = useState<string | null>(contractIdParam || null);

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
      case 'cancel':
        router.push(`/admin/cancellations?memberId=${pkg.memberId}&packageId=${pkg.id}`);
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
    <div className="w-full flex-1 flex flex-col min-h-[calc(100vh-140px)] space-y-5">
      <MemberPackageTopTabs
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        tab1Title="Hợp đồng gói tập"
        tab2Title="Danh sách hợp đồng"
        tab1Icon={PlusCircle}
        tab2Icon={FileText}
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
