'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@/i18n/routing';
import {
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from 'lucide-react';
import {
  PopCalendarIcon,
  PopClipboardTextIcon,
  VuesaxNoteIcon,
} from '@/components/ui/icons';
import workScheduleService from '@/lib/api/modules/workScheduleService';
import { MemberPackageTopTabs } from '@/components/admin/member-packages/MemberPackageTopTabs';
import {
  EmployeeWeeklyScheduleView,
  PendingSchedulesTable,
  RejectModal,
  ShiftAssignmentMatrixTab,
  ShiftOperationSlidePanel,
  type PendingFilterContext,
  type SelectedScheduleContext,
  type ShiftCellOperationTarget,
} from '@/components/admin/schedules';
import {
  Alert,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { FigmaCalendarIcon } from '@/components/ui/date-picker';
import { getErrorMessage } from '@/lib/utils/error-helper';
import type {
  ScheduleRegistration,
  WeeklyScheduleRegistrationListItem,
} from '@/types/schedule';

type ScheduleTopTab = 'schedule' | 'assign' | 'pending';

function getTodayIso(): string {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;
}

function getMondayOfCurrentWeek(): string {
  const date = new Date();
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(date.setDate(diff));
  const year = monday.getFullYear();
  const month = String(monday.getMonth() + 1).padStart(2, '0');
  const dayStr = String(monday.getDate()).padStart(2, '0');
  return `${year}-${month}-${dayStr}`;
}

function offsetWeek(weekStartStr: string, weeks: number): string {
  const [y, m, d] = weekStartStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + weeks * 7);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const dayStr = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${dayStr}`;
}

function formatWeekTitle(weekStartStr: string): string {
  if (!weekStartStr) return '';
  const [y, m, d] = weekStartStr.split('-').map(Number);
  const mon = new Date(y, m - 1, d);
  const sun = new Date(y, m - 1, d + 6);
  const monStr = `${String(mon.getDate()).padStart(2, '0')}/${String(mon.getMonth() + 1).padStart(2, '0')}`;
  const sunStr = `${String(sun.getDate()).padStart(2, '0')}/${String(sun.getMonth() + 1).padStart(2, '0')}/${sun.getFullYear()}`;
  return mon.getFullYear() !== sun.getFullYear()
    ? `${monStr}/${mon.getFullYear()} - ${sunStr}`
    : `${monStr} - ${sunStr}`;
}

export default function AdminSchedulesPage() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<ScheduleTopTab>(() =>
    tabParam === 'pending' ? 'pending' : tabParam === 'assign' ? 'assign' : 'schedule'
  );
  const [shiftOperationTarget, setShiftOperationTarget] =
    useState<ShiftCellOperationTarget | null>(null);

  useEffect(() => {
    if (tabParam === 'pending') {
      setActiveTab('pending');
    } else if (tabParam === 'assign') {
      setActiveTab('assign');
    }
  }, [tabParam]);

  const [weekStart, setWeekStart] = useState<string>(getMondayOfCurrentWeek);
  const currentWeekMonday = useMemo(() => getMondayOfCurrentWeek(), []);
  const todayIso = useMemo(() => getTodayIso(), []);

  const [searchQuery, setSearchQuery] = useState('');
  const [positionFilter, setPositionFilter] = useState('ALL');

  const [processingId, setProcessingId] = useState<string | null>(null);
  const [pendingFilterContext, setPendingFilterContext] = useState<PendingFilterContext | null>(null);

  const [rejectTarget, setRejectTarget] = useState<{
    scheduleId: string;
    isRevoke?: boolean;
    employeeName?: string;
    shiftName?: string;
    workDate?: string;
  } | null>(null);

  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  };

  const {
    data: gridData,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['admin-schedules-weekly', weekStart],
    queryFn: () => workScheduleService.weeklyGrid(weekStart),
  });

  const { data: pendingCountData } = useQuery({
    queryKey: ['admin-schedules-registrations', 'pending-badge-count'],
    queryFn: async () => {
      const res = await workScheduleService.weeklyRegistrations({
        status: 'REGISTERED',
        page: 1,
        pageSize: 1,
      });
      return res.data?.totalCount ?? 0;
    },
  });

  const grid = gridData?.data;

  const { stats } = useMemo(() => {
    if (!grid?.days) {
      return { stats: { pending: 0, approved: 0, rejected: 0 } };
    }
    let pending = 0;
    let approved = 0;
    let rejected = 0;

    for (const day of grid.days) {
      for (const shift of day.shifts) {
        for (const reg of shift.registrations) {
          if (reg.status === 'REGISTERED') pending++;
          else if (reg.status === 'APPROVED' || reg.status === 'COMPLETED') approved++;
          else if (reg.status === 'REJECTED') rejected++;
        }
      }
    }

    return { stats: { pending, approved, rejected } };
  }, [grid]);

  const totalPendingBadge = pendingCountData ?? stats.pending;

  const invalidateAllSchedules = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-schedules-weekly'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-schedules-weekly-detail'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-schedules-registrations'] }),
    ]);

  const approveMutation = useMutation({
    mutationFn: (id: string) => workScheduleService.approve(id),
    onMutate: (id) => setProcessingId(id),
    onSettled: () => setProcessingId(null),
    onSuccess: () => {
      void invalidateAllSchedules();
      showToast('success', 'Duyệt ca làm việc thành công!');
    },
    onError: (err: unknown) => {
      showToast('error', getErrorMessage(err) || 'Không thể duyệt ca làm việc.');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      workScheduleService.reject(id, reason),
    onMutate: ({ id }) => setProcessingId(id),
    onSettled: () => setProcessingId(null),
    onSuccess: () => {
      void invalidateAllSchedules();
      showToast(
        'success',
        rejectTarget?.isRevoke
          ? 'Đã hủy duyệt ca làm việc!'
          : 'Đã từ chối đăng ký ca làm việc!'
      );
      setRejectTarget(null);
    },
    onError: (err: unknown) => {
      showToast('error', getErrorMessage(err) || 'Không thể cập nhật trạng thái ca.');
    },
  });

  const handleOpenReject = (
    reg: ScheduleRegistration,
    shiftName: string,
    workDate: string
  ) => {
    setRejectTarget({
      scheduleId: reg.scheduleId,
      isRevoke: reg.status === 'APPROVED',
      employeeName: reg.employeeName,
      shiftName,
      workDate,
    });
  };

  const navigateToDetailPage = (
    scheduleId: string,
    employeeId: string,
    workDate: string,
    from: 'schedule' | 'pending'
  ) => {
    const qs = new URLSearchParams({
      employeeId,
      workDate,
      from,
    }).toString();
    router.push(`/admin/schedules/${scheduleId}?${qs}`);
  };

  const handleSelectListItem = (item: WeeklyScheduleRegistrationListItem) => {
    navigateToDetailPage(
      item.representativeScheduleId,
      item.employeeId,
      item.weekStart,
      'pending'
    );
  };

  const handleSelectBoardSchedule = (ctx: SelectedScheduleContext) => {
    navigateToDetailPage(ctx.reg.scheduleId, ctx.reg.employeeId, ctx.workDate, 'schedule');
  };

  const handleInspectUnapprovedSlot = (
    employee: { employeeId: string; employeeName: string; employeeCode?: string },
    workDate: string,
    hasPending: boolean
  ) => {
    if (!hasPending) {
      setActiveTab('assign');
      return;
    }
    setPendingFilterContext({
      employeeId: employee.employeeId,
      employeeName: employee.employeeName,
      employeeCode: employee.employeeCode,
      workDate,
      preferStatus: 'REGISTERED',
      triggerKey: Date.now(),
    });
    setActiveTab('pending');
  };

  const isCurrentWeek = weekStart === currentWeekMonday;

  return (
    <div className="w-full flex-1 flex flex-col space-y-3.5 min-[1680px]:space-y-5">
      {typeof document !== 'undefined' &&
        toast &&
        createPortal(
          <div className="fixed top-3.5 md:top-4 left-1/2 lg:left-[calc(50%+130px)] -translate-x-1/2 z-[220] w-max max-w-[calc(100vw-32px)] sm:max-w-[760px] pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200">
            <Alert
              size="sm"
              variant={toast.type === 'success' ? 'success' : 'danger'}
              onClose={() => setToast(null)}
              className="w-auto min-w-[280px] max-w-[calc(100vw-32px)] sm:max-w-[760px] shadow-[0px_8px_24px_rgba(0,0,0,0.15)] border border-[#E5E5E5] bg-white"
            >
              <p className="text-[13px] font-normal text-[#202939] leading-snug sm:whitespace-nowrap">
                {toast.message}
              </p>
            </Alert>
          </div>,
          document.body
        )}

      {/* 3 Top Tabs matching operational workflow */}
      <MemberPackageTopTabs
        tabs={[
          {
            key: 'schedule',
            title: 'Lịch làm việc tuần',
            icon: PopCalendarIcon,
          },
          {
            key: 'assign',
            title: 'Phân công ca',
            icon: PopClipboardTextIcon,
          },
          {
            key: 'pending',
            title: 'Đơn đăng ký chờ duyệt',
            icon: VuesaxNoteIcon,
          },
        ]}
        activeTab={activeTab}
        onTabChange={(tab: ScheduleTopTab) => setActiveTab(tab)}
        stats={[
          { label: 'Đã duyệt tuần này', value: isLoading ? '—' : stats.approved, tone: 'success' },
          { label: 'Chờ duyệt', value: totalPendingBadge, tone: 'warning' },
        ]}
      />

      {activeTab === 'schedule' ? (
        <div className="relative w-full flex-1 bg-white rounded-[8px] px-4 sm:px-5 min-[1680px]:px-8 pt-4 sm:pt-5 min-[1680px]:pt-6 pb-5 min-[1680px]:pb-12 border border-[#E2E8F0] shadow-xs flex flex-col gap-4 min-[1680px]:gap-6">
          {/* Card Header */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 min-[1680px]:gap-4">
            <div className="min-w-0">
              <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
                <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-8 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] pointer-events-none" />
                <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
                  Lịch làm việc nhân viên
                </h2>
              </div>
              <p className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] mt-1 min-[1680px]:mt-1.5 font-normal">
                Theo dõi lịch làm việc đã duyệt và chấm công hàng tuần
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 min-[1680px]:gap-3 shrink-0">
              <div className="relative w-full sm:w-[195px] min-[1680px]:w-[240px] h-[40px] min-[1680px]:h-[48px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                <Search className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5 text-[#697586] shrink-0 stroke-[2.2]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm tên, mã NV..."
                  className="w-full h-full bg-transparent text-[13px] min-[1680px]:text-[14px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="w-5 h-5 rounded-[6px] inline-flex items-center justify-center text-[#94A3B8] hover:bg-[#FEE2E2]/80 hover:text-[#EE0033] transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5 stroke-[2.2]" />
                  </button>
                )}
              </div>

              <Select value={positionFilter} onValueChange={setPositionFilter}>
                <SelectTrigger className="w-full sm:w-[155px] min-[1680px]:w-[180px] h-[40px] min-[1680px]:h-[48px] px-3 min-[1680px]:px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[13px] min-[1680px]:text-[14px] text-[#202939]">
                  <SelectValue placeholder="Chức vụ" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Tất cả chức vụ</SelectItem>
                  <SelectItem value="TRAINER">Huấn luyện viên</SelectItem>
                  <SelectItem value="RECEPTIONIST">Lễ tân</SelectItem>
                </SelectContent>
              </Select>

              {!isCurrentWeek && (
                <button
                  type="button"
                  onClick={() => setWeekStart(currentWeekMonday)}
                  className="h-[40px] min-[1680px]:h-[48px] px-3.5 min-[1680px]:px-4 rounded-[8px] border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[13px] min-[1680px]:text-[14px] font-medium text-[#064343] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Tuần này
                </button>
              )}

              <div className="inline-flex items-center h-[40px] min-[1680px]:h-[48px] rounded-[8px] border border-slate-200 bg-slate-50 divide-x divide-slate-200 overflow-hidden shrink-0">
                <button
                  type="button"
                  onClick={() => setWeekStart(offsetWeek(weekStart, -1))}
                  className="w-9 min-[1680px]:w-11 h-full flex items-center justify-center text-[#475569] hover:bg-slate-100 hover:text-[#011010] transition-colors cursor-pointer"
                  title="Tuần trước"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="px-3 min-[1680px]:px-4 h-full inline-flex items-center gap-2 text-[13px] min-[1680px]:text-[14px] font-medium text-[#011010] tabular-nums whitespace-nowrap select-none">
                  <FigmaCalendarIcon className="w-4 h-4 min-[1680px]:w-[18px] min-[1680px]:h-[18px] text-[#064343] shrink-0" />
                  <span>{formatWeekTitle(weekStart)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setWeekStart(offsetWeek(weekStart, 1))}
                  className="w-9 min-[1680px]:w-11 h-full flex items-center justify-center text-[#475569] hover:bg-slate-100 hover:text-[#011010] transition-colors cursor-pointer"
                  title="Tuần sau"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <EmployeeWeeklyScheduleView
            grid={grid}
            isLoading={isLoading}
            isError={isError}
            error={error}
            searchQuery={searchQuery}
            statusFilter="ALL"
            positionFilter={positionFilter}
            processingId={processingId}
            onRetry={() => refetch()}
            onApprove={(id) => approveMutation.mutate(id)}
            onReject={handleOpenReject}
            onSelectSchedule={handleSelectBoardSchedule}
            onInspectUnapprovedSlot={handleInspectUnapprovedSlot}
          />
        </div>
      ) : activeTab === 'assign' ? (
        <div className="relative w-full flex-1 bg-white rounded-[8px] px-4 sm:px-5 min-[1680px]:px-8 pt-4 sm:pt-5 min-[1680px]:pt-6 pb-5 min-[1680px]:pb-12 border border-[#E2E8F0] shadow-xs flex flex-col gap-4 min-[1680px]:gap-6">
          {/* Card Header */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 min-[1680px]:gap-4">
            <div>
              <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
                <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-8 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] pointer-events-none" />
                <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
                  Phân công ca làm việc
                </h2>
              </div>
              <p className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] mt-1 min-[1680px]:mt-1.5 font-normal">
                Điều phối nhân sự theo định biên từng ca và thay thế nhân sự đột xuất
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 min-[1680px]:gap-4">
              <div className="flex flex-wrap items-center gap-3 min-[1680px]:gap-4 text-[12px] min-[1680px]:text-[12.5px] font-medium">
                <span className="inline-flex items-center gap-1.5 text-[#064343]">
                  <span className="w-2 h-2 rounded-full bg-[#064343] inline-block" />
                  Đủ định biên
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#D97706]">
                  <span className="w-2 h-2 rounded-full bg-[#F59E0B] inline-block" />
                  Thiếu người
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#64748B]">
                  <span className="w-2 h-2 rounded-full bg-[#94A3B8] inline-block" />
                  Trống
                </span>
              </div>

              {!isCurrentWeek && (
                <button
                  type="button"
                  onClick={() => setWeekStart(currentWeekMonday)}
                  className="h-[40px] min-[1680px]:h-[48px] px-3.5 min-[1680px]:px-4 rounded-[8px] border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[13px] min-[1680px]:text-[14px] font-medium text-[#064343] transition-colors cursor-pointer"
                >
                  Tuần này
                </button>
              )}

              <div className="inline-flex items-center h-[40px] min-[1680px]:h-[48px] rounded-[8px] border border-slate-200 bg-slate-50 divide-x divide-slate-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setWeekStart(offsetWeek(weekStart, -1))}
                  className="w-9 min-[1680px]:w-11 h-full flex items-center justify-center text-[#475569] hover:bg-slate-100 hover:text-[#011010] transition-colors cursor-pointer"
                  title="Tuần trước"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="px-3 min-[1680px]:px-4 h-full inline-flex items-center gap-2 text-[13px] min-[1680px]:text-[14px] font-medium text-[#011010] tabular-nums select-none">
                  <FigmaCalendarIcon className="w-4 h-4 min-[1680px]:w-[18px] min-[1680px]:h-[18px] text-[#064343] shrink-0" />
                  <span>{formatWeekTitle(weekStart)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setWeekStart(offsetWeek(weekStart, 1))}
                  className="w-9 min-[1680px]:w-11 h-full flex items-center justify-center text-[#475569] hover:bg-slate-100 hover:text-[#011010] transition-colors cursor-pointer"
                  title="Tuần sau"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <ShiftAssignmentMatrixTab
            grid={grid}
            isLoading={isLoading}
            isError={isError}
            error={error}
            todayIso={todayIso}
            onRetry={() => refetch()}
            onOpenCellOperation={(target) => setShiftOperationTarget(target)}
          />
        </div>
      ) : (
        <PendingSchedulesTable
          filterContext={pendingFilterContext}
          onClearFilterContext={() => setPendingFilterContext(null)}
          onSelectItem={handleSelectListItem}
        />
      )}

      <ShiftOperationSlidePanel
        target={shiftOperationTarget}
        grid={grid}
        onClose={() => setShiftOperationTarget(null)}
        onSuccess={(msg) => showToast('success', msg)}
        onError={(msg) => showToast('error', msg)}
      />

      <RejectModal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        onConfirm={(reason) => {
          if (!rejectTarget) return;
          rejectMutation.mutate({ id: rejectTarget.scheduleId, reason });
        }}
        isLoading={rejectMutation.isPending}
        isRevoke={rejectTarget?.isRevoke}
        employeeName={rejectTarget?.employeeName}
        shiftName={rejectTarget?.shiftName}
        workDate={rejectTarget?.workDate}
      />
    </div>
  );
}
