'use client';

import React from 'react';
import { Check, CheckCheck, Loader2, Trash2, X } from 'lucide-react';
import type { ScheduleRegistration } from '@/types/schedule';
import type { SelectedScheduleContext } from './scheduleDetailHelpers';

interface ScheduleDetailFooterProps {
  activeCtx: SelectedScheduleContext;
  todayIso: string;
  pendingWeekIds: string[];
  isProcessing: boolean;
  isBulkApproving: boolean;
  onClose: () => void;
  onApprove: (scheduleId: string) => void;
  onBulkApproveWeek?: (ids: string[]) => void;
  onCancel: (reg: ScheduleRegistration, shiftName: string, workDate: string) => void;
  onReject: (reg: ScheduleRegistration, shiftName: string, workDate: string) => void;
  onDelete: (reg: ScheduleRegistration, shiftName: string, workDate: string) => void;
}

export function ScheduleDetailFooter({
  activeCtx,
  todayIso,
  pendingWeekIds,
  isProcessing,
  isBulkApproving,
  onClose,
  onApprove,
  onBulkApproveWeek,
  onCancel,
  onReject,
  onDelete,
}: ScheduleDetailFooterProps) {
  const { reg, shiftName, workDate, maxEmployees, approvedCount } = activeCtx;
  const isPastDate = workDate < todayIso;
  const isFull = approvedCount >= maxEmployees;

  const canApprove = reg.status === 'REGISTERED' && !isFull;
  const canCancel =
    !reg.hasAttendance &&
    (reg.status === 'REGISTERED' || (reg.status === 'APPROVED' && !isPastDate));
  const canReject =
    reg.status === 'REGISTERED' ||
    (reg.status === 'APPROVED' && !isPastDate && !reg.hasAttendance);
  const canDelete =
    !reg.hasAttendance &&
    (reg.status === 'REJECTED' || reg.status === 'CANCELLED');

  return (
    <div className="min-h-[64px] min-[1680px]:min-h-[76px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-nowrap items-center justify-between gap-2 shrink-0 overflow-hidden">
      <div className="min-w-0 shrink-0">
        {pendingWeekIds.length > 0 && onBulkApproveWeek && (
          <button
            type="button"
            disabled={isProcessing || isBulkApproving}
            onClick={() => onBulkApproveWeek(pendingWeekIds)}
            title={`Duyệt cả tuần (${pendingWeekIds.length} ca)`}
            className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-[#064343] hover:bg-[#053737] disabled:opacity-50 text-white text-[12.5px] min-[1680px]:text-[13px] font-normal rounded-[10px] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            {isBulkApproving ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <CheckCheck className="w-4 h-4 shrink-0" />
            )}
            <span className="truncate">Duyệt cả tuần ({pendingWeekIds.length} ca)</span>
          </button>
        )}
      </div>

      <div className="flex flex-nowrap items-center justify-end gap-2 ml-auto min-w-0">
        {canDelete && (
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => onDelete(reg, shiftName, workDate)}
            className="h-[36px] min-[1680px]:h-[40px] px-3 min-[1680px]:px-3.5 bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 text-[12.5px] min-[1680px]:text-[13px] font-medium rounded-[10px] transition-colors inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>Xóa ca</span>
          </button>
        )}

        {canCancel && (
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => onCancel(reg, shiftName, workDate)}
            className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 text-[12.5px] min-[1680px]:text-[13px] font-medium rounded-[10px] transition-colors inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50"
          >
            <X className="w-4 h-4 shrink-0" />
            <span>Hủy ca</span>
          </button>
        )}

        {canReject && (
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => onReject(reg, shiftName, workDate)}
            title={reg.status === 'APPROVED' ? 'Từ chối / Hủy duyệt' : 'Từ chối'}
            className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 text-[12.5px] min-[1680px]:text-[13px] font-medium rounded-[10px] transition-colors inline-flex items-center gap-1.5 cursor-pointer min-w-0 max-w-[160px] disabled:opacity-50"
          >
            <span className="truncate">
              {reg.status === 'APPROVED' ? 'Từ chối / Hủy duyệt' : 'Từ chối'}
            </span>
          </button>
        )}

        {reg.status === 'REGISTERED' && (
          <button
            type="button"
            disabled={isProcessing || !canApprove}
            onClick={() => onApprove(reg.scheduleId)}
            title={!canApprove ? 'Ca làm đã đủ định biên nhân sự' : undefined}
            className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-[#064343] hover:bg-[#053737] disabled:bg-slate-200 disabled:text-slate-400 text-white text-[12.5px] min-[1680px]:text-[13px] font-normal rounded-[10px] transition-colors inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:cursor-not-allowed"
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{isFull ? 'Ca đã đủ người' : 'Duyệt ca'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onClose}
          className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#202939] text-[12.5px] min-[1680px]:text-[13px] font-medium rounded-[10px] transition-colors cursor-pointer shrink-0"
        >
          Đóng
        </button>
      </div>
    </div>
  );
}
