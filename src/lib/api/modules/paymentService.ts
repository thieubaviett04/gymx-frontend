import apiClient from '@/lib/api/core/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse } from '@/types/api';
import type {
  CreatePaymentRequest,
  CreatePaymentResponse,
  PaymentStatusDto,
} from '@/types/payment';

export const paymentService = {
  create: (payload: CreatePaymentRequest) =>
    apiClient.post<unknown, ApiResponse<CreatePaymentResponse>>(
      ENDPOINTS.payments.create,
      payload
    ),

  getStatus: (orderCode: number | string) =>
    apiClient.get<unknown, ApiResponse<PaymentStatusDto>>(
      ENDPOINTS.payments.status(orderCode)
    ),

  cancel: (orderCode: number | string) =>
    apiClient.post<unknown, ApiResponse<{ message?: string }>>(
      ENDPOINTS.payments.cancel(orderCode)
    ),
};

export default paymentService;
