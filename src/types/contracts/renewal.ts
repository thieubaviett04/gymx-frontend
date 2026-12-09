import type { AdminMemberPackageInvoiceDto, TicketImpactSnapshotDto } from './common';

export interface PackageRenewFormPayload {
  memberId: string;
  packageId: string;
  extensionDays?: number;
  additionalSessions?: number;
  price: number;
  paymentMethod: 'CASH' | 'VIETQR';
  note?: string;
  ticketCode?: string;
  renewalType?: 'FROM_OLD_EXPIRY' | 'FROM_TODAY';
  extensionMonths?: number;
  extensionDate?: string;
  discountPercent?: number;
  discountAmount?: number;
  salesEmployeeId?: string;
}

export interface RenewalTicketSummaryDto {
  id: string;
  ticketCode: string;
  memberPackageId: string;
  contractNumber?: string | null;
  memberId: string;
  memberCode: string;
  memberName: string;
  memberPhone?: string | null;
  packageName: string;
  renewalType: 'FROM_OLD_EXPIRY' | 'FROM_TODAY' | string;
  extensionDate: string;
  previousEndDate: string;
  newEndDate: string;
  addedMonths: number;
  addedDays: number;
  addedSessions: number;
  basePrice: number;
  discountPercent: number;
  discountAmount: number;
  applyVat: boolean;
  vatPercent: number;
  vatAmount: number;
  priceIncludesVat: boolean;
  totalAmount: number;
  paidAmount: number;
  remainingDebt: number;
  paymentMethod?: string | null;
  status: string;
  salesEmployeeName?: string | null;
  note?: string | null;
  createdAt?: string;
  createdDate?: string;
}

export interface RenewalTicketDetailDto extends RenewalTicketSummaryDto {
  previousStartDate?: string | null;
  newStartDate?: string | null;
  previousPackageStatus?: string | null;
  salesEmployeeId?: string | null;
  cancelledAt?: string | null;
  cancelReason?: string | null;
  cancelledByName?: string | null;
  impact?: TicketImpactSnapshotDto | null;
  contractImpact?: TicketImpactSnapshotDto | null;
  invoices: AdminMemberPackageInvoiceDto[];
}

export interface UpdateRenewalTicketPayload {
  addedMonths: number;
  addedDays: number;
  addedSessions: number;
  extensionDate: string;
  newEndDate: string;
  note?: string;
}
