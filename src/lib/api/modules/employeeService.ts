import apiClient from '@/lib/api/core/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse } from '@/types/api';
import type {
  AttendanceCheckResult,
  CreateEmployeePayload,
  EmployeeDetail,
  EmployeeFaceDetail,
  EmployeeCheckinItem,
  EmployeeCheckinsQueryParams,
  PagedEmployeeCheckinResult,
  EmployeeQueryParams,
  PagedEmployeeResult,
  StaffLookupItem,
  UpdateEmployeePayload,
} from '@/types/employee';

export const employeeService = {
  list: (params?: EmployeeQueryParams) =>
    apiClient.get<unknown, ApiResponse<PagedEmployeeResult>>(ENDPOINTS.employees.list, { params }),

  lookup: (positions?: string) =>
    apiClient.get<unknown, ApiResponse<StaffLookupItem[]>>(ENDPOINTS.employees.lookup, {
      params: positions ? { positions } : undefined,
    }),

  byId: (id: string) =>
    apiClient.get<unknown, ApiResponse<EmployeeDetail>>(ENDPOINTS.employees.byId(id)),

  create: (payload: CreateEmployeePayload) =>
    apiClient.post<unknown, ApiResponse<EmployeeDetail>>(ENDPOINTS.employees.create, payload),

  update: (id: string, payload: UpdateEmployeePayload) =>
    apiClient.put<unknown, ApiResponse<EmployeeDetail>>(ENDPOINTS.employees.update(id), payload),

  delete: (id: string) =>
    apiClient.delete<unknown, { success: boolean; message?: string }>(
      ENDPOINTS.employees.delete(id)
    ),

  changeStatus: (id: string, status: string) =>
    apiClient.patch<unknown, ApiResponse<boolean>>(
      `${ENDPOINTS.employees.byId(id)}/status`,
      { status }
    ),

  me: () =>
    apiClient.get<unknown, ApiResponse<EmployeeDetail>>(ENDPOINTS.employees.me),

  getFaceDetail: (employeeId: string) =>
    apiClient.get<unknown, ApiResponse<EmployeeFaceDetail>>(
      ENDPOINTS.employees.face(employeeId)
    ),

  getFaceDetailByCode: (employeeCode: string) =>
    apiClient.get<unknown, ApiResponse<EmployeeFaceDetail>>(
      ENDPOINTS.employees.faceByCode(employeeCode)
    ),

  registerFace: (employeeId: string, file: File | Blob) => {
    const formData = new FormData();
    const fileName = file instanceof File ? file.name : 'camera-snapshot.jpg';
    formData.append('file', file, fileName);

    return apiClient.post<unknown, ApiResponse<EmployeeFaceDetail>>(
      ENDPOINTS.employees.face(employeeId),
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
  },

  removeFace: (employeeId: string) =>
    apiClient.delete<unknown, { success: boolean; message?: string }>(
      ENDPOINTS.employees.face(employeeId)
    ),

  getCheckins: (
    employeeId: string,
    params?: { pageIndex?: number; pageSize?: number; fromDate?: string; toDate?: string; status?: string },
  ) =>
    apiClient.get<unknown, ApiResponse<PagedEmployeeCheckinResult>>(
      ENDPOINTS.employees.employeeCheckins(employeeId),
      { params }
    ),

  getAllCheckins: (params?: EmployeeCheckinsQueryParams) =>
    apiClient.get<unknown, ApiResponse<PagedEmployeeCheckinResult>>(
      ENDPOINTS.employees.checkins,
      { params }
    ),

  getCheckinById: (attendanceId: string) =>
    apiClient.get<unknown, ApiResponse<EmployeeCheckinItem>>(
      ENDPOINTS.employees.checkinById(attendanceId)
    ),

  faceCheckAttendance: (file: File | Blob) => {
    const formData = new FormData();
    const fileName = file instanceof File ? file.name : 'attendance-scan.jpg';
    formData.append('file', file, fileName);

    return apiClient.post<unknown, ApiResponse<AttendanceCheckResult>>(
      ENDPOINTS.employees.faceCheckAttendance,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
  },

  manualCheckAttendance: (employeeId: string, note?: string) =>
    apiClient.post<unknown, ApiResponse<AttendanceCheckResult>>(
      ENDPOINTS.employees.manualCheckAttendance(employeeId),
      note ? { note } : {}
    ),

  manualCheckOutRecord: (
    attendanceId: string,
    payload?: { checkOutAt?: string; note?: string },
  ) =>
    apiClient.post<unknown, ApiResponse<AttendanceCheckResult>>(
      ENDPOINTS.employees.manualCheckOutRecord(attendanceId),
      payload ?? {}
    ),
};

export default employeeService;
