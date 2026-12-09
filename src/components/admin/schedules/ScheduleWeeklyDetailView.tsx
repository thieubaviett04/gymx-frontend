'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Loader2,
  Users,
} from 'lucide-react';
import { useRouter } from '@/i18n/routing';
import { useUiStore } from '@/lib/store/uiStore';
import workScheduleService from '@/lib/api/modules/workScheduleService';
import { ConnectionErrorState } from '@/components/shared';
import { Alert } from '@/components/ui';
import { FigmaCalendarIcon } from '@/components/ui/date-picker';
import { FolderOpenIcon, TrashBinIcon } from '@/components/ui/icons';
import { cn } from '@/lib/utils';
import { getErrorMessage } from '@/lib/utils/error-helper';
import {
  DAY_NAMES_VI,
  formatEmployeePosition,
  SCHEDULE_STATUS_LABELS,
  type PagedScheduleRegistrationsResponse,
  type ScheduleRegistration,
  type ScheduleRegistrationListItem,
  type ScheduleStatus,
} from '@/types/schedule';
import { RejectModal } from './RejectModal';

interface ScheduleWeeklyDetailViewProps {
  scheduleId: string;
  initialEmployeeId?: string;
  initialWorkDate?: string;
  fromTab?: string;
}

interface DayShiftItem {
  scheduleId: string;
  shiftId: string;
  shiftName: string;
  startTime: string;
  endTime: string;
  workDate: string;
  maxEmployees: number;
  approvedCount: number;
  reg: ScheduleRegistration;
  shiftRegistrations: ScheduleRegistration[];
}

type StagedDecision =
  | { action: 'APPROVE' }
  | { action: 'REJECT'; reason: string };

function getTodayIso(): string {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;
}

function getMondayOfDateStr(dateStr: string): string {
  if (!dateStr || !dateStr.includes('-')) return getMondayOfCurrentWeek();
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay();
  const diff = dt.getDate() - day + (day === 0 ? -6 : 1);
  const mon = new Date(y, m - 1, diff);
  return `${mon.getFullYear()}-${String(mon.getMonth() + 1).padStart(2, '0')}-${String(
    mon.getDate()
  ).padStart(2, '0')}`;
}

function getMondayOfCurrentWeek(): string {
  const date = new Date();
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(date.setDate(diff));
  return `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(
    monday.getDate()
  ).padStart(2, '0')}`;
}

function formatShortDate(dateStr: string): string {
  if (!dateStr || !dateStr.includes('-')) return dateStr;
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}`;
}

function getDayNumber(dateStr: string): string {
  const parts = dateStr.split('-');
  return parts[2] || dateStr;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatCheckInTime(iso?: string | null): string {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function getStatusTextColor(status: ScheduleStatus): string {
  switch (status) {
    case 'APPROVED':
      return 'text-[#064343]';
    case 'REGISTERED':
      return 'text-[#B45309]';
    case 'REJECTED':
    case 'CANCELLED':
    case 'ABSENT':
      return 'text-[#DC2626]';
    case 'COMPLETED':
      return 'text-[#0369A1]';
    default:
      return 'text-[#64748B]';
  }
}

export function ScheduleWeeklyDetailView({
  scheduleId,
  initialEmployeeId,
  initialWorkDate,
  fromTab,
}: ScheduleWeeklyDetailViewProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const setHeaderRightContent = useUiStore((s) => s.setHeaderRightContent);
  const todayIso = useMemo(() => getTodayIso(), []);

  const [focusedScheduleId, setFocusedScheduleId] = useState<string>(scheduleId);
  const [resolvedEmployeeId, setResolvedEmployeeId] = useState<string>(
    initialEmployeeId || ''
  );
  const [weekStart, setWeekStart] = useState<string>(() =>
    initialWorkDate ? getMondayOfDateStr(initialWorkDate) : getMondayOfCurrentWeek()
  );

  // Staged approvals/rejections before clicking "Lưu lại"
  const [stagedChanges, setStagedChanges] = useState<Record<string, StagedDecision>>({});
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

  // Fallback lookup if route opened directly without query params
  const { data: fallbackRegRes, isLoading: isLoadingFallback } = useQuery({
    queryKey: ['admin-schedule-fallback-lookup', scheduleId],
    queryFn: async () => {
      const res = await workScheduleService.registrations({ page: 1, pageSize: 200 });
      const paged = res.data as PagedScheduleRegistrationsResponse | undefined;
      return paged?.items?.find((i) => i.scheduleId === scheduleId) ?? null;
    },
    enabled: Boolean(scheduleId && (!initialEmployeeId || !initialWorkDate)),
  });

  useEffect(() => {
    if (fallbackRegRes) {
      if (!resolvedEmployeeId) setResolvedEmployeeId(fallbackRegRes.employeeId);
      if (!initialWorkDate && fallbackRegRes.workDate) {
        setWeekStart(getMondayOfDateStr(fallbackRegRes.workDate));
      }
    }
  }, [fallbackRegRes, resolvedEmployeeId, initialWorkDate]);

  const {
    data: weekGridRes,
    isLoading: isLoadingWeek,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['admin-schedules-weekly-detail', weekStart, resolvedEmployeeId || 'all'],
    queryFn: () => workScheduleService.weeklyGrid(weekStart, true),
    enabled: Boolean(weekStart),
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const grid = weekGridRes?.data;

  const {
    employeeInfo,
    dayColumns,
    allEmployeeShifts,
    pendingWeekIds,
    summaryCounts,
    shiftCatalogRows,
  } = useMemo(() => {
    const empty = {
      employeeInfo: null as {
        employeeId: string;
        employeeName: string;
        employeeCode?: string;
        position: string;
      } | null,
      dayColumns: [] as {
        dayLabel: string;
        date: string;
        shifts: DayShiftItem[];
      }[],
      allEmployeeShifts: [] as DayShiftItem[],
      pendingWeekIds: [] as string[],
      summaryCounts: { approved: 0, pending: 0 },
      shiftCatalogRows: [] as {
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
    };

    if (!grid?.days) return empty;

    let empMeta: typeof empty.employeeInfo = null;
    let targetEmpId = resolvedEmployeeId;

    if (!targetEmpId) {
      for (const day of grid.days) {
        for (const shift of day.shifts) {
          const found = shift.registrations.find(
            (r) => r.scheduleId === focusedScheduleId || r.scheduleId === scheduleId
          );
          if (found) {
            targetEmpId = found.employeeId;
            break;
          }
        }
        if (targetEmpId) break;
      }
    }

    const cols: typeof empty.dayColumns = [];
    const flatShifts: DayShiftItem[] = [];
    const pendingIds: string[] = [];
    let approved = 0;
    let pending = 0;

    const shiftMap = new Map<
      string,
      (typeof empty.shiftCatalogRows)[number]
    >();

    grid.days.forEach((day, idx) => {
      const dayLabel = DAY_NAMES_VI[idx % 7];
      const empMatches: DayShiftItem[] = [];

      for (const shift of day.shifts) {
        const approvedCount = shift.registrations.filter(
          (r) => r.status === 'APPROVED' || r.status === 'COMPLETED'
        ).length;
        const pendingCount = shift.registrations.filter(
          (r) => r.status === 'REGISTERED'
        ).length;

        if (!shiftMap.has(shift.shiftId)) {
          shiftMap.set(shift.shiftId, {
            shiftId: shift.shiftId,
            shiftName: shift.shiftName,
            startTime: shift.startTime,
            endTime: shift.endTime,
            maxEmployees: shift.maxEmployees,
            byDate: {},
          });
        }
        shiftMap.get(shift.shiftId)!.byDate[day.date] = {
          approvedCount,
          pendingCount,
          maxEmployees: shift.maxEmployees,
          registrations: shift.registrations,
        };

        for (const reg of shift.registrations) {
          if (targetEmpId && reg.employeeId === targetEmpId) {
            if (!empMeta) {
              empMeta = {
                employeeId: reg.employeeId,
                employeeName: reg.employeeName,
                employeeCode: reg.employeeCode,
                position: reg.position,
              };
            }
            const item: DayShiftItem = {
              scheduleId: reg.scheduleId,
              shiftId: shift.shiftId,
              shiftName: shift.shiftName,
              startTime: shift.startTime,
              endTime: shift.endTime,
              workDate: day.date,
              maxEmployees: shift.maxEmployees,
              approvedCount,
              reg,
              shiftRegistrations: shift.registrations,
            };
            empMatches.push(item);
            flatShifts.push(item);

            if (reg.status === 'REGISTERED') {
              pending++;
              if (approvedCount < shift.maxEmployees) {
                pendingIds.push(reg.scheduleId);
              }
            } else if (reg.status === 'APPROVED' || reg.status === 'COMPLETED') {
              approved++;
            }
          }
        }
      }

      cols.push({
        dayLabel,
        date: day.date,
        shifts: empMatches,
      });
    });

    if (!empMeta && fallbackRegRes) {
      empMeta = {
        employeeId: fallbackRegRes.employeeId,
        employeeName: fallbackRegRes.employeeName,
        employeeCode: fallbackRegRes.employeeCode,
        position: fallbackRegRes.position,
      };
    }

    return {
      employeeInfo: empMeta,
      dayColumns: cols,
      allEmployeeShifts: flatShifts,
      pendingWeekIds: pendingIds,
      summaryCounts: { approved, pending },
      shiftCatalogRows: Array.from(shiftMap.values()),
    };
  }, [grid, resolvedEmployeeId, focusedScheduleId, scheduleId, fallbackRegRes]);

  const activeShiftItem: DayShiftItem | null = useMemo(() => {
    if (allEmployeeShifts.length === 0) return null;
    return (
      allEmployeeShifts.find((s) => s.scheduleId === focusedScheduleId) ??
      allEmployeeShifts.find((s) => s.scheduleId === scheduleId) ??
      allEmployeeShifts[0]
    );
  }, [allEmployeeShifts, focusedScheduleId, scheduleId]);

  const backHref = fromTab === 'pending' ? '/admin/schedules?tab=pending' : '/admin/schedules';
  const isTrainer = (employeeInfo?.position || '').toUpperCase() === 'TRAINER';
  const stagedCount = Object.keys(stagedChanges).length;

  const invalidateAllSchedules = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-schedules-weekly'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-schedules-weekly-detail'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-schedules-registrations'] }),
    ]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const entries = Object.entries(stagedChanges);
      let approveIds: string[] = [];
      let rejectEntries: { id: string; reason: string }[] = [];

      if (entries.length > 0) {
        approveIds = entries
          .filter(([, d]) => d.action === 'APPROVE')
          .map(([id]) => id);
        rejectEntries = entries
          .filter(([, d]) => d.action === 'REJECT')
          .map(([id, d]) => ({ id, reason: (d as { action: 'REJECT'; reason: string }).reason }));
      } else if (pendingWeekIds.length > 0) {
        approveIds = pendingWeekIds;
      }

      if (approveIds.length === 0 && rejectEntries.length === 0) {
        return { approved: 0, rejected: 0, failed: 0 };
      }

      let approved = 0;
      let rejected = 0;
      let failed = 0;

      if (approveIds.length > 0) {
        try {
          const res = await workScheduleService.bulkApprove(approveIds);
          approved += res.data?.approvedCount ?? approveIds.length;
          failed += res.data?.failedCount ?? 0;
        } catch {
          failed += approveIds.length;
        }
      }

      if (rejectEntries.length > 0) {
        const results = await Promise.allSettled(
          rejectEntries.map((r) => workScheduleService.reject(r.id, r.reason))
        );
        results.forEach((r) => {
          if (r.status === 'fulfilled') rejected++;
          else failed++;
        });
      }

      return { approved, rejected, failed };
    },
    onSuccess: async ({ approved, rejected, failed }) => {
      setStagedChanges({});
      await invalidateAllSchedules();

      if (approved === 0 && rejected === 0 && failed === 0) {
        router.push(backHref);
        return;
      }

      if (failed > 0 && approved === 0 && rejected === 0) {
        showToast('error', 'Không thể lưu các thay đổi. Vui lòng thử lại.');
        return;
      }

      const parts: string[] = [];
      if (approved > 0) parts.push(`duyệt ${approved} ca`);
      if (rejected > 0) parts.push(`từ chối ${rejected} ca`);
      const summary = parts.length > 0 ? `Đã ${parts.join(' và ')}!` : 'Đã lưu thay đổi!';

      if (failed > 0) {
        showToast('error', `${summary} (${failed} ca không hợp lệ).`);
      } else {
        showToast('success', summary);
        router.push(backHref);
      }
    },
    onError: (err: unknown) => {
      showToast('error', getErrorMessage(err) || 'Không thể lưu thay đổi.');
    },
  });

  const handleStageApprove = (id: string) => {
    setStagedChanges((prev) => {
      if (prev[id]?.action === 'APPROVE') {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return { ...prev, [id]: { action: 'APPROVE' } };
    });
  };

  const handleCancelAllAndBack = useCallback(() => {
    setStagedChanges({});
    router.push(backHref);
  }, [backHref, router]);

  const handleSaveRef = useRef(() => saveMutation.mutate());
  handleSaveRef.current = () => saveMutation.mutate();

  useEffect(() => {
    setHeaderRightContent(
      <div className="flex items-center gap-2.5 min-[1680px]:gap-3">
        <button
          type="button"
          onClick={handleCancelAllAndBack}
          disabled={saveMutation.isPending}
          className="h-[36px] min-[1680px]:h-[44px] px-4 min-[1680px]:px-5 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#2F3D50] text-[13px] min-[1680px]:text-[14px] font-medium leading-[20px] rounded-[10px] shadow-2xs transition-all cursor-pointer inline-flex items-center justify-center active:scale-[0.98] disabled:opacity-50"
        >
          <span>Hủy bỏ</span>
        </button>

        <button
          type="button"
          onClick={() => handleSaveRef.current()}
          disabled={saveMutation.isPending}
          className="h-[36px] min-[1680px]:h-[44px] px-4 min-[1680px]:px-5 bg-[#064343] hover:bg-[#053737] text-white text-[13px] min-[1680px]:text-[14px] font-medium leading-[20px] tracking-[0.01em] rounded-[10px] shadow-2xs transition-all cursor-pointer inline-flex items-center gap-1.5 min-[1680px]:gap-2 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {saveMutation.isPending ? (
            <>
              <Loader2 className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5 animate-spin text-white" />
              <span>Đang lưu...</span>
            </>
          ) : (
            <>
              <FolderOpenIcon className="w-4 h-4 min-[1680px]:w-5 min-[1680px]:h-5 text-white" />
              <span>
                {stagedCount > 0
                  ? `Lưu lại (${stagedCount})`
                  : pendingWeekIds.length > 0
                  ? `Lưu lại (${pendingWeekIds.length})`
                  : 'Lưu lại'}
              </span>
            </>
          )}
        </button>
      </div>
    );

    return () => {
      setHeaderRightContent(null);
    };
  }, [
    saveMutation.isPending,
    stagedCount,
    pendingWeekIds.length,
    handleCancelAllAndBack,
    setHeaderRightContent,
  ]);

  const previewItem: DayShiftItem | null =
    activeShiftItem ||
    (fallbackRegRes
      ? {
          scheduleId: fallbackRegRes.scheduleId,
          shiftId: fallbackRegRes.shiftId,
          shiftName: fallbackRegRes.shiftName,
          startTime: fallbackRegRes.startTime,
          endTime: fallbackRegRes.endTime,
          workDate: fallbackRegRes.workDate,
          maxEmployees: fallbackRegRes.maxEmployees,
          approvedCount: fallbackRegRes.approvedCountInShift,
          reg: fallbackRegRes as ScheduleRegistrationListItem,
          shiftRegistrations: [fallbackRegRes],
        }
      : null);

  return (
    <div className="w-full flex-1 flex flex-col min-h-[calc(100vh-140px)] min-[1680px]:min-h-[calc(100vh-150px)]">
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

      {/* Main Card matching CreateEmployeeForm */}
      <div className="relative w-full flex-1 bg-white rounded-[12px] px-4 sm:px-5 lg:px-6 min-[1680px]:px-8 pt-4 min-[1680px]:pt-6 pb-10 min-[1680px]:pb-14 border border-[#E2E8F0] shadow-xs flex flex-col space-y-4 min-[1680px]:space-y-6">
        {/* Clean Title + Approved/Pending summary on the right */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
            <span className="absolute -left-4 sm:-left-5 lg:-left-6 min-[1680px]:-left-8 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none pointer-events-none" />
            <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
              Chi tiết đơn đăng ký tuần
            </h2>
          </div>

          {!isLoadingWeek && !isLoadingFallback && (
            <div className="flex items-center gap-2 text-[12px] min-[1680px]:text-[13px]">
              <span className="text-[12px] min-[1680px]:text-[12.5px] font-medium text-[#64748B]">Trạng thái:</span>
              <span className="px-2 min-[1680px]:px-2.5 py-0.5 min-[1680px]:py-1 rounded-[6px] bg-[#ECFDF5] text-[#064343] font-medium tabular-nums">
                {summaryCounts.approved} đã duyệt
              </span>
              <span className="px-2 min-[1680px]:px-2.5 py-0.5 min-[1680px]:py-1 rounded-[6px] bg-[#FEF9C3]/70 text-[#92400E] font-medium tabular-nums">
                {summaryCounts.pending} chờ duyệt
              </span>
            </div>
          )}
        </div>

        {isError ? (
          <div className="p-6">
            <ConnectionErrorState onRetry={() => refetch()} />
          </div>
        ) : isLoadingWeek || isLoadingFallback ? (
          <div className="py-12 min-[1680px]:py-16 flex items-center justify-center gap-2 text-[12.5px] min-[1680px]:text-[13px] text-[#64748B]">
            <Loader2 className="w-5 h-5 animate-spin text-[#064343]" />
            <span>Đang tải dữ liệu đơn đăng ký tuần...</span>
          </div>
        ) : (
          <div className="space-y-6 min-[1680px]:space-y-8">
            {/* KHỐI 1: THÔNG TIN CA ĐĂNG KÝ CỦA NHÂN VIÊN */}
            <div className="bg-white">
              <div className="mb-3 min-[1680px]:mb-4 flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  THÔNG TIN CA ĐĂNG KÝ CỦA NHÂN VIÊN
                </h4>
              </div>

              <div className="border border-[#E2E8F0] rounded-[8px] overflow-x-auto scroll-smooth bg-white [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-transparent [&:hover::-webkit-scrollbar-thumb]:bg-slate-300/90 [&::-webkit-scrollbar-track]:bg-transparent">
                <div className="min-w-[960px] min-[1680px]:min-w-[1320px]">
                  {/* Day Header */}
                  <div className="grid grid-cols-[170px_repeat(7,minmax(112px,1fr))] min-[1680px]:grid-cols-[200px_repeat(7,minmax(160px,1fr))] border-b border-[#E2E8F0]">
                    <div className="h-[52px] min-[1680px]:h-[60px] bg-[#F8FAFC] border-r border-[#E2E8F0] px-3 min-[1680px]:px-4 flex items-center justify-center gap-2 text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#64748B] sticky left-0 z-20">
                      <Users className="w-[16px] min-[1680px]:w-[18px] h-[16px] min-[1680px]:h-[18px] text-[#064343] shrink-0" />
                      <span>Nhân sự</span>
                    </div>

                    {dayColumns.map((day) => (
                      <div
                        key={day.date}
                        className="h-[52px] min-[1680px]:h-[60px] border-r last:border-r-0 border-[#E2E8F0] flex flex-col items-center justify-center bg-white"
                      >
                        <span className="text-[11.5px] min-[1680px]:text-[12px] leading-none text-[#94A3B8]">
                          {day.dayLabel}
                        </span>
                        <span className="text-[13.5px] min-[1680px]:text-[15px] font-semibold leading-none mt-1.5 tabular-nums text-[#064343]">
                          {getDayNumber(day.date)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Employee Row */}
                  <div className="grid grid-cols-[170px_repeat(7,minmax(112px,1fr))] min-[1680px]:grid-cols-[200px_repeat(7,minmax(160px,1fr))] items-stretch">
                    <div className="bg-[#F8FAFC] border-r border-[#E2E8F0] px-2.5 min-[1680px]:px-3 py-3 min-[1680px]:py-4 flex items-center justify-center gap-2 min-[1680px]:gap-2.5 sticky left-0 z-10">
                      <div
                        className={cn(
                          'w-7 h-7 min-[1680px]:w-8 min-[1680px]:h-8 rounded-full text-[10.5px] min-[1680px]:text-[11px] font-semibold flex items-center justify-center shrink-0',
                          isTrainer
                            ? 'bg-[#064343] text-white'
                            : 'bg-[#064343]/12 text-[#064343]'
                        )}
                      >
                        {getInitials(employeeInfo?.employeeName || 'NV')}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] truncate leading-tight">
                          {employeeInfo?.employeeName || 'Nhân viên'}
                        </p>
                        <p className="text-[10.5px] min-[1680px]:text-[11.5px] text-[#64748B] truncate mt-0.5">
                          {employeeInfo?.employeeCode ? `${employeeInfo.employeeCode} · ` : ''}
                          {isTrainer
                            ? 'PT'
                            : formatEmployeePosition(employeeInfo?.position || '')}
                        </p>
                      </div>
                    </div>

                    {dayColumns.map((day) => {
                      const isPastDay = day.date < todayIso;

                      const getSlotFillClass = (
                        slotStatus: ScheduleStatus,
                        staged?: StagedDecision
                      ): string => {
                        if (staged?.action === 'APPROVE') {
                          return 'bg-[#ECFDF5] hover:bg-[#D1FAE5]/70';
                        }
                        if (staged?.action === 'REJECT') {
                          return 'bg-[#FEF2F2] hover:bg-[#FEE2E2]/70';
                        }
                        switch (slotStatus) {
                          case 'APPROVED':
                            return 'bg-[#F1FBF7] hover:bg-[#E6F8F0]';
                          case 'REGISTERED':
                            return 'bg-[#FEF9C3]/65 hover:bg-[#FEF08A]/65';
                          case 'COMPLETED':
                            return 'bg-[#EFF6FF] hover:bg-[#DBEAFE]/70';
                          case 'REJECTED':
                          case 'CANCELLED':
                          case 'ABSENT':
                            return 'bg-[#FEF2F2] hover:bg-[#FEE2E2]/70';
                          default:
                            return 'bg-[#F8FAFC] hover:bg-[#F1F5F9]';
                        }
                      };

                      const orderedShifts = [...day.shifts].sort((a, b) =>
                        a.startTime.localeCompare(b.startTime)
                      );
                      const isMultiShift = orderedShifts.length >= 2;

                      return (
                        <div
                          key={day.date}
                          className={cn(
                            'border-r last:border-r-0 border-[#E2E8F0] min-h-[195px] min-[1680px]:min-h-[270px] transition-colors',
                            orderedShifts.length === 0
                              ? 'p-2.5 min-[1680px]:p-3 flex items-center justify-center bg-[#F8FAFC] hover:bg-[#F1F5F9]'
                              : isMultiShift
                              ? 'grid grid-rows-2 divide-y divide-[#E2E8F0]'
                              : 'flex flex-col'
                          )}
                        >
                          {orderedShifts.length === 0 ? (
                            <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#64748B]">
                              Trống
                            </span>
                          ) : (
                            orderedShifts.map((slot) => {
                              const { reg } = slot;
                              const staged = stagedChanges[reg.scheduleId];
                              const isFull = slot.approvedCount >= slot.maxEmployees;
                              const canReject =
                                reg.status === 'REGISTERED' ||
                                (reg.status === 'APPROVED' &&
                                  !isPastDay &&
                                  !reg.hasAttendance);
                              const checkInLabel = formatCheckInTime(reg.checkInAt);
                              const noteText =
                                staged?.action === 'REJECT'
                                  ? staged.reason
                                  : reg.status === 'REJECTED' || reg.status === 'CANCELLED'
                                  ? reg.rejectionReason || reg.note || ''
                                  : reg.note || reg.rejectionReason || '';

                              const effectiveStatusText =
                                staged?.action === 'APPROVE'
                                  ? 'Đã duyệt'
                                  : staged?.action === 'REJECT'
                                  ? reg.status === 'APPROVED'
                                    ? 'Đã hủy'
                                    : 'Từ chối'
                                  : reg.hasAttendance
                                  ? `Vào ${checkInLabel}${
                                      (reg.lateMinutes ?? 0) > 0
                                        ? ` · Muộn ${reg.lateMinutes}p`
                                        : ''
                                    }`
                                  : SCHEDULE_STATUS_LABELS[reg.status] || reg.status;

                              const effectiveStatusClass =
                                staged?.action === 'APPROVE'
                                  ? 'text-[#064343]'
                                  : staged?.action === 'REJECT'
                                  ? 'text-[#DC2626]'
                                  : getStatusTextColor(reg.status);

                              const hasActions = Boolean(
                                !staged && (reg.status === 'REGISTERED' || canReject)
                              );

                              return (
                                <div
                                  key={reg.scheduleId}
                                  onClick={() => setFocusedScheduleId(reg.scheduleId)}
                                  className={cn(
                                    'p-2.5 min-[1680px]:p-3 flex-1 flex flex-col justify-between gap-1.5 min-[1680px]:gap-2 cursor-pointer transition-colors',
                                    getSlotFillClass(reg.status, staged)
                                  )}
                                >
                                  <div className="space-y-1">
                                    {/* Top Row: Left = Ca + Giờ | Right = Trạng thái */}
                                    <div className="flex items-start justify-between gap-1.5 min-[1680px]:gap-2">
                                      <div className="min-w-0">
                                        <p className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#202939] truncate leading-tight">
                                          {slot.shiftName}
                                        </p>
                                        <p className="text-[11px] min-[1680px]:text-[12px] text-[#64748B] tabular-nums leading-tight mt-0.5">
                                          {slot.startTime.slice(0, 5)}–{slot.endTime.slice(0, 5)}
                                        </p>
                                      </div>

                                      <span
                                        className={cn(
                                          'text-[11px] min-[1680px]:text-[12px] font-semibold leading-tight whitespace-nowrap shrink-0',
                                          effectiveStatusClass
                                        )}
                                      >
                                        {effectiveStatusText}
                                      </span>
                                    </div>

                                    {noteText && (
                                      <p
                                        className="mt-2.5 min-[1680px]:mt-4 text-[11px] min-[1680px]:text-[12px] font-medium leading-snug text-[#334155] line-clamp-2"
                                        title={noteText}
                                      >
                                        {noteText}
                                      </p>
                                    )}
                                  </div>

                                  {/* Bottom Row: Action icons pushed down */}
                                  {hasActions && (
                                    <div
                                      className="flex items-center justify-end gap-1.5 pt-1"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      {reg.status === 'REGISTERED' && (
                                        <button
                                          type="button"
                                          disabled={isFull}
                                          onClick={() => handleStageApprove(reg.scheduleId)}
                                          className="w-6 h-6 min-[1680px]:w-7 min-[1680px]:h-7 rounded-[6px] bg-white border border-[#064343]/25 hover:bg-[#064343]/10 disabled:opacity-40 flex items-center justify-center cursor-pointer disabled:cursor-not-allowed transition-colors"
                                          title={
                                            isFull ? 'Ca đã đủ định biên' : 'Chọn duyệt ca'
                                          }
                                        >
                                          <FolderOpenIcon size={14} color="#064343" />
                                        </button>
                                      )}
                                      {canReject && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setRejectTarget({
                                              scheduleId: reg.scheduleId,
                                              isRevoke: reg.status === 'APPROVED',
                                              employeeName: reg.employeeName,
                                              shiftName: slot.shiftName,
                                              workDate: day.date,
                                            })
                                          }
                                          className="w-6 h-6 min-[1680px]:w-7 min-[1680px]:h-7 rounded-[6px] bg-white border border-rose-200 hover:bg-rose-50 flex items-center justify-center cursor-pointer transition-colors"
                                          title={
                                            reg.status === 'APPROVED'
                                              ? 'Từ chối / Hủy duyệt ca'
                                              : 'Từ chối ca'
                                          }
                                        >
                                          <TrashBinIcon size={15} color="#EE464C" />
                                        </button>
                                      )}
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
            </div>

            {/* KHỐI 2: XEM TRƯỚC NHÂN SỰ CÙNG CA */}
            <div className="bg-white">
              <div className="mb-3 min-[1680px]:mb-4 flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  XEM TRƯỚC NHÂN SỰ CÙNG CA
                </h4>
                <span className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B]">
                  Đối chiếu định biên và nhân sự từng ca trong 7 ngày
                </span>
              </div>

              {shiftCatalogRows.length === 0 ? (
                <div className="rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC]/60 py-8 min-[1680px]:py-10 text-center text-[12.5px] min-[1680px]:text-[13px] text-[#64748B]">
                  Chưa có dữ liệu định biên các ca trong tuần này.
                </div>
              ) : (
                <div className="border border-[#E2E8F0] rounded-[8px] overflow-auto max-h-[460px] min-[1680px]:max-h-[540px] scroll-smooth bg-white [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-transparent [&:hover::-webkit-scrollbar-thumb]:bg-slate-300/90 [&::-webkit-scrollbar-track]:bg-transparent">
                  <div className="min-w-[960px] min-[1680px]:min-w-[1320px]">
                    <div className="grid grid-cols-[170px_repeat(7,minmax(112px,1fr))] min-[1680px]:grid-cols-[200px_repeat(7,minmax(160px,1fr))] border-b border-[#E2E8F0] sticky top-0 z-20 bg-white">
                      <div className="h-[48px] min-[1680px]:h-[54px] bg-[#F8FAFC] border-r border-[#E2E8F0] px-3 min-[1680px]:px-4 flex items-center justify-center gap-2 text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#64748B] sticky left-0 z-30">
                        <FigmaCalendarIcon className="w-[16px] min-[1680px]:w-[18px] h-[16px] min-[1680px]:h-[18px] text-[#064343] shrink-0" />
                        <span>Ca làm việc</span>
                      </div>

                      {dayColumns.map((day) => (
                        <div
                          key={day.date}
                          className="h-[48px] min-[1680px]:h-[54px] border-r last:border-r-0 border-[#E2E8F0] flex flex-col items-center justify-center bg-white"
                        >
                          <span className="text-[11px] min-[1680px]:text-[11.5px] leading-none text-[#94A3B8]">
                            {day.dayLabel}
                          </span>
                          <span className="text-[13px] min-[1680px]:text-[13.5px] font-semibold leading-none mt-1 tabular-nums text-[#064343]">
                            {formatShortDate(day.date)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="divide-y divide-[#E2E8F0]">
                      {shiftCatalogRows.map((shiftRow) => (
                        <div
                          key={shiftRow.shiftId}
                          className="grid grid-cols-[170px_repeat(7,minmax(112px,1fr))] min-[1680px]:grid-cols-[200px_repeat(7,minmax(160px,1fr))] items-stretch"
                        >
                          <div className="bg-[#F8FAFC] border-r border-[#E2E8F0] px-3 min-[1680px]:px-4 py-2.5 min-[1680px]:py-3 flex flex-col items-center justify-center text-center sticky left-0 z-10">
                            <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010]">
                              {shiftRow.shiftName}
                            </span>
                            <span className="text-[11px] min-[1680px]:text-[11.5px] text-[#64748B] tabular-nums mt-0.5">
                              {shiftRow.startTime.slice(0, 5)} – {shiftRow.endTime.slice(0, 5)}
                            </span>
                          </div>

                          {dayColumns.map((day) => {
                            const cell = shiftRow.byDate[day.date];
                            const approvedCount = cell?.approvedCount ?? 0;
                            const pendingCount = cell?.pendingCount ?? 0;
                            const maxEmp = cell?.maxEmployees ?? shiftRow.maxEmployees;
                            const isFull = maxEmp > 0 && approvedCount >= maxEmp;
                            const isPastDay = day.date < todayIso;
                            const isFocusedShiftCell =
                              previewItem?.workDate === day.date &&
                              previewItem?.shiftId === shiftRow.shiftId;

                            const activeStaff = (cell?.registrations ?? []).filter(
                              (r) => r.status === 'APPROVED' || r.status === 'COMPLETED'
                            );
                            const pendingStaff = (cell?.registrations ?? []).filter(
                              (r) => r.status === 'REGISTERED'
                            );

                            const fullStaffTooltip = (cell?.registrations ?? [])
                              .filter(
                                (r) =>
                                  r.status === 'APPROVED' ||
                                  r.status === 'COMPLETED' ||
                                  r.status === 'REGISTERED'
                              )
                              .map(
                                (r) =>
                                  `${r.employeeName} (${
                                    r.position.toUpperCase() === 'TRAINER'
                                      ? 'PT'
                                      : formatEmployeePosition(r.position)
                                  })${r.status === 'REGISTERED' ? ' [Chờ duyệt]' : ''}`
                              )
                              .join('\n');

                            const getShiftCellFill = () => {
                              if (isFull) return 'bg-[#F1FBF7]';
                              if (approvedCount > 0) return 'bg-[#FFFBEB]/80';
                              if (pendingCount > 0) return 'bg-[#FEF9C3]/55';
                              return 'bg-[#F8FAFC]';
                            };

                            return (
                              <div
                                key={`${shiftRow.shiftId}-${day.date}`}
                                title={fullStaffTooltip || undefined}
                                className={cn(
                                  'border-r last:border-r-0 border-[#E2E8F0] p-2.5 min-[1680px]:p-3 min-h-[155px] min-[1680px]:min-h-[200px] flex flex-col justify-between gap-1.5 transition-colors',
                                  getShiftCellFill()
                                )}
                              >
                                {activeStaff.length === 0 && pendingStaff.length === 0 ? (
                                  <div className="flex-1 flex items-center justify-center">
                                    <span className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#64748B]">
                                      Trống
                                    </span>
                                  </div>
                                ) : (
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0 flex-1 space-y-1 min-[1680px]:space-y-1.5">
                                      {activeStaff.slice(0, 3).map((s) => {
                                        const roleText =
                                          (s.position || '').toUpperCase() === 'TRAINER'
                                            ? 'PT trực sàn'
                                            : formatEmployeePosition(s.position);
                                        return (
                                          <div key={s.scheduleId} className="min-w-0 leading-tight">
                                            <p
                                              className={cn(
                                                'text-[12px] min-[1680px]:text-[12.5px] truncate',
                                                s.employeeId === employeeInfo?.employeeId
                                                  ? 'font-semibold text-[#064343]'
                                                  : 'font-medium text-[#202939]'
                                              )}
                                            >
                                              {s.employeeName}
                                            </p>
                                            <p className="text-[10.5px] min-[1680px]:text-[11px] text-[#64748B] truncate">
                                              {roleText}
                                            </p>
                                          </div>
                                        );
                                      })}
                                      {activeStaff.length < 3 &&
                                        pendingStaff
                                          .slice(0, 3 - activeStaff.length)
                                          .map((s) => {
                                            const roleText =
                                              (s.position || '').toUpperCase() === 'TRAINER'
                                                ? 'PT trực sàn'
                                                : formatEmployeePosition(s.position);
                                            return (
                                              <div key={s.scheduleId} className="min-w-0 leading-tight">
                                                <p className="text-[12px] min-[1680px]:text-[12.5px] font-medium truncate text-[#B45309]">
                                                  {s.employeeName} (chờ)
                                                </p>
                                                <p className="text-[10.5px] min-[1680px]:text-[11px] text-[#64748B] truncate">
                                                  {roleText}
                                                </p>
                                              </div>
                                            );
                                          })}
                                      {activeStaff.length + pendingStaff.length > 3 && (
                                        <p className="text-[11px] min-[1680px]:text-[11.5px] text-[#64748B]">
                                          +{activeStaff.length + pendingStaff.length - 3} nhân sự khác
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
      </div>

      {/* Modals */}
      <RejectModal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        onConfirm={(reason) => {
          if (!rejectTarget) return;
          setStagedChanges((prev) => ({
            ...prev,
            [rejectTarget.scheduleId]: { action: 'REJECT', reason },
          }));
          setRejectTarget(null);
        }}
        isLoading={false}
        isRevoke={rejectTarget?.isRevoke}
        employeeName={rejectTarget?.employeeName}
        shiftName={rejectTarget?.shiftName}
        workDate={rejectTarget?.workDate}
      />
    </div>
  );
}
