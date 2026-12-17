import apiClient from '@/lib/api/core/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse } from '@/types/api';
import type {
  ConsultationPagedResponse,
  ConsultationQueryParams,
  ConsultationRequestItem,
  CreateConsultationPayload,
  UpdateConsultationStatusPayload,
} from '@/types/consultation';

export const consultationService = {
  createPublic: (payload: CreateConsultationPayload) =>
    apiClient.post<unknown, ApiResponse<ConsultationRequestItem>>(
      ENDPOINTS.consultations.createPublic,
      payload,
    ),

  list: (params?: ConsultationQueryParams) =>
    apiClient.get<unknown, ApiResponse<ConsultationPagedResponse>>(
      ENDPOINTS.consultations.list,
      { params },
    ),

  byId: (id: string) =>
    apiClient.get<unknown, ApiResponse<ConsultationRequestItem>>(
      ENDPOINTS.consultations.byId(id),
    ),

  updateStatus: (id: string, payload: UpdateConsultationStatusPayload) =>
    apiClient.patch<unknown, ApiResponse<ConsultationRequestItem>>(
      ENDPOINTS.consultations.updateStatus(id),
      payload,
    ),

  delete: (id: string) =>
    apiClient.delete<unknown, ApiResponse<unknown>>(
      ENDPOINTS.consultations.byId(id),
    ),
};
