'use client';

import React from 'react';
import { TrashBinIcon } from '@/components/ui/icons';

export interface EmptySearchStateProps {
  title?: string;
  message?: string;
  onClearFilter?: () => void;
  clearFilterText?: string;
  className?: string;
}

export function EmptySearchState({
  title = 'Chưa có dữ liệu nào',
  message = 'Hãy thử thay đổi từ khóa hoặc điều chỉnh bộ lọc',
  onClearFilter,
  clearFilterText = 'Xóa bộ lọc',
  className = '',
}: EmptySearchStateProps) {
  return (
    <div
      className={`w-full flex flex-col items-center justify-center py-12 sm:py-16 px-4 text-center select-none ${className}`}
    >
      <img
        src="/images/empty-rating.svg"
        alt={title}
        className="w-[104px] h-[121px] object-contain mb-4"
      />
      <p className="text-[15px] text-[#202939] font-medium text-center">
        {title}
      </p>
      {message && (
        <p className="text-[13px] text-[#64748B] text-center mt-1 max-w-[360px]">
          {message}
        </p>
      )}
      {onClearFilter && (
        <button
          type="button"
          onClick={onClearFilter}
          className="mt-4 h-[36px] px-3.5 bg-white border border-[#E2E8F0] hover:bg-slate-50 active:scale-[0.98] text-[13px] font-normal text-[#EE464C] rounded-[8px] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <TrashBinIcon className="w-4 h-4" color="#EE464C" />
          <span>{clearFilterText}</span>
        </button>
      )}
    </div>
  );
}

export default EmptySearchState;
