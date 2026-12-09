'use client';

import React from 'react';
import { Link } from '@/i18n/routing';
import { Card, CardContent, CardHeader, Progress, Skeleton } from '@/components/ui';
import { PopArrowRightIcon } from '@/components/ui/icons';
import { cn } from '@/lib/utils';
import { formatVND } from '@/lib/utils/formatters';
import type { DashboardTopPackageDto } from '@/types/revenue';

export interface TopPackageItem {
  rank: number;
  name: string;
  count: number;
  revenue: string;
  percentage: number;
  isSpecial?: boolean;
}

export function TopPackagesCard({
  packages,
  isLoading = false,
}: {
  packages?: DashboardTopPackageDto[];
  isLoading?: boolean;
}) {
  const list = packages ?? [];

  return (
    <Card className="h-full rounded-[8px] border-[#E2E8F0] bg-white shadow-xs relative overflow-hidden flex flex-col">
      <CardHeader className="px-0 pt-3.5 min-[1680px]:pt-5 pb-3 min-[1680px]:pb-4 border-b border-[#F1F5F9] space-y-0">
        <div className="relative flex items-center justify-between gap-2 px-4 sm:px-5 min-[1680px]:px-6">
          <span
            aria-hidden="true"
            className="absolute left-0 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] pointer-events-none"
          />
          <h3 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-none tracking-[-0.02em] font-heading">
            Top gói tập bán chạy
          </h3>
          <Link
            href="/admin/packages"
            className="text-[12px] min-[1680px]:text-[13px] text-[#064343] hover:underline font-medium inline-flex items-center gap-1 shrink-0"
          >
            <span>Xem tất cả</span>
            <PopArrowRightIcon
              size={14}
              stroke="currentColor"
              strokeWidth={0.35}
              className="w-3.5 h-3.5 shrink-0"
            />
          </Link>
        </div>
      </CardHeader>

      <CardContent className="px-4 sm:px-5 min-[1680px]:px-6 pt-3 min-[1680px]:pt-4 pb-4 min-[1680px]:pb-6 flex-1 flex flex-col justify-between">
        {isLoading ? (
          <div className="space-y-3.5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-2 w-full rounded-full" />
              </div>
            ))}
          </div>
        ) : list.length === 0 ? (
          <div className="py-10 text-center text-[13px] min-[1680px]:text-[14px] text-[#64748B]">
            Chưa có giao dịch gói tập nào
          </div>
        ) : (
          <div className="space-y-3.5 min-[1680px]:space-y-4">
            {list.map((pkg) => (
              <div
                key={`${pkg.rank}-${pkg.name}`}
                className="space-y-1.5"
              >
                <div className="flex items-center justify-between text-[12.5px] min-[1680px]:text-[13.5px] gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={cn(
                        'w-5 h-5 min-[1680px]:w-6 min-[1680px]:h-6 rounded-[6px] inline-flex items-center justify-center text-[11px] min-[1680px]:text-[12px] font-semibold leading-none shrink-0 tabular-nums select-none',
                        pkg.rank === 1
                          ? 'bg-[#064343] text-white'
                          : 'bg-[#F1F5F9] text-[#475569]'
                      )}
                    >
                      {pkg.rank}
                    </span>
                    <span className="font-medium text-[#202939] truncate">
                      {pkg.name}
                    </span>
                  </div>
                  <span className="text-[12px] min-[1680px]:text-[12.5px] text-[#64748B] shrink-0 tabular-nums">
                    {pkg.count} lượt ·{' '}
                    <strong className="text-[#064343] font-semibold">
                      {formatVND(pkg.revenue)}
                    </strong>
                  </span>
                </div>

                <Progress
                  value={Math.min(100, Math.max(0, pkg.percentage))}
                  className="h-1.5 min-[1680px]:h-2 bg-[#F1F5F9]"
                  indicatorClassName={cn(
                    'bg-[#064343]',
                    pkg.rank === 1
                      ? 'opacity-100'
                      : pkg.rank === 2
                      ? 'opacity-80'
                      : pkg.rank === 3
                      ? 'opacity-65'
                      : 'opacity-50'
                  )}
                />
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default TopPackagesCard;
