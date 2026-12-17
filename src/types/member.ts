import { PaginationParams } from './api';
import type { MemberPackageStatus } from './package';
import type { PaymentGatewayInfo } from './payment';
import type { ElectronicContractSummary } from './electronicContract';

export type MemberStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';

export type CustomerSource =
  | 'WALK_IN'
  | 'FACEBOOK'
  | 'ZALO'
  | 'REFERRAL'
  | 'HOTLINE'
  | 'WEBSITE'
  | 'OTHER';

export const CUSTOMER_SOURCE_LABELS: Record<CustomerSource, string> = {
  WALK_IN: 'Khách vãng lai',
  FACEBOOK: 'Facebook',
  ZALO: 'Zalo',
  REFERRAL: 'Giới thiệu',
  HOTLINE: 'Hotline',
  WEBSITE: 'Website',
  OTHER: 'Khác',
};

export const CUSTOMER_SOURCE_OPTIONS: { value: CustomerSource; label: string }[] = [
  { value: 'WALK_IN', label: 'Khách vãng lai' },
  { value: 'FACEBOOK', label: 'Facebook' },
  { value: 'ZALO', label: 'Zalo' },
  { value: 'REFERRAL', label: 'Giới thiệu' },
  { value: 'HOTLINE', label: 'Hotline' },
  { value: 'WEBSITE', label: 'Website' },
  { value: 'OTHER', label: 'Khác' },
];

export interface MemberProfile {
  id: string;
  memberCode: string;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  avatarUrl?: string | null;
  dateOfBirth?: string | null;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | string | null;
  address?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  emergencyContactRelation?: string | null;
  healthNote?: string | null;
  province?: string | null;
  ward?: string | null;
  status: MemberStatus;
  branchId?: string | null;
  joinedAt: string;
  createdDate: string;
}

export interface MemberSummary {
  id: string;
  memberCode: string;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  avatarUrl?: string | null;
  status: MemberStatus;
  activePackageName?: string | null;
  activePackageExpiry?: string | null;
  nationalId?: string | null;
  customerSource?: string | null;
  assignedEmployeeId?: string | null;
  assignedEmployeeName?: string | null;
  remainingDebt?: number;
  daysSinceLastCheckin?: number | null;
  hasFaceEnrolled?: boolean;
  violationCount?: number;
  currentViolationPolicy?: string;
  nextViolationCount?: number;
  suggestedViolationPolicy?: string;
  joinedAt: string;
}

export interface MemberPackageDetail {
  id: string;
  packageId: string;
  packageName: string;
  packageCode: string;
  status: MemberPackageStatus;
  startDate: string;
  endDate: string;
  totalSessions?: number | null;
  usedSessions?: number | null;
  remainingSessions?: number | null;
  price: number;
  frozenDays?: number | null;
  frozenFrom?: string | null;
  frozenUntil?: string | null;
  freezeReason?: string | null;
  transferredToMemberId?: string | null;
  transferredToMemberName?: string | null;
  trainerId?: string | null;
  trainerName?: string | null;
  contractNumber?: string | null;
  contractDate?: string | null;
  discountPercent?: number;
  discountAmount?: number;
  bonusMonths?: number;
  bonusDays?: number;
  bonusSessions?: number;
  salesEmployeeId?: string | null;
  salesEmployeeName?: string | null;
  customerSignedDate?: string | null;
  terms?: string | null;
  ticketId?: string | null;
  lastTicketCode?: string | null;
  freezeFee?: number | null;
  transferFee?: number | null;
  feePayer?: string | null;
  note?: string | null;
  createdDate: string;
  paymentInfo?: PaymentGatewayInfo | null;
  electronicContract?: ElectronicContractSummary | null;
}

export interface MemberCheckin {
  id: string;
  checkinAt: string;
  checkoutAt?: string | null;
  method: 'QR' | 'FACE' | 'MANUAL' | string;
  note?: string | null;
  staffId?: string | null;
  staffName?: string | null;
}

export interface MemberTransaction {
  id: string;
  invoiceCode: string;
  type: 'PURCHASE' | 'RENEW' | 'FREEZE_FEE' | 'TRANSFER_FEE' | 'OTHER' | string;
  amount: number;
  description?: string | null;
  paymentMethod?: string | null;
  createdAt: string;
  staffName?: string | null;
}

export interface MemberDetail extends MemberProfile {
  activePackage?: MemberPackageDetail | null;
  totalCheckins: number;
  lastCheckinAt?: string | null;
  nationalId?: string | null;
  customerSource?: string | null;
  assignedEmployeeId?: string | null;
  assignedEmployeeName?: string | null;
  referredByMemberId?: string | null;
  referredByMemberName?: string | null;
  totalPaid?: number;
  remainingDebt?: number;
  daysSinceLastCheckin?: number | null;
  hasFaceEnrolled?: boolean;
  violationCount?: number;
  currentViolationPolicy?: string;
  nextViolationCount?: number;
  suggestedViolationPolicy?: string;
  violationSuspendedFrom?: string | null;
  violationSuspendedUntil?: string | null;
}

export interface MemberQuickInfo {
  id: string;
  memberCode: string;
  fullName: string;
  avatarUrl?: string | null;
  phoneNumber?: string | null;
  activePackageStatus?: string | null;
  expiresAt?: string | null;
}

export interface UpdateMemberProfileRequest {
  fullName?: string;
  email?: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  gender?: string;
  address?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelation?: string;
  healthNote?: string;
  nationalId?: string;
  province?: string;
  ward?: string;
  customerSource?: string;
  assignedEmployeeId?: string;
  referredByMemberId?: string;
  memberStatus?: string;
}

export interface CreateMemberRequest {
  fullName: string;
  email?: string;
  phoneNumber: string;
  gender?: string;
  dateOfBirth?: string;
  address?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelation?: string;
  healthNote?: string;
  nationalId?: string;
  province?: string;
  ward?: string;
  customerSource?: string;
  assignedEmployeeId?: string;
  referredByMemberId?: string;
}

export interface RegisterPackageRequest {
  packageId: string;
  startDate: string;
  price: number;
  paymentMethod: string;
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
  requireElectronicSignature?: boolean;
}

export interface RenewPackageRequest {
  packageId?: string;
  extensionDays?: number;
  additionalSessions?: number;
  price: number;
  paymentMethod?: string;
  note?: string;
  ticketCode?: string;
  renewalType?: 'FROM_OLD_EXPIRY' | 'FROM_TODAY' | string;
  extensionMonths?: number;
  extensionDate?: string;
  newEndDate?: string;
  discountPercent?: number;
  discountAmount?: number;
  applyVat?: boolean;
  vatPercent?: number;
  priceIncludesVat?: boolean;
  paidAmount?: number;
  activateImmediately?: boolean;
  salesEmployeeId?: string;
}

export interface FreezePackageRequest {
  freezeDays: number;
  freezeMonths?: number;
  reason?: string;
  note?: string;
  ticketCode?: string;
  freezeStartDate?: string;
  resumeDate?: string;
  freezeFee?: number;
  paymentMethod?: string;
  applyVat?: boolean;
  vatPercent?: number;
  priceIncludesVat?: boolean;
  paidAmount?: number;
  activateImmediately?: boolean;
  salesEmployeeId?: string;
}

export interface TransferPackageRequest {
  targetMemberId: string;
  sequentialPackageId?: string;
  transferFee?: number;
  paymentMethod?: string;
  ticketCode?: string;
  newContractNumber?: string;
  transferDate?: string;
  newStartDate?: string;
  feePayer?: 'RECIPIENT' | 'SENDER' | string;
  applyVat?: boolean;
  vatPercent?: number;
  priceIncludesVat?: boolean;
  paidAmount?: number;
  activateImmediately?: boolean;
  salesEmployeeId?: string;
  trainerId?: string;
}

export interface CreateCancellationTicketRequest {
  cancelDate?: string;
  cancelFee?: number;
  refundAmount?: number;
  refundDate?: string;
  refundPaymentMethod?: string;
  reason: string;
  note?: string;
  ticketCode?: string;
  salesEmployeeId?: string;
  paymentMethod?: 'CASH' | 'VIETQR';
  paidAmount?: number;
}

export interface MemberQueryParams extends PaginationParams {
  pageIndex?: number;
  search?: string;
  status?: MemberStatus | '';
  customerSource?: string;
  attendanceLevel?: string;
  debtStatus?: string;
  branchId?: string;
}

export const MEMBER_STATUS_LABELS: Record<MemberStatus, string> = {
  ACTIVE: 'Đang hoạt động',
  INACTIVE: 'Đã khóa',
  SUSPENDED: 'Tạm khóa',
};

export const MEMBER_PACKAGE_STATUS_LABELS: Record<MemberPackageStatus, string> = {
  ACTIVE: 'Đang hiệu lực',
  EXPIRED: 'Đã hết hạn',
  FROZEN: 'Đang bảo lưu',
  SUSPENDED: 'Đang bảo lưu',
  PENDING: 'Chưa kích hoạt',
  PENDING_SIGNATURE: 'Chờ ký',
  PENDING_PAYMENT: 'Chờ thanh toán',
  TRANSFERRED: 'Đã sang nhượng',
  TRANSFERRED_OUT: 'Đã sang nhượng',
  CANCELLED: 'Đã hủy',
  LOCKED: 'Đã khóa',
};

export const MEMBER_GENDER_OPTIONS = [
  { value: 'NAM', label: 'Nam' },
  { value: 'NU', label: 'Nữ' },
  { value: 'KHAC', label: 'Khác' },
] as const;

export function formatMemberGender(gender?: string | null): string {
  switch ((gender || '').toUpperCase()) {
    case 'NAM':
    case 'MALE':
      return 'Nam';
    case 'NU':
    case 'FEMALE':
      return 'Nữ';
    case 'KHAC':
    case 'OTHER':
      return 'Khác';
    default:
      return '—';
  }
}

export function getMemberStatusBadgeVariant(status: MemberStatus): 'active' | 'inactive' | 'discontinued' | 'upcoming' {
  switch (status) {
    case 'ACTIVE': return 'active';
    case 'INACTIVE': return 'discontinued';
    case 'SUSPENDED': return 'upcoming';
    default: return 'inactive';
  }
}

export function getMemberPackageStatusBadgeVariant(status: MemberPackageStatus): 'active' | 'inactive' | 'discontinued' | 'upcoming' {
  switch (status) {
    case 'ACTIVE': return 'active';
    case 'EXPIRED': return 'discontinued';
    case 'FROZEN':
    case 'SUSPENDED': return 'upcoming';
    case 'PENDING':
    case 'PENDING_SIGNATURE':
    case 'PENDING_PAYMENT':
    case 'TRANSFERRED':
    case 'TRANSFERRED_OUT': return 'inactive';
    case 'CANCELLED':
    case 'LOCKED': return 'discontinued';
    default: return 'inactive';
  }
}
