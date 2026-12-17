'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@/i18n/routing';
import { Badge, DataTable, type ColumnDef } from '@/components/ui';
import {
  PopArrowUpRightIcon,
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
  consultationService,
  staffSelfService,
} from '@/lib/api';
import { useAuthStore } from '@/lib/store/authStore';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import { ConnectionErrorState } from '@/components/shared';
import {
  MyWeeklyShiftsContent,
  extractWeeklyShifts,
  getVnTodayAndMonday,
} from '@/components/staff';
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
  formatAppointmentDateTime,
  resolveConsultationSource,
  type ConsultationRequestItem,
} from '@/types/consultation';
import {
  MEMBER_PACKAGE_STATUS_LABELS,
  getMemberPackageStatusBadgeVariant,
} from '@/types/member';
import type { AdminMemberPackageSummaryDto } from '@/types/memberPackage';

export default function ReceptionistDashboardPage() {
  const { user } = useAuthStore();
  const isDeskAccount = user?.hasEmployeeProfile === false;
  const [{ todayIso, weekStart }] = useState(() => getVnTodayAndMonday());

  const {
    data: counterStats,
    isLoading: isLoadingStats,
    isError: isStatsError,
    error: statsError,
    refetch: refetchStats,
  } = useQuery({
    queryKey: ['receptionist-dashboard-stats', todayIso],
    queryFn: async () => {
      const [
        allMembersRes,
        activeMembersRes,
        activeContractsRes,
        expiringContractsRes,
        pendingContractsRes,
        todayPosRes,
        pendingConsultationsRes,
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
        consultationService.list({
          status: 'PENDING',
          pageIndex: 1,
          pageSize: 6,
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

      const consultationData = pendingConsultationsRes?.data;
      const pendingConsultations = consultationData?.items ?? [];
      const pendingConsultationCount =
        consultationData?.pendingCount ?? consultationData?.totalCount ?? pendingConsultations.length;
      const confirmedConsultationCount = consultationData?.confirmedCount ?? 0;

      return {
        totalMembers: extractPagedTotal(allMembersRes),
        activeMembers: extractPagedTotal(activeMembersRes),
        activeContracts: extractPagedTotal(activeContractsRes),
        expiringContracts: extractPagedTotal(expiringContractsRes),
        pendingPaymentContracts: extractPagedTotal(pendingContractsRes),
        todayPosTickets: extractPagedTotal(todayPosRes),
        actionContracts: actionContracts.slice(0, 6),
        pendingConsultations: pendingConsultations.slice(0, 6),
        pendingConsultationCount,
        confirmedConsultationCount,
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

  const myWeekShifts = useMemo(
    () => extractWeeklyShifts(myScheduleRes?.data?.days, todayIso),
    [myScheduleRes, todayIso],
  );

  const statItems = useMemo<StatItem[]>(() => {
    const pendingConsultCount = counterStats?.pendingConsultationCount ?? 0;
    const confirmedConsultCount = counterStats?.confirmedConsultationCount ?? 0;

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
        id: 'consultations',
        title: 'Lịch hẹn chờ xác nhận',
        value:
          counterStats?.pendingConsultationCount !== undefined
            ? pendingConsultCount.toLocaleString('vi-VN')
            : '—',
        subtext:
          confirmedConsultCount > 0
            ? `${confirmedConsultCount.toLocaleString('vi-VN')} lịch hẹn đã xác nhận`
            : 'Yêu cầu đặt lịch tư vấn từ khách mới',
        href: '/receptionist/consultations',
        icon: PopCalendarIcon,
        iconBg: 'bg-[#064343]/[0.08]',
        iconColor: 'text-[#064343]',
      },
    ];
  }, [counterStats]);

  const contractColumns = useMemo<ColumnDef<AdminMemberPackageSummaryDto>[]>(
    () => [
      {
        key: 'member',
        header: 'Hội viên',
        width: 'w-[24%]',
        truncate: true,
        render: (item) => (
          <Link
            href={`/receptionist/contracts?tab=list&contractId=${item.id}`}
            className="text-[13px] font-normal text-[#064343] hover:underline truncate block"
            title={item.memberName}
          >
            {item.memberName}
          </Link>
        ),
      },
      {
        key: 'package',
        header: 'Gói tập',
        width: 'w-[23%]',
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
        width: 'w-[14%]',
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
        width: 'w-[16%]',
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
        width: 'w-[23%]',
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

  const consultationColumns = useMemo<ColumnDef<ConsultationRequestItem>[]>(
    () => [
      {
        key: 'customer',
        header: 'Khách hàng',
        width: 'w-[30%]',
        truncate: true,
        render: (item) => (
          <Link
            href="/receptionist/consultations"
            className="text-[13px] font-normal text-[#064343] hover:underline truncate block"
            title={item.fullName}
          >
            {item.fullName}
          </Link>
        ),
      },
      {
        key: 'phoneNumber',
        header: 'Số điện thoại',
        width: 'w-[22%]',
        className: 'whitespace-nowrap',
        render: (item) => (
          <span className="text-[12.5px] text-[#202939] tabular-nums">
            {item.phoneNumber}
          </span>
        ),
      },
      {
        key: 'appointmentAt',
        header: 'Ngày giờ hẹn',
        width: 'w-[30%]',
        className: 'whitespace-nowrap',
        render: (item) => (
          <span className="text-[12.5px] text-[#202939] tabular-nums">
            {formatAppointmentDateTime(item.appointmentAt)}
          </span>
        ),
      },
      {
        key: 'source',
        header: 'Nguồn',
        width: 'w-[18%]',
        className: 'whitespace-nowrap',
        render: (item) => {
          const { sourceLabel } = resolveConsultationSource(item.source, item.note);
          return <span className="text-[12.5px] text-[#64748B]">{sourceLabel}</span>;
        },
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
              label: 'Lịch hẹn chờ xác nhận',
              value: counterStats?.pendingConsultationCount ?? '—',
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

      {isStatsError && !counterStats ? (
        <div className="bg-white rounded-[8px] border border-[#E2E8F0] p-4 sm:p-6 shadow-xs flex-1 flex items-center justify-center">
          <ConnectionErrorState
            error={statsError}
            resourceLabel="dữ liệu tổng quan quầy lễ tân"
            onRetry={() => refetchStats()}
          />
        </div>
      ) : (
        <>
          <DashboardStatCards stats={statItems} isLoading={isLoadingStats} />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-[1680px]:gap-6 items-stretch">
        <div className="lg:col-span-6 bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 pt-4 sm:pt-5 min-[1680px]:pt-6 pb-4 sm:pb-5 min-[1680px]:pb-6 shadow-xs flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="relative flex items-center min-h-[24px]">
              <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 bg-[#064343] pointer-events-none" />
              <h2 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-none tracking-[-0.02em]">
                Hợp đồng cần xử lý
              </h2>
            </div>
            <Link
              href="/receptionist/contracts?tab=list"
              title="Xem tất cả hợp đồng"
              aria-label="Xem tất cả hợp đồng"
              className="w-8 h-8 rounded-[8px] border border-[#E2E8F0] bg-white hover:border-[#064343]/35 hover:bg-[#F0F5F5]/60 text-[#064343] inline-flex items-center justify-center transition-colors shrink-0"
            >
              <PopArrowUpRightIcon size={16} className="w-4 h-4 shrink-0" />
            </Link>
          </div>

          <DataTable
            columns={contractColumns}
            data={counterStats?.actionContracts ?? []}
            isLoading={isLoadingStats}
            keyExtractor={(item) => item.id}
            tableClassName="w-full min-w-[520px] lg:min-w-full"
            rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
            skeletonRowCount={5}
            emptyState={
              <TicketEmptyState
                illustration="clipboard"
                size="sm"
                title="Không có hợp đồng cần xử lý"
                subtitle="Hiện chưa có hợp đồng nào chờ thanh toán hoặc sắp hết hạn trong 7 ngày tới."
              />
            }
          />
        </div>

        <div className="lg:col-span-6 bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 pt-4 sm:pt-5 min-[1680px]:pt-6 pb-4 sm:pb-5 min-[1680px]:pb-6 shadow-xs flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="relative flex items-center min-h-[24px]">
              <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 bg-[#064343] pointer-events-none" />
              <h2 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-none tracking-[-0.02em]">
                {isDeskAccount ? 'Lịch hẹn tư vấn chờ xác nhận' : 'Lịch trực tuần này của tôi'}
              </h2>
            </div>
            <Link
              href={isDeskAccount ? '/receptionist/consultations' : '/receptionist/my-schedule'}
              title={isDeskAccount ? 'Xem tất cả lịch hẹn tư vấn' : 'Xem chi tiết lịch trực'}
              aria-label={isDeskAccount ? 'Xem tất cả lịch hẹn tư vấn' : 'Xem chi tiết lịch trực'}
              className="w-8 h-8 rounded-[8px] border border-[#E2E8F0] bg-white hover:border-[#064343]/35 hover:bg-[#F0F5F5]/60 text-[#064343] inline-flex items-center justify-center transition-colors shrink-0"
            >
              <PopArrowUpRightIcon size={16} className="w-4 h-4 shrink-0" />
            </Link>
          </div>

          {isDeskAccount ? (
            <DataTable
              columns={consultationColumns}
              data={counterStats?.pendingConsultations ?? []}
              isLoading={isLoadingStats}
              keyExtractor={(item) => item.id}
              tableClassName="w-full min-w-[460px] lg:min-w-full"
              rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
              skeletonRowCount={5}
              emptyState={
                <TicketEmptyState
                  illustration="calendar"
                  size="sm"
                  title="Chưa có lịch hẹn chờ xác nhận"
                  subtitle="Lịch hẹn tư vấn mới từ khách hàng sẽ hiển thị tại đây."
                />
              }
            />
          ) : (
            <MyWeeklyShiftsContent
              shifts={myWeekShifts}
              isLoading={isLoadingSchedule}
              scheduleHref="/receptionist/my-schedule"
              emptyTitle="Bạn chưa có lịch trực nào trong tuần này"
            />
          )}
        </div>
      </div>
        </>
      )}
    </div>
  );
}
