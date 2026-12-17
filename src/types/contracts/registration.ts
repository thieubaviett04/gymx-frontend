import type { MemberPackageStatus } from '../package';
import type {
  AdminMemberPackageInvoiceDto,
  MemberPackageCheckinItemDto,
  MemberPackageCompanyInvoiceDto,
  MemberPackageContractHistorySummaryDto,
  MemberPackageFreezeHistoryItemDto,
  MemberPackageFreezeLifecycleDto,
  MemberPackagePaymentSummaryDto,
  MemberPackageRenewalHistoryItemDto,
  MemberPackageTrainerItemDto,
  MemberPackageUsageBenefitsDto,
} from './common';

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
  packageDurationMonths?: number;
  packageDurationDays?: number;
  packageTotalSessions?: number | null;
  packageBasePrice?: number | null;
  trainerPricePerSession?: number | null;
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
  status?: MemberPackageStatus | 'ALL' | '' | (string & {});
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
