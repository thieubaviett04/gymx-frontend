'use client';

import React from 'react';
import { Check, Loader2, Plus, Trash2, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  formatEmployeePosition,
  SCHEDULE_STATUS_LABELS,
  type ScheduleRegistration,
  type ScheduleStatus,
} from '@/types/schedule';

interface ShiftCellProps {
  registrations: ScheduleRegistration[];
  totalApprovedCount: number;
  shiftId: string;
  shiftName: string;
  maxEmployees: number;
  date: string;
  todayIso: string;
  hasActiveFilters?: boolean;
  onApprove: (id: string) => void;
  onReject: (reg: ScheduleRegistration) => void;
  onDelete?: (reg: ScheduleRegistration, shiftName: string, date: string) => void;
  onSelectSchedule?: (reg: ScheduleRegistration) => void;
  onQuickAssign?: (date: string, shiftId: string) => void;
  processingId?: string | null;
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

function getStatusTextClass(status: ScheduleStatus): string {
  switch (status) {
    case 'APPROVED':
      return 'text-[#064343]';
    case 'REGISTERED':
      return 'text-[#B45309]';
    case 'REJECTED':
      return 'text-[#DC2626]';
    case 'COMPLETED':
      return 'text-[#0369A1]';
    case 'ABSENT':
      return 'text-[#BE123C]';
    default:
      return 'text-[#64748B]';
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

export function ShiftCell({
  registrations,
  totalApprovedCount,
  shiftId,
  shiftName,
  maxEmployees,
  date,
  todayIso,
  hasActiveFilters = false,
  onApprove,
  onReject,
  onDelete,
  onSelectSchedule,
  onQuickAssign,
  processingId,
}: ShiftCellProps) {
  const isFull = totalApprovedCount >= maxEmployees;
  const isPastDate = date < todayIso;

  return (
    <div className="group/cell flex flex-col h-full min-h-[146px] p-2 transition-colors hover:bg-[#F8FAFC]/70">
      {/* Subtle capacity micro-row + hover '+' action */}
      <div className="flex items-center justify-between h-5 mb-1.5 px-0.5">
        <span
          className={cn(
            'text-[11px] font-medium tabular-nums',
            isFull ? 'text-[#064343]' : 'text-[#94A3B8]'
          )}
        >
          {totalApprovedCount}/{maxEmployees}
          {isFull ? ' · Đủ' : ''}
        </span>

        {onQuickAssign && !isPastDate && !isFull && (
          <button
            type="button"
            onClick={() => onQuickAssign(date, shiftId)}
            className="opacity-0 group-hover/cell:opacity-100 focus:opacity-100 w-5 h-5 rounded-[5px] border border-[#E2E8F0] bg-white hover:bg-[#064343] hover:text-white hover:border-[#064343] text-[#064343] flex items-center justify-center transition-all cursor-pointer"
            title={`Phân công vào ${shiftName}`}
          >
            <Plus className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Appointment-style left-accent strips (Figma 1557:12402 style) */}
      <div className="flex-1 flex flex-col gap-1.5 overflow-y-auto max-h-[240px]">
        {registrations.length === 0 ? (
          hasActiveFilters ? (
            <div className="flex-1 flex items-center justify-center text-[11px] text-slate-400">
              Không khớp lọc
            </div>
          ) : null
        ) : (
          registrations.map((reg) => {
            const isItemLoading = processingId === reg.scheduleId;
            const canRevokeApproved =
              reg.status === 'APPROVED' && !isPastDate && !reg.hasAttendance;
            const canDeleteEntry =
              Boolean(onDelete) &&
              !reg.hasAttendance &&
              (reg.status === 'REGISTERED' ||
                reg.status === 'REJECTED' ||
                (reg.status === 'APPROVED' && !isPastDate));
            const checkInLabel = formatCheckInTime(reg.checkInAt);

            return (
              <div
                key={reg.scheduleId}
                onClick={() => onSelectSchedule?.(reg)}
                className={cn(
                  'group/card border-l-[3.5px] rounded-r-[6px] px-2.5 py-2 transition-opacity',
                  onSelectSchedule && 'cursor-pointer hover:opacity-90',
                  getCardAccentClass(reg.status)
                )}
              >
                <div className="flex items-start justify-between gap-1">
                  <div className="min-w-0 flex-1">
                    <p
                      className="text-[12.5px] font-medium text-[#12121B] truncate leading-snug"
                      title={`${reg.employeeName}${reg.employeeCode ? ` (${reg.employeeCode})` : ''}`}
                    >
                      {reg.employeeName}
                    </p>
                    <p className="text-[11px] text-[#5C6169] truncate leading-tight mt-0.5">
                      {(reg.position || '').toUpperCase() === 'TRAINER'
                        ? 'PT'
                        : formatEmployeePosition(reg.position)}
                      {' · '}
                      <span className={cn('font-medium', getStatusTextClass(reg.status))}>
                        {reg.hasAttendance
                          ? checkInLabel
                            ? `Vào ${checkInLabel}${
                                (reg.lateMinutes ?? 0) > 0 ? ` (${reg.lateMinutes}p trễ)` : ''
                              }`
                            : 'Đã chấm công'
                          : SCHEDULE_STATUS_LABELS[reg.status] || reg.status}
                      </span>
                    </p>
                  </div>

                  {/* Clean compact icon actions */}
                  <div
                    className="flex items-center gap-0.5 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {reg.status === 'REGISTERED' && (
                      <>
                        <button
                          type="button"
                          disabled={isItemLoading || isFull}
                          onClick={() => onApprove(reg.scheduleId)}
                          className="w-[22px] h-[22px] rounded-[5px] bg-[#064343] hover:bg-[#053737] disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white flex items-center justify-center transition-colors cursor-pointer"
                          title={isFull ? 'Ca đã đủ định biên' : 'Duyệt ca'}
                        >
                          {isItemLoading ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Check className="w-3 h-3 stroke-[2.4]" />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={isItemLoading}
                          onClick={() => onReject(reg)}
                          className="w-[22px] h-[22px] rounded-[5px] bg-white/80 hover:bg-rose-100 text-[#DC2626] border border-rose-200/70 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                          title="Từ chối ca"
                        >
                          <X className="w-3 h-3 stroke-[2.2]" />
                        </button>
                      </>
                    )}

                    {canRevokeApproved && (
                      <button
                        type="button"
                        disabled={isItemLoading}
                        onClick={() => onReject(reg)}
                        className="opacity-0 group-hover/card:opacity-100 focus:opacity-100 w-[22px] h-[22px] rounded-[5px] bg-white/80 hover:bg-rose-100 text-[#5C6169] hover:text-[#DC2626] flex items-center justify-center transition-all cursor-pointer disabled:opacity-50"
                        title="Hủy duyệt ca"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}

                    {canDeleteEntry && (
                      <button
                        type="button"
                        disabled={isItemLoading}
                        onClick={() => onDelete?.(reg, shiftName, date)}
                        className="opacity-0 group-hover/card:opacity-100 focus:opacity-100 w-[22px] h-[22px] rounded-[5px] bg-white/80 hover:bg-rose-100 text-[#5C6169] hover:text-[#DC2626] flex items-center justify-center transition-all cursor-pointer disabled:opacity-50"
                        title="Xóa lịch ca"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                {reg.note && (
                  <p className="text-[10.5px] text-[#5C6169] truncate mt-1" title={reg.note}>
                    Ghi chú: {reg.note}
                  </p>
                )}

                {reg.status === 'REJECTED' && reg.rejectionReason && (
                  <p
                    className="text-[10.5px] text-[#B91C1C] truncate mt-1"
                    title={reg.rejectionReason}
                  >
                    Lý do: {reg.rejectionReason}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
