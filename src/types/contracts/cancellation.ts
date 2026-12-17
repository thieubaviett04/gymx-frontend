import type { AdminMemberPackageInvoiceDto, TicketImpactSnapshotDto } from './common';
import type { PaymentGatewayInfo } from '@/types/payment';

export interface CancelPreviewDto {
  totalPaid: number;
  usedValue: number;
  packagePrice: number;
  remainingDebt: number;
  currentStatus: string;
}

export interface CancellationTicketSummaryDto {
  id: string;
  ticketCode: string;
  memberPackageId: string;
  contractNumber?: string | null;
  memberId: string;
  memberCode: string;
  memberName: string;
  memberPhone?: string | null;
  packageName: string;
  cancelDate: string;
  totalPaidSnapshot: number;
  usedValueSnapshot: number;
  cancelFee: number;
  netCollectableFee?: number;
  paidAmount?: number;
  paymentMethod?: string | null;
  invoiceId?: string | null;
  refundAmount: number;
  refundDate?: string | null;
  refundPaymentMethod?: string | null;
  reason: string;
  note?: string | null;
  previousPackageStatus: string;
  status: string;
  salesEmployeeId?: string | null;
  salesEmployeeName?: string | null;
  createdByName?: string | null;
  createdAt?: string;
  createdDate?: string;
}

export interface CancellationTicketDetailDto extends CancellationTicketSummaryDto {
  revokedAt?: string | null;
  revokedByName?: string | null;
  revokeReason?: string | null;
  impact?: TicketImpactSnapshotDto | null;
  contractImpact?: TicketImpactSnapshotDto | null;
  invoices: AdminMemberPackageInvoiceDto[];
  paymentInfo?: PaymentGatewayInfo | null;
}

export interface UpdateCancellationTicketPayload {
  cancelFee: number;
  refundAmount: number;
  refundDate?: string;
  reason?: string;
  note?: string;
}
