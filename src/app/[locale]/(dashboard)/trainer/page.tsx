'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@/i18n/routing';
import { Alert, Badge, DataTable, type ColumnDef } from '@/components/ui';
import {
  KpiTargetIcon,
  PopArrowUpRightIcon,
  PopCalendarIcon,
  PopClockIcon,
  PopUsersIcon,
} from '@/components/ui/icons';
import { staffSelfService, trainerService } from '@/lib/api';
import { useUiStore } from '@/lib/store/uiStore';
import {
  DashboardStatCards,
  type StatItem,
} from '@/components/admin/dashboard';
import { getPackageStatusBadgeConfig } from '@/components/admin/member-packages/detail/packageDetailHelpers';
import { TrainerClientDetailSlidePanel } from '@/components/trainer';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import { ConnectionErrorState } from '@/components/shared';
import {
  MyWeeklyShiftsCard,
  extractWeeklyShifts,
  getVnTodayAndMonday,
} from '@/components/staff';
import { formatDate } from '@/lib/utils/formatters';
import { cn } from '@/lib/utils';
import type { TrainerClientSummary } from '@/types/trainer';

export default function TrainerDashboardPage() {
  const isSidebarOpen = useUiStore((s) => s.isSidebarOpen);
  const [{ todayIso, weekStart }] = useState(() => getVnTodayAndMonday());
  const [selectedContractId, setSelectedContractId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'danger'; message: string } | null>(null);

  const showToast = (type: 'success' | 'danger', message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const {
    data: overviewRes,
    isLoading: isLoadingOverview,
    isError: isOverviewError,
    error: overviewError,
    refetch: refetchOverview,
  } = useQuery({
    queryKey: ['trainer-overview'],
    queryFn: () => trainerService.getMyOverview(),
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });

  const { data: myScheduleRes, isLoading: isLoadingSchedule } = useQuery({
    queryKey: ['trainer-dashboard-my-schedule', weekStart],
    queryFn: () => staffSelfService.getMyWeeklySchedule({ weekStart, includeCancelled: false }),
    staleTime: 30_000,
  });

  const overview = overviewRes?.data;

  const myWeekShifts = useMemo(
    () => extractWeeklyShifts(myScheduleRes?.data?.days, todayIso),
    [myScheduleRes, todayIso],
  );

  const todayMyShifts = useMemo(
    () => myWeekShifts.filter((s) => s.isToday && s.status !== 'REJECTED'),
    [myWeekShifts],
  );

  const statItems = useMemo<StatItem[]>(() => {
    const completedSessions = overview?.completedSessionsThisMonth;
    const targetSessions = overview?.targetSessionsThisMonth;

    return [
      {
        id: 'active-clients',
        title: 'Học viên PT đang phụ trách',
        value:
          overview?.activeClientsCount !== undefined
            ? overview.activeClientsCount.toLocaleString('vi-VN')
            : '—',
        actionLabel: 'Xem danh sách học viên',
        href: '/trainer/clients?status=ACTIVE',
        icon: PopUsersIcon,
        iconBg: 'bg-[#064343]/[0.08]',
        iconColor: 'text-[#064343]',
      },
      {
        id: 'completed-sessions',
        title: 'Buổi dạy PT tháng này',
        value:
          completedSessions !== undefined
            ? targetSessions
              ? `${completedSessions}/${targetSessions}`
              : completedSessions.toLocaleString('vi-VN')
            : '—',
        actionLabel: 'Xem tiến độ KPI',
        href: '/trainer/my-kpi',
        icon: KpiTargetIcon,
        iconBg: 'bg-[#064343]/[0.08]',
        iconColor: 'text-[#064343]',
      },
      {
        id: 'my-shifts',
        title: 'Ca làm việc hôm nay',
        value: String(todayMyShifts.length),
        actionLabel: 'Xem lịch làm việc',
        href: '/trainer/my-schedule',
        icon: PopCalendarIcon,
        iconBg: 'bg-[#064343]/[0.08]',
        iconColor: 'text-[#064343]',
      },
      {
        id: 'low-sessions',
        title: 'Học viên sắp hết buổi',
        value:
          overview?.lowSessionsClientsCount !== undefined
            ? overview.lowSessionsClientsCount.toLocaleString('vi-VN')
            : '—',
        actionLabel: 'Xem học viên sắp hết buổi',
        href: '/trainer/clients?status=LOW_SESSIONS',
        icon: PopClockIcon,
        iconBg: 'bg-[#064343]/[0.08]',
        iconColor: 'text-[#064343]',
      },
    ];
  }, [overview, todayMyShifts]);

  const clientColumns = useMemo<ColumnDef<TrainerClientSummary>[]>(
    () => [
      {
        key: 'stt',
        header: 'STT',
        width: 'w-[4%]',
        render: (_item, idx) => idx + 1,
      },
      {
        key: 'contractNumber',
        header: 'Mã hợp đồng',
        width: 'w-[14%]',
        className: 'whitespace-nowrap',
        render: (item) => (
          <button
            type="button"
            onClick={() => setSelectedContractId(item.id)}
            className="text-[12.5px] font-normal text-[#064343] hover:underline truncate block text-left w-full cursor-pointer tabular-nums"
            title={item.contractNumber}
          >
            {item.contractNumber}
          </button>
        ),
      },
      {
        key: 'member',
        header: 'Học viên',
        width: 'w-[14%]',
        truncate: true,
        render: (item) => (
          <button
            type="button"
            onClick={() => setSelectedContractId(item.id)}
            className="text-[13px] font-normal text-[#011010] hover:text-[#064343] hover:underline truncate block text-left w-full cursor-pointer"
            title={item.memberName}
          >
            {item.memberName}
          </button>
        ),
      },
      {
        key: 'memberPhone',
        header: 'Số điện thoại',
        width: 'w-[11%]',
        className: 'whitespace-nowrap',
        render: (item) => (
          <span className="text-[12.5px] text-[#202939] tabular-nums">
            {item.memberPhone || '—'}
          </span>
        ),
      },
      {
        key: 'package',
        header: 'Gói tập',
        width: 'w-[20%]',
        truncate: true,
        render: (item) => (
          <span className="text-[13px] text-[#011010] truncate block" title={item.packageName}>
            {item.packageName}
          </span>
        ),
      },
      {
        key: 'sessions',
        header: 'Đã tập',
        width: 'w-[9%]',
        className: 'whitespace-nowrap',
        render: (item) => (
          <span className="text-[12.5px] text-[#011010] tabular-nums">
            {item.usedSessions}/{item.totalSessions} buổi
          </span>
        ),
      },
      {
        key: 'remaining',
        header: 'Còn lại',
        width: 'w-[8%]',
        className: 'whitespace-nowrap',
        render: (item) => (
          <span
            className={cn(
              'text-[12.5px] tabular-nums',
              item.remainingSessions > 0 && item.remainingSessions <= 3
                ? 'text-[#D97706]'
                : 'text-[#011010]',
            )}
          >
            {item.remainingSessions} buổi
          </span>
        ),
      },
      {
        key: 'endDate',
        header: 'Hết hạn',
        width: 'w-[9%]',
        className: 'whitespace-nowrap',
        render: (item) => (
          <span className="text-[12.5px] text-[#64748B] tabular-nums">
            {formatDate(item.endDate)}
          </span>
        ),
      },
      {
        key: 'status',
        header: 'Trạng thái',
        width: 'w-[11%]',
        className: 'whitespace-nowrap',
        render: (item) => {
          const badge = getPackageStatusBadgeConfig(item.status, item.daysRemaining, item.startDate);
          return <Badge variant={badge.variant}>{badge.label}</Badge>;
        },
      },
    ],
    [],
  );

  return (
    <div className="space-y-3.5 min-[1680px]:space-y-6 animate-fade-in pb-4 min-[1680px]:pb-8">
      {toast && (
        <div
          className={cn(
            'fixed top-3.5 md:top-4 -translate-x-1/2 z-[120] w-auto max-w-[92vw] sm:max-w-[540px] pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200',
            isSidebarOpen
              ? 'left-1/2 lg:left-[calc(50%+118px)] min-[1680px]:left-[calc(50%+130px)]'
              : 'left-1/2 lg:left-[calc(50%+34px)] min-[1680px]:left-[calc(50%+36px)]',
          )}
        >
          <Alert
            size="sm"
            variant={toast.type}
            onClose={() => setToast(null)}
            className="w-auto shadow-[0px_8px_24px_rgba(0,0,0,0.14)] border border-[#E5E5E5] bg-white"
          >
            <p className="text-[11.5px] sm:text-[12px] min-[1680px]:text-[13px] text-[#202939] leading-snug">
              {toast.message}
            </p>
          </Alert>
        </div>
      )}

      <DashboardStatCards stats={statItems} isLoading={isLoadingOverview} />

      <div className="flex flex-col gap-4 min-[1680px]:gap-6">
        <div className="min-h-[250px] min-[1680px]:min-h-[290px] bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 py-4 min-[1680px]:py-5 shadow-xs flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="relative flex items-center min-h-[24px]">
              <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 bg-[#064343] pointer-events-none" />
              <h2 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-none tracking-[-0.02em]">
                Học viên PT đang phụ trách
              </h2>
            </div>
            <Link
              href="/trainer/clients"
              title="Xem tất cả học viên"
              aria-label="Xem tất cả học viên"
              className="w-8 h-8 rounded-[8px] border border-[#E2E8F0] bg-white hover:border-[#064343]/35 hover:bg-[#F0F5F5]/60 text-[#064343] inline-flex items-center justify-center transition-colors shrink-0"
            >
              <PopArrowUpRightIcon size={16} className="w-4 h-4 shrink-0" />
            </Link>
          </div>

          {isOverviewError ? (
            <ConnectionErrorState
              error={overviewError}
              size="sm"
              resourceLabel="danh sách học viên phụ trách"
              onRetry={() => refetchOverview()}
            />
          ) : (
            <DataTable
              columns={clientColumns}
              data={overview?.priorityClients ?? []}
              isLoading={isLoadingOverview}
              keyExtractor={(item) => item.id}
              onRowClick={(item) => setSelectedContractId(item.id)}
              tableClassName="w-full min-w-[820px] lg:min-w-full"
              rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
              skeletonRowCount={5}
              emptyState={
                <TicketEmptyState
                  illustration="users"
                  size="sm"
                  title="Chưa có học viên được phân công"
                  subtitle="Các hợp đồng huấn luyện viên đang hiệu lực phụ trách bởi bạn sẽ hiển thị tại đây."
                />
              }
            />
          )}
        </div>

        <MyWeeklyShiftsCard
          title="Lịch làm việc tuần này của tôi"
          linkLabel="Chi tiết lịch làm việc"
          shifts={myWeekShifts}
          isLoading={isLoadingSchedule}
          scheduleHref="/trainer/my-schedule"
          emptyTitle="Chưa có lịch làm việc tuần này"
          emptyDescription="Đăng ký ca để được duyệt lịch trực."
        />
      </div>

      <TrainerClientDetailSlidePanel
        memberPackageId={selectedContractId}
        isOpen={Boolean(selectedContractId)}
        onClose={() => setSelectedContractId(null)}
        onSessionCompleted={(msg) => showToast('success', msg)}
      />
    </div>
  );
}
