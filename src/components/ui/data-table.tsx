'use client';

import React from 'react';
import { EmptySearchState } from '@/components/shared';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export interface ColumnDef<T> {
  key: string;
  header: React.ReactNode;
  width?: string;
  align?: 'left' | 'center' | 'right';
  className?: string;
  headerClassName?: string;
  truncate?: boolean;
  pr?: string;
  render?: (item: T, index: number) => React.ReactNode;
}

export interface DataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  isLoading?: boolean;
  keyExtractor?: (item: T, index: number) => string | number;
  emptyState?: React.ReactNode;
  onClearFilter?: () => void;
  className?: string;
  tableClassName?: string;
  maxHeightClassName?: string;
  skeletonRowCount?: number;
  rowHeightClass?: string;
  onRowClick?: (item: T, index: number) => void;
}

export function DataTable<T>({
  columns,
  data,
  isLoading = false,
  keyExtractor,
  emptyState,
  onClearFilter,
  className,
  tableClassName,
  maxHeightClassName = 'max-h-[68vh] min-[1680px]:max-h-[58vh]',
  skeletonRowCount = 6,
  rowHeightClass = 'h-[37px] min-[1680px]:h-[43px]',
  onRowClick,
}: DataTableProps<T>) {
  if (isLoading) {
    return (
      <div className={cn('w-full overflow-x-auto', className)}>
        <div className="w-full space-y-2 py-1">
          <div className="flex items-center gap-3 px-3 py-2.5">
            {columns.map((col, idx) => (
              <Skeleton
                key={col.key || idx}
                className={cn('h-4 rounded', idx === 0 ? 'w-10' : 'flex-1 max-w-[140px]')}
              />
            ))}
          </div>
          <div className="space-y-1.5">
            {[...Array(skeletonRowCount)].map((_, rowIdx) => (
              <div
                key={rowIdx}
                className={cn(
                  'flex items-center gap-3 px-3 rounded-[6px] bg-[#F8FAFC]',
                  rowHeightClass
                )}
              >
                {columns.map((col, colIdx) => (
                  <Skeleton
                    key={col.key || colIdx}
                    className={cn(
                      'h-3.5 rounded',
                      colIdx === 0 ? 'w-8' : colIdx === columns.length - 1 ? 'w-16' : 'flex-1'
                    )}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return emptyState ? <>{emptyState}</> : <EmptySearchState onClearFilter={onClearFilter} />;
  }

  const getAlignClass = (align?: 'left' | 'center' | 'right') => {
    if (align === 'center') return 'text-center';
    if (align === 'right') return 'text-right';
    return 'text-left';
  };

  return (
    <div
      className={cn(
        'w-full overflow-auto scroll-smooth [scrollbar-width:thin] [scrollbar-color:transparent_transparent] hover:[scrollbar-color:#CBD5E1_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-transparent [&:hover::-webkit-scrollbar-thumb]:bg-slate-300/90',
        maxHeightClassName,
        className
      )}
    >
      <table className={cn('w-full text-left border-separate border-spacing-y-[3px] min-[1680px]:border-spacing-y-[4px] table-fixed', tableClassName || 'min-w-[780px] lg:min-w-full')}>
        <thead className="sticky top-0 z-10 bg-white">
          <tr className="bg-white">
            {columns.map((col, idx) => {
              const isLast = idx === columns.length - 1;
              return (
                <th
                  key={col.key || idx}
                  title={typeof col.header === 'string' ? col.header : undefined}
                  className={cn(
                    'sticky top-0 z-10 bg-white py-2 min-[1680px]:py-2.5 px-2.5 min-[1680px]:px-3 text-[12px] min-[1680px]:text-[13px] font-medium leading-[16px] min-[1680px]:leading-[17px] text-[#0A0A0A] select-none whitespace-nowrap overflow-hidden',
                    !isLast && "relative after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:w-[1px] after:h-[14px] min-[1680px]:after:h-[16px] after:bg-[#CDD5DF]",
                    col.width,
                    getAlignClass(col.align),
                    col.headerClassName
                  )}
                >
                  <span className="truncate block w-full">
                    {col.header}
                  </span>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="text-[12.5px] min-[1680px]:text-[14px] leading-[17px] min-[1680px]:leading-[18px] [&_td]:!font-normal [&_td_*]:!font-normal">
          {data.map((item, itemIdx) => {
            const rowKey = keyExtractor ? keyExtractor(item, itemIdx) : itemIdx;
            return (
              <tr
                key={rowKey}
                onClick={onRowClick ? () => onRowClick(item, itemIdx) : undefined}
                className={cn(
                  'bg-[#F0F5F5] transition-colors hover:bg-[#E3EDED] group',
                  onRowClick && 'cursor-pointer',
                  rowHeightClass
                )}
              >
                {columns.map((col, colIdx) => {
                  const isFirst = colIdx === 0;
                  const isLast = colIdx === columns.length - 1;
                  const rawValue = (item as Record<string, unknown>)[col.key];
                  const content = col.render
                    ? col.render(item, itemIdx)
                    : (rawValue as React.ReactNode);

                  return (
                    <td
                      key={col.key || colIdx}
                      className={cn(
                        rowHeightClass,
                        'px-2.5 min-[1680px]:px-[10px] py-0 align-middle font-normal text-[#202939] overflow-hidden',
                        isFirst && 'rounded-l-[6px]',
                        isLast && 'rounded-r-[6px]',
                        getAlignClass(col.align),
                        col.className
                      )}
                    >
                      {col.truncate ? (
                        <div className={cn('min-w-0 w-full overflow-hidden', col.pr || 'pr-2 min-[1680px]:pr-3')}>
                          <span
                            className="text-[12.5px] min-[1680px]:text-[14px] leading-[17px] min-[1680px]:leading-[18px] text-[#202939] truncate block w-full"
                            title={typeof rawValue === 'string' ? rawValue : undefined}
                          >
                            {content}
                          </span>
                        </div>
                      ) : (
                        <div className="min-w-0 w-full overflow-hidden text-ellipsis">
                          {content}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default DataTable;

