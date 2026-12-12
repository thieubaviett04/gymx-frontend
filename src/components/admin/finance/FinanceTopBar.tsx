'use client';

import React from 'react';
import Image from 'next/image';
import { Plus } from 'lucide-react';
import { formatVND } from '@/lib/utils/formatters';
import {
  getTopTabButtonClass,
  TOP_BAR_CONTAINER_CLASS,
  TOP_BAR_PRIMARY_ACTION_CLASS,
  TOP_BAR_SECONDARY_ACTION_CLASS,
  TopTabStats,
  useSyncTabBreadcrumb,
} from '@/components/admin/member-packages/MemberPackageTopTabs';

export type FinanceTabType = 'receipts' | 'expenses';

interface FinanceTopBarProps {
  activeTab: FinanceTabType;
  onTabChange: (tab: FinanceTabType) => void;
  onOpenCreateExpense?: () => void;
  onOpenCreateReceipt?: () => void;
  onExportExcel?: () => void;
  totalAmount?: number;
  totalCount?: number;
}

export function FinanceTopBar({
  activeTab,
  onTabChange,
  onOpenCreateExpense,
  onOpenCreateReceipt,
  onExportExcel,
  totalAmount = 0,
  totalCount = 0,
}: FinanceTopBarProps) {
  const formattedCount = totalCount < 10 ? `0${totalCount}` : String(totalCount);

  useSyncTabBreadcrumb(activeTab === 'receipts' ? 'Phiếu thu' : 'Phiếu chi');

  return (
    <div className={TOP_BAR_CONTAINER_CLASS}>
      <div className="flex items-center gap-2 shrink-0 flex-wrap">
        <button
          type="button"
          onClick={() => onTabChange('receipts')}
          aria-pressed={activeTab === 'receipts'}
          className={getTopTabButtonClass(activeTab === 'receipts')}
        >
          <span>Phiếu thu</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('expenses')}
          aria-pressed={activeTab === 'expenses'}
          className={getTopTabButtonClass(activeTab === 'expenses')}
        >
          <span>Phiếu chi</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 min-[1680px]:gap-4">
        <TopTabStats
          stats={[
            {
              label: activeTab === 'receipts' ? 'Tổng thu' : 'Tổng chi',
              value: formatVND(totalAmount),
              tone: 'currency',
            },
            {
              label: 'Đã ghi nhận',
              value: formattedCount,
              tone: 'default',
            },
          ]}
        />

        <div className="hidden sm:block w-[1px] h-4 min-[1680px]:h-5 bg-[#CBD5E1]/70 shrink-0" />

        <div className="flex flex-wrap items-center gap-2">
          {onExportExcel && (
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
          )}

          {activeTab === 'receipts' && onOpenCreateReceipt && (
            <button
              type="button"
              onClick={onOpenCreateReceipt}
              className={TOP_BAR_PRIMARY_ACTION_CLASS}
            >
              <Plus className="w-4 h-4 text-white" />
              <span>Lập phiếu thu</span>
            </button>
          )}

          {activeTab === 'expenses' && onOpenCreateExpense && (
            <button
              type="button"
              onClick={onOpenCreateExpense}
              className={TOP_BAR_PRIMARY_ACTION_CLASS}
            >
              <Plus className="w-4 h-4 text-white" />
              <span>Lập phiếu chi</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default FinanceTopBar;
