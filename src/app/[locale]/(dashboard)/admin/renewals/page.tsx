'use client';

import React, { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useRouter } from '@/i18n/routing';
import { Clock, RefreshCw } from 'lucide-react';
import {
  MemberPackageDetailSlidePanel,
  MemberPackagesTable,
  MemberPackageTopTabs,
  PackageRenewForm,
} from '@/components/admin/member-packages';
import type { AdminMemberPackageSummaryDto } from '@/types/memberPackage';

export default function RenewalsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'list' ? 'list' : 'form';
  const initialMemberId = searchParams.get('memberId') || undefined;
  const initialPackageId = searchParams.get('packageId') || undefined;

  const [activeTab, setActiveTab] = useState<'form' | 'list'>(initialTab);
  const [memberId, setMemberId] = useState<string | undefined>(initialMemberId);
  const [packageId, setPackageId] = useState<string | undefined>(initialPackageId);
  const [selectedDetailPackageId, setSelectedDetailPackageId] = useState<string | null>(null);

  const handleQuickAction = (
    action: 'renew' | 'freeze' | 'reinstate' | 'transfer',
    pkg: AdminMemberPackageSummaryDto
  ) => {
    if (action === 'renew') {
      setMemberId(pkg.memberId);
      setPackageId(pkg.id);
      setActiveTab('form');
    } else if (action === 'freeze') {
      router.push(`/admin/freezes?memberId=${pkg.memberId}&packageId=${pkg.id}`);
    } else if (action === 'transfer') {
      router.push(`/admin/transfers?memberId=${pkg.memberId}&packageId=${pkg.id}`);
    }
  };

  return (
    <div className="w-full flex-1 flex flex-col min-h-[calc(100vh-140px)] space-y-5">
      {/* Top Tab Bar chuẩn KPI */}
      <MemberPackageTopTabs
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        tab1Title="Gia hạn gói tập"
        tab2Title="Gói sắp / cần gia hạn"
        tab1Icon={RefreshCw}
        tab2Icon={Clock}
      />

      {/* Nội dung Tab */}
      <div className="w-full flex-1 flex flex-col">
        {activeTab === 'form' ? (
          <PackageRenewForm
            preselectedMemberId={memberId}
            preselectedPackageId={packageId}
            onSuccess={() => setActiveTab('list')}
          />
        ) : (
          <MemberPackagesTable
            title="Gói sắp / cần gia hạn"
            subtitle="Danh sách hội viên có gói tập sắp hoặc đã hết hạn cần gia hạn"
            initialExpiringInDays={14}
            quickActionType="renew"
            onSelectPackage={(pkg) => setSelectedDetailPackageId(pkg.id)}
            onQuickAction={handleQuickAction}
          />
        )}
      </div>

      {/* Màn Chi tiết Hợp đồng / Gói tập chuẩn Figma 1532:10845 */}
      <MemberPackageDetailSlidePanel
        packageId={selectedDetailPackageId}
        isOpen={Boolean(selectedDetailPackageId)}
        onClose={() => setSelectedDetailPackageId(null)}
        onNavigateAction={handleQuickAction}
      />
    </div>
  );
}
