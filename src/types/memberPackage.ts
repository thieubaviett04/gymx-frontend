import type { MemberPackageStatus } from './package';
import { MEMBER_PACKAGE_STATUS_LABELS } from './member';
import type { PaymentGatewayInfo } from './payment';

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
  includeExpired?: boolean;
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
  ticketCode?: string;
  newContractNumber?: string;
  transferDate?: string;
  feePayer?: 'RECIPIENT' | 'SENDER';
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

export interface SequentialPackageOptionDto {
  memberPackageId: string;
  contractNumber?: string | null;
  packageName: string;
  endDate: string;
  status: string;
  trainerId?: string | null;
  trainerName?: string | null;
  matchesTrainer?: boolean;
}

export interface TransferPreviewDto {
  sourcePaidAmount: number;
  usedValue: number;
  remainingValue: number;
  remainingDays: number;
  remainingSessions: number;
  remainingDebt: number;
  isPtPackage?: boolean;
  sourceTrainerId?: string | null;
  sourceTrainerName?: string | null;
  sourceTrainerPricePerSession?: number;
  targetTrainerPricePerSession?: number;
  trainerUpgradeFee?: number;
  requireSequential?: boolean;
  sequentialPackages: SequentialPackageOptionDto[];
}

export interface TransferTicketSummaryDto {
  id: string;
  ticketCode: string;
  sourceMemberPackageId: string;
  targetMemberPackageId?: string | null;
  sequentialPackageId?: string | null;
  sourceContractNumber?: string | null;
  newContractNumber?: string | null;
  sourceMemberId: string;
  sourceMemberCode: string;
  sourceMemberName: string;
  sourceMemberPhone?: string | null;
  targetMemberId: string;
  targetMemberCode: string;
  targetMemberName: string;
  targetMemberPhone?: string | null;
  packageName: string;
  transferDate: string;
  remainingDays: number;
  remainingSessions: number;
  sourcePaidSnapshot: number;
  usedValueSnapshot: number;
  remainingValueSnapshot: number;
  transferredDebtAmount: number;
  newStartDate: string;
  newEndDate: string;
  transferFee: number;
  trainerUpgradeFee?: number;
  feePayer: 'RECIPIENT' | 'SENDER' | string;
  applyVat: boolean;
  vatPercent: number;
  vatAmount: number;
  priceIncludesVat: boolean;
  totalAmount: number;
  paidAmount: number;
  remainingDebt: number;
  paymentMethod?: string | null;
  activateImmediately: boolean;
  status: string;
  createdByName?: string | null;
  createdAt?: string;
  createdDate?: string;
}

export interface TransferTicketDetailDto extends TransferTicketSummaryDto {
  salesEmployeeId?: string | null;
  salesEmployeeName?: string | null;
  cancelledAt?: string | null;
  cancelReason?: string | null;
  cancelledByName?: string | null;
  impact?: TicketImpactSnapshotDto | null;
  contractImpact?: TicketImpactSnapshotDto | null;
  invoices: AdminMemberPackageInvoiceDto[];
}

export interface UpdateTransferTicketPayload {
  feePayer?: string;
}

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
  refundAmount: number;
  refundDate?: string | null;
  refundPaymentMethod?: string | null;
  reason: string;
  note?: string | null;
  previousPackageStatus: string;
  status: string;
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
}

export interface UpdateCancellationTicketPayload {
  cancelFee: number;
  refundAmount: number;
  refundDate?: string;
  reason?: string;
  note?: string;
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
