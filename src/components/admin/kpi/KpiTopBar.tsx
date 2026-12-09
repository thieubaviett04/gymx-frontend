'use client';

import React from 'react';
import { Target } from 'lucide-react';
import {
  getTopTabButtonClass,
  TOP_BAR_CONTAINER_CLASS,
  TOP_BAR_PRIMARY_ACTION_CLASS,
  TopTabStats,
  useSyncTabBreadcrumb,
  type TopTabStatItem,
} from '@/components/admin/member-packages/MemberPackageTopTabs';

interface KpiTopBarProps {
  activeTab: 'progress' | 'templates';
  onTabChange: (tab: 'progress' | 'templates') => void;
  onOpenAssignModal?: () => void;
  stats?: TopTabStatItem[];
}

export function KpiTopBar({
  activeTab,
  onTabChange,
  onOpenAssignModal,
  stats,
}: KpiTopBarProps) {
  const hasStats = Boolean(stats && stats.length > 0);
  const showAssign = activeTab === 'progress' && Boolean(onOpenAssignModal);

  useSyncTabBreadcrumb(activeTab === 'progress' ? 'Tiến độ KPI' : 'Danh mục mẫu KPI');

  return (
    <div className={TOP_BAR_CONTAINER_CLASS}>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onTabChange('progress')}
          aria-pressed={activeTab === 'progress'}
          className={getTopTabButtonClass(activeTab === 'progress')}
        >
          <span>Tiến độ KPI</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('templates')}
          aria-pressed={activeTab === 'templates'}
          className={getTopTabButtonClass(activeTab === 'templates')}
        >
          <span>Danh mục mẫu KPI</span>
        </button>
      </div>

      {(hasStats || showAssign) && (
        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 min-[1680px]:gap-4">
          {hasStats && <TopTabStats stats={stats!} />}
          {hasStats && showAssign && (
            <div className="hidden sm:block w-[1px] h-4 min-[1680px]:h-5 bg-[#CBD5E1]/70 shrink-0" />
          )}
          {showAssign && (
            <button
              type="button"
              onClick={onOpenAssignModal}
              className={TOP_BAR_PRIMARY_ACTION_CLASS}
            >
              <Target className="w-4 h-4 text-white" />
              <span>Giao KPI</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default KpiTopBar;

