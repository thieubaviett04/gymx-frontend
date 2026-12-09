export type ScheduleStatus =
  | 'REGISTERED'
  | 'APPROVED'
  | 'REJECTED'
  | 'COMPLETED'
  | 'ABSENT'
  | 'CANCELLED';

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
  approvedAt?: string | null;
  rejectedAt?: string | null;
  rejectionReason?: string | null;
  hasAttendance?: boolean;
  checkInAt?: string | null;
  checkOutAt?: string | null;
  lateMinutes?: number;
  earlyLeaveMinutes?: number;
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
  currentEmployeeId?: string | null;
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

export interface ReplaceScheduleEmployeeRequest {
  newEmployeeId: string;
  note?: string;
}

export interface ScheduleRegistrationListItem extends ScheduleRegistration {
  shiftId: string;
  shiftName: string;
  startTime: string;
  endTime: string;
  maxEmployees: number;
  approvedCountInShift: number;
  workDate: string;
}

export interface ScheduleRegistrationsQueryParams {
  search?: string;
  status?: string;
  position?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  pageSize?: number;
}

export interface PagedScheduleRegistrationsResponse {
  items: ScheduleRegistrationListItem[];
  totalCount: number;
  pageIndex: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface WeeklyScheduleRegistrationListItem {
  representativeScheduleId: string;
  employeeId: string;
  employeeName: string;
  employeeCode?: string | null;
  avatarUrl?: string | null;
  position: string;
  weekStart: string;
  weekEnd: string;
  totalShifts: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  cancelledCount: number;
  shiftSummary: string;
  status: ScheduleStatus;
  submittedAt?: string | null;
}

export interface PagedWeeklyScheduleRegistrationsResponse {
  items: WeeklyScheduleRegistrationListItem[];
  totalCount: number;
  pageIndex: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export const SCHEDULE_STATUS_LABELS: Record<ScheduleStatus, string> = {
  REGISTERED: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
  COMPLETED: 'Hoàn thành',
  ABSENT: 'Vắng mặt',
  CANCELLED: 'Đã hủy',
};

export const DAY_NAMES_VI = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ Nhật'];

export function formatEmployeePosition(pos: string): string {
  switch ((pos || '').toUpperCase()) {
    case 'TRAINER':
      return 'Huấn luyện viên';
    case 'RECEPTIONIST':
      return 'Lễ tân';
    case 'STAFF':
      return 'Nhân viên';
    case 'ADMIN':
      return 'Quản trị';
    default:
      return pos || 'Nhân viên';
  }
}

export function getScheduleStatusColor(status: ScheduleStatus): string {
  switch (status) {
    case 'APPROVED':
      return 'bg-[#DCFCE7] text-[#15803D]';
    case 'REGISTERED':
      return 'bg-[#FEF9C3] text-[#854D0E]';
    case 'REJECTED':
      return 'bg-[#FEE2E2] text-[#B91C1C]';
    case 'COMPLETED':
      return 'bg-[#E0F2FE] text-[#0369A1]';
    case 'ABSENT':
      return 'bg-[#FFE4E6] text-[#BE123C]';
    default:
      return 'bg-[#F1F5F9] text-[#64748B]';
  }
}
