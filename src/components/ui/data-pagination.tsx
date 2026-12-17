'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select';

export interface DataPaginationProps {
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  variant?: 'default' | 'compact';
  totalLabel?: string;
  showPageSizeSelector?: boolean;
  pageSizeOptions?: number[];
}

export function DataPagination({
  pageIndex,
  pageSize,
  totalCount,
  totalPages,
  hasPreviousPage,
  hasNextPage,
  onPageChange,
  onPageSizeChange,
  variant = 'default',
  totalLabel = 'bản ghi',
  showPageSizeSelector = true,
  pageSizeOptions = [10, 20, 50],
}: DataPaginationProps) {
  if (totalCount === 0) return null;

  const isCompact = variant === 'compact';
  const btnSizeClass = isCompact
    ? 'w-[30px] h-[30px] sm:w-[32px] sm:h-[32px] text-[12.5px] sm:text-[13px]'
    : 'w-[32px] h-[32px] min-[1680px]:w-[40px] min-[1680px]:h-[40px] text-[12.5px] min-[1680px]:text-[14px]';
  const leftRadiusClass = isCompact ? 'rounded-l-[10px]' : 'rounded-l-[14px] sm:rounded-l-[16px]';
  const rightRadiusClass = isCompact ? 'rounded-r-[10px]' : 'rounded-r-[14px] sm:rounded-r-[16px]';
  const iconSizeClass = isCompact ? 'w-3.5 h-3.5' : 'w-4 h-4';

  const getPageNumbers = (): (number | string)[] => {
    const pages: (number | string)[] = [];
    const maxDisplayed = 5;

    if (totalPages <= maxDisplayed) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else if (pageIndex <= 3) {
      pages.push(1, 2, 3, 4, '...', totalPages);
    } else if (pageIndex >= totalPages - 2) {
      pages.push(1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
    } else {
      pages.push(1, '...', pageIndex - 1, pageIndex, pageIndex + 1, '...', totalPages);
    }

    return pages;
  };

  return (
    <div
      className={
        isCompact
          ? 'py-3 flex flex-wrap items-center justify-between gap-3 text-[13px]'
          : 'pt-3 min-[1680px]:pt-5 pb-0.5 min-[1680px]:pb-1 flex flex-col sm:flex-row items-center justify-between gap-3 min-[1680px]:gap-4 text-[12.5px] min-[1680px]:text-[14px]'
      }
    >
      <div
        className={
          isCompact
            ? 'flex items-center gap-2 text-[#2F3D50] text-[13px]'
            : 'flex items-center gap-2 min-[1680px]:gap-2.5 text-[#2F3D50] text-[12.5px] min-[1680px]:text-[14px]'
        }
      >
        {showPageSizeSelector && onPageSizeChange ? (
          <>
            <span>Hiển thị</span>
            <Select
              allowClear={false}
              value={String(pageSize)}
              onValueChange={(val) => onPageSizeChange(Number(val))}
            >
              <SelectTrigger
                className={
                  isCompact
                    ? 'w-[74px] h-[32px] px-2.5 bg-white border border-[#D0D5DD] rounded-[8px] text-[13px] font-normal text-[#2F3D50] shadow-2xs hover:border-[#CBD5E1] focus:border-[#064343] focus:ring-1 focus:ring-[#064343] data-[state=open]:border-[#064343] data-[state=open]:ring-1 data-[state=open]:ring-[#064343] cursor-pointer [&_svg]:w-3.5 [&_svg]:h-3.5 [&_svg]:text-[#064343] [&_svg]:stroke-[2.2]'
                    : 'w-[76px] min-[1680px]:w-[88px] h-[34px] min-[1680px]:h-[38px] px-2.5 min-[1680px]:px-3.5 bg-white border border-[#D0D5DD] rounded-[8px] text-[12.5px] min-[1680px]:text-[14px] font-normal text-[#2F3D50] shadow-2xs hover:border-[#CBD5E1] focus:border-[#064343] focus:ring-1 focus:ring-[#064343] data-[state=open]:border-[#064343] data-[state=open]:ring-1 data-[state=open]:ring-[#064343] cursor-pointer [&_svg]:w-4 [&_svg]:h-4 [&_svg]:text-[#064343] [&_svg]:stroke-[2.2]'
                }
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className={isCompact ? 'min-w-[74px]' : 'min-w-[88px]'}>
                {pageSizeOptions.map((opt) => (
                  <SelectItem key={opt} value={String(opt)}>
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span>
              trong tổng{' '}
              <strong className="font-semibold text-[#0F172A]">{totalCount}</strong>{' '}
              {totalLabel}
            </span>
          </>
        ) : (
          <span>
            Tổng{' '}
            <strong className="font-semibold text-[#0F172A]">{totalCount}</strong>{' '}
            {totalLabel}
          </span>
        )}
      </div>

      <div className="inline-flex flex-wrap items-center justify-center -space-x-[1px] max-w-full">
        <button
          type="button"
          disabled={!hasPreviousPage}
          onClick={() => onPageChange(pageIndex - 1)}
          className={`${btnSizeClass} flex items-center justify-center ${leftRadiusClass} border border-[#CDD5DF] bg-white text-[#2F3D50] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors`}
          aria-label="Trang trước"
        >
          <ChevronLeft className={`${iconSizeClass} text-[#2F3D50]`} />
        </button>

        {getPageNumbers().map((page, i) => {
          if (page === '...') {
            return (
              <span
                key={`ellipsis-${i}`}
                className={`${btnSizeClass} flex items-center justify-center border border-[#CDD5DF] bg-white text-[#64748B] select-none`}
              >
                ...
              </span>
            );
          }

          const isCurrent = page === pageIndex;
          return (
            <button
              key={`page-${page}`}
              type="button"
              onClick={() => onPageChange(Number(page))}
              className={`${btnSizeClass} flex items-center justify-center border font-semibold transition-colors cursor-pointer select-none ${
                isCurrent
                  ? 'bg-[#064343] text-white border-[#064343] z-10'
                  : 'bg-white text-[#2F3D50] border-[#CDD5DF] hover:bg-slate-50'
              }`}
            >
              {page}
            </button>
          );
        })}

        <button
          type="button"
          disabled={!hasNextPage}
          onClick={() => onPageChange(pageIndex + 1)}
          className={`${btnSizeClass} flex items-center justify-center ${rightRadiusClass} border border-[#CDD5DF] bg-white text-[#2F3D50] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors`}
          aria-label="Trang sau"
        >
          <ChevronRight className={`${iconSizeClass} text-[#2F3D50]`} />
        </button>
      </div>
    </div>
  );
}
