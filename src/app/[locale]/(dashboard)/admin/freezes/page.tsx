'use client';

import React, { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useRouter } from '@/i18n/routing';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, PauseCircle, PlusCircle } from 'lucide-react';
import {
  MemberPackageDetailSlidePanel,
  MemberPackagesTable,
  MemberPackageTopTabs,
  PackageFreezeForm,
} from '@/components/admin/member-packages';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import type { AdminMemberPackageSummaryDto } from '@/types/memberPackage';
import { getErrorMessage } from '@/lib/utils/error-helper';

export default function FreezesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const initialTab = searchParams.get('tab') === 'list' ? 'list' : 'form';
  const initialMemberId = searchParams.get('memberId') || undefined;
  const initialPackageId = searchParams.get('packageId') || undefined;

  const [activeTab, setActiveTab] = useState<'form' | 'list'>(initialTab);
  const [selectedDetailPackageId, setSelectedDetailPackageId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Mở lại gói tập đã bảo lưu
  const handleReinstate = async (pkg: AdminMemberPackageSummaryDto) => {
    try {
      await adminMemberPackageService.reinstatePackage(pkg.memberId, pkg.id);
      setToastMessage({
        type: 'success',
        text: `Đã mở lại gói tập "${pkg.packageName}" cho hội viên ${pkg.memberName}!`,
      });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
    } catch (err: unknown) {
      const msg = getErrorMessage(err) || 'Không thể mở lại gói tập. Vui lòng thử lại sau.';
      setToastMessage({ type: 'error', text: msg });
    }
  };

  return (
    <div className="w-full flex-1 flex flex-col min-h-[calc(100vh-140px)] space-y-5">
      {/* Toast thông báo */}
      {toastMessage && (
        <div className="p-3.5 rounded-[10px] bg-emerald-50 border border-emerald-200 text-emerald-800 text-[13.5px] font-medium flex items-center justify-between gap-3 animate-in fade-in">
          <span>{toastMessage.text}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-slate-700"
          >
            ✕
          </button>
        </div>
      )}

      {/* Top Tab Bar chuẩn KPI */}
      <MemberPackageTopTabs
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        tab1Title="Tạo phiếu bảo lưu"
        tab2Title="Danh sách đang bảo lưu"
        tab1Icon={PauseCircle}
        tab2Icon={PauseCircle}
      />

      {/* Nội dung Tab */}
      <div className="w-full flex-1 flex flex-col">
        {activeTab === 'form' ? (
          <PackageFreezeForm
            preselectedMemberId={initialMemberId}
            preselectedPackageId={initialPackageId}
            onSuccess={() => setActiveTab('list')}
          />
        ) : (
          <MemberPackagesTable
            title="Danh sách đang bảo lưu"
            subtitle="Danh sách các gói tập đang trong thời gian bảo lưu"
            initialStatus="SUSPENDED"
            fixedStatus={true}
            quickActionType="reinstate"
            onQuickAction={(action, pkg) => {
              if (action === 'reinstate') handleReinstate(pkg);
            }}
            onSelectPackage={(pkg) => setSelectedDetailPackageId(pkg.id)}
          />
        )}
      </div>

      <MemberPackageDetailSlidePanel
        packageId={selectedDetailPackageId}
        isOpen={Boolean(selectedDetailPackageId)}
        onClose={() => setSelectedDetailPackageId(null)}
        onNavigateAction={(action, pkg) => {
          if (action === 'reinstate') handleReinstate(pkg);
        }}
      />
    </div>
  );
}
