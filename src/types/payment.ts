export type PaymentMethod = 'CASH' | 'VIETQR';
export type PaymentMethodType = PaymentMethod | 'ONLINE_GATEWAY';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: 'Tiền mặt',
  VIETQR: 'Chuyển khoản VietQR',
};

export interface PaymentGatewayInfo {
  orderCode: number;
  checkoutUrl: string;
  qrCode: string;
  paymentLinkId: string;
  status: string;
  invoiceId: string;
  invoiceNumber: string;
  amount: number;
  expireAt?: number | string | null;
  exprieAt?: number | string | null;
  expiresAt?: number | string | null;
  expiredAt?: number | string | null;
}

export interface PaymentStatusDto {
  orderCode: number;
  invoiceId: string;
  invoiceNumber: string;
  invoiceStatus: string;
  paymentStatus: string;
  gatewayStatus: string;
  amount: number;
  referenceType: string;
  referenceId: string;
  customerName?: string | null;
  paidAt?: string | null;
}

export interface PaymentNotificationPayload {
  orderCode: number;
  invoiceId: string;
  invoiceNumber: string;
  status: string;
  referenceType: string;
  referenceId: string;
  amount: number;
  paidAt?: string | null;
}

export interface CreatePaymentRequest {
  memberId?: string | null;
  amount: number;
  description?: string;
  buyerName?: string;
  buyerEmail?: string;
  buyerPhone?: string;
}

export interface CreatePaymentResponse {
  checkoutUrl: string;
  qrCode: string;
  paymentLinkId: string;
  orderCode: number;
  expiresAt?: number | string | null;
}
