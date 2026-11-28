import type { MemberPackageStatus } from './package';
import { MEMBER_PACKAGE_STATUS_LABELS } from './member';

export interface AdminMemberPackageSummaryDto {
  id: string;
  memberId: string;
  memberCode: string;
  memberName: string;
  memberPhone: string | null;
  packageId: string;
  packageName: string;
  packageCode: string;
  categoryName: string | null;
  status: MemberPackageStatus;
  startDate: string;
  endDate: string;
  daysRemaining: number;
  totalSessions: number | null;
  usedSessions: number | null;
  remainingSessions: number | null;
  price: number;
  frozenUntil: string | null;
  freezeReason: string | null;
  transferredToMemberId: string | null;
  transferredToMemberCode: string | null;
  transferredToMemberName: string | null;
  transferredAt: string | null;
  trainerId?: string | null;
  trainerName?: string | null;
  contractNumber?: string | null;
  contractDate?: string | null;
  discountPercent?: number;
  discountAmount?: number;
  bonusMonths?: number;
  bonusDays?: number;
  salesEmployeeId?: string | null;
  salesEmployeeName?: string | null;
  customerSignedDate?: string | null;
  terms?: string | null;
  freezeStartDate?: string | null;
  freezeFee?: number | null;
  lastTicketCode?: string | null;
  transferFee?: number | null;
  feePayer?: string | null;
  note?: string | null;
  createdDate: string;
}

export interface AdminMemberPackageInvoiceDto {
  invoiceId: string;
  invoiceNumber: string;
  referenceType: 'PACKAGE' | 'PT_SESSION' | 'DAY_TICKET' | 'GENERAL' | string;
  amount: number;
  status: 'PAID' | 'PENDING' | 'CANCELLED' | string;
  paymentMethod: 'CASH' | 'VIETQR' | string;
  issuedAt: string;
  paidAt: string | null;
}

export interface AdminMemberPackageDetailDto {
  package: AdminMemberPackageSummaryDto;
  invoices: AdminMemberPackageInvoiceDto[];
}

export interface AdminMemberPackageQueryParams {
  search?: string;
  status?: MemberPackageStatus | 'ALL' | '';
  expiringInDays?: number;
  page?: number;
  pageSize?: number;
}

export interface AdminMemberPackageListResponse {
  items: AdminMemberPackageSummaryDto[];
  totalCount: number;
  pageIndex?: number;
  pageSize?: number;
  page?: number;
}

export interface PackageRegisterFormPayload {
  memberId: string;
  packageId: string;
  startDate: string;
  effectivePrice: number;
  paymentMethod: 'CASH' | 'VIETQR';
  note?: string;
  trainerId?: string;
  contractNumber?: string;
  contractDate?: string;
  discountPercent?: number;
  discountAmount?: number;
  bonusMonths?: number;
  bonusDays?: number;
  salesEmployeeId?: string;
  customerSignedDate?: string;
  terms?: string;
}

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

export interface PackageTransferFormPayload {
  sourceMemberId: string;
  packageId: string;
  targetMemberId: string;
  transferFee?: number;
  paymentMethod?: 'CASH' | 'VIETQR';
  note?: string;
  ticketCode?: string;
  newContractNumber?: string;
  transferDate?: string;
  feePayer?: 'RECIPIENT' | 'SENDER';
}
