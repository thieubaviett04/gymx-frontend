'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@/i18n/routing';
import { CheckCircle2, Clock3, ExternalLink } from 'lucide-react';
import { Alert, Badge, DataTable, type ColumnDef } from '@/components/ui';
import {
  KpiTargetIcon,
  PopCalendarIcon,
  PopUsersIcon,
} from '@/components/ui/icons';
import { staffSelfService, trainerService } from '@/lib/api';
import { useUiStore } from '@/lib/store/uiStore';
import {
  TOP_BAR_CONTAINER_CLASS,
  TOP_BAR_PRIMARY_ACTION_CLASS,
  TOP_BAR_SECONDARY_ACTION_CLASS,
  TopTabStats,
} from '@/components/admin/member-packages/MemberPackageTopTabs';
import {
  DashboardStatCards,
  type StatItem,
} from '@/components/admin/dashboard';
import { getPackageStatusBadgeConfig } from '@/components/admin/member-packages/detail/packageDetailHelpers';
import { TrainerClientDetailSlidePanel } from '@/components/trainer';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import { formatDate } from '@/lib/utils/formatters';
import { cn } from '@/lib/utils';
import type { TrainerClientSummary } from '@/types/trainer';

function getVnTodayAndMonday() {
  const vnNow = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const year = vnNow.getUTCFullYear();
  const month = String(vnNow.getUTCMonth() + 1).padStart(2, '0');
  const day = String(vnNow.getUTCDate()).padStart(2, '0');
  const todayIso = `${year}-${month}-${day}`;

  const dayOfWeek = vnNow.getUTCDay();
  const diffToMon = (7 + (dayOfWeek - 1)) % 7;
  const mon = new Date(vnNow);
  mon.setUTCDate(vnNow.getUTCDate() - diffToMon);
  const weekStart = `${mon.getUTCFullYear()}-${String(mon.getUTCMonth() + 1).padStart(2, '0')}-${String(mon.getUTCDate()).padStart(2, '0')}`;

  return { todayIso, weekStart };
}

const SCHEDULE_STATUS_BADGE: Record<
  string,
  { label: string; variant: 'active' | 'inactive' | 'warning' }
> = {
  APPROVED: { label: 'Đã duyệt', variant: 'active' },
  REGISTERED: { label: 'Chờ duyệt', variant: 'warning' },
  COMPLETED: { label: 'Hoàn thành', variant: 'active' },
  REJECTED: { label: 'Từ chối', variant: 'inactive' },
  CANCELLED: { label: 'Đã hủy', variant: 'inactive' },
};

const WEEKDAY_VN = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];

function formatWeekdayDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return `${WEEKDAY_VN[dt.getDay()]} · ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
}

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

  const { data: overviewRes, isLoading: isLoadingOverview } = useQuery({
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

  const myWeekShifts = useMemo(() => {
    const days = myScheduleRes?.data?.days ?? [];
    const list: Array<{
      scheduleId: string;
      date: string;
      shiftName: string;
      startTime: string;
      endTime: string;
      status: string;
      isToday: boolean;
    }> = [];

    for (const day of days) {
      for (const shift of day.shifts ?? []) {
        for (const reg of shift.registrations ?? []) {
          list.push({
            scheduleId: reg.scheduleId,
            date: day.date,
            shiftName: shift.shiftName,
            startTime: shift.startTime,
            endTime: shift.endTime,
            status: reg.status,
            isToday: day.date === todayIso,
          });
        }
      }
    }
    return list;
  }, [myScheduleRes, todayIso]);

  const todayMyShifts = useMemo(
    () => myWeekShifts.filter((s) => s.isToday && s.status !== 'REJECTED'),
    [myWeekShifts],
  );

  const statItems = useMemo<StatItem[]>(() => {
    const todayShiftText =
      todayMyShifts.length > 0
        ? todayMyShifts.map((s) => `${s.shiftName} ${s.startTime}-${s.endTime}`).join(', ')
        : 'Không có ca trực hôm nay';

    const completedSessions = overview?.completedSessionsThisMonth;
    const targetSessions = overview?.targetSessionsThisMonth;
    const kpiSubtext =
      completedSessions !== undefined && targetSessions
        ? `Chỉ tiêu tháng ${targetSessions} buổi`
        : 'Tính theo buổi dạy hoàn thành tháng này';

    return [
      {
        id: 'active-clients',
        title: 'Học viên PT đang phụ trách',
        value:
          overview?.activeClientsCount !== undefined
            ? overview.activeClientsCount.toLocaleString('vi-VN')
            : '—',
        subtext:
          overview?.totalClientsCount !== undefined
            ? `Tổng ${overview.totalClientsCount.toLocaleString('vi-VN')} hợp đồng PT`
            : 'Danh sách học viên được phân công',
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
        subtext: kpiSubtext,
        href: '/trainer/my-kpi',
        icon: KpiTargetIcon,
        iconBg: 'bg-[#064343]/[0.08]',
        iconColor: 'text-[#064343]',
      },
      {
        id: 'my-shifts',
        title: 'Ca làm việc hôm nay',
        value: String(todayMyShifts.length),
        subtext: todayShiftText,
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
        subtext: 'Còn tối đa 3 buổi hoặc sắp hết hạn',
        href: '/trainer/clients?status=LOW_SESSIONS',
        icon: Clock3,
        iconBg: 'bg-[#064343]/[0.08]',
        iconColor: 'text-[#064343]',
      },
    ];
  }, [overview, todayMyShifts]);

  const clientColumns = useMemo<ColumnDef<TrainerClientSummary>[]>(
    () => [
      {
        key: 'member',
        header: 'Học viên',
        width: 'w-[28%]',
        render: (item) => (
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => setSelectedContractId(item.id)}
              className="text-[13px] font-medium text-[#064343] hover:underline truncate block text-left w-full cursor-pointer"
              title={item.memberName}
            >
              {item.memberName}
            </button>
            <span className="text-[11.5px] text-[#64748B] truncate block">
              {item.memberCode} · {item.memberPhone || 'Chưa có SĐT'}
            </span>
          </div>
        ),
      },
      {
        key: 'package',
        header: 'Gói tập',
        width: 'w-[26%]',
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
        width: 'w-[16%]',
        className: 'whitespace-nowrap',
        render: (item) => (
          <span className="text-[12.5px] text-[#011010] tabular-nums">
            {item.usedSessions}/{item.totalSessions} buổi
          </span>
        ),
      },
      {
        key: 'endDate',
        header: 'Hết hạn',
        width: 'w-[14%]',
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
        width: 'w-[16%]',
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

      <div className={TOP_BAR_CONTAINER_CLASS}>
        <TopTabStats
          stats={[
            {
              label: 'Học viên hiệu lực',
              value: overview?.activeClientsCount ?? '—',
              tone: 'default',
            },
            {
              label: 'Buổi dạy tháng này',
              value: overview?.completedSessionsThisMonth ?? '—',
              tone: 'default',
            },
            {
              label: 'Ca tuần này',
              value: myWeekShifts.length,
              tone: 'default',
            },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2 justify-end">
          <Link href="/trainer/my-schedule" className={TOP_BAR_SECONDARY_ACTION_CLASS}>
            <PopCalendarIcon size={16} className="w-4 h-4 text-[#064343] shrink-0" />
            <span>Đăng ký ca làm</span>
          </Link>
          <Link href="/trainer/my-kpi" className={TOP_BAR_SECONDARY_ACTION_CLASS}>
            <KpiTargetIcon size={16} className="w-4 h-4 text-[#064343] shrink-0" />
            <span>KPI của tôi</span>
          </Link>
          <Link href="/trainer/clients" className={TOP_BAR_PRIMARY_ACTION_CLASS}>
            <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
            <span>Học viên PT</span>
          </Link>
        </div>
      </div>

      <DashboardStatCards stats={statItems} isLoading={isLoadingOverview} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-[1680px]:gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 py-4 min-[1680px]:py-5 shadow-xs flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="relative flex items-center min-h-[24px]">
              <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 bg-[#064343] pointer-events-none" />
              <h2 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-none tracking-[-0.02em]">
                Học viên PT đang phụ trách
              </h2>
            </div>
            <Link
              href="/trainer/clients"
              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#064343] hover:underline shrink-0"
            >
              <span>Xem tất cả</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          <DataTable
            columns={clientColumns}
            data={overview?.priorityClients ?? []}
            isLoading={isLoadingOverview}
            keyExtractor={(item) => item.id}
            onRowClick={(item) => setSelectedContractId(item.id)}
            tableClassName="w-full min-w-[560px] lg:min-w-full"
            rowHeightClass="h-[42px]"
            skeletonRowCount={5}
            emptyState={
              <TicketEmptyState
                title="Hiện chưa có hợp đồng PT nào đang hiệu lực được phân công cho bạn."
              />
            }
          />
        </div>

        <div className="lg:col-span-5 bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 py-4 min-[1680px]:py-5 shadow-xs flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="relative flex items-center min-h-[24px]">
              <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 bg-[#064343] pointer-events-none" />
              <h2 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-none tracking-[-0.02em]">
                Lịch làm việc tuần này của tôi
              </h2>
            </div>
            <Link
              href="/trainer/my-schedule"
              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#064343] hover:underline shrink-0"
            >
              <span>Chi tiết lịch</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          {isLoadingSchedule ? (
            <div className="space-y-2.5">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-[52px] rounded-[8px] bg-[#F8FAFC] animate-pulse" />
              ))}
            </div>
          ) : myWeekShifts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center gap-2.5">
              <PopCalendarIcon size={32} className="text-[#94A3B8]" />
              <p className="text-[13.5px] font-medium text-[#011010]">
                Bạn chưa có lịch làm việc nào trong tuần này
              </p>
              <Link
                href="/trainer/my-schedule"
                className="h-[36px] px-4 rounded-[8px] bg-[#064343] hover:bg-[#053737] text-white text-[13px] font-medium inline-flex items-center justify-center transition-colors"
              >
                Đăng ký ca làm việc
              </Link>
            </div>
          ) : (
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {myWeekShifts.map((shift) => {
                const badge = SCHEDULE_STATUS_BADGE[shift.status] ?? {
                  label: shift.status,
                  variant: 'warning' as const,
                };
                return (
                  <div
                    key={shift.scheduleId}
                    className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[8px] border transition-colors ${
                      shift.isToday
                        ? 'bg-[#064343]/[0.05] border-[#064343]/30'
                        : 'bg-[#F8FAFC] border-[#E2E8F0]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-semibold text-[#011010]">
                          {formatWeekdayDate(shift.date)}
                        </span>
                        {shift.isToday && (
                          <span className="px-1.5 py-0.5 rounded text-[10.5px] font-semibold bg-[#064343] text-white">
                            Hôm nay
                          </span>
                        )}
                      </div>
                      <p className="text-[12.5px] text-[#64748B] mt-0.5">
                        {shift.shiftName} · {shift.startTime} - {shift.endTime}
                      </p>
                    </div>
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                  </div>
                );
              })}
            </div>
          )}
        </div>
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
