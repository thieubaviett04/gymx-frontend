'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface MemberPackageTopTabsProps {
  activeTab: 'form' | 'list';
  onTabChange: (tab: 'form' | 'list') => void;
  tab1Title: string;
  tab2Title: string;
  tab1Icon?: LucideIcon;
  tab2Icon?: LucideIcon;
  tab2Count?: number;
  rightAction?: React.ReactNode;
}

export function MemberPackageTopTabs({
  activeTab,
  onTabChange,
  tab1Title,
  tab2Title,
  tab1Icon: Tab1Icon,
  tab2Icon: Tab2Icon,
  tab2Count,
  rightAction,
}: MemberPackageTopTabsProps) {
  return (
    <div className="w-full bg-white rounded-[12px] border border-[#EAEDF2] p-[14px_18px] sm:p-[16px_20px] shadow-[0px_6px_30px_0px_rgba(175,190,211,0.12)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onTabChange('form')}
          className={cn(
            'h-[44px] sm:h-[48px] px-4 sm:px-5 rounded-[8px] text-[13.5px] sm:text-[14px] font-medium leading-[20px] transition-all flex items-center justify-center gap-2 cursor-pointer select-none',
            activeTab === 'form'
              ? 'bg-[#064343] text-white shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)]'
              : 'bg-[#F8FAFC] text-[#202939] border border-[#E2E8F0] hover:bg-slate-100'
          )}
        >
          {Tab1Icon && <Tab1Icon className="w-4 h-4 shrink-0" />}
          <span>{tab1Title}</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('list')}
          className={cn(
            'h-[44px] sm:h-[48px] px-4 sm:px-5 rounded-[8px] text-[13.5px] sm:text-[14px] font-medium leading-[20px] transition-all flex items-center justify-center gap-2 cursor-pointer select-none',
            activeTab === 'list'
              ? 'bg-[#064343] text-white shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)]'
              : 'bg-[#F8FAFC] text-[#202939] border border-[#E2E8F0] hover:bg-slate-100'
          )}
        >
          {Tab2Icon && <Tab2Icon className="w-4 h-4 shrink-0" />}
          <span>{tab2Title}</span>
          {tab2Count !== undefined && tab2Count > 0 && (
            <span
              className={cn(
                'ml-1 px-1.5 py-0.2 rounded-full text-[11px] font-semibold',
                activeTab === 'list' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
              )}
            >
              {tab2Count}
            </span>
          )}
        </button>
      </div>

      {rightAction && <div className="flex items-center gap-2 justify-end">{rightAction}</div>}
    </div>
  );
}

export default MemberPackageTopTabs;
