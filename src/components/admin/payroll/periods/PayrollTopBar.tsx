'use client';

import React from 'react';
import Image from 'next/image';
import { RotateCcw } from 'lucide-react';
import { LockKeyIcon, PopLockOpenIcon } from '@/components/ui';
import {
  getTopTabButtonClass,
  TOP_BAR_CONTAINER_CLASS,
  TOP_BAR_PRIMARY_ACTION_CLASS,
  TOP_BAR_SECONDARY_ACTION_CLASS,
  TopTabStats,
  useSyncTabBreadcrumb,
  type TopTabStatItem,
} from '@/components/admin/member-packages/MemberPackageTopTabs';
import type { PayrollPeriodStatus } from '@/types/payroll';

interface PayrollTopBarProps {
  activeTab: 'attendance' | 'periods';
  onTabChange: (tab: 'attendance' | 'periods') => void;
  selectedMonth: number;
  selectedYear: number;
  periodStatus?: PayrollPeriodStatus | null;
  isCalculating?: boolean;
  isLocking?: boolean;
  isUnlocking?: boolean;
  onCalculate: () => void;
  onLockPeriod?: () => void;
  onUnlockPeriod?: () => void;
  onExportExcel: () => void;
  onViewPeriodDetail?: () => void;
  isInDetailMode?: boolean;
  stats?: TopTabStatItem[];
}

export function PayrollTopBar({
  activeTab,
  onTabChange,
  periodStatus,
  isCalculating = false,
  isLocking = false,
  isUnlocking = false,
  onCalculate,
  onLockPeriod,
  onUnlockPeriod,
  onExportExcel,
  isInDetailMode = false,
  stats,
}: PayrollTopBarProps) {
  const isConfirmed = periodStatus === 'CONFIRMED' || periodStatus === 'LOCKED';
  const isCalculated = periodStatus === 'CALCULATED';
  const hasStats = Boolean(stats && stats.length > 0);

  useSyncTabBreadcrumb(activeTab === 'attendance' ? 'Bảng chấm công' : 'Danh sách kỳ lương');

  return (
    <div className={TOP_BAR_CONTAINER_CLASS}>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onTabChange('attendance')}
          aria-pressed={activeTab === 'attendance'}
          className={getTopTabButtonClass(activeTab === 'attendance')}
        >
          <span>Bảng chấm công</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('periods')}
          aria-pressed={activeTab === 'periods'}
          className={getTopTabButtonClass(activeTab === 'periods')}
        >
          <span>Danh sách kỳ lương</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 min-[1680px]:gap-4">
        {hasStats && <TopTabStats stats={stats!} />}
        {hasStats && (
          <div className="hidden sm:block w-[1px] h-4 min-[1680px]:h-5 bg-[#CBD5E1]/70 shrink-0" />
        )}

        <div className="flex flex-wrap items-center gap-2 justify-end">
          <button
            type="button"
            onClick={onExportExcel}
            className={TOP_BAR_SECONDARY_ACTION_CLASS}
          >
            <Image
              src="/icons/excel-icon.svg"
              alt="Excel"
              width={24}
              height={24}
              className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5 shrink-0"
            />
            <span>Xuất excel</span>
          </button>

          {activeTab === 'attendance' && (
            <>
              {isConfirmed ? (
                onUnlockPeriod ? (
                  <button
                    type="button"
                    onClick={onUnlockPeriod}
                    disabled={isUnlocking}
                    className={TOP_BAR_PRIMARY_ACTION_CLASS}
                  >
                    <PopLockOpenIcon size={16} className="w-4 h-4 text-white shrink-0" />
                    <span>{isUnlocking ? 'Đang mở khóa...' : 'Mở khóa kỳ lương'}</span>
                  </button>
                ) : (
                  <div className="h-[38px] min-[1680px]:h-[42px] px-3.5 min-[1680px]:px-4 rounded-[8px] bg-white/90 text-slate-600 text-[13px] min-[1680px]:text-[14px] font-medium flex items-center gap-2 border border-[#CBD5E1] select-none">
                    <LockKeyIcon className="w-4 h-4 text-slate-400" />
                    <span>Đã khóa</span>
                  </div>
                )
              ) : isCalculated ? (
                <button
                  type="button"
                  onClick={onCalculate}
                  disabled={isCalculating}
                  className={TOP_BAR_PRIMARY_ACTION_CLASS}
                >
                  <RotateCcw className={`w-4 h-4 ${isCalculating ? 'animate-spin' : ''}`} />
                  <span>{isCalculating ? 'Đang tính...' : 'Tính lại bảng lương'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onCalculate}
                  disabled={isCalculating}
                  className={TOP_BAR_PRIMARY_ACTION_CLASS}
                >
                  {isCalculating ? (
                    <RotateCcw className="w-4 h-4 text-white animate-spin" />
                  ) : (
                    <Image
                      src="/icons/calculate-icon.svg"
                      alt="+"
                      width={16}
                      height={16}
                      className="w-4 h-4 shrink-0"
                    />
                  )}
                  <span>{isCalculating ? 'Đang lập bảng...' : 'Lập bảng lương'}</span>
                </button>
              )}
            </>
          )}

          {activeTab === 'periods' && isInDetailMode && (
            <>
              {isConfirmed ? (
                onUnlockPeriod ? (
                  <button
                    type="button"
                    onClick={onUnlockPeriod}
                    disabled={isUnlocking}
                    className={TOP_BAR_PRIMARY_ACTION_CLASS}
                  >
                    <PopLockOpenIcon size={16} className="w-4 h-4 text-white shrink-0" />
                    <span>{isUnlocking ? 'Đang mở khóa...' : 'Mở khóa kỳ lương'}</span>
                  </button>
                ) : (
                  <div className="h-[38px] min-[1680px]:h-[42px] px-3.5 min-[1680px]:px-4 rounded-[8px] bg-emerald-50/95 text-emerald-700 text-[12.5px] min-[1680px]:text-[13px] font-medium flex items-center gap-1.5 border border-emerald-200 select-none">
                    <LockKeyIcon className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Đã khóa</span>
                  </div>
                )
              ) : (
                onLockPeriod && (
                  <button
                    type="button"
                    onClick={onLockPeriod}
                    disabled={isLocking}
                    className={TOP_BAR_PRIMARY_ACTION_CLASS}
                  >
                    <LockKeyIcon className="w-4 h-4 text-white" />
                    <span>{isLocking ? 'Đang khóa...' : 'Khóa kỳ lương'}</span>
                  </button>
                )
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default PayrollTopBar;
