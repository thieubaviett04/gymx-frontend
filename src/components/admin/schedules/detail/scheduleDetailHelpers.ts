import { formatDate } from '@/lib/utils/formatters';
import {
  DAY_NAMES_VI,
  type ScheduleRegistration,
  type ScheduleStatus,
  type WeekDay,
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

export interface WeekDayScheduleRow {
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

export interface WeekCalendarDay {
  dayLabel: string;
  workDate: string;
  shifts: WeekDayScheduleRow[];
}

export interface WeekSummaryCounts {
  approved: number;
  pending: number;
  offDays: number;
}

export const DETAIL_TABS = [
  { id: 'weekly', label: 'Lịch đăng ký tuần' },
  { id: 'shift_detail', label: 'Chi tiết ca & Nhân sự cùng ca' },
] as const;

export type DetailTabKey = (typeof DETAIL_TABS)[number]['id'];

export function formatShortDate(dateStr: string): string {
  if (!dateStr || !dateStr.includes('-')) return formatDate(dateStr);
  const parts = dateStr.split('-');
  if (parts.length !== 3) return formatDate(dateStr);
  return `${parts[2]}/${parts[1]}`;
}

export function formatFullDateSlash(dateStr: string): string {
  if (!dateStr || !dateStr.includes('-')) return formatDate(dateStr);
  const parts = dateStr.split('-');
  if (parts.length !== 3) return formatDate(dateStr);
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function getMondayOfDateStr(dateStr: string): string {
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

export function getWeekRangeLabel(weekStart: string): string {
  if (!weekStart || !weekStart.includes('-')) return '';
  const [y, m, d] = weekStart.split('-').map(Number);
  const mon = new Date(y, m - 1, d);
  const sun = new Date(y, m - 1, d + 6);
  const fmt = (dt: Date) =>
    `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()}`;
  return `${fmt(mon)} – ${fmt(sun)}`;
}

export function getCardAccentClass(status: ScheduleStatus): string {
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

export function getBadgeVariant(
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

export function buildWeeklyScheduleData(
  days: WeekDay[] | undefined,
  employeeId: string | undefined
): {
  weekRows: WeekDayScheduleRow[];
  weekCalendarDays: WeekCalendarDay[];
  pendingWeekIds: string[];
  summaryCounts: WeekSummaryCounts;
} {
  if (!days || !employeeId) {
    return {
      weekRows: [],
      weekCalendarDays: [],
      pendingWeekIds: [],
      summaryCounts: { approved: 0, pending: 0, offDays: 0 },
    };
  }

  const rows: WeekDayScheduleRow[] = [];
  const calendarDays: WeekCalendarDay[] = [];
  const pendingIds: string[] = [];
  let approved = 0;
  let pending = 0;
  let offDays = 0;

  days.forEach((day, idx) => {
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
}
