'use client';

import React, { useMemo } from 'react';
import { Link } from '@/i18n/routing';
import { Card, CardContent, Skeleton } from '@/components/ui';
import {
  PopArrowDownIcon,
  PopArrowUpIcon,
  PopCardIcon,
  PopTriangleExclamationIcon,
  PopUserCheckIcon,
  PopUsersIcon,
} from '@/components/ui/icons';
import { cn } from '@/lib/utils';
import { formatVND } from '@/lib/utils/formatters';
import type { DashboardKpiStatsDto } from '@/types/revenue';

export interface StatItem {
  id: string;
  title: string;
  value: string;
  subtext?: string;
  actionLabel?: string;
  href?: string;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  badge?: {
    text: string;
    trend: 'up' | 'down';
    variant: 'success' | 'danger';
  };
}

export interface DashboardExtraStats {
  activeMembersCount?: number;
  totalMembersCount?: number;
  pendingSchedulesCount?: number;
  expiringContractsCount?: number;
}

export interface DashboardStatCardsProps {
  stats?: StatItem[];
  kpiStats?: DashboardKpiStatsDto;
  extraStats?: DashboardExtraStats;
  isLoading?: boolean;
  className?: string;
}

export function DashboardStatCards({
  stats,
  kpiStats,
  extraStats,
  isLoading = false,
  className,
}: DashboardStatCardsProps) {
  const resolvedStats = useMemo<StatItem[]>(() => {
    if (stats) return stats;

    const growth = kpiStats?.monthlyRevenueGrowthRate ?? 0;
    const violationDelta = kpiStats?.violationDeltaFromLastMonth ?? 0;
    const activeMembers = extraStats?.activeMembersCount;
    const totalMembers = extraStats?.totalMembersCount;
    const pendingSchedules = extraStats?.pendingSchedulesCount ?? 0;

    return [
      {
        id: 'revenue',
        title: 'Doanh thu tháng này',
        value: formatVND(kpiStats?.monthlyRevenue ?? 0),
        actionLabel: 'Xem báo cáo doanh thu',
        href: '/admin/finance/analytics',
        icon: PopCardIcon,
        iconBg: 'bg-[#064343]/[0.08]',
        iconColor: 'text-[#064343]',
        badge:
          growth !== 0
            ? {
                text: `${growth > 0 ? '+' : ''}${growth}%`,
                trend: growth >= 0 ? 'up' : 'down',
                variant: growth >= 0 ? 'success' : 'danger',
              }
            : undefined,
      },
      {
        id: 'members',
        title: 'Hội viên hoạt động',
        value:
          activeMembers !== undefined
            ? activeMembers.toLocaleString('vi-VN')
            : '—',
        actionLabel:
          totalMembers !== undefined
            ? `Xem ${totalMembers.toLocaleString('vi-VN')} hội viên`
            : 'Xem danh sách hội viên',
        href: '/admin/members',
        icon: PopUserCheckIcon,
        iconBg: 'bg-[#064343]/[0.08]',
        iconColor: 'text-[#064343]',
      },
      {
        id: 'staff',
        title: 'Nhân sự hoạt động',
        value: String(kpiStats?.activeEmployeesCount ?? 0),
        actionLabel:
          pendingSchedules > 0
            ? `Xem ${pendingSchedules} ca chờ duyệt`
            : 'Xem danh sách nhân sự',
        href: pendingSchedules > 0 ? '/admin/schedules?tab=pending' : '/admin/employees',
        icon: PopUsersIcon,
        iconBg: 'bg-[#064343]/[0.08]',
        iconColor: 'text-[#064343]',
      },
      {
        id: 'violations',
        title: 'Vi phạm tháng này',
        value: String(kpiStats?.monthlyViolationsCount ?? 0),
        actionLabel: 'Xem biên bản vi phạm',
        href: '/admin/violations',
        icon: PopTriangleExclamationIcon,
        iconBg: 'bg-[#EE464C]/[0.10]',
        iconColor: 'text-[#EE464C]',
        badge:
          violationDelta !== 0
            ? {
                text: `${violationDelta > 0 ? '+' : ''}${violationDelta}`,
                trend: violationDelta >= 0 ? 'up' : 'down',
                variant: violationDelta >= 0 ? 'success' : 'danger',
              }
            : undefined,
      },
    ];
  }, [stats, kpiStats, extraStats]);

  if (isLoading) {
    return (
      <div
        className={cn(
          'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 min-[1680px]:gap-5',
          className
        )}
      >
        {[1, 2, 3, 4].map((i) => (
          <Card
            key={i}
            className="rounded-[8px] border-[#E2E8F0] shadow-xs bg-white"
          >
            <CardContent className="p-4 min-[1680px]:p-5 grid grid-cols-[minmax(0,1fr)_auto] grid-rows-[auto_1fr_auto] gap-x-3 min-h-[132px] min-[1680px]:min-h-[154px]">
              <div className="col-span-2 flex items-center justify-between gap-2">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="w-12 h-4 rounded-[4px]" />
              </div>
              <div className="col-start-1 row-start-2 flex items-center py-2">
                <Skeleton className="h-7 w-24" />
              </div>
              <div className="col-start-1 row-start-3 flex items-end">
                <Skeleton className="h-3.5 w-28" />
              </div>
              <Skeleton className="col-start-2 row-start-2 row-span-2 self-end w-8 h-8 min-[1680px]:w-10 min-[1680px]:h-10 rounded-[7px] min-[1680px]:rounded-[8px]" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 min-[1680px]:gap-5',
        className
      )}
    >
      {resolvedStats.map((stat) => {
        const Icon = stat.icon;
        const TrendIcon = stat.badge?.trend === 'down' ? PopArrowDownIcon : PopArrowUpIcon;
        const bottomLabel = stat.actionLabel ?? stat.subtext;

        const cardBody = (
          <Card className="h-full rounded-[8px] border-[#E2E8F0] bg-white shadow-xs transition-all duration-200 hover:border-[#064343]/35 hover:shadow-sm">
            <CardContent className="p-4 min-[1680px]:p-5 grid grid-cols-[minmax(0,1fr)_auto] grid-rows-[auto_1fr_auto] gap-x-3 min-h-[132px] min-[1680px]:min-h-[154px]">
              {/* Top row: UPPERCASE title left + optional trend badge right */}
              <div className="col-span-2 flex items-center justify-between gap-2">
                <p
                  className="text-[11.5px] min-[1680px]:text-[13px] font-medium uppercase tracking-[0.02em] text-[#64748B] leading-snug truncate"
                  title={stat.title}
                >
                  {stat.title}
                </p>

                {stat.badge && (
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 text-[12px] min-[1680px]:text-[13.5px] font-semibold tabular-nums leading-none shrink-0',
                      stat.badge.variant === 'success'
                        ? 'text-[#059669]'
                        : 'text-[#EE464C]'
                    )}
                  >
                    <TrendIcon
                      size={12}
                      stroke="currentColor"
                      strokeWidth={0.4}
                      className="w-3 h-3 min-[1680px]:w-3.5 min-[1680px]:h-3.5 shrink-0"
                    />
                    <span>{stat.badge.text}</span>
                  </span>
                )}
              </div>

              {/* Middle row: Value vertically centered between title and action link */}
              <div className="col-start-1 row-start-2 flex items-center py-2">
                <p
                  className="text-[24px] min-[1680px]:text-[32px] font-bold tracking-[-0.02em] font-heading text-[#011010] tabular-nums leading-none truncate"
                  title={stat.value}
                >
                  {stat.value}
                </p>
              </div>

              {/* Bottom left: Underlined action link or subtext */}
              <div className="col-start-1 row-start-3 flex items-end min-w-0">
                {bottomLabel && (
                  <p
                    className={cn(
                      'text-[12px] min-[1680px]:text-[13px] leading-snug truncate',
                      stat.href
                        ? 'font-medium text-[#064343] underline underline-offset-2 decoration-[#064343]/55 group-hover:decoration-[#064343]'
                        : 'font-normal text-[#64748B]'
                    )}
                    title={bottomLabel}
                  >
                    {bottomLabel}
                  </p>
                )}
              </div>

              {/* Bottom right: Soft-tinted system icon box */}
              <div
                className={cn(
                  'col-start-2 row-start-2 row-span-2 self-end w-8 h-8 min-[1680px]:w-10 min-[1680px]:h-10 rounded-[7px] min-[1680px]:rounded-[8px] flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105',
                  stat.iconBg
                )}
              >
                <Icon
                  size={16}
                  className={cn(
                    'w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5',
                    stat.iconColor
                  )}
                />
              </div>
            </CardContent>
          </Card>
        );

        return stat.href ? (
          <Link key={stat.id} href={stat.href} className="group block outline-none">
            {cardBody}
          </Link>
        ) : (
          <div key={stat.id}>{cardBody}</div>
        );
      })}
    </div>
  );
}

export default DashboardStatCards;
