'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@/i18n/routing';
import { ExternalLink, Tv } from 'lucide-react';
import { Badge, DataTable, type ColumnDef } from '@/components/ui';
import {
  PopBagShoppingIcon,
  PopCalendarIcon,
  PopFaceIdIcon,
  PopFileCheckIcon,
  PopPlusIcon,
  PopUserCheckIcon,
} from '@/components/ui/icons';
import {
  adminMemberPackageService,
  adminMemberService,
  adminPosService,
  staffSelfService,
} from '@/lib/api';
import { useAuthStore } from '@/lib/store/authStore';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import {
  extractPagedTotal,
  TOP_BAR_CONTAINER_CLASS,
  TOP_BAR_PRIMARY_ACTION_CLASS,
  TOP_BAR_SECONDARY_ACTION_CLASS,
  TopTabStats,
} from '@/components/admin/member-packages/MemberPackageTopTabs';
import {
  DashboardStatCards,
  type StatItem,
} from '@/components/admin/dashboard';
import { formatDate, formatVND } from '@/lib/utils/formatters';
import {
  MEMBER_PACKAGE_STATUS_LABELS,
  getMemberPackageStatusBadgeVariant,
} from '@/types/member';
import type { AdminMemberPackageSummaryDto } from '@/types/memberPackage';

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

export default function ReceptionistDashboardPage() {
  const { user } = useAuthStore();
  const isDeskAccount = user?.hasEmployeeProfile === false;
  const [{ todayIso, weekStart }] = useState(() => getVnTodayAndMonday());

  const { data: counterStats, isLoading: isLoadingStats } = useQuery({
    queryKey: ['receptionist-dashboard-stats', todayIso],
    queryFn: async () => {
      const [
        allMembersRes,
        activeMembersRes,
        activeContractsRes,
        expiringContractsRes,
        pendingContractsRes,
        todayPosRes,
      ] = await Promise.all([
        adminMemberService.list({ pageIndex: 1, pageSize: 1 }),
        adminMemberService.list({ pageIndex: 1, pageSize: 1, status: 'ACTIVE' }),
        adminMemberPackageService.getMemberPackages({ status: 'ACTIVE', page: 1, pageSize: 1 }),
        adminMemberPackageService.getMemberPackages({
          status: 'ACTIVE',
          expiringInDays: 7,
          page: 1,
          pageSize: 6,
        }),
        adminMemberPackageService.getMemberPackages({
          status: 'PENDING_PAYMENT',
          page: 1,
          pageSize: 6,
        }),
        adminPosService.getTickets({
          fromDate: todayIso,
          toDate: todayIso,
          page: 1,
          pageSize: 1,
        }),
      ]);

      const pendingItems =
        (pendingContractsRes as unknown as { data?: { items?: AdminMemberPackageSummaryDto[] } })
          ?.data?.items ?? [];
      const expiringItems =
        (expiringContractsRes as unknown as { data?: { items?: AdminMemberPackageSummaryDto[] } })
          ?.data?.items ?? [];

      const seen = new Set<string>();
      const actionContracts: AdminMemberPackageSummaryDto[] = [];
      for (const item of [...pendingItems, ...expiringItems]) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          actionContracts.push(item);
        }
      }

      return {
        totalMembers: extractPagedTotal(allMembersRes),
        activeMembers: extractPagedTotal(activeMembersRes),
        activeContracts: extractPagedTotal(activeContractsRes),
        expiringContracts: extractPagedTotal(expiringContractsRes),
        pendingPaymentContracts: extractPagedTotal(pendingContractsRes),
        todayPosTickets: extractPagedTotal(todayPosRes),
        actionContracts: actionContracts.slice(0, 6),
      };
    },
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });

  const { data: myScheduleRes, isLoading: isLoadingSchedule } = useQuery({
    queryKey: ['receptionist-dashboard-my-schedule', weekStart],
    queryFn: () => staffSelfService.getMyWeeklySchedule({ weekStart, includeCancelled: false }),
    enabled: !isDeskAccount,
    staleTime: 30_000,
  });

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
    [myWeekShifts]
  );

  const statItems = useMemo<StatItem[]>(() => {
    const todayShiftText =
      todayMyShifts.length > 0
        ? todayMyShifts.map((s) => `${s.shiftName} (${s.startTime}-${s.endTime})`).join(', ')
        : 'Không có ca trực hôm nay';

    return [
      {
        id: 'members',
        title: 'Hội viên hoạt động',
        value:
          counterStats?.activeMembers !== undefined
            ? counterStats.activeMembers.toLocaleString('vi-VN')
            : '—',
        subtext:
          counterStats?.totalMembers !== undefined
            ? `Tổng ${counterStats.totalMembers.toLocaleString('vi-VN')} hội viên`
            : 'Quản lý hồ sơ hội viên',
        href: '/receptionist/members',
        icon: PopUserCheckIcon,
        iconBg: 'bg-[#064343]/[0.08]',
        iconColor: 'text-[#064343]',
      },
      {
        id: 'contracts',
        title: 'Hợp đồng hiệu lực',
        value:
          counterStats?.activeContracts !== undefined
            ? counterStats.activeContracts.toLocaleString('vi-VN')
            : '—',
        subtext: `${counterStats?.expiringContracts ?? 0} hợp đồng sắp hết hạn (7 ngày)`,
        href: '/receptionist/contracts?tab=list',
        icon: PopFileCheckIcon,
        iconBg: 'bg-[#064343]/[0.08]',
        iconColor: 'text-[#064343]',
      },
      {
        id: 'pos-today',
        title: 'Vé ngày POS hôm nay',
        value:
          counterStats?.todayPosTickets !== undefined
            ? counterStats.todayPosTickets.toLocaleString('vi-VN')
            : '—',
        subtext: 'Bán vé lẻ & kiểm soát vào tập',
        href: '/receptionist/pos',
        icon: PopBagShoppingIcon,
        iconBg: 'bg-[#064343]/[0.08]',
        iconColor: 'text-[#064343]',
      },
      {
        id: 'my-shifts',
        title: 'Ca trực của tôi hôm nay',
        value: String(todayMyShifts.length),
        subtext: todayShiftText,
        href: '/receptionist/my-schedule',
        icon: PopCalendarIcon,
        iconBg: 'bg-[#064343]/[0.08]',
        iconColor: 'text-[#064343]',
      },
    ];
  }, [counterStats, todayMyShifts]);

  const contractColumns = useMemo<ColumnDef<AdminMemberPackageSummaryDto>[]>(
    () => [
      {
        key: 'member',
        header: 'Hội viên',
        width: 'w-[28%]',
        render: (item) => (
          <div className="min-w-0">
            <Link
              href={`/receptionist/contracts?tab=list&contractId=${item.id}`}
              className="text-[13px] font-medium text-[#064343] hover:underline truncate block"
            >
              {item.memberName}
            </Link>
            <span className="text-[11.5px] text-[#64748B] truncate block">
              {item.memberCode}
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
        key: 'endDate',
        header: 'Hết hạn',
        width: 'w-[16%]',
        className: 'whitespace-nowrap',
        render: (item) => (
          <span className="text-[12.5px] text-[#64748B] tabular-nums">
            {formatDate(item.endDate)}
          </span>
        ),
      },
      {
        key: 'price',
        header: 'Giá trị',
        width: 'w-[15%]',
        className: 'whitespace-nowrap',
        render: (item) => (
          <span className="text-[12.5px] text-[#011010] tabular-nums">
            {formatVND(item.price ?? 0)}
          </span>
        ),
      },
      {
        key: 'status',
        header: 'Trạng thái',
        width: 'w-[15%]',
        className: 'whitespace-nowrap',
        render: (item) => (
          <Badge variant={getMemberPackageStatusBadgeVariant(item.status)}>
            {MEMBER_PACKAGE_STATUS_LABELS[item.status] || item.status}
          </Badge>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-3.5 min-[1680px]:space-y-6 animate-fade-in pb-4 min-[1680px]:pb-8">
      <div className={TOP_BAR_CONTAINER_CLASS}>
        <TopTabStats
          stats={[
            {
              label: 'HĐ sắp hết hạn',
              value: counterStats?.expiringContracts ?? '—',
              tone: 'default',
            },
            {
              label: 'Chờ thanh toán',
              value: counterStats?.pendingPaymentContracts ?? '—',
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
          <Link href="/receptionist/face-enrollment" className={TOP_BAR_SECONDARY_ACTION_CLASS}>
            <PopFaceIdIcon size={16} className="w-4 h-4 text-[#064343] shrink-0" />
            <span>Chấm công FaceID</span>
          </Link>
          <Link href="/receptionist/pos" className={TOP_BAR_SECONDARY_ACTION_CLASS}>
            <PopBagShoppingIcon size={16} className="w-4 h-4 text-[#064343] shrink-0" />
            <span>Bán vé lẻ</span>
          </Link>
          <Link
            href="/receptionist/customer-display"
            target="_blank"
            className={TOP_BAR_SECONDARY_ACTION_CLASS}
          >
            <Tv className="w-4 h-4 text-[#064343] shrink-0" />
            <span>Màn hình POS</span>
          </Link>
          <Link href="/receptionist/contracts" className={TOP_BAR_PRIMARY_ACTION_CLASS}>
            <PopPlusIcon
              size={16}
              stroke="currentColor"
              strokeWidth={0.35}
              className="w-4 h-4 text-white shrink-0"
            />
            <span>Tạo hợp đồng</span>
          </Link>
        </div>
      </div>

      <DashboardStatCards stats={statItems} isLoading={isLoadingStats} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-[1680px]:gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 py-4 min-[1680px]:py-5 shadow-xs flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="relative flex items-center min-h-[24px]">
              <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 bg-[#064343] pointer-events-none" />
              <h2 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-none tracking-[-0.02em]">
                Hợp đồng cần xử lý
              </h2>
            </div>
            <Link
              href="/receptionist/contracts?tab=list"
              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#064343] hover:underline shrink-0"
            >
              <span>Xem tất cả</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          <DataTable
            columns={contractColumns}
            data={counterStats?.actionContracts ?? []}
            isLoading={isLoadingStats}
            keyExtractor={(item) => item.id}
            tableClassName="w-full min-w-[560px] lg:min-w-full"
            rowHeightClass="h-[42px]"
            skeletonRowCount={5}
            emptyState={
              <TicketEmptyState
                title="Hiện không có hợp đồng nào chờ thanh toán hoặc sắp hết hạn trong 7 ngày tới."
              />
            }
          />
        </div>

        <div className="lg:col-span-5 bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 py-4 min-[1680px]:py-5 shadow-xs flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="relative flex items-center min-h-[24px]">
              <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 bg-[#064343] pointer-events-none" />
              <h2 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-none tracking-[-0.02em]">
                {isDeskAccount ? 'Thao tác nhanh tại quầy' : 'Lịch trực tuần này của tôi'}
              </h2>
            </div>
            {!isDeskAccount && (
              <Link
                href="/receptionist/my-schedule"
                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#064343] hover:underline shrink-0"
              >
                <span>Đăng ký / Chi tiết</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>

          {isDeskAccount ? (
            <div className="space-y-2.5">
              <Link
                href="/receptionist/face-enrollment"
                className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#064343]/40 hover:bg-[#064343]/[0.03] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <PopFaceIdIcon size={18} className="text-[#064343] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[#011010] truncate">
                      Chấm công FaceID nhân viên
                    </p>
                    <p className="text-[12px] text-[#64748B] truncate">
                      Mở máy quét nhận diện khuôn mặt đầu/cuối ca
                    </p>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-[#64748B] shrink-0" />
              </Link>
              <Link
                href="/receptionist/members/create"
                className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#064343]/40 hover:bg-[#064343]/[0.03] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <PopUserCheckIcon size={18} className="text-[#064343] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[#011010] truncate">
                      Thêm hội viên mới
                    </p>
                    <p className="text-[12px] text-[#64748B] truncate">
                      Tạo hồ sơ hội viên và gán nhân viên phụ trách
                    </p>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-[#64748B] shrink-0" />
              </Link>
              <Link
                href="/receptionist/member-violations"
                className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#064343]/40 hover:bg-[#064343]/[0.03] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <PopFileCheckIcon size={18} className="text-[#064343] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[#011010] truncate">
                      Ghi nhận vi phạm hội viên
                    </p>
                    <p className="text-[12px] text-[#64748B] truncate">
                      Lập biên bản ghi nhận lỗi vi phạm gửi Admin duyệt
                    </p>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-[#64748B] shrink-0" />
              </Link>
              <Link
                href="/receptionist/customer-display"
                target="_blank"
                className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#064343]/40 hover:bg-[#064343]/[0.03] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Tv className="w-[18px] h-[18px] text-[#064343] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[#011010] truncate">
                      Màn hình phụ khách hàng
                    </p>
                    <p className="text-[12px] text-[#64748B] truncate">
                      Hiển thị mã VietQR và thông tin thanh toán tại quầy
                    </p>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-[#64748B] shrink-0" />
              </Link>
            </div>
          ) : isLoadingSchedule ? (
            <div className="space-y-2.5">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-[52px] rounded-[8px] bg-[#F8FAFC] animate-pulse" />
              ))}
            </div>
          ) : myWeekShifts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center gap-2.5">
              <PopCalendarIcon size={32} className="text-[#94A3B8]" />
              <p className="text-[13.5px] font-medium text-[#011010]">
                Bạn chưa có lịch trực nào trong tuần này
              </p>
              <Link
                href="/receptionist/my-schedule"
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
    </div>
  );
}
