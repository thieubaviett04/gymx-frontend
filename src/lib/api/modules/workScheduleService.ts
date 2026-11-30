import apiClient from '@/lib/api/core/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse } from '@/types/api';
import type { AssignScheduleRequest, WeeklyScheduleGrid } from '@/types/schedule';

interface BulkApproveResultItem {
  scheduleId: string;
  success: boolean;
  errorCode?: string | null;
}

export interface BulkApproveResult {
  totalRequested: number;
  approvedCount: number;
  failedCount: number;
  items: BulkApproveResultItem[];
}

const workScheduleService = {
  weeklyGrid: (weekStart: string) =>
    apiClient.get<unknown, ApiResponse<WeeklyScheduleGrid>>(
      ENDPOINTS.adminSchedules.weekly,
      { params: { weekStart } }
    ),

  approve: (id: string) =>
    apiClient.patch<unknown, ApiResponse<{ id: string; status: string }>>(
      ENDPOINTS.adminSchedules.approve(id),
      {}
    ),

  reject: (id: string, reason: string) =>
    apiClient.patch<unknown, ApiResponse<{ id: string; status: string }>>(
      ENDPOINTS.adminSchedules.reject(id),
      { reason }
    ),

  bulkApprove: (ids: string[]) =>
    apiClient.post<unknown, ApiResponse<BulkApproveResult>>(
      ENDPOINTS.adminSchedules.bulkApprove,
      { ids }
    ),

  assign: (payload: AssignScheduleRequest) =>
    apiClient.post<unknown, ApiResponse<{ id: string }>>(
      ENDPOINTS.adminSchedules.assign,
      payload
    ),

  deleteSchedule: (id: string) =>
    apiClient.delete<unknown, ApiResponse<{ success: boolean }>>(
      ENDPOINTS.adminSchedules.delete(id)
    ),
};

export default workScheduleService;
