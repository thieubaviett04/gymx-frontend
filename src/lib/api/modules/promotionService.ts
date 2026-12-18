import apiClient from '@/lib/api/core/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse } from '@/types/api';
import type { CreatePromotionRequest, PromotionDto } from '@/types/promotion';

export const promotionService = {
  list: () =>
    apiClient.get<unknown, ApiResponse<PromotionDto[]>>(ENDPOINTS.adminPromotions.list),

  create: (payload: CreatePromotionRequest) =>
    apiClient.post<unknown, ApiResponse<PromotionDto>>(ENDPOINTS.adminPromotions.create, payload),

  delete: (id: string) =>
    apiClient.delete<unknown, ApiResponse<null>>(ENDPOINTS.adminPromotions.delete(id)),
};

export default promotionService;
