import apiClient from '../core/client';
import { ENDPOINTS } from '../endpoints';
import type { ApiResponse, PagedResult, PaginatedResponse } from '@/types/api';
import type { EmployeeCheckinItem } from '@/types/employee';
import type { WeeklyScheduleGrid } from '@/types/schedule';
import type { ViolationDetail, ViolationSummaryItem } from '@/types/violation';
import type {
  PagedPenaltyRuleViolatorResult,
  PenaltyRuleDetail,
  PenaltyRuleSummary,
} from '@/types/penaltyRule';
import type { EmployeeKpiDetail, EmployeeKpiProgressSummary } from '@/types/kpi';

export interface RegisterMyScheduleItemPayload {
  shiftId: string;
  workDate: string;
  note?: string;
}

export interface RegisterMySchedulesResult {
  registeredCount: number;
  scheduleIds: string[];
  skippedReasons: string[];
}

export interface StaffPayslipSummary {
  id: string;
  payrollPeriodId: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  position: string;
  periodMonth: number;
  periodYear: number;
  baseSalary: number;
  workedShifts: number;
  bonusAmount: number;
  penaltyAmount: number;
  totalSalary: number;
  status: string;
  generatedAt: string;
  ptSessionsCount: number;
  ptTeachingAmount: number;
  salesRevenue: number;
  commissionAmount: number;
  kpiBonusAmount: number;
  lateCount: number;
  earlyLeaveCount: number;
}

export interface StaffPayslipDetail extends StaffPayslipSummary {
  periodMonth: number;
  periodYear: number;
  lateCount: number;
  earlyLeaveCount: number;
  note?: string | null;
}

export interface StaffMyKpiDto {
  id: string;
  templateName: string;
  month: number;
  year: number;
  targetPtSessions?: number | null;
  actualPtSessions: number;
  sessionProgress: number;
  targetRevenue: number;
  actualRevenue: number;
  revenueProgress: number;
  targetBonusAmount: number;
  overallProgress: number;
  status: string;
  note?: string | null;
}

const staffSelfService = {
  getMyWeeklySchedule: (params?: { weekStart?: string; includeCancelled?: boolean; allStaff?: boolean }) =>
    apiClient.get<unknown, ApiResponse<WeeklyScheduleGrid>>(
      ENDPOINTS.staff.schedules.myWeekly,
      { params }
    ),

  registerMySchedules: (items: RegisterMyScheduleItemPayload[]) =>
    apiClient.post<unknown, ApiResponse<RegisterMySchedulesResult>>(
      ENDPOINTS.staff.schedules.register,
      { items }
    ),

  cancelMySchedule: (scheduleId: string) =>
    apiClient.patch<unknown, ApiResponse<{ id: string; status: string }>>(
      ENDPOINTS.staff.schedules.cancel(scheduleId),
      {}
    ),

  getMyCheckins: (params?: {
    search?: string;
    pageIndex?: number;
    pageSize?: number;
    fromDate?: string;
    toDate?: string;
    status?: string;
  }) =>
    apiClient.get<unknown, ApiResponse<PagedResult<EmployeeCheckinItem>>>(
      ENDPOINTS.staff.attendance.myCheckins,
      { params }
    ),

  getMyCheckinById: (attendanceId: string) =>
    apiClient.get<unknown, ApiResponse<EmployeeCheckinItem>>(
      ENDPOINTS.staff.attendance.myCheckinById(attendanceId)
    ),

  getMyPayslips: () =>
    apiClient.get<unknown, ApiResponse<StaffPayslipSummary[]>>(
      ENDPOINTS.staff.payroll.myPayslips
    ),

  getMyPayslipById: (id: string) =>
    apiClient.get<unknown, ApiResponse<StaffPayslipDetail>>(
      ENDPOINTS.staff.payroll.myPayslipById(id)
    ),

  getMyKpi: (params?: { month?: number; year?: number }) =>
    apiClient.get<unknown, ApiResponse<StaffMyKpiDto>>(
      ENDPOINTS.staff.kpi.myKpi,
      { params }
    ),

  getMyKpisPaged: (params?: {
    month?: number;
    year?: number;
    search?: string;
    status?: string;
    pageIndex?: number;
    pageSize?: number;
    all?: boolean;
  }) =>
    apiClient.get<unknown, ApiResponse<PaginatedResponse<EmployeeKpiProgressSummary>>>(
      ENDPOINTS.staff.kpi.myKpisList,
      { params }
    ),

  getMyKpiById: (id: string) =>
    apiClient.get<unknown, ApiResponse<EmployeeKpiDetail>>(
      ENDPOINTS.staff.kpi.myKpiById(id)
    ),

  getMyViolations: (params?: {
    search?: string;
    status?: string;
    fromDate?: string;
    toDate?: string;
    sortBy?: string;
    pageIndex?: number;
    pageSize?: number;
  }) =>
    apiClient.get<unknown, ApiResponse<PaginatedResponse<ViolationSummaryItem>>>(
      ENDPOINTS.staff.violations.myViolations,
      { params }
    ),

  getMyViolationById: (id: string) =>
    apiClient.get<unknown, ApiResponse<ViolationDetail>>(
      ENDPOINTS.staff.violations.myViolationById(id)
    ),

  getActivePenaltyRules: (params?: {
    search?: string;
    severity?: string;
    targetAudience?: string;
    sortBy?: string;
    pageIndex?: number;
    pageSize?: number;
  }) =>
    apiClient.get<unknown, ApiResponse<PagedResult<PenaltyRuleSummary>>>(
      ENDPOINTS.staff.penaltyRules.list,
      { params }
    ),

  getPenaltyRuleById: (id: string) =>
    apiClient.get<unknown, ApiResponse<PenaltyRuleDetail>>(
      ENDPOINTS.staff.penaltyRules.byId(id)
    ),

  getPenaltyRuleViolators: (id: string, params?: { pageIndex?: number; pageSize?: number }) =>
    apiClient.get<unknown, ApiResponse<PagedPenaltyRuleViolatorResult>>(
      ENDPOINTS.staff.penaltyRules.violators(id),
      { params }
    ),
};

export default staffSelfService;
