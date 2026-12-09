'use client';

import React, { useMemo } from 'react';
import {
  CalendarDays,
  Check,
  Eye,
  LayoutList,
  Loader2,
  UserPlus,
  X,
} from 'lucide-react';
import { DataTable, InfoItem, type ColumnDef } from '@/components/ui';
import { cn } from '@/lib/utils';
import {
  formatEmployeePosition,
  SCHEDULE_STATUS_LABELS,
  type ScheduleRegistration,
} from '@/types/schedule';
import type { SubstituteTarget } from '../SubstituteEmployeeModal';
import {
  formatFullDateSlash,
  formatShortDate,
  getCardAccentClass,
  getWeekRangeLabel,
  type WeekCalendarDay,
  type WeekDayScheduleRow,
  type WeekSummaryCounts,
} from './scheduleDetailHelpers';

interface WeeklyScheduleTabProps {
  reg: ScheduleRegistration;
  weekStart: string;
  todayIso: string;
  summaryCounts: WeekSummaryCounts;
  weeklyViewMode: 'calendar' | 'table';
  isLoadingWeek: boolean;
  isProcessing: boolean;
  weekCalendarDays: WeekCalendarDay[];
  weekRows: WeekDayScheduleRow[];
  onWeeklyViewModeChange: (mode: 'calendar' | 'table') => void;
  onSelectShift: (scheduleId: string) => void;
  onApprove: (scheduleId: string) => void;
  onReject: (reg: ScheduleRegistration, shiftName: string, workDate: string) => void;
  onOpenSubstitute?: (target: SubstituteTarget) => void;
}

export function WeeklyScheduleTab({
  reg,
  weekStart,
  todayIso,
  summaryCounts,
  weeklyViewMode,
  isLoadingWeek,
  isProcessing,
  weekCalendarDays,
  weekRows,
  onWeeklyViewModeChange,
  onSelectShift,
  onApprove,
  onReject,
  onOpenSubstitute,
}: WeeklyScheduleTabProps) {
  const isTrainer = (reg.position || '').toUpperCase() === 'TRAINER';

  const weekColumns = useMemo<ColumnDef<WeekDayScheduleRow>[]>(
    () => [
      {
        key: 'weekday',
        header: 'Thứ',
        width: 'w-[11%]',
        className: 'whitespace-nowrap',
        render: (row) => (
          <span className="text-[13px] font-medium text-[#202939]">{row.dayLabel}</span>
        ),
      },
      {
        key: 'date',
        header: 'Ngày',
        width: 'w-[13%]',
        className: 'whitespace-nowrap',
        render: (row) => (
          <span className="text-[13px] text-[#475569] tabular-nums">
            {formatFullDateSlash(row.workDate)}
          </span>
        ),
      },
      {
        key: 'shift',
        header: 'Ca làm việc',
        width: 'w-[17%]',
        className: 'whitespace-nowrap',
        render: (row) => {
          if (!row.reg) {
            return <span className="text-[13px] text-[#94A3B8]">Nghỉ / Off</span>;
          }
          const st = row.reg.status;
          return (
            <div className="flex flex-col">
              <span className="text-[13px] font-medium text-[#011010] leading-tight">
                {row.shiftName}
              </span>
              <span
                className={cn(
                  'text-[11px] leading-tight mt-0.5',
                  st === 'REGISTERED'
                    ? 'text-[#D97706] font-medium'
                    : st === 'REJECTED' || st === 'CANCELLED'
                    ? 'text-[#DC2626]'
                    : 'text-[#059669]'
                )}
              >
                {row.reg.hasAttendance
                  ? 'Đã chấm công'
                  : SCHEDULE_STATUS_LABELS[st] || st}
              </span>
            </div>
          );
        },
      },
      {
        key: 'time',
        header: 'Giờ làm',
        width: 'w-[14%]',
        className: 'whitespace-nowrap',
        render: (row) =>
          row.reg ? (
            <span className="text-[13px] text-[#475569] tabular-nums">
              {row.startTime.slice(0, 5)} – {row.endTime.slice(0, 5)}
            </span>
          ) : (
            <span className="text-[13px] text-[#94A3B8]">—</span>
          ),
      },
      {
        key: 'capacity',
        header: 'Định biên',
        width: 'w-[9%]',
        className: 'whitespace-nowrap',
        render: (row) =>
          row.reg ? (
            <span className="text-[13px] text-[#202939] tabular-nums">
              {row.approvedCount}/{row.maxEmployees}
            </span>
          ) : (
            <span className="text-[13px] text-[#94A3B8]">—</span>
          ),
      },
      {
        key: 'note',
        header: 'Ghi chú',
        width: 'w-[18%]',
        truncate: true,
        render: (row) => {
          if (!row.reg) return <span className="text-[13px] text-[#94A3B8]">—</span>;
          const noteText = row.reg.note || row.reg.rejectionReason || '';
          return (
            <span
              className="text-[13px] text-[#64748B] truncate block"
              title={noteText || undefined}
            >
              {noteText || '—'}
            </span>
          );
        },
      },
      {
        key: 'actions',
        header: 'Thao tác',
        width: 'w-[18%]',
        className: 'whitespace-nowrap',
        render: (row) => {
          const rowPast = row.workDate < todayIso;
          if (!row.reg) {
            if (!rowPast && onOpenSubstitute) {
              return (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenSubstitute({
                      workDate: row.workDate,
                      replacingEmployeeId: reg.employeeId,
                      replacingEmployeeName: reg.employeeName,
                    });
                  }}
                  className="px-2 py-0.5 rounded-[5px] bg-white border border-[#064343]/30 hover:bg-[#064343]/5 text-[#064343] text-[11.5px] font-medium inline-flex items-center gap-1 cursor-pointer"
                  title="Bố trí nhân viên khác trực thay ngày này"
                >
                  <UserPlus className="w-3 h-3" />
                  <span>Chọn người thay</span>
                </button>
              );
            }
            return <span className="text-[#94A3B8]">—</span>;
          }
          const r = row.reg;
          const rowFull = row.approvedCount >= row.maxEmployees;
          const rowCanReject =
            r.status === 'REGISTERED' ||
            (r.status === 'APPROVED' && !rowPast && !r.hasAttendance);
          const rowNeedsSubstitute =
            !rowPast &&
            !rowFull &&
            (r.status === 'REJECTED' || r.status === 'CANCELLED') &&
            Boolean(onOpenSubstitute);

          return (
            <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => onSelectShift(r.scheduleId)}
                className="w-7 h-7 rounded-[6px] border border-[#E2E8F0] bg-white hover:bg-slate-50 text-[#475569] hover:text-[#064343] inline-flex items-center justify-center cursor-pointer transition-colors"
                title="Xem chi tiết ca & nhân sự cùng ca"
              >
                <Eye className="w-3.5 h-3.5" />
              </button>
              {r.status === 'REGISTERED' && (
                <button
                  type="button"
                  disabled={isProcessing || rowFull}
                  onClick={() => onApprove(r.scheduleId)}
                  className="px-2 py-0.5 rounded-[5px] bg-[#064343] hover:bg-[#053737] disabled:bg-slate-200 disabled:text-slate-400 text-white text-[11.5px] font-medium inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                  title={rowFull ? 'Ca đã đủ định biên' : 'Duyệt ca'}
                >
                  <Check className="w-3 h-3" />
                  <span>Duyệt</span>
                </button>
              )}
              {rowCanReject && (
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => onReject(r, row.shiftName, row.workDate)}
                  className="px-2 py-0.5 rounded-[5px] bg-white border border-rose-200 hover:bg-rose-50 text-[#EE464C] text-[11.5px] font-medium inline-flex items-center gap-1 cursor-pointer"
                  title={
                    r.status === 'APPROVED'
                      ? 'Hủy duyệt & nhập lý do'
                      : 'Từ chối ca & nhập lý do'
                  }
                >
                  <X className="w-3 h-3" />
                  <span>Từ chối</span>
                </button>
              )}
              {rowNeedsSubstitute && (
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() =>
                    onOpenSubstitute?.({
                      workDate: row.workDate,
                      shiftId: row.shiftId || undefined,
                      replacingEmployeeId: reg.employeeId,
                      replacingEmployeeName: reg.employeeName,
                    })
                  }
                  className="px-2 py-0.5 rounded-[5px] bg-white border border-[#064343]/30 hover:bg-[#064343]/5 text-[#064343] text-[11.5px] font-medium inline-flex items-center gap-1 cursor-pointer"
                  title="Chọn nhân viên khác vào thay ca thiếu người"
                >
                  <UserPlus className="w-3 h-3" />
                  <span>Thay người</span>
                </button>
              )}
            </div>
          );
        },
      },
    ],
    [isProcessing, onApprove, onOpenSubstitute, onReject, onSelectShift, reg.employeeId, reg.employeeName, todayIso]
  );

  return (
    <>
      <div className="space-y-3 min-[1680px]:space-y-4">
        <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] uppercase tracking-[-0.0074em]">
            THÔNG TIN NHÂN VIÊN &amp; TUẦN LÀM VIỆC
          </h4>
        </div>
        <div className="px-2 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-6 gap-y-4 min-[1680px]:gap-y-5">
          <InfoItem label="Họ tên" value={reg.employeeName} isHighlight />
          <InfoItem label="Mã nhân viên" value={reg.employeeCode || '—'} />
          <InfoItem
            label="Chức vụ"
            value={
              isTrainer
                ? 'Huấn luyện viên (PT)'
                : formatEmployeePosition(reg.position)
            }
          />
          <InfoItem label="Tuần làm việc" value={getWeekRangeLabel(weekStart)} />
          <InfoItem
            label="Tổng hợp tuần"
            value={`${summaryCounts.approved} đã duyệt · ${summaryCounts.pending} chờ duyệt · ${summaryCounts.offDays} ngày nghỉ`}
            className="sm:col-span-2"
          />
        </div>
      </div>

      <div className="space-y-2.5 min-[1680px]:space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2">
          <div>
            <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] uppercase tracking-[-0.0074em]">
              LỊCH ĐĂNG KÝ TRONG TUẦN (THỨ 2 – CHỦ NHẬT)
            </h4>
            <span className="text-[11.5px] min-[1680px]:text-[12px] text-[#64748B]">
              Bấm vào thẻ ca để xem chi tiết &amp; nhân sự cùng ca
            </span>
          </div>

          <div className="inline-flex items-center p-0.5 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC]">
            <button
              type="button"
              onClick={() => onWeeklyViewModeChange('calendar')}
              className={cn(
                'h-[28px] px-2.5 rounded-[6px] text-[12px] inline-flex items-center gap-1.5 transition-colors cursor-pointer',
                weeklyViewMode === 'calendar'
                  ? 'bg-[#064343] text-white font-normal'
                  : 'text-[#475569] hover:text-[#011010] font-medium'
              )}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Dạng lịch</span>
            </button>
            <button
              type="button"
              onClick={() => onWeeklyViewModeChange('table')}
              className={cn(
                'h-[28px] px-2.5 rounded-[6px] text-[12px] inline-flex items-center gap-1.5 transition-colors cursor-pointer',
                weeklyViewMode === 'table'
                  ? 'bg-[#064343] text-white font-normal'
                  : 'text-[#475569] hover:text-[#011010] font-medium'
              )}
            >
              <LayoutList className="w-3.5 h-3.5" />
              <span>Dạng bảng</span>
            </button>
          </div>
        </div>

        {isLoadingWeek ? (
          <div className="py-10 flex items-center justify-center gap-2 text-[13px] text-[#64748B]">
            <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />
            <span>Đang tải lịch tuần của nhân viên...</span>
          </div>
        ) : weeklyViewMode === 'calendar' ? (
          <div className="border border-[#E2E8F0] rounded-[10px] overflow-hidden bg-white">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0]">
              {weekCalendarDays.map((day) => {
                const isToday = day.workDate === todayIso;
                const dayPast = day.workDate < todayIso;

                return (
                  <div
                    key={day.workDate}
                    className="flex flex-col min-w-0 border-r border-[#E2E8F0] last:border-r-0 lg:border-r-0"
                  >
                    <div
                      className={cn(
                        'px-2 py-2.5 text-center border-b border-[#E2E8F0]',
                        isToday ? 'bg-[#064343] text-white' : 'bg-[#F8FAFC]'
                      )}
                    >
                      <div
                        className={cn(
                          'text-[11.5px] font-medium leading-none',
                          isToday ? 'text-white/85' : 'text-[#64748B]'
                        )}
                      >
                        {day.dayLabel}
                      </div>
                      <div
                        className={cn(
                          'text-[13.5px] font-semibold leading-none mt-1 tabular-nums',
                          isToday ? 'text-white' : 'text-[#011010]'
                        )}
                      >
                        {formatShortDate(day.workDate)}
                      </div>
                    </div>

                    <div className="flex-1 p-2 min-h-[168px] flex flex-col gap-2 bg-white">
                      {day.shifts.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 py-3">
                          <span className="text-[12px] text-[#94A3B8]">
                            Nghỉ / Off
                          </span>
                          {!dayPast && onOpenSubstitute && (
                            <button
                              type="button"
                              onClick={() =>
                                onOpenSubstitute({
                                  workDate: day.workDate,
                                  replacingEmployeeId: reg.employeeId,
                                  replacingEmployeeName: reg.employeeName,
                                })
                              }
                              className="px-2 py-1 rounded-[6px] border border-dashed border-[#CBD5E1] hover:border-[#064343] hover:bg-[#064343]/5 text-[#064343] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
                              title="Bố trí nhân viên khác trực thay ngày này"
                            >
                              <UserPlus className="w-3 h-3" />
                              <span>Thay người</span>
                            </button>
                          )}
                        </div>
                      ) : (
                        day.shifts.map((row) => {
                          if (!row.reg) return null;
                          const r = row.reg;
                          const isFocused = r.scheduleId === reg.scheduleId;
                          const rowFull = row.approvedCount >= row.maxEmployees;
                          const rowCanReject =
                            r.status === 'REGISTERED' ||
                            (r.status === 'APPROVED' && !dayPast && !r.hasAttendance);
                          const rowNeedsSubstitute =
                            !dayPast &&
                            !rowFull &&
                            (r.status === 'REJECTED' || r.status === 'CANCELLED') &&
                            Boolean(onOpenSubstitute);
                          const noteText = r.note || r.rejectionReason || '';

                          return (
                            <div
                              key={r.scheduleId}
                              onClick={() => onSelectShift(r.scheduleId)}
                              className={cn(
                                'border-l-[3px] rounded-r-[6px] p-2 space-y-1.5 cursor-pointer transition-all hover:shadow-xs',
                                getCardAccentClass(r.status),
                                isFocused && 'ring-1 ring-[#064343]/50'
                              )}
                            >
                              <div>
                                <div className="flex items-start justify-between gap-1">
                                  <p className="text-[12px] font-semibold text-[#011010] leading-tight truncate">
                                    {row.shiftName}
                                  </p>
                                  <span
                                    className={cn(
                                      'text-[10.5px] font-medium tabular-nums shrink-0',
                                      rowFull ? 'text-[#DC2626]' : 'text-[#475569]'
                                    )}
                                    title="Định biên đã duyệt / tối đa"
                                  >
                                    {row.approvedCount}/{row.maxEmployees}
                                  </span>
                                </div>
                                <p className="text-[11px] text-[#5C6169] tabular-nums mt-0.5">
                                  {row.startTime.slice(0, 5)}–{row.endTime.slice(0, 5)}
                                </p>
                              </div>

                              <div>
                                <span
                                  className={cn(
                                    'inline-block text-[10.5px] font-medium leading-none',
                                    r.status === 'REGISTERED'
                                      ? 'text-[#B45309]'
                                      : r.status === 'REJECTED' || r.status === 'CANCELLED'
                                      ? 'text-[#DC2626]'
                                      : r.status === 'COMPLETED'
                                      ? 'text-[#0284C7]'
                                      : 'text-[#047857]'
                                  )}
                                >
                                  {r.hasAttendance
                                    ? 'Đã chấm công'
                                    : SCHEDULE_STATUS_LABELS[r.status] || r.status}
                                </span>
                              </div>

                              {noteText && (
                                <p
                                  className="text-[10.5px] text-[#64748B] line-clamp-2 leading-snug"
                                  title={noteText}
                                >
                                  {noteText}
                                </p>
                              )}

                              {(r.status === 'REGISTERED' ||
                                rowCanReject ||
                                rowNeedsSubstitute) && (
                                <div
                                  className="pt-1 flex flex-wrap items-center gap-1"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {r.status === 'REGISTERED' && (
                                    <button
                                      type="button"
                                      disabled={isProcessing || rowFull}
                                      onClick={() => onApprove(r.scheduleId)}
                                      className="px-1.5 py-0.5 rounded-[4px] bg-[#064343] hover:bg-[#053737] disabled:bg-slate-200 disabled:text-slate-400 text-white text-[10.5px] font-medium inline-flex items-center gap-0.5 cursor-pointer disabled:cursor-not-allowed"
                                      title={rowFull ? 'Ca đã đủ định biên' : 'Duyệt ca'}
                                    >
                                      <Check className="w-2.5 h-2.5" />
                                      <span>Duyệt</span>
                                    </button>
                                  )}
                                  {rowCanReject && (
                                    <button
                                      type="button"
                                      disabled={isProcessing}
                                      onClick={() => onReject(r, row.shiftName, row.workDate)}
                                      className="px-1.5 py-0.5 rounded-[4px] bg-white border border-rose-200 hover:bg-rose-50 text-[#EE464C] text-[10.5px] font-medium inline-flex items-center gap-0.5 cursor-pointer"
                                      title="Từ chối & nhập lý do"
                                    >
                                      <X className="w-2.5 h-2.5" />
                                      <span>Từ chối</span>
                                    </button>
                                  )}
                                  {rowNeedsSubstitute && (
                                    <button
                                      type="button"
                                      disabled={isProcessing}
                                      onClick={() =>
                                        onOpenSubstitute?.({
                                          workDate: row.workDate,
                                          shiftId: row.shiftId || undefined,
                                          replacingEmployeeId: reg.employeeId,
                                          replacingEmployeeName: reg.employeeName,
                                        })
                                      }
                                      className="px-1.5 py-0.5 rounded-[4px] bg-white border border-[#064343]/30 hover:bg-[#064343]/5 text-[#064343] text-[10.5px] font-medium inline-flex items-center gap-0.5 cursor-pointer"
                                      title="Chọn nhân viên khác vào thay"
                                    >
                                      <UserPlus className="w-2.5 h-2.5" />
                                      <span>Thay người</span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <DataTable<WeekDayScheduleRow>
            columns={weekColumns}
            data={weekRows}
            keyExtractor={(row) => row.id}
            onRowClick={(row) => {
              if (row.reg) {
                onSelectShift(row.reg.scheduleId);
              }
            }}
            rowHeightClass="h-[37px] min-[1680px]:h-[44px]"
            tableClassName="w-full min-w-[540px] sm:min-w-full"
          />
        )}
      </div>
    </>
  );
}
