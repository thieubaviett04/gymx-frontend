import apiClient from '@/lib/api/core/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse, PaginatedResponse } from '@/types/api';
import type {
  DayTicket,
  DayTicketQueryParams,
  PosCatalogCategory,
  PosCatalogDto,
  PosCheckoutPayload,
  PosCheckoutResponse,
} from '@/types/pos';

const adminPosService = {
  checkout: (payload: PosCheckoutPayload) =>
    apiClient.post<unknown, ApiResponse<PosCheckoutResponse>>(
      ENDPOINTS.pos.checkout,
      payload
    ),

  getCatalog: () =>
    apiClient.get<unknown, ApiResponse<PosCatalogDto | PosCatalogCategory[]>>(
      ENDPOINTS.pos.catalog
    ),

  getTickets: (params?: DayTicketQueryParams) =>
    apiClient.get<unknown, ApiResponse<DayTicket[] | PaginatedResponse<DayTicket>>>(
      ENDPOINTS.pos.tickets,
      { params }
    ),

  markTicketUsed: (id: string) =>
    apiClient.patch<unknown, ApiResponse<DayTicket>>(
      ENDPOINTS.pos.useTicket(id)
    ),
};

export default adminPosService;
