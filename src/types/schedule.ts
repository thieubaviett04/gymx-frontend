export type ScheduleStatus = 'REGISTERED' | 'APPROVED' | 'REJECTED';

export interface ShiftDefinition {
  id: string;
  name: string;
  code?: string;
  startTime: string;
  endTime: string;
  maxEmployees: number;
  minEmployees?: number;
  color?: string | null;
}

export interface ScheduleRegistration {
  scheduleId: string;
  employeeId: string;
  employeeName: string;
  employeeCode?: string;
  avatarUrl?: string | null;
  position: string;
  status: ScheduleStatus;
  registeredAt?: string;
  note?: string | null;
}

export interface DayShift {
  shiftId: string;
  shiftName: string;
  startTime: string;
  endTime: string;
  maxEmployees: number;
  registrations: ScheduleRegistration[];
}

export interface WeekDay {
  date: string;
  shifts: DayShift[];
}

export interface WeeklyScheduleGrid {
  weekStart: string;
  weekEnd: string;
  days: WeekDay[];
}

export interface EmployeeWorkSchedule {
  id: string;
  employeeId: string;
  employeeCode?: string;
  employeeName: string;
  employeeAvatarUrl?: string | null;
  position: string;
  shiftId: string;
  shiftName: string;
  shiftStartTime: string;
  shiftEndTime: string;
  workDate: string;
  status: ScheduleStatus;
  registeredAt: string;
  approvedAt?: string | null;
  approvedBy?: string | null;
  rejectedAt?: string | null;
  rejectedBy?: string | null;
  rejectReason?: string | null;
  note?: string | null;
}

export interface AssignScheduleRequest {
  employeeId: string;
  shiftId: string;
  workDate: string;
  note?: string;
}

export const SCHEDULE_STATUS_LABELS: Record<ScheduleStatus, string> = {
  REGISTERED: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
};

export const DAY_NAMES_VI = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ Nhật'];

export function getScheduleStatusColor(status: ScheduleStatus): string {
  switch (status) {
    case 'APPROVED': return 'bg-[#DCFCE7] text-[#15803D]';
    case 'REGISTERED': return 'bg-[#FEF9C3] text-[#854D0E]';
    case 'REJECTED': return 'bg-[#FEE2E2] text-[#B91C1C]';
    default: return 'bg-[#F1F5F9] text-[#64748B]';
  }
}
