'use client';

import React from 'react';
import { ChevronLeft, ChevronRight, Calendar, CheckCheck, Loader2 } from 'lucide-react';

interface ScheduleToolbarProps {
  weekStart: string;
  onWeekChange: (date: string) => void;
  pendingCount: number;
  onBulkApprove: () => void;
  isBulkApproving: boolean;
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

function formatWeekRange(weekStartStr: string): string {
  if (!weekStartStr) return '';
  const [y, m, d] = weekStartStr.split('-').map(Number);
  const mon = new Date(y, m - 1, d);
  const sun = new Date(y, m - 1, d + 6);
  const monDay = String(mon.getDate()).padStart(2, '0');
  const monMonth = String(mon.getMonth() + 1).padStart(2, '0');
  const sunDay = String(sun.getDate()).padStart(2, '0');
  const sunMonth = String(sun.getMonth() + 1).padStart(2, '0');
  const sunYear = sun.getFullYear();
  return `Thứ 2, ${monDay}/${monMonth} – CN, ${sunDay}/${sunMonth}/${sunYear}`;
}

export function ScheduleToolbar({
  weekStart,
  onWeekChange,
  pendingCount,
  onBulkApprove,
  isBulkApproving,
}: ScheduleToolbarProps) {
  const currentWeekMonday = getMondayOfCurrentWeek();
  const isCurrentWeek = weekStart === currentWeekMonday;

  return (
    <div className="bg-white rounded-[12px] border border-[#E2E8F0] p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
        <div className="flex items-center rounded-[8px] border border-[#E2E8F0] bg-white p-0.5 shadow-2xs">
          <button
            type="button"
            onClick={() => onWeekChange(offsetWeek(weekStart, -1))}
            className="w-8 h-8 rounded-[6px] flex items-center justify-center text-[#525252] hover:bg-slate-100 hover:text-[#0A0A0A] transition-colors cursor-pointer"
            title="Tuần trước"
          >
            <ChevronLeft className="w-4 h-4 stroke-[2.2]" />
          </button>

          <button
            type="button"
            onClick={() => onWeekChange(currentWeekMonday)}
            disabled={isCurrentWeek}
            className={`px-3 h-8 text-[12px] font-semibold rounded-[6px] transition-colors ${
              isCurrentWeek
                ? 'bg-[#064343]/10 text-[#064343] font-bold cursor-default'
                : 'text-[#525252] hover:bg-slate-100 hover:text-[#0A0A0A] cursor-pointer'
            }`}
          >
            Tuần này
          </button>

          <button
            type="button"
            onClick={() => onWeekChange(offsetWeek(weekStart, 1))}
            className="w-8 h-8 rounded-[6px] flex items-center justify-center text-[#525252] hover:bg-slate-100 hover:text-[#0A0A0A] transition-colors cursor-pointer"
            title="Tuần sau"
          >
            <ChevronRight className="w-4 h-4 stroke-[2.2]" />
          </button>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-[8px] bg-slate-50 border border-slate-200/80">
          <Calendar className="w-4 h-4 text-[#064343]" />
          <span className="text-[13px] font-bold text-[#0A0A0A]">
            {formatWeekRange(weekStart)}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBulkApprove}
          disabled={isBulkApproving || pendingCount === 0}
          className="h-[38px] px-4 rounded-[8px] bg-[#064343] hover:bg-[#053737] disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white text-[13px] font-semibold transition-colors flex items-center gap-2 cursor-pointer shadow-xs"
        >
          {isBulkApproving ? (
            <Loader2 className="w-4 h-4 animate-spin text-white" />
          ) : (
            <CheckCheck className="w-4 h-4" />
          )}
          <span>Duyệt tất cả chờ duyệt</span>
          {pendingCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-black bg-[#FEF9C3] text-[#854D0E] border border-[#FDE047]">
              {pendingCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
