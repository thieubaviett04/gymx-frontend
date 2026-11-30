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
  bonusSessions?: number;
  couponCode?: string | null;
  promotionName?: string | null;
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
  referenceType: 'PACKAGE' | 'PT_SESSION' | 'DAY_TICKET' | 'GENERAL' | string;
  amount: number;
  status: 'PAID' | 'PENDING' | 'CANCELLED' | string;
  paymentMethod: 'CASH' | 'VIETQR' | string;
  issuedAt: string;
  paidAt: string | null;
  paymentNumber?: number;
  paymentType?: string;
  branchName?: string | null;
  salesEmployeeName?: string | null;
  note?: string | null;
}

export interface AdminMemberPackageDetailDto {
  package: AdminMemberPackageSummaryDto;
  invoices: AdminMemberPackageInvoiceDto[];
  memberDateOfBirth?: string | null;
  branchName?: string | null;
  packageType?: string;
  effectiveEndDate?: string | null;
  vatPercent?: number;
  vatAmount?: number;
  totalAmountWithVat?: number;
  totalPaid?: number;
  remainingDebt?: number;
  companyInvoice?: MemberPackageCompanyInvoiceDto | null;
  assistantTrainers?: MemberPackageTrainerItemDto[] | null;
  freezeLifecycle?: MemberPackageFreezeLifecycleDto | null;
  freezeHistory?: MemberPackageFreezeHistoryItemDto[] | null;
  renewalHistory?: MemberPackageRenewalHistoryItemDto[] | null;
  paymentSummary?: MemberPackagePaymentSummaryDto | null;
  usageBenefits?: MemberPackageUsageBenefitsDto | null;
  contractHistorySummary?: MemberPackageContractHistorySummaryDto | null;
  checkinHistory?: MemberPackageCheckinItemDto[] | null;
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
  bonusSessions?: number;
  couponCode?: string;
  promotionName?: string;
  applyVat?: boolean;
  vatPercent?: number;
  salesEmployeeId?: string;
  creatorEmployeeId?: string;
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
