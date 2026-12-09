'use client';

import React, { useMemo } from 'react';
import { CalendarDays, Plus } from 'lucide-react';
import { ConnectionErrorState } from '@/components/shared';
import { FigmaCalendarIcon } from '@/components/ui/date-picker';
import { EditPencilIcon } from '@/components/ui/icons';
import { cn } from '@/lib/utils';
import {
  DAY_NAMES_VI,
  formatEmployeePosition,
  type WeeklyScheduleGrid,
} from '@/types/schedule';
import type { ShiftCellOperationTarget } from './ShiftOperationSlidePanel';

interface ShiftAssignmentMatrixTabProps {
  grid: WeeklyScheduleGrid | null | undefined;
  isLoading: boolean;
  isError: boolean;
  todayIso: string;
  onRetry: () => void;
  onOpenCellOperation: (target: ShiftCellOperationTarget) => void;
}

function formatShortDate(dateStr: string): string {
  if (!dateStr || !dateStr.includes('-')) return dateStr;
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}`;
}

export function ShiftAssignmentMatrixTab({
  grid,
  isLoading,
  isError,
  todayIso,
  onRetry,
  onOpenCellOperation,
}: ShiftAssignmentMatrixTabProps) {
  const { dayColumns, shiftRows } = useMemo(() => {
    if (!grid?.days || grid.days.length === 0) {
      return {
        dayColumns: [] as { dayLabel: string; date: string }[],
        shiftRows: [] as {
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
              registrations: WeeklyScheduleGrid['days'][number]['shifts'][number]['registrations'];
            }
          >;
        }[],
      };
    }

    const cols = grid.days.map((d, idx) => ({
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
            registrations: WeeklyScheduleGrid['days'][number]['shifts'][number]['registrations'];
          }
        >;
      }
    >();

    for (const day of grid.days) {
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
        const pendingCount = sh.registrations.filter(
          (r) => r.status === 'REGISTERED'
        ).length;

        map.get(sh.shiftId)!.byDate[day.date] = {
          approvedCount,
          pendingCount,
          maxEmployees: sh.maxEmployees,
          registrations: sh.registrations,
        };
      }
    }

    return {
      dayColumns: cols,
      shiftRows: Array.from(map.values()),
    };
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
      <div className="p-10 text-center text-[13px] text-[#64748B]">
        Đang tải bảng phân công ca làm việc...
      </div>
    );
  }

  if (shiftRows.length === 0) {
    return (
      <div className="p-12 text-center">
        <div className="w-12 h-12 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-slate-400 mx-auto flex items-center justify-center mb-3">
          <CalendarDays className="w-6 h-6" />
        </div>
        <h4 className="text-[15px] font-semibold text-[#011010]">
          Chưa có định nghĩa ca làm việc
        </h4>
      </div>
    );
  }

  return (
    <div className="overflow-auto min-h-[280px] max-h-[62vh] min-[1680px]:max-h-[calc(100vh-340px)] scroll-smooth bg-white [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-transparent [&:hover::-webkit-scrollbar-thumb]:bg-slate-300/90 [&::-webkit-scrollbar-track]:bg-transparent">
      <div className="min-w-[960px] min-[1680px]:min-w-[1320px]">
        {/* Header 7 ngày */}
        <div className="grid grid-cols-[170px_repeat(7,minmax(112px,1fr))] min-[1680px]:grid-cols-[200px_repeat(7,minmax(160px,1fr))] border-b border-[#E2E8F0] sticky top-0 z-20 bg-white">
          <div className="h-[54px] min-[1680px]:h-[68px] bg-[#F8FAFC] border-r border-[#E2E8F0] px-3 min-[1680px]:px-4 flex items-center justify-center gap-2 text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#64748B] sticky left-0 z-30">
            <FigmaCalendarIcon className="w-[16px] min-[1680px]:w-[18px] h-[16px] min-[1680px]:h-[18px] text-[#064343] shrink-0" />
            <span>Ca làm việc</span>
          </div>

          {dayColumns.map((day) => (
            <div
              key={day.date}
              className="h-[54px] min-[1680px]:h-[68px] border-r last:border-r-0 border-[#E2E8F0] flex flex-col items-center justify-center bg-white"
            >
              <span className="text-[11.5px] min-[1680px]:text-[12px] leading-none text-[#94A3B8]">
                {day.dayLabel}
              </span>
              <span className="text-[13.5px] min-[1680px]:text-[14.5px] font-semibold leading-none mt-1.5 tabular-nums text-[#064343]">
                {formatShortDate(day.date)}
              </span>
            </div>
          ))}
        </div>

        {/* Rows theo từng ca */}
        <div className="divide-y divide-[#E2E8F0]">
          {shiftRows.map((shiftRow) => (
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

              {dayColumns.map((day) => {
                const cell = shiftRow.byDate[day.date];
                const approvedCount = cell?.approvedCount ?? 0;
                const pendingCount = cell?.pendingCount ?? 0;
                const maxEmp = cell?.maxEmployees ?? shiftRow.maxEmployees;
                const isFull = maxEmp > 0 && approvedCount >= maxEmp;
                const isPastDay = day.date < todayIso;

                const activeStaff = (cell?.registrations ?? []).filter(
                  (r) => r.status === 'APPROVED' || r.status === 'COMPLETED'
                );
                const pendingStaff = (cell?.registrations ?? []).filter(
                  (r) => r.status === 'REGISTERED'
                );

                const getShiftCellFill = () => {
                  if (isFull) return 'bg-[#F1FBF7]';
                  if (approvedCount > 0) return 'bg-[#FFFBEB]/80';
                  if (pendingCount > 0) return 'bg-[#FEF9C3]/55';
                  return 'bg-[#F8FAFC]';
                };

                const hasEditableAttendanceFree = activeStaff.some(
                  (s) => !s.hasAttendance
                );

                return (
                  <div
                    key={`${shiftRow.shiftId}-${day.date}`}
                    className={cn(
                      'border-r last:border-r-0 border-[#E2E8F0] p-2.5 min-[1680px]:p-3.5 min-h-[195px] min-[1680px]:min-h-[270px] flex flex-col justify-between gap-1.5 min-[1680px]:gap-2 transition-colors',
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
                        <div className="min-w-0 flex-1 space-y-1.5 min-[1680px]:space-y-2">
                          {activeStaff.slice(0, 4).map((s) => {
                            const roleText =
                              (s.position || '').toUpperCase() === 'TRAINER'
                                ? 'PT trực sàn'
                                : formatEmployeePosition(s.position);
                            return (
                              <div key={s.scheduleId} className="min-w-0 leading-tight">
                                <p className="text-[12px] min-[1680px]:text-[12.5px] font-medium text-[#202939] truncate">
                                  {s.employeeName}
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
                          {activeStaff.length + pendingStaff.length > 4 && (
                            <p className="text-[11px] min-[1680px]:text-[11.5px] text-[#64748B]">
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

                    {/* Action bottom-right: '+' if under-staffed, EditPencilIcon if full */}
                    {!isPastDay && (
                      <div className="flex justify-end pt-1">
                        {!isFull ? (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenCellOperation({
                                mode: 'assign',
                                workDate: day.date,
                                shiftId: shiftRow.shiftId,
                                shiftName: shiftRow.shiftName,
                                startTime: shiftRow.startTime,
                                endTime: shiftRow.endTime,
                                maxEmployees: maxEmp,
                              })
                            }
                            className="w-6 h-6 min-[1680px]:w-7 min-[1680px]:h-7 rounded-[6px] border border-[#CBD5E1] bg-white hover:bg-[#064343] hover:text-white hover:border-[#064343] text-[#064343] flex items-center justify-center cursor-pointer transition-colors"
                            title={`Phân công thêm nhân viên vào ${shiftRow.shiftName}`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        ) : hasEditableAttendanceFree ? (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenCellOperation({
                                mode: 'replace',
                                workDate: day.date,
                                shiftId: shiftRow.shiftId,
                                shiftName: shiftRow.shiftName,
                                startTime: shiftRow.startTime,
                                endTime: shiftRow.endTime,
                                maxEmployees: maxEmp,
                              })
                            }
                            className="group/edit w-6 h-6 min-[1680px]:w-7 min-[1680px]:h-7 rounded-[6px] border border-[#CBD5E1] bg-white hover:bg-[#064343] hover:border-[#064343] text-[#064343] hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                            title="Sửa / Đổi nhân sự trong ca (khi có người nghỉ đột xuất)"
                          >
                            <EditPencilIcon
                              size={14}
                              className="text-[#064343] group-hover/edit:text-white transition-colors"
                              color="currentColor"
                            />
                          </button>
                        ) : null}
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
  );
}
