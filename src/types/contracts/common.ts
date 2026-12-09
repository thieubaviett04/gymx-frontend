import type { PaymentGatewayInfo } from '../payment';

export interface MemberPackageTrainerItemDto {
  trainerId: string;
  trainerName: string;
  isPrimary: boolean;
}

export interface MemberPackageCompanyInvoiceDto {
  taxCode?: string | null;
  companyName?: string | null;
  address?: string | null;
  email?: string | null;
}

export interface MemberPackageFreezeLifecycleDto {
  activatedAt?: string | null;
  expiredAt?: string | null;
  cancelledAt?: string | null;
  cancelReason?: string | null;
  cancelledByName?: string | null;
  freezeCount: number;
  totalFreezeDays: number;
  updatedAt?: string | null;
}

export interface MemberPackageFreezeHistoryItemDto {
  id: string;
  ticketCode?: string | null;
  freezeNumber: number;
  freezeStartDate: string;
  resumeDate: string;
  actualResumeDate?: string | null;
  freezeDays: number;
  freezeFee: number;
  receiptCode?: string | null;
  reason?: string | null;
  note?: string | null;
  status: string;
  createdAt: string;
}

export interface MemberPackageRenewalHistoryItemDto {
  id: string;
  ticketCode?: string | null;
  renewalNumber: number;
  previousEndDate: string;
  newEndDate: string;
  addedMonths: number;
  addedDays: number;
  addedSessions: number;
  renewalFee: number;
  receiptCode?: string | null;
  note?: string | null;
  createdByName?: string | null;
  createdAt: string;
}

export interface MemberPackagePaymentSummaryDto {
  totalPaid: number;
  remainingDebt: number;
  paymentStatus: string;
  packagePrice: number;
  unitPricePerSession?: number | null;
  vatAmount: number;
  lastPaymentDate?: string | null;
}

export interface MemberPackageUsageBenefitsDto {
  packageMode: string;
  packageUnit: string;
  contractMonths: number;
  contractSessions?: number | null;
  contractDays: number;
  applicableDays: string;
  applicableAreas: string;
  applicableTimeSlots: string;
  applicableBranches: string;
  services: string[];
  benefits: string[];
}

export interface MemberPackageContractHistorySummaryDto {
  contractDate?: string | null;
  customerSignedDate?: string | null;
  registeredAt: string;
  expectedStartDate?: string | null;
  signStatus: string;
}

export interface MemberPackageCheckinItemDto {
  id: string;
  memberCode: string;
  memberName: string;
  checkinDate: string;
  branchName?: string | null;
  checkinTime: string;
  checkoutTime?: string | null;
  status: string;
  type: string;
  trainerName?: string | null;
  method: string;
  deductedSessions: number;
  isValid: boolean;
  note?: string | null;
}

export interface AdminMemberPackageInvoiceDto {
  id?: string;
  invoiceId?: string;
  invoiceNumber: string;
  referenceType?: 'PACKAGE' | 'PT_SESSION' | 'DAY_TICKET' | 'GENERAL' | string;
  amount?: number;
  totalAmount?: number;
  paidAmount?: number;
  status: 'PAID' | 'PENDING' | 'CANCELLED' | string;
  paymentMethod?: 'CASH' | 'VIETQR' | string | null;
  issuedAt: string;
  paidAt?: string | null;
  paymentNumber?: number;
  paymentType?: string;
  branchName?: string | null;
  salesEmployeeName?: string | null;
  note?: string | null;
}

export interface TicketQueryParams {
  search?: string;
  status?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  pageSize?: number;
  memberPackageId?: string;
}

export interface PagedTicketResponse<T> {
  items: T[];
  totalCount: number;
  pageIndex?: number;
  pageSize?: number;
  page?: number;
}

export interface TicketImpactSnapshotDto {
  packageName?: string | null;
  contractNumber?: string | null;
  beforeStartDate?: string | null;
  afterStartDate?: string | null;
  beforeEndDate?: string | null;
  afterEndDate?: string | null;
  beforeTotalSessions?: number | null;
  afterTotalSessions?: number | null;
  beforeTotalAmount?: number | null;
  afterTotalAmount?: number | null;
  beforeRemainingDebt?: number | null;
  afterRemainingDebt?: number | null;
  beforeStatus?: string | null;
  afterStatus?: string | null;
  previousStartDate?: string | null;
  newStartDate?: string | null;
  previousEndDate?: string | null;
  newEndDate?: string | null;
  previousTotalSessions?: number | null;
  newTotalSessions?: number | null;
  previousTotalAmount?: number | null;
  newTotalAmount?: number | null;
  previousRemainingDebt?: number | null;
  newRemainingDebt?: number | null;
  previousStatus?: string | null;
  newStatus?: string | null;
}

export interface PayMemberPackagePayload {
  amount: number;
  paymentMethod: 'CASH' | 'VIETQR';
  note?: string;
  ticketId?: string;
  ticketType?: 'RENEWAL' | 'FREEZE' | 'TRANSFER';
}

export interface PayContractTicketPayload {
  paymentMethod: 'CASH' | 'VIETQR';
  paidAmount?: number;
}

export interface TicketPaymentResultDto {
  ticketId: string;
  ticketType: 'RENEWAL' | 'FREEZE' | 'TRANSFER';
  ticketCode: string;
  status: string;
  paymentInfo?: PaymentGatewayInfo | null;
}
