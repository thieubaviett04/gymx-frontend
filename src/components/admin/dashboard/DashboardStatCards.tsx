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
        subtext: `${kpiStats?.activePackagesCount ?? 0} gói tập đang mở bán`,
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
        subtext:
          totalMembers !== undefined
            ? `Tổng ${totalMembers.toLocaleString('vi-VN')} hội viên`
            : 'Quản lý danh sách hội viên',
        href: '/admin/members',
        icon: PopUserCheckIcon,
        iconBg: 'bg-[#064343]/[0.08]',
        iconColor: 'text-[#064343]',
      },
      {
        id: 'staff',
        title: 'Nhân sự hoạt động',
        value: String(kpiStats?.activeEmployeesCount ?? 0),
        subtext:
          pendingSchedules > 0
            ? `${pendingSchedules} ca chờ duyệt`
            : 'Đã duyệt đủ ca tuần này',
        href: pendingSchedules > 0 ? '/admin/schedules?tab=pending' : '/admin/employees',
        icon: PopUsersIcon,
        iconBg: 'bg-[#064343]/[0.08]',
        iconColor: 'text-[#064343]',
      },
      {
        id: 'violations',
        title: 'Vi phạm tháng này',
        value: String(kpiStats?.monthlyViolationsCount ?? 0),
        subtext: 'Theo dõi nội quy & kỷ luật',
        href: '/admin/violations',
        icon: PopTriangleExclamationIcon,
        iconBg: 'bg-[#F37277]/[0.14]',
        iconColor: 'text-[#E11D48]',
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
            <CardContent className="p-4 min-[1680px]:p-5 flex flex-col justify-between min-h-[124px] min-[1680px]:min-h-[146px]">
              <div className="flex items-center justify-between">
                <Skeleton className="w-9 h-9 min-[1680px]:w-11 min-[1680px]:h-11 rounded-[8px]" />
                <Skeleton className="w-12 h-5 rounded-[6px]" />
              </div>
              <div className="mt-3 space-y-2">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-6 w-36" />
              </div>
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

        const cardBody = (
          <Card className="h-full rounded-[8px] border-[#E2E8F0] bg-white shadow-xs transition-all duration-200 hover:border-[#064343]/35 hover:shadow-sm">
            <CardContent className="p-4 min-[1680px]:p-5 flex flex-col justify-between min-h-[124px] min-[1680px]:min-h-[148px]">
              <div className="flex items-center justify-between gap-2">
                <div
                  className={cn(
                    'w-9 h-9 min-[1680px]:w-11 min-[1680px]:h-11 rounded-[8px] flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105',
                    stat.iconBg
                  )}
                >
                  <Icon
                    size={19}
                    className={cn('w-[18px] h-[18px] min-[1680px]:w-[21px] min-[1680px]:h-[21px]', stat.iconColor)}
                  />
                </div>

                {stat.badge && (
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 text-[12px] min-[1680px]:text-[13px] font-semibold tabular-nums leading-none shrink-0',
                      stat.badge.variant === 'success'
                        ? 'text-[#059669]'
                        : 'text-[#DC2626]'
                    )}
                  >
                    <TrendIcon
                      size={13}
                      stroke="currentColor"
                      strokeWidth={0.4}
                      className="w-[13px] h-[13px] min-[1680px]:w-3.5 min-[1680px]:h-3.5 shrink-0"
                    />
                    <span>{stat.badge.text}</span>
                  </span>
                )}
              </div>

              <div className="mt-3 min-[1680px]:mt-4 space-y-1">
                <p className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] leading-none">
                  {stat.title}
                </p>
                <p className="text-[19px] min-[1680px]:text-[24px] font-bold tracking-[-0.02em] font-heading text-[#011010] tabular-nums leading-tight">
                  {stat.value}
                </p>
                {stat.subtext && (
                  <p className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B] truncate pt-0.5">
                    {stat.subtext}
                  </p>
                )}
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
