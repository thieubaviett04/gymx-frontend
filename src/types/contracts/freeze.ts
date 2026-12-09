import type { AdminMemberPackageInvoiceDto, TicketImpactSnapshotDto } from './common';

export interface PackageFreezeFormPayload {
  memberId: string;
  packageId: string;
  freezeDays: number;
  reason?: string;
  note?: string;
  ticketCode?: string;
  freezeStartDate?: string;
  freezeFee?: number;
  paymentMethod?: 'CASH' | 'VIETQR';
}

export interface FreezeTicketSummaryDto {
  id: string;
  ticketCode: string;
  memberPackageId: string;
  contractNumber?: string | null;
  memberId: string;
  memberCode: string;
  memberName: string;
  memberPhone?: string | null;
  packageName: string;
  freezeNumber: number;
  freezeStartDate: string;
  resumeDate: string;
  actualResumeDate?: string | null;
  freezeMonths: number;
  freezeDays: number;
  addedExtensionDays: number;
  applyVat: boolean;
  vatPercent: number;
  vatAmount: number;
  priceIncludesVat: boolean;
  freezeFee: number;
  totalAmount: number;
  paidAmount: number;
  remainingDebt: number;
  paymentMethod?: string | null;
  reason?: string | null;
  note?: string | null;
  status: string;
  createdAt?: string;
  createdDate?: string;
}

export interface FreezeTicketDetailDto extends FreezeTicketSummaryDto {
  salesEmployeeId?: string | null;
  salesEmployeeName?: string | null;
  cancelledAt?: string | null;
  cancelReason?: string | null;
  cancelledByName?: string | null;
  impact?: TicketImpactSnapshotDto | null;
  contractImpact?: TicketImpactSnapshotDto | null;
  invoices: AdminMemberPackageInvoiceDto[];
}

export interface UpdateFreezeTicketPayload {
  freezeStartDate: string;
  resumeDate: string;
  freezeMonths: number;
  freezeDays: number;
  reason?: string;
  note?: string;
}
