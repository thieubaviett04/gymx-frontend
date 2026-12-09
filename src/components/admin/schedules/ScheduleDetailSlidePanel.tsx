'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import workScheduleService from '@/lib/api/modules/workScheduleService';
import { Badge, Tabs } from '@/components/ui';
import { SCHEDULE_STATUS_LABELS, type ScheduleRegistration } from '@/types/schedule';
import type { SubstituteTarget } from './SubstituteEmployeeModal';
import {
  buildWeeklyScheduleData,
  DETAIL_TABS,
  getBadgeVariant,
  getMondayOfDateStr,
  type DetailTabKey,
  type SelectedScheduleContext,
} from './detail/scheduleDetailHelpers';
import { WeeklyScheduleTab } from './detail/WeeklyScheduleTab';
import { ShiftDetailTab } from './detail/ShiftDetailTab';
import { ScheduleDetailFooter } from './detail/ScheduleDetailFooter';

export type { SelectedScheduleContext };

interface ScheduleDetailSlidePanelProps {
  item: SelectedScheduleContext | null;
  open: boolean;
  todayIso: string;
  isProcessing?: boolean;
  isBulkApproving?: boolean;
  onClose: () => void;
  onApprove: (scheduleId: string) => void;
  onBulkApproveWeek?: (ids: string[]) => void;
  onCancel: (reg: ScheduleRegistration, shiftName: string, workDate: string) => void;
  onReject: (reg: ScheduleRegistration, shiftName: string, workDate: string) => void;
  onDelete: (reg: ScheduleRegistration, shiftName: string, workDate: string) => void;
  onOpenSubstitute?: (target: SubstituteTarget) => void;
}

export function ScheduleDetailSlidePanel({
  item,
  open,
  todayIso,
  isProcessing = false,
  isBulkApproving = false,
  onClose,
  onApprove,
  onBulkApproveWeek,
  onCancel,
  onReject,
  onDelete,
  onOpenSubstitute,
}: ScheduleDetailSlidePanelProps) {
  const [activeTab, setActiveTab] = useState<DetailTabKey>('weekly');
  const [weeklyViewMode, setWeeklyViewMode] = useState<'calendar' | 'table'>('calendar');
  const [focusedScheduleId, setFocusedScheduleId] = useState<string | null>(null);

  useEffect(() => {
    if (open && item) {
      setFocusedScheduleId(item.reg.scheduleId);
      setActiveTab('weekly');
    }
  }, [open, item?.reg.scheduleId]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  const weekStart = useMemo(
    () => (item?.workDate ? getMondayOfDateStr(item.workDate) : ''),
    [item?.workDate]
  );

  const { data: weekGridRes, isLoading: isLoadingWeek } = useQuery({
    queryKey: ['admin-schedules-weekly-detail', weekStart, item?.reg.employeeId],
    queryFn: () => workScheduleService.weeklyGrid(weekStart, true),
    enabled: Boolean(open && weekStart && item?.reg.employeeId),
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const { weekRows, weekCalendarDays, pendingWeekIds, summaryCounts } = useMemo(
    () => buildWeeklyScheduleData(weekGridRes?.data?.days, item?.reg.employeeId),
    [weekGridRes, item?.reg.employeeId]
  );

  const scheduledWeekRows = useMemo(
    () => weekRows.filter((r) => Boolean(r.reg)),
    [weekRows]
  );

  const handleSelectShift = useCallback((scheduleId: string) => {
    setFocusedScheduleId(scheduleId);
    setActiveTab('shift_detail');
  }, []);

  if (!open || !item) return null;

  const activeRow =
    weekRows.find((r) => r.reg?.scheduleId === focusedScheduleId) ?? null;

  const activeCtx: SelectedScheduleContext = activeRow?.reg
    ? {
        reg: activeRow.reg,
        shiftId: activeRow.shiftId || item.shiftId,
        shiftName: activeRow.shiftName,
        startTime: activeRow.startTime,
        endTime: activeRow.endTime,
        workDate: activeRow.workDate,
        maxEmployees: activeRow.maxEmployees,
        approvedCount: activeRow.approvedCount,
      }
    : item;

  const { reg } = activeCtx;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chi tiết đơn đăng ký lịch tuần"
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[820px] min-[1680px]:w-[950px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
      >
        <div className="pt-4 pb-3 min-[1680px]:pt-6 min-[1680px]:pb-4 pr-4 sm:pr-6 pl-0 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 shrink-0 bg-white border-b border-[#F1F5F9]">
          <div className="flex items-center min-h-[24px] min-[1680px]:min-h-[28px] border-l-[4px] border-[#064343] pl-4 min-[1680px]:pl-5 min-w-0">
            <h2 className="text-[17px] min-[1680px]:text-[22px] font-bold text-[#011010] leading-snug tracking-[-0.025em]">
              Chi tiết đơn đăng ký lịch tuần
            </h2>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 ml-auto">
            <Badge variant={getBadgeVariant(reg.status)}>
              {SCHEDULE_STATUS_LABELS[reg.status] || reg.status}
            </Badge>

            <div className="w-[1px] h-4 bg-[#E2E8F0]" />

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#E5E5E5] text-[#525252] flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-4 sm:px-5 min-[1680px]:px-6 py-3 min-[1680px]:py-4 shrink-0 bg-white border-b border-[#F1F5F9]">
          <Tabs
            tabs={DETAIL_TABS as unknown as { id: DetailTabKey; label: string }[]}
            activeTab={activeTab}
            onChange={(tab) => setActiveTab(tab as DetailTabKey)}
            tabClassName="px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 text-[12.5px] min-[1680px]:text-[13px] font-medium whitespace-nowrap"
            className="gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          />
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-5 min-[1680px]:px-6 py-5 min-[1680px]:py-6 space-y-5 min-[1680px]:space-y-7">
          {activeTab === 'weekly' ? (
            <WeeklyScheduleTab
              reg={reg}
              weekStart={weekStart}
              todayIso={todayIso}
              summaryCounts={summaryCounts}
              weeklyViewMode={weeklyViewMode}
              isLoadingWeek={isLoadingWeek}
              isProcessing={isProcessing}
              weekCalendarDays={weekCalendarDays}
              weekRows={weekRows}
              onWeeklyViewModeChange={setWeeklyViewMode}
              onSelectShift={handleSelectShift}
              onApprove={onApprove}
              onReject={onReject}
              onOpenSubstitute={onOpenSubstitute}
            />
          ) : (
            <ShiftDetailTab
              activeCtx={activeCtx}
              activeRow={activeRow}
              scheduledWeekRows={scheduledWeekRows}
              todayIso={todayIso}
              onSelectScheduleId={setFocusedScheduleId}
              onOpenSubstitute={onOpenSubstitute}
            />
          )}
        </div>

        <ScheduleDetailFooter
          activeCtx={activeCtx}
          todayIso={todayIso}
          pendingWeekIds={pendingWeekIds}
          isProcessing={isProcessing}
          isBulkApproving={isBulkApproving}
          onClose={onClose}
          onApprove={onApprove}
          onBulkApproveWeek={onBulkApproveWeek}
          onCancel={onCancel}
          onReject={onReject}
          onDelete={onDelete}
        />
      </div>
    </div>
  );
}
