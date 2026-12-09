import apiClient from '@/lib/api/core/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse, PaginatedResponse } from '@/types/api';
import type {
  DayTicket,
  DayTicketPaymentResult,
  DayTicketQueryParams,
  PosCatalogResponse,
  PosCheckoutRequest,
  PosCheckoutResponse,
} from '@/types/pos';

const adminPosService = {
  getCatalog: () =>
    apiClient.get<unknown, ApiResponse<PosCatalogResponse>>(ENDPOINTS.pos.catalog),

  checkout: (payload: PosCheckoutRequest) =>
    apiClient.post<unknown, ApiResponse<PosCheckoutResponse>>(
      ENDPOINTS.pos.checkout,
      payload
    ),

  getTickets: (params?: DayTicketQueryParams) =>
    apiClient.get<unknown, ApiResponse<PaginatedResponse<DayTicket>>>(
      ENDPOINTS.pos.tickets,
      { params }
    ),

  getTicketDetail: (id: string) =>
    apiClient.get<unknown, ApiResponse<DayTicket>>(ENDPOINTS.pos.ticketById(id)),

  markTicketUsed: (id: string) =>
    apiClient.patch<unknown, ApiResponse<DayTicket>>(
      ENDPOINTS.pos.useTicket(id),
      {}
    ),

  cancelTicket: (id: string, reason?: string) =>
    apiClient.patch<unknown, ApiResponse<DayTicket>>(
      ENDPOINTS.pos.cancelTicket(id),
      { reason: reason || undefined }
    ),

  payTicket: (id: string, paymentMethod: 'CASH' | 'VIETQR' = 'VIETQR') =>
    apiClient.post<unknown, ApiResponse<DayTicketPaymentResult>>(
      ENDPOINTS.pos.payTicket(id),
      { paymentMethod }
    ),

  deleteTicket: (id: string) =>
    apiClient.delete<unknown, ApiResponse<boolean>>(
      ENDPOINTS.pos.deleteTicket(id)
    ),
};

export default adminPosService;
