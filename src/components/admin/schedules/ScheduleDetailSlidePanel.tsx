'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  CalendarDays,
  Check,
  CheckCheck,
  Clock,
  Eye,
  LayoutList,
  Loader2,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import workScheduleService from '@/lib/api/modules/workScheduleService';
import type { SubstituteTarget } from './SubstituteEmployeeModal';
import {
  Badge,
  DataTable,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tabs,
  type ColumnDef,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import { formatDate, formatDateTime } from '@/lib/utils/formatters';
import {
  DAY_NAMES_VI,
  formatEmployeePosition,
  SCHEDULE_STATUS_LABELS,
  type ScheduleRegistration,
  type ScheduleStatus,
} from '@/types/schedule';

export interface SelectedScheduleContext {
  reg: ScheduleRegistration;
  shiftId: string;
  shiftName: string;
  startTime: string;
  endTime: string;
  workDate: string;
  maxEmployees: number;
  approvedCount: number;
}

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

interface WeekDayScheduleRow {
  id: string;
  dayLabel: string;
  workDate: string;
  shiftId: string | null;
  shiftName: string;
  startTime: string;
  endTime: string;
  maxEmployees: number;
  approvedCount: number;
  reg: ScheduleRegistration | null;
  shiftRegistrations: ScheduleRegistration[];
}

function formatShortDate(dateStr: string): string {
  if (!dateStr || !dateStr.includes('-')) return formatDate(dateStr);
  const parts = dateStr.split('-');
  if (parts.length !== 3) return formatDate(dateStr);
  return `${parts[2]}/${parts[1]}`;
}

function formatFullDateSlash(dateStr: string): string {
  if (!dateStr || !dateStr.includes('-')) return formatDate(dateStr);
  const parts = dateStr.split('-');
  if (parts.length !== 3) return formatDate(dateStr);
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function getMondayOfDateStr(dateStr: string): string {
  if (!dateStr || !dateStr.includes('-')) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay();
  const diff = dt.getDate() - day + (day === 0 ? -6 : 1);
  const mon = new Date(y, m - 1, diff);
  return `${mon.getFullYear()}-${String(mon.getMonth() + 1).padStart(2, '0')}-${String(
    mon.getDate()
  ).padStart(2, '0')}`;
}

function getWeekRangeLabel(weekStart: string): string {
  if (!weekStart || !weekStart.includes('-')) return '';
  const [y, m, d] = weekStart.split('-').map(Number);
  const mon = new Date(y, m - 1, d);
  const sun = new Date(y, m - 1, d + 6);
  const fmt = (dt: Date) =>
    `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()}`;
  return `${fmt(mon)} – ${fmt(sun)}`;
}

function getCardAccentClass(status: ScheduleStatus): string {
  switch (status) {
    case 'APPROVED':
      return 'bg-[#F1FBF7] border-l-[#00A676]';
    case 'REGISTERED':
      return 'bg-[#FEF9C3]/60 border-l-[#D97706]';
    case 'REJECTED':
    case 'CANCELLED':
    case 'ABSENT':
      return 'bg-[#FEF2F2]/85 border-l-[#DC2626]';
    case 'COMPLETED':
      return 'bg-[#F0F9FF] border-l-[#0284C7]';
    default:
      return 'bg-[#F8FAFC] border-l-[#94A3B8]';
  }
}

interface WeekCalendarDay {
  dayLabel: string;
  workDate: string;
  shifts: WeekDayScheduleRow[];
}

function getBadgeVariant(
  status: ScheduleStatus
): 'active' | 'upcoming' | 'discontinued' | 'processing' | 'secondary' {
  switch (status) {
    case 'APPROVED':
      return 'active';
    case 'COMPLETED':
      return 'processing';
    case 'REGISTERED':
      return 'upcoming';
    case 'REJECTED':
    case 'ABSENT':
    case 'CANCELLED':
      return 'discontinued';
    default:
      return 'secondary';
  }
}

function InfoItem({
  label,
  value,
  highlight = false,
  className = '',
}: {
  label: string;
  value?: React.ReactNode;
  highlight?: boolean;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0 ${className}`}>
      <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] leading-none">{label}</span>
      <div
        className={`text-[13px] min-[1680px]:text-[14px] leading-relaxed break-words ${
          highlight ? 'font-semibold text-[#064343]' : 'font-medium text-[#011010]'
        }`}
      >
        {value ?? '—'}
      </div>
    </div>
  );
}

const DETAIL_TABS = [
  { id: 'weekly', label: 'Lịch đăng ký tuần' },
  { id: 'shift_detail', label: 'Chi tiết ca & Nhân sự cùng ca' },
] as const;

type DetailTabKey = (typeof DETAIL_TABS)[number]['id'];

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

  const { weekRows, weekCalendarDays, pendingWeekIds, summaryCounts } = useMemo(() => {
    const grid = weekGridRes?.data;
    const employeeId = item?.reg.employeeId;
    if (!grid?.days || !employeeId) {
      return {
        weekRows: [] as WeekDayScheduleRow[],
        weekCalendarDays: [] as WeekCalendarDay[],
        pendingWeekIds: [] as string[],
        summaryCounts: { approved: 0, pending: 0, offDays: 0 },
      };
    }

    const rows: WeekDayScheduleRow[] = [];
    const calendarDays: WeekCalendarDay[] = [];
    const pendingIds: string[] = [];
    let approved = 0;
    let pending = 0;
    let offDays = 0;

    grid.days.forEach((day, idx) => {
      const dayLabel = DAY_NAMES_VI[idx % 7];
      const matches: WeekDayScheduleRow[] = [];

      for (const shift of day.shifts) {
        const approvedCount = shift.registrations.filter(
          (r) => r.status === 'APPROVED' || r.status === 'COMPLETED'
        ).length;

        for (const reg of shift.registrations) {
          if (reg.employeeId === employeeId) {
            matches.push({
              id: reg.scheduleId,
              dayLabel,
              workDate: day.date,
              shiftId: shift.shiftId,
              shiftName: shift.shiftName,
              startTime: shift.startTime,
              endTime: shift.endTime,
              maxEmployees: shift.maxEmployees,
              approvedCount,
              reg,
              shiftRegistrations: shift.registrations,
            });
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

      calendarDays.push({
        dayLabel,
        workDate: day.date,
        shifts: matches,
      });

      if (matches.length === 0) {
        offDays++;
        rows.push({
          id: `off-${day.date}`,
          dayLabel,
          workDate: day.date,
          shiftId: null,
          shiftName: 'Nghỉ (Off)',
          startTime: '',
          endTime: '',
          maxEmployees: 0,
          approvedCount: 0,
          reg: null,
          shiftRegistrations: [],
        });
      } else {
        rows.push(...matches);
      }
    });

    return {
      weekRows: rows,
      weekCalendarDays: calendarDays,
      pendingWeekIds: pendingIds,
      summaryCounts: { approved, pending, offDays },
    };
  }, [weekGridRes, item?.reg.employeeId]);

  const scheduledWeekRows = useMemo(
    () => weekRows.filter((r) => Boolean(r.reg)),
    [weekRows]
  );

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

  const { reg, shiftName, startTime, endTime, workDate, maxEmployees, approvedCount } =
    activeCtx;
  const isPastDate = workDate < todayIso;
  const isFull = approvedCount >= maxEmployees;
  const isTrainer = (reg.position || '').toUpperCase() === 'TRAINER';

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

  const weekColumns: ColumnDef<WeekDayScheduleRow>[] = [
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
              onClick={() => {
                setFocusedScheduleId(r.scheduleId);
                setActiveTab('shift_detail');
              }}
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
  ];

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
        {/* Header matching DayTicketDetailSlidePanel & MemberPackageDetailSlidePanel */}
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

        {/* Detail Tabs matching MemberPackageDetailSlidePanel */}
        <div className="px-4 sm:px-5 min-[1680px]:px-6 py-3 min-[1680px]:py-4 shrink-0 bg-white border-b border-[#F1F5F9]">
          <Tabs
            tabs={DETAIL_TABS as unknown as { id: DetailTabKey; label: string }[]}
            activeTab={activeTab}
            onChange={(tab) => setActiveTab(tab as DetailTabKey)}
            tabClassName="px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 text-[12.5px] min-[1680px]:text-[13px] font-medium whitespace-nowrap"
            className="gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          />
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 min-[1680px]:px-6 py-5 min-[1680px]:py-6 space-y-5 min-[1680px]:space-y-7">
          {activeTab === 'weekly' ? (
            <>
              {/* Section 1: Nhân viên & Tuần đăng ký */}
              <div className="space-y-3 min-[1680px]:space-y-4">
                <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2">
                  <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] uppercase tracking-[-0.0074em]">
                    THÔNG TIN NHÂN VIÊN &amp; TUẦN LÀM VIỆC
                  </h4>
                </div>
                <div className="px-2 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-6 gap-y-4 min-[1680px]:gap-y-5">
                  <InfoItem label="Họ tên" value={reg.employeeName} highlight />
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

              {/* Section 2: Lịch 7 ngày trong tuần */}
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
                      onClick={() => setWeeklyViewMode('calendar')}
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
                      onClick={() => setWeeklyViewMode('table')}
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
                            {/* Day Header */}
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

                            {/* Day Shifts Body */}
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
                                      onClick={() => {
                                        setFocusedScheduleId(r.scheduleId);
                                        setActiveTab('shift_detail');
                                      }}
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
                        setFocusedScheduleId(row.reg.scheduleId);
                        setActiveTab('shift_detail');
                      }
                    }}
                    rowHeightClass="h-[37px] min-[1680px]:h-[44px]"
                    tableClassName="w-full min-w-[540px] sm:min-w-full"
                  />
                )}
              </div>
            </>
          ) : (
            <>
              {/* Clean single-row shift selector */}
              {scheduledWeekRows.length > 1 && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[10px] px-4 py-3">
                  <div className="min-w-0">
                    <span className="text-[13px] font-medium text-[#011010] block">
                      Ca làm việc trong tuần
                    </span>
                    <span className="text-[12px] text-[#64748B]">
                      Chọn ngày/ca khác của {reg.employeeName} để kiểm tra nhanh
                    </span>
                  </div>
                  <Select
                    value={reg.scheduleId}
                    onValueChange={(val) => setFocusedScheduleId(val)}
                  >
                    <SelectTrigger className="w-full sm:w-[310px] h-[38px] bg-white border-[#CBD5E1] text-[13px] text-[#011010] rounded-[8px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {scheduledWeekRows.map((row) => {
                        if (!row.reg) return null;
                        return (
                          <SelectItem
                            key={row.id}
                            value={row.reg.scheduleId}
                            className="text-[13px]"
                          >
                            {row.dayLabel} ({formatShortDate(row.workDate)}) · {row.shiftName} ({row.startTime.slice(0, 5)}–{row.endTime.slice(0, 5)})
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {(() => {
                const rawList = activeRow?.shiftRegistrations?.length
                  ? activeRow.shiftRegistrations
                  : [reg];
                const orderRank: Record<string, number> = {
                  APPROVED: 0,
                  COMPLETED: 0,
                  REGISTERED: 1,
                  REJECTED: 2,
                  CANCELLED: 3,
                  ABSENT: 4,
                };
                const coShiftList = [...rawList].sort(
                  (a, b) => (orderRank[a.status] ?? 9) - (orderRank[b.status] ?? 9)
                );
                const approvedTrainers = coShiftList.filter(
                  (r) =>
                    (r.status === 'APPROVED' || r.status === 'COMPLETED') &&
                    (r.position || '').toUpperCase() === 'TRAINER'
                ).length;
                const approvedReceptionists = coShiftList.filter(
                  (r) =>
                    (r.status === 'APPROVED' || r.status === 'COMPLETED') &&
                    (r.position || '').toUpperCase() !== 'TRAINER'
                ).length;
                const pendingInShift = coShiftList.filter((r) => r.status === 'REGISTERED').length;
                const capacityRatio =
                  maxEmployees > 0
                    ? Math.min(100, Math.round((approvedCount / maxEmployees) * 100))
                    : 0;
                const isOverCapacity = maxEmployees > 0 && approvedCount > maxEmployees;
                const remainingSlots = Math.max(0, maxEmployees - approvedCount);

                const coShiftColumns: ColumnDef<ScheduleRegistration>[] = [
                  {
                    key: 'employee',
                    header: 'Nhân viên',
                    width: 'w-[34%]',
                    render: (r) => (
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              'text-[13px] truncate',
                              r.employeeId === reg.employeeId
                                ? 'font-semibold text-[#064343]'
                                : 'font-medium text-[#011010]'
                            )}
                          >
                            {r.employeeName}
                          </span>
                          {r.employeeId === reg.employeeId && (
                            <span className="text-[11px] px-1.5 py-0.5 rounded bg-[#064343]/10 text-[#064343] font-medium shrink-0">
                              Đang xem
                            </span>
                          )}
                        </div>
                        {r.employeeCode && (
                          <span className="text-[11.5px] text-[#64748B] block">
                            {r.employeeCode}
                          </span>
                        )}
                      </div>
                    ),
                  },
                  {
                    key: 'position',
                    header: 'Vai trò trực',
                    width: 'w-[22%]',
                    className: 'whitespace-nowrap',
                    render: (r) => (
                      <span className="text-[13px] text-[#202939]">
                        {(r.position || '').toUpperCase() === 'TRAINER'
                          ? 'PT trực sàn'
                          : formatEmployeePosition(r.position)}
                      </span>
                    ),
                  },
                  {
                    key: 'status',
                    header: 'Trạng thái',
                    width: 'w-[20%]',
                    className: 'whitespace-nowrap',
                    render: (r) => (
                      <Badge
                        variant={getBadgeVariant(r.status)}
                        className="text-[12px] font-normal px-2.5 py-0.5 rounded-[6px]"
                      >
                        {SCHEDULE_STATUS_LABELS[r.status] || r.status}
                      </Badge>
                    ),
                  },
                  {
                    key: 'note',
                    header: 'Ghi chú',
                    width: 'w-[24%]',
                    truncate: true,
                    render: (r) => (
                      <span
                        className="text-[12.5px] text-[#64748B] truncate block"
                        title={r.note || undefined}
                      >
                        {r.note || '—'}
                      </span>
                    ),
                  },
                ];

                return (
                  <>
                    {/* Section A: Thông tin ca đang chọn */}
                    <div className="space-y-3 min-[1680px]:space-y-4">
                      <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2">
                        <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] uppercase tracking-[-0.0074em]">
                          THÔNG TIN CA ĐANG CHỌN ({shiftName} · {formatFullDateSlash(workDate)})
                        </h4>
                      </div>
                      <div className="px-2 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-6 gap-y-4 min-[1680px]:gap-y-5">
                        <InfoItem label="Nhân viên" value={reg.employeeName} highlight />
                        <InfoItem label="Ca làm việc" value={shiftName} />
                        <InfoItem
                          label="Khung giờ"
                          value={
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-[#64748B]" />
                              <span>
                                {startTime.slice(0, 5)} – {endTime.slice(0, 5)}
                              </span>
                            </span>
                          }
                        />
                        <InfoItem label="Ngày làm việc" value={formatFullDateSlash(workDate)} />
                        <InfoItem
                          label="Đăng ký lúc"
                          value={reg.registeredAt ? formatDateTime(reg.registeredAt) : '—'}
                        />
                        <InfoItem
                          label="Tình trạng chấm công"
                          value={
                            reg.hasAttendance ? (
                              <span className="text-[#064343] font-semibold">
                                Đã ghi nhận chấm công
                              </span>
                            ) : (
                              <span className="text-[#64748B] font-normal">Chưa chấm công</span>
                            )
                          }
                        />
                        {reg.approvedAt && (
                          <InfoItem label="Đã duyệt lúc" value={formatDateTime(reg.approvedAt)} />
                        )}
                        {reg.rejectedAt && (
                          <InfoItem label="Từ chối lúc" value={formatDateTime(reg.rejectedAt)} />
                        )}
                        <InfoItem
                          label="Ghi chú"
                          value={reg.note || '—'}
                          className={cn(!reg.approvedAt && !reg.rejectedAt ? 'sm:col-span-3' : 'sm:col-span-2')}
                        />
                        {reg.rejectionReason && (
                          <InfoItem
                            label="Lý do từ chối"
                            value={<span className="text-[#DC2626]">{reg.rejectionReason}</span>}
                            className="sm:col-span-3"
                          />
                        )}
                      </div>
                    </div>

                    {/* Section B: Tiến độ định biên & phân bổ vai trò trong ca */}
                    <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[12px] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[12.5px] min-[1680px]:text-[13px] font-semibold text-[#011010]">
                            Định biên ca {shiftName}:
                          </span>
                          <span className="text-[13px] min-[1680px]:text-[14px] font-bold text-[#064343] tabular-nums">
                            {approvedCount} / {maxEmployees > 0 ? maxEmployees : '—'} nhân sự
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={
                              isOverCapacity
                                ? 'discontinued'
                                : isFull
                                ? 'active'
                                : 'upcoming'
                            }
                            className="text-[12px] font-normal px-2.5 py-0.5 rounded-[6px]"
                          >
                            {isOverCapacity
                              ? `Vượt định biên (${approvedCount - maxEmployees})`
                              : isFull
                              ? 'Đã đủ nhân sự'
                              : `Còn thiếu ${remainingSlots} vị trí`}
                          </Badge>
                          {!isPastDate && !isFull && onOpenSubstitute && (
                            <button
                              type="button"
                              onClick={() =>
                                onOpenSubstitute({
                                  workDate,
                                  shiftId: activeCtx.shiftId,
                                  replacingEmployeeId: reg.employeeId,
                                  replacingEmployeeName: reg.employeeName,
                                })
                              }
                              className="h-7 px-2.5 rounded-[6px] bg-[#064343] hover:bg-[#053737] text-white text-[12px] font-normal inline-flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>Chọn người thay</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="h-2 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all duration-300',
                            isOverCapacity
                              ? 'bg-[#EE464C]'
                              : isFull
                              ? 'bg-[#00A676]'
                              : 'bg-[#064343]'
                          )}
                          style={{ width: `${capacityRatio}%` }}
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[12px]">
                        <span className="px-2.5 py-1 rounded-[6px] bg-white border border-[#E2E8F0] text-[#202939] font-medium">
                          Lễ tân đã duyệt: <strong className="text-[#064343]">{approvedReceptionists}</strong>
                        </span>
                        <span className="px-2.5 py-1 rounded-[6px] bg-white border border-[#E2E8F0] text-[#202939] font-medium">
                          PT trực sàn đã duyệt: <strong className="text-[#064343]">{approvedTrainers}</strong>
                        </span>
                        {pendingInShift > 0 && (
                          <span className="px-2.5 py-1 rounded-[6px] bg-[#FEF9C3]/70 border border-[#FDE68A] text-[#92400E] font-medium">
                            Đang chờ duyệt: <strong>{pendingInShift}</strong>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Section C: Bảng nhân sự đăng ký cùng ca */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2">
                        <h4 className="text-[13px] font-semibold text-[#011010] uppercase tracking-[-0.0074em]">
                          NHÂN SỰ CÙNG CA ({shiftName} · {formatShortDate(workDate)})
                        </h4>
                        <span className="text-[12px] text-[#64748B]">
                          Tổng {coShiftList.length} lượt đăng ký
                        </span>
                      </div>

                      <DataTable<ScheduleRegistration>
                        columns={coShiftColumns}
                        data={coShiftList}
                        keyExtractor={(r) => r.scheduleId}
                        rowHeightClass="h-[37px] min-[1680px]:h-[44px]"
                        tableClassName="w-full min-w-[540px] sm:min-w-full"
                      />
                    </div>
                  </>
                );
              })()}
            </>
          )}
        </div>

        {/* Sticky Footer */}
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
                <span className="truncate">{reg.status === 'APPROVED' ? 'Từ chối / Hủy duyệt' : 'Từ chối'}</span>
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
      </div>
    </div>
  );
}
