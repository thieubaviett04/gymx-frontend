'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

export interface TopTabItem {
  key: string;
  title: string;
  icon?: LucideIcon;
  count?: number;
}

interface MemberPackageTopTabsProps {
  tabs?: TopTabItem[];
  activeTab: string;
  onTabChange: (tab: any) => void;
  tab1Title?: string;
  tab2Title?: string;
  tab1Icon?: LucideIcon;
  tab2Icon?: LucideIcon;
  tab2Count?: number;
  rightAction?: React.ReactNode;
}

export function MemberPackageTopTabs({
  tabs,
  activeTab,
  onTabChange,
  tab1Title = '',
  tab2Title = '',
  tab1Icon,
  tab2Icon,
  tab2Count,
  rightAction,
}: MemberPackageTopTabsProps) {
  const resolvedTabs: TopTabItem[] =
    tabs && tabs.length > 0
      ? tabs
      : [
          { key: 'form', title: tab1Title, icon: tab1Icon },
          { key: 'list', title: tab2Title, icon: tab2Icon, count: tab2Count },
        ];

  return (
    <div className="w-full bg-white rounded-[12px] border border-[#EAEDF2] p-[14px_18px] sm:p-[16px_20px] shadow-[0px_6px_30px_0px_rgba(175,190,211,0.12)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {resolvedTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onTabChange(tab.key)}
              className={cn(
                'h-[44px] sm:h-[48px] px-4 sm:px-5 rounded-[8px] text-[13.5px] sm:text-[14px] leading-[20px] transition-all flex items-center justify-center gap-2 cursor-pointer select-none',
                isActive
                  ? 'bg-[#064343] text-white shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] font-normal'
                  : 'bg-[#F8FAFC] text-[#202939] border border-[#E2E8F0] hover:bg-slate-100 font-medium'
              )}
            >
              {Icon && <Icon className="w-4 h-4 shrink-0" />}
              <span>{tab.title}</span>
              {tab.count !== undefined && tab.count > 0 && (
                <span
                  className={cn(
                    'ml-1 px-1.5 py-0.5 rounded-full text-[11px] font-semibold leading-none',
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {rightAction && <div className="flex items-center gap-2 justify-end">{rightAction}</div>}
    </div>
  );
}

export default MemberPackageTopTabs;
