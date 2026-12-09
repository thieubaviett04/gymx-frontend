'use client';

import React, { useMemo } from 'react';
import { CalendarDays } from 'lucide-react';
import { ConnectionErrorState } from '@/components/shared';
import { cn } from '@/lib/utils';
import type { ScheduleRegistration, WeeklyScheduleGrid } from '@/types/schedule';
import { DAY_NAMES_VI } from '@/types/schedule';
import type { SelectedScheduleContext } from './ScheduleDetailSlidePanel';
import { ShiftCell } from './ShiftCell';

interface WeeklyScheduleBoardProps {
  grid: WeeklyScheduleGrid | null | undefined;
  isLoading: boolean;
  isError: boolean;
  searchQuery?: string;
  statusFilter?: string;
  positionFilter?: string;
  onRetry: () => void;
  onApprove: (scheduleId: string) => void;
  onReject: (reg: ScheduleRegistration, shiftName: string, date: string) => void;
  onDelete?: (reg: ScheduleRegistration, shiftName: string, date: string) => void;
  onSelectSchedule?: (ctx: SelectedScheduleContext) => void;
  onQuickAssign?: (date: string, shiftId: string) => void;
  processingId?: string | null;
}

function getDayNumber(dateStr: string): string {
  if (!dateStr) return '';
  const [, , d] = dateStr.split('-');
  return d;
}

function getTodayIso(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function WeeklyScheduleBoard({
  grid,
  isLoading,
  isError,
  searchQuery = '',
  statusFilter = 'ALL',
  positionFilter = 'ALL',
  onRetry,
  onApprove,
  onReject,
  onDelete,
  onSelectSchedule,
  onQuickAssign,
  processingId,
}: WeeklyScheduleBoardProps) {
  const todayIso = useMemo(() => getTodayIso(), []);
  const hasActiveFilters =
    searchQuery.trim() !== '' || statusFilter !== 'ALL' || positionFilter !== 'ALL';

  const distinctShifts = useMemo(() => {
    if (!grid?.days) return [];
    const map = new Map<
      string,
      {
        shiftId: string;
        shiftName: string;
        startTime: string;
        endTime: string;
        maxEmployees: number;
      }
    >();
    for (const day of grid.days) {
      for (const s of day.shifts) {
        if (!map.has(s.shiftId)) {
          map.set(s.shiftId, {
            shiftId: s.shiftId,
            shiftName: s.shiftName,
            startTime: s.startTime,
            endTime: s.endTime,
            maxEmployees: s.maxEmployees,
          });
        }
      }
    }
    return Array.from(map.values());
  }, [grid]);

  if (isError) {
    return (
      <div className="p-8">
        <ConnectionErrorState onRetry={onRetry} />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="overflow-x-auto">
        <div className="min-w-[920px] xl:min-w-full">
          <div className="grid grid-cols-[128px_repeat(7,1fr)] min-[1680px]:grid-cols-[140px_repeat(7,1fr)] border-b border-[#E2E8F0]">
            <div className="h-[64px] bg-[#F8FAFC]/60 border-r border-[#E2E8F0]" />
            {[...Array(7)].map((_, i) => (
              <div
                key={i}
                className="h-[64px] border-r last:border-r-0 border-[#E2E8F0] p-3 flex flex-col items-center justify-center gap-1.5"
              >
                <div className="w-10 h-3 bg-slate-100 rounded animate-pulse" />
                <div className="w-6 h-4 bg-slate-100 rounded animate-pulse" />
              </div>
            ))}
          </div>
          {[...Array(2)].map((_, r) => (
            <div
              key={r}
              className="grid grid-cols-[140px_repeat(7,1fr)] border-b last:border-b-0 border-[#E2E8F0]"
            >
              <div className="h-[150px] bg-[#F8FAFC]/50 border-r border-[#E2E8F0] animate-pulse" />
              {[...Array(7)].map((_, c) => (
                <div
                  key={c}
                  className="h-[150px] border-r last:border-r-0 border-[#E2E8F0] p-2.5"
                >
                  <div className="h-14 bg-slate-50 rounded animate-pulse" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!grid || !grid.days || grid.days.length === 0) {
    return (
      <div className="p-12 text-center">
        <div className="w-12 h-12 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-slate-400 mx-auto flex items-center justify-center mb-3">
          <CalendarDays className="w-6 h-6" />
        </div>
        <h4 className="text-[15px] font-semibold text-[#011010]">Chưa có dữ liệu ca làm</h4>
        <p className="text-[13px] text-[#64748B] mt-1">
          Hệ thống chưa tìm thấy dữ liệu ca làm việc cho tuần này.
        </p>
      </div>
    );
  }

  const normalizedSearch = searchQuery.trim().toLowerCase();

  return (
    <div className="overflow-x-auto bg-white">
      <div className="min-w-[920px] xl:min-w-full">
        {/* Figma 1557:12402 Day Header Row */}
        <div className="grid grid-cols-[128px_repeat(7,1fr)] min-[1680px]:grid-cols-[140px_repeat(7,1fr)] border-b border-[#E2E8F0]">
          <div className="h-[64px] bg-[#F8FAFC]/60 border-r border-[#E2E8F0] flex items-center justify-center text-[13px] font-medium text-[#94A3B8]">
            Ca làm
          </div>

          {grid.days.map((day, idx) => {
            const todayActive = day.date === todayIso;
            return (
              <div
                key={day.date}
                className={cn(
                  'h-[64px] border-r last:border-r-0 border-[#E2E8F0] flex flex-col items-center justify-center transition-colors',
                  todayActive ? 'bg-[#064343] text-white' : 'bg-white'
                )}
              >
                <span
                  className={cn(
                    'text-[12.5px] leading-none',
                    todayActive ? 'text-white/85' : 'text-[#94A3B8]'
                  )}
                >
                  {DAY_NAMES_VI[idx % 7]}
                </span>
                <span
                  className={cn(
                    'text-[15px] font-semibold leading-none mt-1.5 tabular-nums',
                    todayActive ? 'text-white' : 'text-[#064343]'
                  )}
                >
                  {getDayNumber(day.date)}
                </span>
              </div>
            );
          })}
        </div>

        {/* Seamless Hairline Shift Rows */}
        {distinctShifts.length === 0 ? (
          <div className="py-12 text-center text-[#64748B] text-[13px]">
            Không có định nghĩa ca nào đang hoạt động.
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {distinctShifts.map((shift) => (
              <div
                key={shift.shiftId}
                className="grid grid-cols-[140px_repeat(7,1fr)] items-stretch"
              >
                {/* Shift time column matching Figma cells time */}
                <div className="bg-[#F8FAFC]/50 border-r border-[#E2E8F0] px-3 py-4 flex flex-col items-center justify-center text-center gap-1">
                  <span className="text-[13.5px] font-semibold text-[#064343] leading-snug">
                    {shift.shiftName}
                  </span>
                  <span className="text-[12px] text-[#5C6169] tabular-nums">
                    {shift.startTime.slice(0, 5)} - {shift.endTime.slice(0, 5)}
                  </span>
                </div>

                {grid.days.map((day) => {
                  const dayShift = day.shifts.find((s) => s.shiftId === shift.shiftId);
                  const rawRegs = dayShift?.registrations || [];
                  const totalApprovedCount = rawRegs.filter(
                    (r) => r.status === 'APPROVED' || r.status === 'COMPLETED'
                  ).length;
                  const maxEmp = dayShift?.maxEmployees ?? shift.maxEmployees;

                  const filteredRegs = rawRegs.filter((reg) => {
                    if (statusFilter !== 'ALL' && reg.status !== statusFilter) {
                      return false;
                    }
                    if (
                      positionFilter !== 'ALL' &&
                      (reg.position || '').toUpperCase() !== positionFilter
                    ) {
                      return false;
                    }
                    if (normalizedSearch) {
                      const matchName = (reg.employeeName || '')
                        .toLowerCase()
                        .includes(normalizedSearch);
                      const matchCode = (reg.employeeCode || '')
                        .toLowerCase()
                        .includes(normalizedSearch);
                      if (!matchName && !matchCode) return false;
                    }
                    return true;
                  });

                  return (
                    <div
                      key={`${day.date}-${shift.shiftId}`}
                      className="border-r last:border-r-0 border-[#E2E8F0]"
                    >
                      <ShiftCell
                        registrations={filteredRegs}
                        totalApprovedCount={totalApprovedCount}
                        shiftId={shift.shiftId}
                        shiftName={shift.shiftName}
                        maxEmployees={maxEmp}
                        date={day.date}
                        todayIso={todayIso}
                        hasActiveFilters={hasActiveFilters}
                        onApprove={onApprove}
                        onReject={(reg) => onReject(reg, shift.shiftName, day.date)}
                        onDelete={onDelete}
                        onSelectSchedule={
                          onSelectSchedule
                            ? (reg) =>
                                onSelectSchedule({
                                  reg,
                                  shiftId: shift.shiftId,
                                  shiftName: shift.shiftName,
                                  startTime: shift.startTime,
                                  endTime: shift.endTime,
                                  workDate: day.date,
                                  maxEmployees: maxEmp,
                                  approvedCount: totalApprovedCount,
                                })
                            : undefined
                        }
                        onQuickAssign={onQuickAssign}
                        processingId={processingId}
                      />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
