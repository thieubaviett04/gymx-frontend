'use client';

import React, { useMemo } from 'react';
import { Check, Loader2, Plus, Users, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { employeeService } from '@/lib/api/modules/employeeService';
import { ConnectionErrorState } from '@/components/shared';
import { cn } from '@/lib/utils';
import type { EmployeeSummary } from '@/types/employee';
import {
  DAY_NAMES_VI,
  formatEmployeePosition,
  SCHEDULE_STATUS_LABELS,
  type ScheduleRegistration,
  type ScheduleStatus,
  type WeeklyScheduleGrid,
} from '@/types/schedule';
import type { SelectedScheduleContext } from './ScheduleDetailSlidePanel';

interface EmployeeWeeklyScheduleViewProps {
  grid: WeeklyScheduleGrid | null | undefined;
  isLoading: boolean;
  isError: boolean;
  searchQuery?: string;
  statusFilter?: string;
  positionFilter?: string;
  processingId?: string | null;
  onRetry: () => void;
  onApprove: (scheduleId: string) => void;
  onReject: (reg: ScheduleRegistration, shiftName: string, date: string) => void;
  onSelectSchedule: (ctx: SelectedScheduleContext) => void;
  onInspectUnapprovedSlot: (
    employee: { employeeId: string; employeeName: string; employeeCode?: string },
    workDate: string,
    hasPending: boolean
  ) => void;
}

interface EmployeeShiftEntry {
  reg: ScheduleRegistration;
  shiftId: string;
  shiftName: string;
  startTime: string;
  endTime: string;
  maxEmployees: number;
  approvedCount: number;
}

interface RosterEmployee {
  employeeId: string;
  employeeName: string;
  employeeCode?: string;
  position: string;
  byDate: Record<string, EmployeeShiftEntry[]>;
  totalActiveShifts: number;
  approvedShifts: number;
  pendingShifts: number;
}

function getDayNumber(dateStr: string): string {
  if (!dateStr) return '';
  const [, , d] = dateStr.split('-');
  return d;
}

function getTodayIso(): string {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;
}

function getInitials(name: string): string {
  if (!name) return 'NV';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getCardAccentClass(status: ScheduleStatus): string {
  switch (status) {
    case 'APPROVED':
      return 'bg-[#064343]/[0.06] border-l-[#064343]';
    case 'REGISTERED':
      return 'bg-[#FEF9C3]/55 border-l-[#D97706]';
    case 'REJECTED':
      return 'bg-[#FEF2F2]/80 border-l-[#DC2626]';
    case 'COMPLETED':
      return 'bg-[#F0F9FF] border-l-[#0284C7]';
    case 'ABSENT':
      return 'bg-[#FFF1F2] border-l-[#E11D48]';
    default:
      return 'bg-[#F5F5F5] border-l-[#94A3B8]';
  }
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

export function EmployeeWeeklyScheduleView({
  grid,
  isLoading,
  isError,
  searchQuery = '',
  statusFilter = 'ALL',
  positionFilter = 'ALL',
  processingId,
  onRetry,
  onApprove,
  onReject,
  onSelectSchedule,
  onInspectUnapprovedSlot,
}: EmployeeWeeklyScheduleViewProps) {
  const todayIso = useMemo(() => getTodayIso(), []);

  const { data: empRes, isLoading: isLoadingEmployees } = useQuery({
    queryKey: ['admin-employees-active-for-schedule'],
    queryFn: () => employeeService.list({ pageIndex: 1, pageSize: 100 }),
  });

  const roster: RosterEmployee[] = useMemo(() => {
    const activeEmployees: EmployeeSummary[] = (
      (empRes as { data?: { items?: EmployeeSummary[] } })?.data?.items ?? []
    ).filter((e) => e.employmentStatus === 'ACTIVE');

    const map = new Map<string, RosterEmployee>();

    for (const emp of activeEmployees) {
      map.set(emp.id, {
        employeeId: emp.id,
        employeeName: emp.fullName,
        employeeCode: emp.employeeCode,
        position: emp.position,
        byDate: {},
        totalActiveShifts: 0,
        approvedShifts: 0,
        pendingShifts: 0,
      });
    }

    if (grid?.days) {
      for (const day of grid.days) {
        for (const shift of day.shifts) {
          const approvedInShift = shift.registrations.filter(
            (r) => r.status === 'APPROVED' || r.status === 'COMPLETED'
          ).length;

          for (const reg of shift.registrations) {
            if (!map.has(reg.employeeId)) {
              map.set(reg.employeeId, {
                employeeId: reg.employeeId,
                employeeName: reg.employeeName,
                employeeCode: reg.employeeCode,
                position: reg.position,
                byDate: {},
                totalActiveShifts: 0,
                approvedShifts: 0,
                pendingShifts: 0,
              });
            }

            const entry = map.get(reg.employeeId)!;
            if (!entry.byDate[day.date]) entry.byDate[day.date] = [];
            entry.byDate[day.date].push({
              reg,
              shiftId: shift.shiftId,
              shiftName: shift.shiftName,
              startTime: shift.startTime,
              endTime: shift.endTime,
              maxEmployees: shift.maxEmployees,
              approvedCount: approvedInShift,
            });

            if (reg.status !== 'REJECTED' && reg.status !== 'CANCELLED') {
              entry.totalActiveShifts++;
            }
            if (reg.status === 'APPROVED' || reg.status === 'COMPLETED') {
              entry.approvedShifts++;
            }
            if (reg.status === 'REGISTERED') {
              entry.pendingShifts++;
            }
          }
        }
      }
    }

    const kw = searchQuery.trim().toLowerCase();

    return Array.from(map.values())
      .filter((emp) => {
        if (
          positionFilter !== 'ALL' &&
          (emp.position || '').toUpperCase() !== positionFilter
        ) {
          return false;
        }
        if (kw) {
          const matchName = emp.employeeName.toLowerCase().includes(kw);
          const matchCode = (emp.employeeCode || '').toLowerCase().includes(kw);
          if (!matchName && !matchCode) return false;
        }
        if (statusFilter !== 'ALL') {
          const hasMatchingStatus = Object.values(emp.byDate)
            .flat()
            .some((slot) => slot.reg.status === statusFilter);
          if (!hasMatchingStatus) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const posOrder = (p: string) =>
          p === 'TRAINER' ? 1 : p === 'RECEPTIONIST' ? 2 : 3;
        const diff = posOrder(a.position.toUpperCase()) - posOrder(b.position.toUpperCase());
        if (diff !== 0) return diff;
        return a.employeeName.localeCompare(b.employeeName, 'vi');
      });
  }, [empRes, grid, positionFilter, searchQuery, statusFilter]);

  if (isError) {
    return (
      <div className="p-8">
        <ConnectionErrorState onRetry={onRetry} />
      </div>
    );
  }

  if (isLoading || isLoadingEmployees) {
    return (
      <div className="p-8 text-center text-[13px] text-[#64748B]">
        Đang tải lịch làm việc nhân viên...
      </div>
    );
  }

  if (!grid?.days || grid.days.length === 0) {
    return (
      <div className="p-12 text-center text-[13px] text-[#64748B]">
        Chưa có dữ liệu lịch tuần.
      </div>
    );
  }

  return (
    <div className="overflow-auto max-h-[calc(100vh-425px)] scroll-smooth bg-white [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-transparent [&:hover::-webkit-scrollbar-thumb]:bg-slate-300/90 [&::-webkit-scrollbar-track]:bg-transparent">
      <div className="min-w-[1320px]">
        {/* Day Header */}
        <div className="grid grid-cols-[220px_repeat(7,minmax(158px,1fr))] border-b border-[#E2E8F0] sticky top-0 z-20 bg-white">
          <div className="h-[64px] bg-[#F8FAFC] border-r border-[#E2E8F0] px-4 flex items-center justify-center gap-2 text-[13px] font-medium text-[#64748B] sticky left-0 z-30">
            <Users className="w-[18px] h-[18px] text-[#064343] shrink-0" />
            <span>Nhân sự ({roster.length})</span>
          </div>

          {grid.days.map((day, idx) => (
            <div
              key={day.date}
              className="h-[64px] border-r last:border-r-0 border-[#E2E8F0] flex flex-col items-center justify-center bg-white"
            >
              <span className="text-[12.5px] leading-none text-[#94A3B8]">
                {DAY_NAMES_VI[idx % 7]}
              </span>
              <span className="text-[15px] font-semibold leading-none mt-1.5 tabular-nums text-[#064343]">
                {getDayNumber(day.date)}
              </span>
            </div>
          ))}
        </div>

        {roster.length === 0 ? (
          <div className="py-12 text-center text-[13px] text-[#64748B]">
            Không có nhân viên phù hợp với bộ lọc hiện tại.
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {roster.map((emp) => {
              const isTrainer = emp.position.toUpperCase() === 'TRAINER';
              return (
                <div
                  key={emp.employeeId}
                  className="grid grid-cols-[220px_repeat(7,minmax(158px,1fr))] items-stretch"
                >
                  {/* Employee Column */}
                  <div className="bg-[#F8FAFC] border-r border-[#E2E8F0] px-3 py-4 flex items-center justify-center gap-2.5 sticky left-0 z-10">
                    <div
                      className={cn(
                        'w-8 h-8 rounded-full text-[11px] font-semibold flex items-center justify-center shrink-0',
                        isTrainer
                          ? 'bg-[#064343] text-white'
                          : 'bg-[#064343]/12 text-[#064343]'
                      )}
                    >
                      {getInitials(emp.employeeName)}
                    </div>
                    <div className="min-w-0">
                      <p
                        className="text-[13px] font-semibold text-[#011010] truncate leading-tight"
                        title={emp.employeeName}
                      >
                        {emp.employeeName}
                      </p>
                      <p className="text-[11px] text-[#64748B] truncate mt-0.5">
                        {emp.employeeCode ? `${emp.employeeCode} · ` : ''}
                        {isTrainer ? 'PT' : formatEmployeePosition(emp.position)}
                      </p>
                      {emp.pendingShifts > 0 && (
                        <div className="mt-1">
                          <button
                            type="button"
                            onClick={() =>
                              onInspectUnapprovedSlot(
                                {
                                  employeeId: emp.employeeId,
                                  employeeName: emp.employeeName,
                                  employeeCode: emp.employeeCode,
                                },
                                grid.days[0]?.date || todayIso,
                                true
                              )
                            }
                            className="px-1.5 py-0.5 rounded-[4px] bg-[#FEF9C3] border border-[#FDE68A] text-[#92400E] hover:bg-[#FEF08A] text-[10.5px] font-medium cursor-pointer transition-colors"
                            title="Xem các đơn chờ duyệt của nhân viên này"
                          >
                            {emp.pendingShifts} chờ duyệt
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Day Slots */}
                  {grid.days.map((day) => {
                    const isPastDay = day.date < todayIso;
                    const rawSlots = emp.byDate[day.date] || [];
                    const pendingSlots = rawSlots.filter((s) => s.reg.status === 'REGISTERED');
                    const slots =
                      statusFilter === 'ALL'
                        ? rawSlots.filter(
                            (s) => s.reg.status === 'APPROVED' || s.reg.status === 'COMPLETED'
                          )
                        : rawSlots.filter((s) => s.reg.status === statusFilter);

                    const showPlusEmptyButton =
                      statusFilter === 'ALL' && slots.length === 0;

                    const getDayCellFill = () => {
                      if (slots.length > 0) {
                        const firstSt = slots[0].reg.status;
                        if (firstSt === 'REGISTERED') return 'bg-[#FEF9C3]/65 hover:bg-[#FEF08A]/65';
                        if (firstSt === 'REJECTED' || firstSt === 'CANCELLED' || firstSt === 'ABSENT') {
                          return 'bg-[#FEF2F2] hover:bg-[#FEE2E2]/70';
                        }
                        return 'bg-[#F1FBF7] hover:bg-[#E6F8F0]';
                      }
                      if (pendingSlots.length > 0) return 'bg-[#FEF9C3]/45 hover:bg-[#FEF9C3]/75';
                      return 'bg-[#F8FAFC] hover:bg-[#F1F5F9]';
                    };

                    const isMultiShift = !showPlusEmptyButton && slots.length >= 2;

                    return (
                      <div
                        key={`${emp.employeeId}-${day.date}`}
                        className={cn(
                          'border-r last:border-r-0 border-[#E2E8F0] min-h-[180px] transition-colors',
                          showPlusEmptyButton || slots.length === 0
                            ? 'p-3 flex flex-col justify-between gap-1.5'
                            : isMultiShift
                            ? 'grid grid-rows-2 divide-y divide-[#E2E8F0]'
                            : 'flex flex-col',
                          getDayCellFill()
                        )}
                      >
                        {showPlusEmptyButton ? (
                          <>
                            {pendingSlots.length > 0 ? (
                              <div className="flex items-start justify-between gap-1">
                                <span className="text-[12.5px] leading-tight text-[#B45309] font-medium">
                                  {pendingSlots.length} ca chờ duyệt
                                </span>
                              </div>
                            ) : (
                              <div className="flex-1 flex items-center justify-center">
                                <span className="text-[13px] font-semibold text-[#64748B]">
                                  Trống
                                </span>
                              </div>
                            )}

                            {(!isPastDay || pendingSlots.length > 0) && (
                              <div className="flex justify-end pt-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onInspectUnapprovedSlot(
                                      {
                                        employeeId: emp.employeeId,
                                        employeeName: emp.employeeName,
                                        employeeCode: emp.employeeCode,
                                      },
                                      day.date,
                                      pendingSlots.length > 0 || emp.pendingShifts > 0
                                    )
                                  }
                                  className="w-7 h-7 rounded-[6px] border border-[#CBD5E1] bg-white hover:bg-[#064343] hover:text-white hover:border-[#064343] text-[#064343] flex items-center justify-center cursor-pointer transition-colors"
                                  title={
                                    pendingSlots.length > 0
                                      ? `${emp.employeeName} có ${pendingSlots.length} ca chờ duyệt — bấm để kiểm tra`
                                      : `${emp.employeeName} chưa có lịch duyệt ngày này — bấm để phân công hoặc kiểm tra`
                                  }
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </>
                        ) : slots.length === 0 ? (
                          <div className="flex items-center justify-center flex-1">
                            <span className="text-[13px] font-semibold text-[#64748B]">
                              {rawSlots.length > 0 ? 'Đã lọc' : 'Trống'}
                            </span>
                          </div>
                        ) : (
                          <>
                            {slots.map((slot) => {
                              const { reg } = slot;
                              const isItemLoading = processingId === reg.scheduleId;
                              const isFull = slot.approvedCount >= slot.maxEmployees;
                              const checkInLabel = formatCheckInTime(reg.checkInAt);

                              return (
                                <div
                                  key={reg.scheduleId}
                                  onClick={() =>
                                    onSelectSchedule({
                                      reg,
                                      shiftId: slot.shiftId,
                                      shiftName: slot.shiftName,
                                      startTime: slot.startTime,
                                      endTime: slot.endTime,
                                      workDate: day.date,
                                      maxEmployees: slot.maxEmployees,
                                      approvedCount: slot.approvedCount,
                                    })
                                  }
                                  className="p-3 flex-1 flex flex-col justify-between gap-1 cursor-pointer"
                                >
                                  <div className="flex items-start justify-between gap-1.5">
                                    <div className="min-w-0">
                                      <p className="text-[13px] font-medium text-[#202939] truncate leading-tight">
                                        {slot.shiftName}
                                      </p>
                                      <p className="text-[12px] text-[#64748B] tabular-nums leading-tight mt-0.5">
                                        {slot.startTime.slice(0, 5)}–{slot.endTime.slice(0, 5)}
                                      </p>
                                    </div>

                                    <span
                                      className={cn(
                                        'text-[11.5px] font-semibold leading-tight whitespace-nowrap shrink-0',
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
                                    <div
                                      className="flex items-center justify-end gap-1 pt-1"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <button
                                        type="button"
                                        disabled={isItemLoading || isFull}
                                        onClick={() => onApprove(reg.scheduleId)}
                                        className="w-6 h-6 rounded-[5px] bg-[#064343] hover:bg-[#053737] disabled:bg-slate-200 disabled:text-slate-400 text-white flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                                        title={isFull ? 'Ca đã đủ định biên' : 'Duyệt ca'}
                                      >
                                        {isItemLoading ? (
                                          <Loader2 className="w-3 h-3 animate-spin" />
                                        ) : (
                                          <Check className="w-3 h-3 stroke-[2.5]" />
                                        )}
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isItemLoading}
                                        onClick={() => onReject(reg, slot.shiftName, day.date)}
                                        className="w-6 h-6 rounded-[5px] bg-white hover:bg-rose-100 text-[#DC2626] border border-rose-200/70 flex items-center justify-center cursor-pointer"
                                        title="Từ chối ca"
                                      >
                                        <X className="w-3 h-3 stroke-[2.2]" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                            {statusFilter === 'ALL' && pendingSlots.length > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  onInspectUnapprovedSlot(
                                    {
                                      employeeId: emp.employeeId,
                                      employeeName: emp.employeeName,
                                      employeeCode: emp.employeeCode,
                                    },
                                    day.date,
                                    true
                                  )
                                }
                                className="mt-1 px-2 py-0.5 rounded-[5px] border border-[#D97706]/40 bg-[#FEF9C3]/70 hover:bg-[#FEF08A] text-[#92400E] text-[10.5px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer transition-colors self-end"
                              >
                                <Plus className="w-3 h-3" />
                                <span>{pendingSlots.length} chờ duyệt</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
