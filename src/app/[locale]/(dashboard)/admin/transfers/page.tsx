'use client';

import React, { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useRouter } from '@/i18n/routing';
import { ArrowLeftRight, History } from 'lucide-react';
import {
  MemberPackageDetailSlidePanel,
  MemberPackagesTable,
  MemberPackageTopTabs,
  PackageTransferForm,
} from '@/components/admin/member-packages';

export default function TransfersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'list' ? 'list' : 'form';
  const initialMemberId = searchParams.get('memberId') || undefined;
  const initialPackageId = searchParams.get('packageId') || undefined;

  const [activeTab, setActiveTab] = useState<'form' | 'list'>(initialTab);
  const [selectedDetailPackageId, setSelectedDetailPackageId] = useState<string | null>(null);

  return (
    <div className="w-full flex-1 flex flex-col min-h-[calc(100vh-140px)] space-y-5">
      {/* Top Tab Bar chuẩn KPI */}
      <MemberPackageTopTabs
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        tab1Title="Sang nhượng gói tập"
        tab2Title="Lịch sử sang nhượng"
        tab1Icon={ArrowLeftRight}
        tab2Icon={History}
      />

      {/* Nội dung Tab */}
      <div className="w-full flex-1 flex flex-col">
        {activeTab === 'form' ? (
          <PackageTransferForm
            preselectedMemberId={initialMemberId}
            preselectedPackageId={initialPackageId}
            onSuccess={() => setActiveTab('list')}
          />
        ) : (
          <MemberPackagesTable
            title="Lịch sử sang nhượng"
            subtitle="Danh sách các hợp đồng gói tập đã được chuyển nhượng trong hệ thống"
            initialStatus="TRANSFERRED_OUT"
            fixedStatus={true}
            onSelectPackage={(pkg) => setSelectedDetailPackageId(pkg.id)}
          />
        )}
      </div>

      <MemberPackageDetailSlidePanel
        packageId={selectedDetailPackageId}
        isOpen={Boolean(selectedDetailPackageId)}
        onClose={() => setSelectedDetailPackageId(null)}
      />
    </div>
  );
}
