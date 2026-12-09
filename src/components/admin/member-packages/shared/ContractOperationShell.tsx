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
    <div className="bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-8 pt-4 min-[1680px]:pt-6 pb-12 min-[1680px]:pb-20 shadow-xs space-y-4 min-[1680px]:space-y-6 relative overflow-hidden flex-1 min-h-[calc(100vh-190px)] min-[1680px]:min-h-[calc(100vh-220px)] flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-[1680px]:gap-4 pb-2.5 min-[1680px]:pb-3 border-b border-slate-100">
        <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
          <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-8 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none pointer-events-none" />
          <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
            {title}
          </h2>
        </div>

        <div className="flex items-center gap-2 min-[1680px]:gap-2.5 w-full sm:w-auto justify-end shrink-0">
          <button
            type="button"
            onClick={onReset}
            disabled={isSubmitting}
            className="flex-1 sm:flex-none h-[34px] min-[1680px]:h-[38px] px-4 min-[1680px]:px-5 min-w-[76px] min-[1680px]:min-w-[80px] bg-white border border-[#CDD5DF] text-[#525252] text-[12.5px] min-[1680px]:text-[13px] font-medium rounded-[8px] hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center"
          >
            Đặt lại
          </button>

          <button
            type="button"
            onClick={onSubmit}
            disabled={isSubmitting}
            className={cn(
              'flex-1 sm:flex-none h-[34px] min-[1680px]:h-[38px] px-4 min-[1680px]:px-5 rounded-[8px] text-white text-[12.5px] min-[1680px]:text-[13px] font-normal flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-2xs',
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

      <div className="space-y-4 min-[1680px]:space-y-6">{children}</div>
    </div>
  );
}

export default ContractOperationShell;
