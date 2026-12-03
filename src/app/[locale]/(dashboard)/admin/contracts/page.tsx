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
import { Alert } from '@/components/ui';
import type { AdminMemberPackageSummaryDto } from '@/types/memberPackage';

export default function ContractsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const contractIdParam = searchParams.get('contractId');
  const initialTab = searchParams.get('tab') === 'list' || Boolean(contractIdParam) ? 'list' : 'form';
  const preselectedMemberId = searchParams.get('memberId') || undefined;

  const [activeTab, setActiveTab] = useState<'form' | 'list'>(initialTab);
  const [selectedDetailPackageId, setSelectedDetailPackageId] = useState<string | null>(contractIdParam || null);
  const [flashToast, setFlashToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (contractIdParam) {
      setActiveTab('list');
      setSelectedDetailPackageId(contractIdParam);
    }
  }, [contractIdParam]);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem('gymx_flash_toast');
      if (saved) {
        sessionStorage.removeItem('gymx_flash_toast');
        const parsed = JSON.parse(saved);
        if (parsed && parsed.message) {
          setFlashToast(parsed);
        }
      }
    } catch {}
  }, [activeTab]);

  useEffect(() => {
    const handleFlashEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ type: 'success' | 'error'; message: string }>;
      if (customEvent.detail) {
        setFlashToast(customEvent.detail);
      }
    };
    window.addEventListener('gymx:flash-toast', handleFlashEvent);
    return () => window.removeEventListener('gymx:flash-toast', handleFlashEvent);
  }, []);

  useEffect(() => {
    if (!flashToast) return;
    const timer = setTimeout(() => {
      setFlashToast(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [flashToast]);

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
      {flashToast && (
        <div className="fixed top-4 left-1/2 lg:left-[calc(50%+130px)] -translate-x-1/2 z-[200] max-w-[90vw] md:max-w-[560px] w-auto pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200">
          <Alert
            size="sm"
            variant={flashToast.type === 'success' ? 'success' : 'danger'}
            onClose={() => setFlashToast(null)}
            className="w-auto min-w-[280px] max-w-[90vw] md:max-w-[560px] shadow-[0px_8px_24px_rgba(0,0,0,0.15)] border border-[#E5E5E5] bg-white pr-3"
          >
            {flashToast.message}
          </Alert>
        </div>
      )}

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
