'use client';

import React, { useMemo } from 'react';
import { Clock, CalendarDays } from 'lucide-react';
import type { WeeklyScheduleGrid } from '@/types/schedule';
import { DAY_NAMES_VI } from '@/types/schedule';
import { ShiftCell } from './ShiftCell';
import { ConnectionErrorState } from '@/components/shared';

interface WeeklyScheduleBoardProps {
  grid: WeeklyScheduleGrid | null | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onApprove: (scheduleId: string) => void;
  onReject: (scheduleId: string) => void;
  processingId?: string | null;
}

function formatDateHeader(dateStr: string): string {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}`;
}

function isToday(dateStr: string): boolean {
  if (!dateStr) return false;
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return dateStr === `${year}-${month}-${day}`;
}

export function WeeklyScheduleBoard({
  grid,
  isLoading,
  isError,
  onRetry,
  onApprove,
  onReject,
  processingId,
}: WeeklyScheduleBoardProps) {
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
      <div className="bg-white rounded-[12px] border border-[#E2E8F0] p-8 shadow-xs">
        <ConnectionErrorState onRetry={onRetry} />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="bg-white rounded-[12px] border border-[#E2E8F0] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[1100px] p-4">
            <div className="grid grid-cols-8 gap-3 mb-3">
              <div className="h-10 bg-slate-100 rounded-[8px] animate-pulse" />
              {[...Array(7)].map((_, i) => (
                <div key={i} className="h-10 bg-slate-100 rounded-[8px] animate-pulse" />
              ))}
            </div>
            {[...Array(3)].map((_, r) => (
              <div key={r} className="grid grid-cols-8 gap-3 mb-3">
                <div className="h-32 bg-slate-50 rounded-[8px] animate-pulse" />
                {[...Array(7)].map((_, c) => (
                  <div key={c} className="h-32 bg-slate-50 rounded-[8px] animate-pulse" />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!grid || !grid.days || grid.days.length === 0) {
    return (
      <div className="bg-white rounded-[12px] border border-[#E2E8F0] p-12 text-center shadow-xs">
        <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center mb-3">
          <CalendarDays className="w-6 h-6" />
        </div>
        <h4 className="text-[16px] font-bold text-[#0A0A0A]">Chưa có dữ liệu ca làm</h4>
        <p className="text-[13px] text-[#64748B] mt-1">
          Hệ thống chưa tìm thấy dữ liệu ca làm việc cho tuần này.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-[12px] border border-[#E2E8F0] shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <div className="min-w-[1150px] p-4">
          <div className="grid grid-cols-[160px_repeat(7,1fr)] gap-2.5 pb-3 border-b border-[#E2E8F0]">
            <div className="flex items-center justify-center p-2 rounded-[8px] bg-slate-100/70 text-slate-500 font-bold text-[12px]">
              Ca \ Ngày
            </div>

            {grid.days.map((day, idx) => {
              const todayActive = isToday(day.date);
              return (
                <div
                  key={day.date}
                  className={`flex flex-col items-center justify-center p-2 rounded-[8px] transition-colors ${
                    todayActive
                      ? 'bg-[#064343] text-white shadow-xs'
                      : 'bg-slate-50 text-[#0A0A0A] border border-slate-200/60'
                  }`}
                >
                  <span
                    className={`text-[12px] font-bold leading-tight ${
                      todayActive ? 'text-white' : 'text-[#0A0A0A]'
                    }`}
                  >
                    {DAY_NAMES_VI[idx % 7]}
                  </span>
                  <span
                    className={`text-[11px] font-medium leading-tight mt-0.5 ${
                      todayActive ? 'text-emerald-200' : 'text-[#64748B]'
                    }`}
                  >
                    {formatDateHeader(day.date)}
                  </span>
                  {todayActive && (
                    <span className="mt-1 px-1.5 py-0.2 rounded-full text-[9px] font-black bg-emerald-400/20 text-emerald-100 border border-emerald-400/40">
                      Hôm nay
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="divide-y divide-slate-100">
            {distinctShifts.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-[13px]">
                Không có định nghĩa ca nào được kích hoạt.
              </div>
            ) : (
              distinctShifts.map((shift) => (
                <div
                  key={shift.shiftId}
                  className="grid grid-cols-[160px_repeat(7,1fr)] gap-2.5 py-3 items-stretch"
                >
                  <div className="flex flex-col justify-center p-3 rounded-[10px] bg-slate-50/80 border border-slate-200/60 space-y-1">
                    <h5 className="text-[13px] font-bold text-[#0A0A0A] leading-snug">
                      {shift.shiftName}
                    </h5>
                    <div className="flex items-center gap-1.5 text-[11px] text-[#64748B] font-medium">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        {shift.startTime.slice(0, 5)} - {shift.endTime.slice(0, 5)}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 font-medium">
                      Chỉ tiêu: {shift.maxEmployees} người
                    </div>
                  </div>

                  {grid.days.map((day) => {
                    const dayShift = day.shifts.find((s) => s.shiftId === shift.shiftId);
                    const regs = dayShift?.registrations || [];
                    const maxEmp = dayShift?.maxEmployees ?? shift.maxEmployees;

                    return (
                      <div key={`${day.date}-${shift.shiftId}`} className="h-full">
                        <ShiftCell
                          registrations={regs}
                          shiftName={shift.shiftName}
                          maxEmployees={maxEmp}
                          date={day.date}
                          onApprove={onApprove}
                          onReject={onReject}
                          processingId={processingId}
                        />
                      </div>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
