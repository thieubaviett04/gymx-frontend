'use client';

import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';

interface ScheduleGridSkeletonProps {
  rows?: number;
  variant?: 'employee' | 'matrix';
}

export function ScheduleGridSkeleton({
  rows = 4,
  variant = 'employee',
}: ScheduleGridSkeletonProps) {
  const isMatrix = variant === 'matrix';

  return (
    <div className="border border-[#E2E8F0] rounded-[8px] overflow-hidden bg-white">
      <div className="overflow-x-auto">
        <div className="min-w-[960px] min-[1680px]:min-w-[1320px]">
          {/* Header Row */}
          <div
            className={
              isMatrix
                ? 'grid grid-cols-[170px_repeat(7,minmax(112px,1fr))] min-[1680px]:grid-cols-[200px_repeat(7,minmax(160px,1fr))] border-b border-[#E2E8F0] bg-white'
                : 'grid grid-cols-[180px_repeat(7,minmax(110px,1fr))] min-[1680px]:grid-cols-[220px_repeat(7,minmax(158px,1fr))] border-b border-[#E2E8F0] bg-white'
            }
          >
            <div className="h-[52px] min-[1680px]:h-[64px] bg-[#F8FAFC] border-r border-[#E2E8F0] px-3 min-[1680px]:px-4 flex items-center justify-center gap-2">
              <Skeleton className="h-4 w-4 rounded-full" />
              <Skeleton className="h-4 w-20 rounded" />
            </div>
            {Array.from({ length: 7 }).map((_, idx) => (
              <div
                key={idx}
                className="h-[52px] min-[1680px]:h-[64px] border-r last:border-r-0 border-[#E2E8F0] flex flex-col items-center justify-center gap-1.5"
              >
                <Skeleton className="h-3 w-10 rounded" />
                <Skeleton className="h-4 w-6 rounded" />
              </div>
            ))}
          </div>

          {/* Body Rows */}
          <div className="divide-y divide-[#E2E8F0]">
            {Array.from({ length: rows }).map((_, rowIdx) => (
              <div
                key={rowIdx}
                className={
                  isMatrix
                    ? 'grid grid-cols-[170px_repeat(7,minmax(112px,1fr))] min-[1680px]:grid-cols-[200px_repeat(7,minmax(160px,1fr))] items-stretch'
                    : 'grid grid-cols-[180px_repeat(7,minmax(110px,1fr))] min-[1680px]:grid-cols-[220px_repeat(7,minmax(158px,1fr))] items-stretch'
                }
              >
                <div className="px-3 min-[1680px]:px-4 py-3 min-[1680px]:py-4 border-r border-[#E2E8F0] bg-white flex items-center gap-2.5">
                  {!isMatrix && (
                    <Skeleton className="w-8 h-8 min-[1680px]:w-9 min-[1680px]:h-9 rounded-full shrink-0" />
                  )}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <Skeleton className="h-3.5 w-24 rounded" />
                    <Skeleton className="h-3 w-16 rounded" />
                  </div>
                </div>
                {Array.from({ length: 7 }).map((_, colIdx) => (
                  <div
                    key={colIdx}
                    className="p-2 min-[1680px]:p-2.5 border-r last:border-r-0 border-[#E2E8F0] min-h-[82px] min-[1680px]:min-h-[96px] flex flex-col justify-center gap-1.5"
                  >
                    <Skeleton className="h-3.5 w-3/4 rounded" />
                    <Skeleton className="h-3 w-1/2 rounded" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
