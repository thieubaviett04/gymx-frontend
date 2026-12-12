'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname } from '@/i18n/routing';
import {
  ChevronLeft,
  ChevronRight,
  Search,
  Send,
  Users,
  X,
} from 'lucide-react';
import {
  Alert,
  Checkbox,
  ConfirmDialog,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import {
  PopCalendarIcon,
  PopClipboardTextIcon,
  TrashBinIcon,
} from '@/components/ui/icons';
import { FigmaCalendarIcon } from '@/components/ui/date-picker';
import { ConnectionErrorState } from '@/components/shared';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import { MemberPackageTopTabs } from '@/components/admin/member-packages/MemberPackageTopTabs';
import { staffSelfService } from '@/lib/api';
import { useAuthStore } from '@/lib/store/authStore';
import { useUiStore } from '@/lib/store/uiStore';
import { getErrorMessage } from '@/lib/utils/error-helper';
import { cn } from '@/lib/utils';
import {
  DAY_NAMES_VI,
  formatEmployeePosition,
  SCHEDULE_STATUS_LABELS,
  type ScheduleRegistration,
} from '@/types/schedule';

type MyScheduleTab = 'schedule' | 'register';

function getMondayIso(offsetWeeks = 0): string {
  const vnNow = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const dayOfWeek = vnNow.getUTCDay();
  const diffToMon = (7 + (dayOfWeek - 1)) % 7;
  const mon = new Date(vnNow);
  mon.setUTCDate(vnNow.getUTCDate() - diffToMon + offsetWeeks * 7);
  return `${mon.getUTCFullYear()}-${String(mon.getUTCMonth() + 1).padStart(2, '0')}-${String(
    mon.getUTCDate()
  ).padStart(2, '0')}`;
}

function getVnTodayIso(): string {
  const vnNow = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return `${vnNow.getUTCFullYear()}-${String(vnNow.getUTCMonth() + 1).padStart(2, '0')}-${String(
    vnNow.getUTCDate()
  ).padStart(2, '0')}`;
}

function offsetWeek(weekStartStr: string, weeks: number): string {
  const [y, m, d] = weekStartStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + weeks * 7));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

function formatShortDate(iso: string): string {
  if (!iso || !iso.includes('-')) return iso;
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}

function getDayNumber(dateStr: string): string {
  if (!dateStr || !dateStr.includes('-')) return dateStr;
  const parts = dateStr.split('-');
  return parts[2] || dateStr;
}

function formatWeekTitle(weekStartStr: string): string {
  if (!weekStartStr) return '';
  const [y, m, d] = weekStartStr.split('-').map(Number);
  const mon = new Date(y, m - 1, d);
  const sun = new Date(y, m - 1, d + 6);
  const monStr = `${String(mon.getDate()).padStart(2, '0')}/${String(mon.getMonth() + 1).padStart(
    2,
    '0'
  )}`;
  const sunStr = `${String(sun.getDate()).padStart(2, '0')}/${String(sun.getMonth() + 1).padStart(
    2,
    '0'
  )}`;
  return `Tháng ${sun.getMonth() + 1} / ${sun.getFullYear()} (${monStr} - ${sunStr})`;
}

function formatCheckInTime(value?: string | null): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Ho_Chi_Minh',
  });
}

function getInitials(name: string): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function MyScheduleView() {
  const queryClient = useQueryClient();
  const pathname = usePathname() || '';
  const user = useAuthStore((s) => s.user);
  const isSidebarOpen = useUiStore((s) => s.isSidebarOpen);
  const currentWeekMonday = useMemo(() => getMondayIso(0), []);
  const [todayIso] = useState(() => getVnTodayIso());
  const [activeTab, setActiveTab] = useState<MyScheduleTab>('schedule');
  const [weekStart, setWeekStart] = useState(currentWeekMonday);

  // Filters for Tab 1 (Lịch làm việc tuần)
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Selection for Tab 2 (Đăng ký ca làm việc)
  const [selectedSlots, setSelectedSlots] = useState<
    Record<string, { shiftId: string; workDate: string; shiftName: string }>
  >({});
  const [cancellingItem, setCancellingItem] = useState<{
    scheduleId: string;
    shiftName: string;
    workDate: string;
  } | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const isCurrentWeek = weekStart === currentWeekMonday;

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4500);
  };

  // Tab 1: Personal schedule
  const {
    data: myGrid,
    isLoading: isLoadingMyGrid,
    isError: isErrorMyGrid,
    refetch: refetchMyGrid,
  } = useQuery({
    queryKey: ['staff-my-weekly-schedule', weekStart],
    queryFn: async () => {
      const res = await staffSelfService.getMyWeeklySchedule({
        weekStart,
        includeCancelled: false,
      });
      return res.data;
    },
  });

  // Tab 2: All staff weekly shift matrix (để hiển thị Trống / Thiếu người / Đủ định biên)
  const {
    data: matrixGrid,
    isLoading: isLoadingMatrix,
    isError: isErrorMatrix,
    refetch: refetchMatrix,
  } = useQuery({
    queryKey: ['staff-my-weekly-schedule-matrix', weekStart],
    queryFn: async () => {
      const res = await staffSelfService.getMyWeeklySchedule({
        weekStart,
        includeCancelled: false,
        allStaff: true,
      });
      return res.data;
    },
    enabled: activeTab === 'register',
  });

  const registerMutation = useMutation({
    mutationFn: () =>
      staffSelfService.registerMySchedules(
        Object.values(selectedSlots).map((slot) => ({
          shiftId: slot.shiftId,
          workDate: slot.workDate,
        }))
      ),
    onSuccess: (res) => {
      const count = res.data?.registeredCount ?? Object.keys(selectedSlots).length;
      const skipped = res.data?.skippedReasons ?? [];
      setSelectedSlots({});
      queryClient.invalidateQueries({ queryKey: ['staff-my-weekly-schedule'] });
      queryClient.invalidateQueries({ queryKey: ['staff-my-weekly-schedule-matrix'] });
      queryClient.invalidateQueries({ queryKey: ['receptionist-dashboard-my-schedule'] });
      queryClient.invalidateQueries({ queryKey: ['trainer-dashboard-my-schedule'] });
      showToast(
        'success',
        skipped.length > 0
          ? `Đã đăng ký ${count} ca làm việc. Lưu ý: ${skipped.join(' ')}`
          : `Đã gửi đăng ký ${count} ca làm việc chờ Admin phê duyệt.`
      );
    },
    onError: (err) => {
      showToast('error', getErrorMessage(err));
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (scheduleId: string) => staffSelfService.cancelMySchedule(scheduleId),
    onSuccess: () => {
      setCancellingItem(null);
      queryClient.invalidateQueries({ queryKey: ['staff-my-weekly-schedule'] });
      queryClient.invalidateQueries({ queryKey: ['staff-my-weekly-schedule-matrix'] });
      queryClient.invalidateQueries({ queryKey: ['receptionist-dashboard-my-schedule'] });
      queryClient.invalidateQueries({ queryKey: ['trainer-dashboard-my-schedule'] });
      showToast('success', 'Đã hủy đăng ký ca làm việc thành công.');
    },
    onError: (err) => {
      showToast('error', getErrorMessage(err));
    },
  });

  const myDays = useMemo(() => myGrid?.days ?? [], [myGrid?.days]);

  const weekSummary = useMemo(() => {
    let approved = 0;
    let pending = 0;
    for (const d of myDays) {
      for (const sh of d.shifts) {
        for (const reg of sh.registrations) {
          if (reg.status === 'APPROVED' || reg.status === 'COMPLETED') approved++;
          else if (reg.status === 'REGISTERED') pending++;
        }
      }
    }
    return { approved, pending };
  }, [myDays]);

  const { matrixDayColumns, matrixShiftRows, currentEmployeeId } = useMemo(() => {
    const daysSource = matrixGrid?.days ?? [];
    if (daysSource.length === 0) {
      return {
        matrixDayColumns: [] as { dayLabel: string; date: string }[],
        matrixShiftRows: [] as {
          shiftId: string;
          shiftName: string;
          startTime: string;
          endTime: string;
          maxEmployees: number;
          byDate: Record<
            string,
            {
              approvedCount: number;
              pendingCount: number;
              maxEmployees: number;
              registrations: ScheduleRegistration[];
            }
          >;
        }[],
        currentEmployeeId: matrixGrid?.currentEmployeeId ?? myGrid?.currentEmployeeId ?? null,
      };
    }

    const cols = daysSource.map((d, idx) => ({
      dayLabel: DAY_NAMES_VI[idx % 7],
      date: d.date,
    }));

    const map = new Map<
      string,
      {
        shiftId: string;
        shiftName: string;
        startTime: string;
        endTime: string;
        maxEmployees: number;
        byDate: Record<
          string,
          {
            approvedCount: number;
            pendingCount: number;
            maxEmployees: number;
            registrations: ScheduleRegistration[];
          }
        >;
      }
    >();

    for (const day of daysSource) {
      for (const sh of day.shifts) {
        if (!map.has(sh.shiftId)) {
          map.set(sh.shiftId, {
            shiftId: sh.shiftId,
            shiftName: sh.shiftName,
            startTime: sh.startTime,
            endTime: sh.endTime,
            maxEmployees: sh.maxEmployees,
            byDate: {},
          });
        }
        const approvedCount = sh.registrations.filter(
          (r) => r.status === 'APPROVED' || r.status === 'COMPLETED'
        ).length;
        const pendingCount = sh.registrations.filter((r) => r.status === 'REGISTERED').length;
        map.get(sh.shiftId)!.byDate[day.date] = {
          approvedCount,
          pendingCount,
          maxEmployees: sh.maxEmployees,
          registrations: sh.registrations,
        };
      }
    }

    return {
      matrixDayColumns: cols,
      matrixShiftRows: Array.from(map.values()),
      currentEmployeeId: matrixGrid?.currentEmployeeId ?? myGrid?.currentEmployeeId ?? null,
    };
  }, [matrixGrid, myGrid?.currentEmployeeId]);

  const hasScheduleFilter = Boolean(searchQuery.trim() || statusFilter !== 'ALL');

  const handleResetScheduleFilter = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
  };

  const selectedCount = Object.keys(selectedSlots).length;

  const toggleSlot = (workDate: string, shiftId: string, shiftName: string) => {
    const key = `${workDate}_${shiftId}`;
    setSelectedSlots((prev) => {
      const next = { ...prev };
      if (next[key]) delete next[key];
      else next[key] = { shiftId, workDate, shiftName };
      return next;
    });
  };

  const isTrainerRole =
    Boolean(user?.roles?.some((role) => role.toUpperCase() === 'TRAINER')) ||
    pathname.includes('/trainer');
  const roleLabel = formatEmployeePosition(isTrainerRole ? 'TRAINER' : 'RECEPTIONIST');
  const displayName = user?.fullName || roleLabel;

  return (
    <div className="w-full flex-1 flex flex-col space-y-3.5 min-[1680px]:space-y-5">
      {toast && (
        <div
          className={cn(
            'fixed top-3.5 md:top-4 -translate-x-1/2 z-[120] w-auto max-w-[92vw] sm:max-w-[540px] pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200',
            isSidebarOpen
              ? 'left-1/2 lg:left-[calc(50%+118px)] min-[1680px]:left-[calc(50%+130px)]'
              : 'left-1/2 lg:left-[calc(50%+34px)] min-[1680px]:left-[calc(50%+36px)]'
          )}
        >
          <Alert
            size="sm"
            variant={toast.type === 'success' ? 'success' : 'danger'}
            onClose={() => setToast(null)}
            className="w-auto shadow-[0px_8px_24px_rgba(0,0,0,0.14)] border border-[#E5E5E5] bg-white"
          >
            <p className="text-[11.5px] sm:text-[12px] min-[1680px]:text-[13px] text-[#202939] leading-snug">
              {toast.message}
            </p>
          </Alert>
        </div>
      )}

      {/* Top Tabs Header — Kế thừa MemberPackageTopTabs */}
      <MemberPackageTopTabs<MyScheduleTab>
        tabs={[
          {
            key: 'schedule',
            title: 'Lịch làm việc tuần',
            icon: PopCalendarIcon,
          },
          {
            key: 'register',
            title: 'Đăng ký ca làm việc',
            icon: PopClipboardTextIcon,
          },
        ]}
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        stats={[
          { label: 'Đã duyệt tuần này', value: isLoadingMyGrid ? '—' : weekSummary.approved, tone: 'success' },
          { label: 'Chờ duyệt', value: isLoadingMyGrid ? '—' : weekSummary.pending, tone: 'warning' },
        ]}
      />

      {activeTab === 'schedule' ? (
        <div className="relative w-full bg-white rounded-[8px] px-3.5 sm:px-5 min-[1680px]:px-8 pt-4 min-[1680px]:pt-6 pb-4 min-[1680px]:pb-7 border border-[#E2E8F0] shadow-xs flex flex-col gap-3.5 min-[1680px]:gap-5">
          {/* Card Header */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 min-[1680px]:gap-4">
            <div className="min-w-0">
              <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
                <span className="absolute -left-3.5 sm:-left-5 min-[1680px]:-left-8 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] pointer-events-none" />
                <h2 className="text-[16px] sm:text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
                  Lịch làm việc cá nhân
                </h2>
              </div>
              <p className="text-[12px] sm:text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] mt-1 min-[1680px]:mt-1.5 font-normal">
                Theo dõi lịch trực đã duyệt, ca chờ duyệt và giờ chấm công hàng tuần của bạn
              </p>
            </div>

            <div className="flex flex-wrap xl:flex-nowrap items-center gap-2 min-[1680px]:gap-2.5 self-start xl:self-auto w-full xl:w-auto">
              <div className="relative w-full sm:w-[185px] min-[1680px]:w-[225px] h-[34px] sm:h-[36px] min-[1680px]:h-[42px] px-2.5 sm:px-3 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center gap-2 focus-within:bg-white focus-within:border-[#064343] focus-within:ring-1 focus-within:ring-[#064343]">
                <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 min-[1680px]:w-[18px] min-[1680px]:h-[18px] text-[#697586] shrink-0 stroke-[2.2]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm tên ca làm việc..."
                  className="w-full h-full bg-transparent text-[11.5px] sm:text-[12px] min-[1680px]:text-[13px] text-[#202939] placeholder:text-[#697586] outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-[#697586] hover:text-[#202939] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-[148px] min-[1680px]:w-[168px] h-[34px] sm:h-[36px] min-[1680px]:h-[42px] px-2.5 sm:px-3 bg-slate-50 border border-slate-200 rounded-[8px] text-[11.5px] sm:text-[12px] min-[1680px]:text-[13px] text-[#202939]">
                  <SelectValue placeholder="Trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
                  <SelectItem value="APPROVED">Đã duyệt</SelectItem>
                  <SelectItem value="REGISTERED">Chờ duyệt</SelectItem>
                  <SelectItem value="COMPLETED">Hoàn thành</SelectItem>
                  <SelectItem value="REJECTED">Từ chối</SelectItem>
                </SelectContent>
              </Select>

              {hasScheduleFilter && (
                <button
                  type="button"
                  onClick={handleResetScheduleFilter}
                  className="h-[34px] sm:h-[36px] min-[1680px]:h-[42px] px-2.5 sm:px-3 min-[1680px]:px-3.5 bg-white border border-[#E2E8F0] active:scale-[0.98] font-sans text-[12px] min-[1680px]:text-[13px] font-normal leading-[20px] text-[#EE464C] rounded-[8px] shadow-2xs transition-transform flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <TrashBinIcon className="w-3.5 h-3.5 min-[1680px]:w-4 min-[1680px]:h-4" color="#EE464C" />
                  <span>Xóa bộ lọc</span>
                </button>
              )}

              {!isCurrentWeek && (
                <button
                  type="button"
                  onClick={() => setWeekStart(currentWeekMonday)}
                  className="h-[34px] sm:h-[36px] min-[1680px]:h-[42px] px-2.5 sm:px-3 min-[1680px]:px-3.5 rounded-[8px] border border-slate-200 bg-slate-50 hover:bg-slate-100 font-sans text-[12px] min-[1680px]:text-[13px] font-normal leading-[20px] tracking-[0.01em] text-[#064343] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Tuần này
                </button>
              )}

              <div className="inline-flex items-center h-[34px] sm:h-[36px] min-[1680px]:h-[42px] rounded-[8px] border border-slate-200 bg-slate-50 divide-x divide-slate-200 overflow-hidden shrink-0">
                <button
                  type="button"
                  onClick={() => setWeekStart(offsetWeek(weekStart, -1))}
                  className="w-7 sm:w-8 min-[1680px]:w-10 h-full flex items-center justify-center text-[#475569] hover:bg-slate-100 hover:text-[#011010] transition-colors cursor-pointer"
                  title="Tuần trước"
                >
                  <ChevronLeft className="w-3.5 h-3.5 min-[1680px]:w-4 min-[1680px]:h-4" />
                </button>
                <div className="px-2 sm:px-2.5 min-[1680px]:px-3.5 h-full inline-flex items-center gap-1.5 font-sans text-[12px] min-[1680px]:text-[13px] font-normal leading-[20px] text-[#011010] tabular-nums select-none whitespace-nowrap">
                  <FigmaCalendarIcon className="w-3.5 h-3.5 min-[1680px]:w-4 min-[1680px]:h-4 text-[#064343] shrink-0" />
                  <span>{formatWeekTitle(weekStart)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setWeekStart(offsetWeek(weekStart, 1))}
                  className="w-7 sm:w-8 min-[1680px]:w-10 h-full flex items-center justify-center text-[#475569] hover:bg-slate-100 hover:text-[#011010] transition-colors cursor-pointer"
                  title="Tuần sau"
                >
                  <ChevronRight className="w-3.5 h-3.5 min-[1680px]:w-4 min-[1680px]:h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Weekly Schedule Board — Fill full khối stroke, không highlight ngày hiện tại */}
          <div className="flex flex-col border border-[#E2E8F0] rounded-[8px] overflow-hidden bg-white">
            {isErrorMyGrid ? (
              <div className="p-8">
                <ConnectionErrorState onRetry={() => refetchMyGrid()} />
              </div>
            ) : isLoadingMyGrid ? (
              <div className="p-8 text-center text-[13px] text-[#64748B]">
                Đang tải lịch làm việc tuần...
              </div>
            ) : myDays.length === 0 ? (
              <TicketEmptyState title="Chưa có dữ liệu lịch tuần" />
            ) : (
              <div className="flex flex-col overflow-auto scroll-smooth bg-white [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-transparent [&:hover::-webkit-scrollbar-thumb]:bg-slate-300/90 [&::-webkit-scrollbar-track]:bg-transparent">
                <div className="min-w-[960px] min-[1680px]:min-w-[1280px] flex flex-col">
                  {/* Day Header — plain white, không active */}
                  <div className="grid grid-cols-[180px_repeat(7,minmax(110px,1fr))] min-[1680px]:grid-cols-[220px_repeat(7,minmax(150px,1fr))] border-b border-[#E2E8F0] sticky top-0 z-20 bg-white shrink-0">
                    <div className="h-[52px] min-[1680px]:h-[64px] bg-[#F8FAFC] border-r border-[#E2E8F0] px-3 min-[1680px]:px-4 flex items-center justify-center gap-2 text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#64748B] sticky left-0 z-30">
                      <Users className="w-[16px] min-[1680px]:w-[18px] h-[16px] min-[1680px]:h-[18px] text-[#064343] shrink-0" />
                      <span>Nhân sự</span>
                    </div>

                    {myDays.map((day, idx) => (
                      <div
                        key={day.date}
                        className="h-[52px] min-[1680px]:h-[64px] border-r last:border-r-0 border-[#E2E8F0] flex flex-col items-center justify-center bg-white"
                      >
                        <span className="text-[11.5px] min-[1680px]:text-[12.5px] leading-none text-[#94A3B8]">
                          {DAY_NAMES_VI[idx % 7]}
                        </span>
                        <span className="text-[14px] min-[1680px]:text-[15px] font-semibold leading-none mt-1.5 tabular-nums text-[#064343]">
                          {getDayNumber(day.date)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Single Personal Row — chiều cao gọn khoảng nửa màn hình */}
                  <div className="grid grid-cols-[180px_repeat(7,minmax(110px,1fr))] min-[1680px]:grid-cols-[220px_repeat(7,minmax(150px,1fr))] items-stretch min-h-[168px] min-[1680px]:min-h-[200px]">
                    <div className="bg-[#F8FAFC] border-r border-[#E2E8F0] px-2.5 min-[1680px]:px-3.5 py-3 min-[1680px]:py-4 flex items-center justify-center gap-2 min-[1680px]:gap-2.5 sticky left-0 z-10">
                      <div
                        className={cn(
                          'w-7 h-7 min-[1680px]:w-8 min-[1680px]:h-8 rounded-full text-[10.5px] min-[1680px]:text-[11px] font-semibold flex items-center justify-center shrink-0',
                          isTrainerRole
                            ? 'bg-[#064343] text-white'
                            : 'bg-[#064343]/12 text-[#064343]'
                        )}
                      >
                        {getInitials(displayName)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] truncate leading-tight">
                          {displayName}
                        </p>
                        <p className="text-[10.5px] min-[1680px]:text-[11px] text-[#64748B] truncate mt-0.5">
                          {roleLabel}
                        </p>
                      </div>
                    </div>

                    {myDays.map((day) => {
                      const kw = searchQuery.trim().toLowerCase();
                      const daySlots: Array<{
                        reg: ScheduleRegistration;
                        shiftName: string;
                        startTime: string;
                        endTime: string;
                      }> = [];

                      for (const sh of day.shifts) {
                        for (const reg of sh.registrations) {
                          if (kw && !sh.shiftName.toLowerCase().includes(kw)) continue;
                          if (statusFilter !== 'ALL' && reg.status !== statusFilter) continue;
                          daySlots.push({
                            reg,
                            shiftName: sh.shiftName,
                            startTime: sh.startTime,
                            endTime: sh.endTime,
                          });
                        }
                      }

                      const getCellBg = () => {
                        if (daySlots.length === 0) return 'bg-[#F8FAFC]';
                        const hasApproved = daySlots.some(
                          (s) => s.reg.status === 'APPROVED' || s.reg.status === 'COMPLETED'
                        );
                        if (hasApproved) return 'bg-[#F1FBF7]';
                        const hasPending = daySlots.some((s) => s.reg.status === 'REGISTERED');
                        if (hasPending) return 'bg-[#FEF9C3]/55';
                        return 'bg-[#FEF2F2]';
                      };

                      const isMultiShift = daySlots.length >= 2;

                      return (
                        <div
                          key={day.date}
                          className={cn(
                            'border-r last:border-r-0 border-[#E2E8F0] h-full transition-colors',
                            daySlots.length === 0
                              ? 'p-2.5 flex flex-col justify-center items-center'
                              : isMultiShift
                              ? 'grid grid-rows-2 divide-y divide-[#E2E8F0]'
                              : 'flex flex-col',
                            getCellBg()
                          )}
                        >
                          {daySlots.length === 0 ? (
                            <span className="text-[12px] font-semibold text-[#64748B]">
                              {hasScheduleFilter ? 'Đã lọc' : 'Trống'}
                            </span>
                          ) : (
                            daySlots.map(({ reg, shiftName, startTime, endTime }) => {
                              const checkInLabel = formatCheckInTime(reg.checkInAt);
                              const itemBg =
                                reg.status === 'REGISTERED'
                                  ? 'bg-[#FEF9C3]/55'
                                  : reg.status === 'REJECTED' || reg.status === 'CANCELLED'
                                  ? 'bg-[#FEF2F2]'
                                  : 'bg-[#F1FBF7]';

                              return (
                                <div
                                  key={reg.scheduleId}
                                  className={cn(
                                    'p-2.5 min-[1680px]:p-3 flex-1 h-full flex flex-col justify-between gap-1.5',
                                    itemBg
                                  )}
                                >
                                  <div className="flex items-start justify-between gap-1.5">
                                    <div className="min-w-0">
                                      <p className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] truncate leading-tight">
                                        {shiftName}
                                      </p>
                                      <p className="text-[11px] min-[1680px]:text-[12px] text-[#64748B] tabular-nums leading-tight mt-0.5">
                                        {startTime.slice(0, 5)}–{endTime.slice(0, 5)}
                                      </p>
                                    </div>
                                    <span
                                      className={cn(
                                        'text-[10.5px] min-[1680px]:text-[11.5px] font-semibold leading-tight whitespace-nowrap shrink-0',
                                        reg.status === 'REGISTERED'
                                          ? 'text-[#B45309]'
                                          : reg.status === 'REJECTED' || reg.status === 'CANCELLED'
                                          ? 'text-[#DC2626]'
                                          : 'text-[#064343]'
                                      )}
                                    >
                                      {reg.hasAttendance
                                        ? `Vào ${checkInLabel}${
                                            (reg.lateMinutes ?? 0) > 0
                                              ? ` · ${reg.lateMinutes}p`
                                              : ''
                                          }`
                                        : SCHEDULE_STATUS_LABELS[reg.status] || reg.status}
                                    </span>
                                  </div>

                                  {reg.status === 'REGISTERED' && (
                                    <div className="flex justify-end pt-1">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setCancellingItem({
                                            scheduleId: reg.scheduleId,
                                            shiftName,
                                            workDate: day.date,
                                          })
                                        }
                                        className="w-6 h-6 min-[1680px]:w-7 min-[1680px]:h-7 rounded-[6px] bg-white border border-rose-200 hover:bg-rose-50 flex items-center justify-center cursor-pointer transition-colors"
                                        title="Hủy đơn đăng ký ca"
                                      >
                                        <TrashBinIcon size={15} color="#EE464C" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );
                            })
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* TAB 2: ĐĂNG KÝ CA LÀM VIỆC — Kế thừa chuẩn ShiftAssignmentMatrixTab của Admin */
        <div className="relative w-full flex-1 bg-white rounded-[8px] px-3.5 sm:px-5 min-[1680px]:px-8 pt-4 min-[1680px]:pt-6 pb-4 min-[1680px]:pb-7 border border-[#E2E8F0] shadow-xs flex flex-col gap-3.5 min-[1680px]:gap-5">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 min-[1680px]:gap-4">
            <div className="min-w-0">
              <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
                <span className="absolute -left-3.5 sm:-left-5 min-[1680px]:-left-8 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] pointer-events-none" />
                <h2 className="text-[16px] sm:text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
                  Đăng ký ca làm việc tuần
                </h2>
              </div>
              <div className="mt-1.5 min-[1680px]:mt-2 flex flex-wrap items-center gap-3 min-[1680px]:gap-4 text-[11.5px] sm:text-[12px] min-[1680px]:text-[13px] font-medium">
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
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 min-[1680px]:gap-2.5 shrink-0">
              {!isCurrentWeek && (
                <button
                  type="button"
                  onClick={() => setWeekStart(currentWeekMonday)}
                  className="h-[34px] sm:h-[36px] min-[1680px]:h-[42px] px-2.5 sm:px-3 min-[1680px]:px-3.5 rounded-[8px] border border-slate-200 bg-slate-50 hover:bg-slate-100 font-sans text-[12px] min-[1680px]:text-[13px] font-normal leading-[20px] tracking-[0.01em] text-[#064343] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Tuần này
                </button>
              )}

              <div className="inline-flex items-center h-[34px] sm:h-[36px] min-[1680px]:h-[42px] rounded-[8px] border border-slate-200 bg-slate-50 divide-x divide-slate-200 overflow-hidden shrink-0">
                <button
                  type="button"
                  onClick={() => setWeekStart(offsetWeek(weekStart, -1))}
                  className="w-7 sm:w-8 min-[1680px]:w-10 h-full flex items-center justify-center text-[#475569] hover:bg-slate-100 hover:text-[#011010] transition-colors cursor-pointer"
                  title="Tuần trước"
                >
                  <ChevronLeft className="w-3.5 h-3.5 min-[1680px]:w-4 min-[1680px]:h-4" />
                </button>
                <div className="px-2 sm:px-2.5 min-[1680px]:px-3.5 h-full inline-flex items-center gap-1.5 font-sans text-[12px] min-[1680px]:text-[13px] font-normal leading-[20px] text-[#011010] tabular-nums select-none whitespace-nowrap">
                  <FigmaCalendarIcon className="w-3.5 h-3.5 min-[1680px]:w-4 min-[1680px]:h-4 text-[#064343] shrink-0" />
                  <span>{formatWeekTitle(weekStart)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setWeekStart(offsetWeek(weekStart, 1))}
                  className="w-7 sm:w-8 min-[1680px]:w-10 h-full flex items-center justify-center text-[#475569] hover:bg-slate-100 hover:text-[#011010] transition-colors cursor-pointer"
                  title="Tuần sau"
                >
                  <ChevronRight className="w-3.5 h-3.5 min-[1680px]:w-4 min-[1680px]:h-4" />
                </button>
              </div>

              {selectedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedSlots({})}
                  className="h-[34px] sm:h-[36px] min-[1680px]:h-[42px] px-2.5 sm:px-3 min-[1680px]:px-3.5 rounded-[8px] border border-[#E2E8F0] bg-white hover:bg-slate-50 font-sans text-[12px] min-[1680px]:text-[13px] font-normal leading-[20px] tracking-[0.01em] text-[#475569] cursor-pointer whitespace-nowrap shrink-0"
                >
                  Bỏ chọn
                </button>
              )}

              <button
                type="button"
                disabled={registerMutation.isPending}
                onClick={() => {
                  if (selectedCount === 0) {
                    showToast('error', 'Vui lòng tích chọn ít nhất 1 ca làm việc trước khi gửi duyệt.');
                    return;
                  }
                  registerMutation.mutate();
                }}
                className="h-[34px] sm:h-[36px] min-[1680px]:h-[42px] px-3 sm:px-3.5 min-[1680px]:px-4 rounded-[8px] bg-[#064343] hover:bg-[#053737] disabled:opacity-60 font-sans text-[12px] min-[1680px]:text-[13px] font-normal leading-[20px] tracking-[0.01em] text-white inline-flex items-center gap-1.5 min-[1680px]:gap-2 cursor-pointer disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
              >
                <Send className="w-3.5 h-3.5 min-[1680px]:w-4 min-[1680px]:h-4 stroke-[1.75] shrink-0" />
                <span>
                  {registerMutation.isPending ? 'Đang gửi...' : 'Gửi duyệt'}
                </span>
              </button>
            </div>
          </div>

          <div className="flex-1 flex flex-col border border-[#E2E8F0] rounded-[8px] overflow-hidden bg-white">
            {isErrorMatrix ? (
              <div className="p-8">
                <ConnectionErrorState onRetry={() => refetchMatrix()} />
              </div>
            ) : isLoadingMatrix ? (
              <div className="p-10 text-center text-[13px] text-[#64748B]">
                Đang tải bảng định biên ca làm việc...
              </div>
            ) : matrixShiftRows.length === 0 ? (
              <TicketEmptyState title="Chưa có định nghĩa ca làm việc" />
            ) : (
              <div className="flex-1 overflow-auto min-h-[280px] max-h-[62vh] min-[1680px]:max-h-[calc(100vh-340px)] scroll-smooth bg-white [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-transparent [&:hover::-webkit-scrollbar-thumb]:bg-slate-300/90 [&::-webkit-scrollbar-track]:bg-transparent">
                <div className="min-w-[960px] min-[1680px]:min-w-[1320px]">
                  <div className="grid grid-cols-[170px_repeat(7,minmax(112px,1fr))] min-[1680px]:grid-cols-[200px_repeat(7,minmax(160px,1fr))] border-b border-[#E2E8F0] sticky top-0 z-20 bg-white">
                    <div className="h-[52px] min-[1680px]:h-[64px] bg-[#F8FAFC] border-r border-[#E2E8F0] px-3 min-[1680px]:px-4 flex items-center justify-center gap-2 text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#64748B] sticky left-0 z-30">
                      <FigmaCalendarIcon className="w-[16px] min-[1680px]:w-[18px] h-[16px] min-[1680px]:h-[18px] text-[#064343] shrink-0" />
                      <span>Ca làm việc</span>
                    </div>

                    {matrixDayColumns.map((day) => (
                      <div
                        key={day.date}
                        className="h-[52px] min-[1680px]:h-[64px] border-r last:border-r-0 border-[#E2E8F0] flex flex-col items-center justify-center bg-white"
                      >
                        <span className="text-[11.5px] min-[1680px]:text-[12.5px] leading-none text-[#94A3B8]">
                          {day.dayLabel}
                        </span>
                        <span className="text-[14px] min-[1680px]:text-[15px] font-semibold leading-none mt-1.5 tabular-nums text-[#064343]">
                          {getDayNumber(day.date)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="divide-y divide-[#E2E8F0]">
                    {matrixShiftRows.map((shiftRow) => (
                      <div
                        key={shiftRow.shiftId}
                        className="grid grid-cols-[170px_repeat(7,minmax(112px,1fr))] min-[1680px]:grid-cols-[200px_repeat(7,minmax(160px,1fr))] items-stretch"
                      >
                        <div className="bg-[#F8FAFC] border-r border-[#E2E8F0] px-3 min-[1680px]:px-4 py-3 min-[1680px]:py-4 flex flex-col items-center justify-center text-center sticky left-0 z-10">
                          <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-semibold text-[#011010]">
                            {shiftRow.shiftName}
                          </span>
                          <span className="text-[11px] min-[1680px]:text-[12px] text-[#64748B] tabular-nums mt-0.5">
                            {shiftRow.startTime.slice(0, 5)} – {shiftRow.endTime.slice(0, 5)}
                          </span>
                        </div>

                        {matrixDayColumns.map((day) => {
                          const cell = shiftRow.byDate[day.date];
                          const approvedCount = cell?.approvedCount ?? 0;
                          const pendingCount = cell?.pendingCount ?? 0;
                          const maxEmp = cell?.maxEmployees ?? shiftRow.maxEmployees;
                          const isFull = maxEmp > 0 && approvedCount >= maxEmp;
                          const isPastDay = day.date < todayIso;

                          const regs = cell?.registrations ?? [];
                          const activeStaff = regs.filter(
                            (r) => r.status === 'APPROVED' || r.status === 'COMPLETED'
                          );
                          const pendingStaff = regs.filter((r) => r.status === 'REGISTERED');

                          const myReg = currentEmployeeId
                            ? regs.find(
                                (r) =>
                                  r.employeeId === currentEmployeeId &&
                                  r.status !== 'CANCELLED' &&
                                  r.status !== 'REJECTED'
                              )
                            : undefined;

                          const slotKey = `${day.date}_${shiftRow.shiftId}`;
                          const isSelected = Boolean(selectedSlots[slotKey]);

                          const getShiftCellFill = () => {
                            if (isSelected) return 'bg-[#E6F4F1] ring-1 ring-inset ring-[#064343]';
                            if (isFull) return 'bg-[#F1FBF7]';
                            if (approvedCount > 0) return 'bg-[#FFFBEB]/80';
                            if (pendingCount > 0) return 'bg-[#FEF9C3]/55';
                            return 'bg-[#F8FAFC]';
                          };

                          const canRegister = !isPastDay && !isFull && !myReg;

                          return (
                            <div
                              key={`${shiftRow.shiftId}-${day.date}`}
                              className={cn(
                                'border-r last:border-r-0 border-[#E2E8F0] p-2.5 min-[1680px]:p-3.5 min-h-[175px] min-[1680px]:min-h-[235px] flex flex-col justify-between gap-1.5 min-[1680px]:gap-2 transition-colors',
                                getShiftCellFill()
                              )}
                            >
                              {activeStaff.length === 0 && pendingStaff.length === 0 ? (
                                <div className="flex-1 flex flex-col items-center justify-center gap-0.5">
                                  <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#64748B]">
                                    Trống
                                  </span>
                                  {maxEmp > 0 && (
                                    <span className="text-[11px] min-[1680px]:text-[12px] text-[#94A3B8] tabular-nums">
                                      0/{maxEmp} người
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0 flex-1 space-y-1.5 min-[1680px]:space-y-2">
                                    {activeStaff.slice(0, 4).map((s) => {
                                      const roleText =
                                        (s.position || '').toUpperCase() === 'TRAINER'
                                          ? 'PT trực sàn'
                                          : formatEmployeePosition(s.position);
                                      const isMe = currentEmployeeId && s.employeeId === currentEmployeeId;
                                      return (
                                        <div key={s.scheduleId} className="min-w-0 leading-tight">
                                          <p
                                            className={cn(
                                              'text-[12px] min-[1680px]:text-[12.5px] truncate',
                                              isMe ? 'font-semibold text-[#064343]' : 'font-medium text-[#202939]'
                                            )}
                                          >
                                            {s.employeeName}
                                            {isMe ? ' (Bạn)' : ''}
                                          </p>
                                          <p className="text-[10.5px] min-[1680px]:text-[11px] text-[#64748B] truncate">
                                            {roleText}
                                          </p>
                                        </div>
                                      );
                                    })}
                                    {activeStaff.length < 4 &&
                                      pendingStaff.slice(0, 4 - activeStaff.length).map((s) => {
                                        const roleText =
                                          (s.position || '').toUpperCase() === 'TRAINER'
                                            ? 'PT trực sàn'
                                            : formatEmployeePosition(s.position);
                                        const isMe = currentEmployeeId && s.employeeId === currentEmployeeId;
                                        return (
                                          <div key={s.scheduleId} className="min-w-0 leading-tight">
                                            <p className="text-[12px] min-[1680px]:text-[12.5px] font-medium truncate text-[#B45309]">
                                              {s.employeeName}
                                              {isMe ? ' (Bạn · chờ)' : ' (chờ)'}
                                            </p>
                                            <p className="text-[10.5px] min-[1680px]:text-[11px] text-[#64748B] truncate">
                                              {roleText}
                                            </p>
                                          </div>
                                        );
                                      })}
                                    {activeStaff.length + pendingStaff.length > 4 && (
                                      <p className="text-[11px] min-[1680px]:text-[11.5px] text-[#64748B] whitespace-nowrap truncate">
                                        +{activeStaff.length + pendingStaff.length - 4} nhân sự khác
                                      </p>
                                    )}
                                  </div>

                                  <div className="shrink-0 flex flex-col items-end gap-1">
                                    <span
                                      className={cn(
                                        'text-[11px] min-[1680px]:text-[12px] font-semibold tabular-nums leading-tight whitespace-nowrap',
                                        isFull ? 'text-[#047857]' : 'text-[#D97706]'
                                      )}
                                    >
                                      {approvedCount}/{maxEmp} người
                                    </span>
                                  </div>
                                </div>
                              )}

                              {/* Bottom-right: Checkbox chọn ca (hoặc trạng thái của bản thân) */}
                              <div className="flex items-center justify-end gap-1.5 pt-1">
                                {myReg ? (
                                  myReg.status === 'REGISTERED' ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setCancellingItem({
                                          scheduleId: myReg.scheduleId,
                                          shiftName: shiftRow.shiftName,
                                          workDate: day.date,
                                        })
                                      }
                                      className="w-6 h-6 min-[1680px]:w-7 min-[1680px]:h-7 rounded-[6px] bg-white border border-rose-200 hover:bg-rose-50 flex items-center justify-center cursor-pointer transition-colors"
                                      title="Hủy đơn đăng ký"
                                    >
                                      <TrashBinIcon size={15} color="#EE464C" />
                                    </button>
                                  ) : (
                                    <span className="text-[11px] min-[1680px]:text-[12px] font-semibold text-[#047857]">
                                      Đã duyệt
                                    </span>
                                  )
                                ) : canRegister ? (
                                  <Checkbox
                                    checked={isSelected}
                                    onCheckedChange={() =>
                                      toggleSlot(day.date, shiftRow.shiftId, shiftRow.shiftName)
                                    }
                                    aria-label={`Chọn đăng ký ${shiftRow.shiftName} ngày ${formatShortDate(day.date)}`}
                                  />
                                ) : isFull ? (
                                  <span className="text-[11px] min-[1680px]:text-[12px] font-medium text-[#047857]/80">
                                    Đã đủ
                                  </span>
                                ) : (
                                  <span className="text-[11px] min-[1680px]:text-[12px] text-[#94A3B8]">Đã qua</span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(cancellingItem)}
        onClose={() => setCancellingItem(null)}
        onConfirm={() => {
          if (cancellingItem) cancelMutation.mutate(cancellingItem.scheduleId);
        }}
        title="Hủy đăng ký ca làm việc"
        description={
          cancellingItem
            ? `Bạn chắc chắn muốn hủy đơn đăng ký "${cancellingItem.shiftName}" ngày ${formatShortDate(
                cancellingItem.workDate
              )}?`
            : ''
        }
        confirmText="Xác nhận hủy"
        cancelText="Đóng"
        type="danger"
        isLoading={cancelMutation.isPending}
      />
    </div>
  );
}

export default MyScheduleView;
