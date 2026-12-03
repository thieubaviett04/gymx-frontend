'use client';

import React from 'react';
import { FolderOpenIcon } from '@/components/ui';
import { cn } from '@/lib/utils';

interface ContractOperationShellProps {
  title: string;
  subtitle?: string;
  submitLabel: string;
  onSubmit: () => void;
  onReset: () => void;
  isSubmitting?: boolean;
  submitDisabled?: boolean;
  submitVariant?: 'primary' | 'danger';
  children: React.ReactNode;
}

export function ContractOperationShell({
  title,
  submitLabel,
  onSubmit,
  onReset,
  isSubmitting = false,
  submitVariant = 'primary',
  children,
}: ContractOperationShellProps) {
  return (
    <div className="bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-6 lg:px-8 pt-5 pb-10 sm:pb-16 lg:pb-20 shadow-xs space-y-6 relative overflow-hidden">
      <div className="absolute left-0 top-[22px] sm:top-[27px] w-[4px] h-6 bg-[#064343] rounded-none pointer-events-none" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-100">
        <div>
          <h2 className="text-[18px] sm:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
            {title}
          </h2>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end shrink-0">
          <button
            type="button"
            onClick={onReset}
            disabled={isSubmitting}
            className="flex-1 sm:flex-none h-[38px] px-5 min-w-[80px] bg-white border border-[#CDD5DF] text-[#525252] text-[13px] font-medium rounded-[8px] hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center"
          >
            Đặt lại
          </button>

          <button
            type="button"
            onClick={onSubmit}
            disabled={isSubmitting}
            className={cn(
              'flex-1 sm:flex-none h-[38px] px-5 rounded-[8px] text-white text-[13px] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-2xs',
              submitVariant === 'danger'
                ? 'bg-[#DC2626] hover:bg-[#B91C1C]'
                : 'bg-[#064343] hover:bg-[#053737]'
            )}
          >
            <FolderOpenIcon className="w-4 h-4" />
            <span>{isSubmitting ? 'Đang xử lý...' : submitLabel}</span>
          </button>
        </div>
      </div>

      <div className="space-y-6">{children}</div>
    </div>
  );
}

export default ContractOperationShell;
