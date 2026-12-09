import type { AdminMemberPackageInvoiceDto, TicketImpactSnapshotDto } from './common';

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
