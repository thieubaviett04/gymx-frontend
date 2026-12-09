'use client';

import React, { useEffect } from 'react';
import { usePathname } from '@/i18n/routing';
import { useUiStore } from '@/lib/store/uiStore';
import { cn } from '@/lib/utils';
import type { IconProps } from '@/components/ui/icons';

export function useSyncTabBreadcrumb(label: string | null | undefined) {
  const pathname = usePathname() || '';
  const setActiveTabBreadcrumb = useUiStore((s) => s.setActiveTabBreadcrumb);

  useEffect(() => {
    if (!label) {
      setActiveTabBreadcrumb(null);
      return;
    }
    setActiveTabBreadcrumb({ pathname, label });
    return () => {
      setActiveTabBreadcrumb(null);
    };
  }, [pathname, label, setActiveTabBreadcrumb]);
}

export type TopTabIconComponent = React.ComponentType<IconProps>;

export interface TopTabItem {
  key: string;
  title: string;
  icon?: TopTabIconComponent;
  count?: number;
}

export interface TopTabStatItem {
  label: string;
  value: string | number;
  tone?: 'primary' | 'default' | 'warning' | 'success' | 'danger';
}

export const TOP_BAR_CONTAINER_CLASS =
  'w-full rounded-[12px] border border-white bg-[linear-gradient(180deg,rgba(255,255,255,0.92)_48%,rgba(220,242,238,0.95)_100%)] p-[10px_16px] min-[1680px]:p-[12px_20px] shadow-[0px_6px_30px_0px_rgba(175,190,211,0.15)] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 sm:gap-3 min-[1680px]:gap-4';

export function getTopTabButtonClass(isActive: boolean, extraClass?: string) {
  return cn(
    'h-[38px] min-[1680px]:h-[42px] px-3.5 min-[1680px]:px-4 rounded-[8px] border text-[13px] min-[1680px]:text-[14px] leading-[18px] font-medium flex items-center justify-center gap-2 cursor-pointer select-none whitespace-nowrap transition-all duration-200 ease-out',
    isActive
      ? 'border-white text-white bg-[linear-gradient(89deg,#064343_0%,#0B6B5F_55%,#14907C_100%)] shadow-[0px_4px_14px_rgba(6,67,67,0.22)]'
      : 'border-[#DDE5EC] bg-white text-[#202939] hover:border-[#064343]/35 hover:text-[#064343]',
    extraClass
  );
}

export function extractPagedTotal(res: unknown): number {
  const payload = (res as { data?: unknown })?.data ?? res;
  if (Array.isArray(payload)) return payload.length;
  if (payload && typeof payload === 'object') {
    const record = payload as { totalCount?: unknown; items?: unknown };
    if (typeof record.totalCount === 'number') return record.totalCount;
    if (Array.isArray(record.items)) return record.items.length;
  }
  return 0;
}

export const TOP_BAR_SECONDARY_ACTION_CLASS =
  'h-[38px] min-[1680px]:h-[42px] px-3.5 min-[1680px]:px-4 rounded-[8px] bg-white border border-[#E2E8F0] text-[#2F3D50] text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] shadow-[0px_3px_26px_0px_rgba(175,190,211,0.15)] hover:bg-slate-50 flex items-center justify-center gap-2 transition-colors cursor-pointer select-none shrink-0 whitespace-nowrap';

export const TOP_BAR_PRIMARY_ACTION_CLASS =
  'h-[38px] min-[1680px]:h-[42px] px-4 min-[1680px]:px-5 rounded-[8px] bg-[#064343] hover:bg-[#053737] text-white text-[13px] min-[1680px]:text-[14px] font-normal leading-[20px] tracking-[0.01em] shadow-[0px_6px_30px_0px_rgba(175,190,211,0.15)] flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed select-none shrink-0 whitespace-nowrap';

const STAT_TONE_CLASS: Record<NonNullable<TopTabStatItem['tone']>, string> = {
  primary: 'text-[#011010]',
  default: 'text-[#011010]',
  success: 'text-[#011010]',
  warning: 'text-[#011010]',
  danger: 'text-[#011010]',
};

export function TopTabStats({
  stats,
  className,
}: {
  stats: TopTabStatItem[];
  className?: string;
}) {
  if (!stats || stats.length === 0) return null;

  return (
    <div className={cn('flex items-center gap-3 min-[1680px]:gap-4 flex-wrap', className)}>
      {stats.map((stat, idx) => (
        <React.Fragment key={stat.label}>
          {idx > 0 && <div className="w-[1px] h-3.5 min-[1680px]:h-4 bg-[#CBD5E1]/70 shrink-0" />}
          <div className="flex items-baseline gap-1.5 min-[1680px]:gap-2">
            <span className="text-[12px] min-[1680px]:text-[13px] font-normal text-[#64748B] leading-none whitespace-nowrap">
              {stat.label}
            </span>
            <span
              className={cn(
                'text-[13.5px] min-[1680px]:text-[15px] font-semibold leading-none tracking-[-0.01em] tabular-nums whitespace-nowrap',
                STAT_TONE_CLASS[stat.tone ?? 'default']
              )}
            >
              {stat.value}
            </span>
          </div>
        </React.Fragment>
      ))}
    </div>
  );
}

interface MemberPackageTopTabsProps<T extends string = string> {
  tabs?: TopTabItem[];
  activeTab: T;
  onTabChange: (tab: T) => void;
  tab1Title?: string;
  tab2Title?: string;
  tab1Icon?: TopTabIconComponent;
  tab2Icon?: TopTabIconComponent;
  tab2Count?: number;
  stats?: TopTabStatItem[];
  rightAction?: React.ReactNode;
}

export function MemberPackageTopTabs<T extends string = string>({
  tabs,
  activeTab,
  onTabChange,
  tab1Title = '',
  tab2Title = '',
  tab1Icon,
  tab2Icon,
  tab2Count,
  stats,
  rightAction,
}: MemberPackageTopTabsProps<T>) {
  const resolvedTabs: TopTabItem[] =
    tabs && tabs.length > 0
      ? tabs
      : [
          { key: 'form', title: tab1Title, icon: tab1Icon },
          { key: 'list', title: tab2Title, icon: tab2Icon, count: tab2Count },
        ];

  const hasStats = Boolean(stats && stats.length > 0);
  const activeTabItem = resolvedTabs.find((tab) => tab.key === activeTab);

  useSyncTabBreadcrumb(activeTabItem?.title);

  return (
    <div className={TOP_BAR_CONTAINER_CLASS}>
      <div className="flex flex-wrap items-center gap-2">
        {resolvedTabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onTabChange(tab.key as T)}
              aria-pressed={isActive}
              className={getTopTabButtonClass(isActive)}
            >
              <span>{tab.title}</span>
              {tab.count !== undefined && tab.count > 0 && (
                <span
                  className={cn(
                    'ml-0.5 min-w-[20px] h-[20px] px-1.5 rounded-full text-[11px] font-medium leading-none inline-flex items-center justify-center transition-colors duration-200',
                    isActive ? 'bg-white/20 text-white' : 'bg-[#064343]/10 text-[#064343]'
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {(hasStats || rightAction) && (
        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 min-[1680px]:gap-4">
          {hasStats && <TopTabStats stats={stats!} />}
          {hasStats && rightAction && (
            <div className="hidden sm:block w-[1px] h-4 min-[1680px]:h-5 bg-[#CBD5E1]/70 shrink-0" />
          )}
          {rightAction && <div className="flex items-center gap-2 justify-end">{rightAction}</div>}
        </div>
      )}
    </div>
  );
}

export default MemberPackageTopTabs;
