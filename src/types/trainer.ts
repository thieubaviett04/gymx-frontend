import { PaginationParams } from './api';
import { Package } from './package';
import { User } from './user';

// ─── Enums ───────────────────────────────────────────────────────────────────
export type TrainingSessionStatus =
  | 'SCHEDULED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW';

export type TrainerSpecialty =
  | 'STRENGTH'     // Thể hình & Sức mạnh
  | 'YOGA'
  | 'HIIT'
  | 'PILATES'
  | 'BOXING'
  | 'CARDIO'
  | 'NUTRITION';   // Dinh dưỡng

// ─── Trainer Profile ──────────────────────────────────────────────────────────
export interface TrainerProfile {
  id: string;
  user: User;
  specialties: TrainerSpecialty[];
  bio?: string;
  certifications: string[];
  yearsOfExperience: number;
  pricePerSession?: number;
  rating: number;         // 0.0 – 5.0
  totalSessions: number;
  isAvailable: boolean;
}

// ─── Training Session ─────────────────────────────────────────────────────────
export interface TrainingSession {
  id: string;
  trainerId: string;
  trainerName: string;
  memberId: string;
  memberName: string;
  memberAvatarUrl?: string;
  packageId?: string;
  package?: Package;
  scheduledAt: string;
  durationMinutes: number;
  status: TrainingSessionStatus;
  notes?: string;
  completedAt?: string;
}

// ─── Booking (đặt lịch PT) ────────────────────────────────────────────────────
export interface BookingRequest {
  trainerId: string;
  packageId: string;
  scheduledAt: string;    // ISO 8601
  notes?: string;
}

// ─── Query Params ─────────────────────────────────────────────────────────────
export interface TrainerQueryParams extends PaginationParams {
  specialty?: TrainerSpecialty;
  isAvailable?: boolean;
}

export interface SessionQueryParams extends PaginationParams {
  trainerId?: string;
  memberId?: string;
  status?: TrainingSessionStatus;
  date?: string;          // YYYY-MM-DD
}

export interface TrainerClientSummary {
  id: string;
  contractNumber: string;
  memberId: string;
  memberCode: string;
  memberName: string;
  memberPhone?: string | null;
  memberAvatarUrl?: string | null;
  packageId: string;
  packageCode: string;
  packageName: string;
  status: string;
  startDate: string;
  endDate: string;
  frozenUntil?: string | null;
  totalSessions: number;
  usedSessions: number;
  remainingSessions: number;
  daysRemaining: number;
  isPrimaryTrainer: boolean;
  note?: string | null;
}

export interface TrainerClientsPageData {
  paged: {
    items: TrainerClientSummary[];
    pageIndex: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    hasPreviousPage: boolean;
    hasNextPage: boolean;
  };
  activeContractsCount: number;
  lowSessionsCount: number;
  completedSessionsThisMonth: number;
}

export interface TrainerSessionHistoryItem {
  id: string;
  sessionDate: string;
  completedAt: string;
  trainerName: string;
  notes?: string | null;
  status: string;
}

export interface TrainerClientDetail {
  contract: TrainerClientSummary;
  memberDateOfBirth?: string | null;
  memberGender?: string | null;
  memberEmail?: string | null;
  memberHealthNote?: string | null;
  branchName?: string | null;
  primaryTrainerName?: string | null;
  sessionHistory: TrainerSessionHistoryItem[];
}

export interface TrainerOverview {
  activeClientsCount: number;
  totalClientsCount: number;
  lowSessionsClientsCount: number;
  completedSessionsThisMonth: number;
  targetSessionsThisMonth?: number | null;
  priorityClients: TrainerClientSummary[];
}

export interface CompletePtSessionPayload {
  sessionDate?: string;
  notes?: string;
}

export interface CompletePtSessionResult {
  sessionId: string;
  memberPackageId: string;
  sessionDate: string;
  totalSessions: number;
  usedSessions: number;
  remainingSessions: number;
}

export interface TrainerClientsQueryParams {
  search?: string;
  status?: string;
  pageIndex?: number;
  pageSize?: number;
}

export type TrainerDocumentType =
  | 'PT_CERT'
  | 'NUTRITION'
  | 'FIRST_AID'
  | 'SPECIALIZED'
  | 'DEGREE'
  | 'OTHER';

export type TrainerDocumentVerificationStatus =
  | 'PENDING'
  | 'VERIFIED'
  | 'REJECTED'
  | 'EXPIRED';

export const TRAINER_DOCUMENT_TYPE_OPTIONS: Array<{
  value: TrainerDocumentType;
  label: string;
}> = [
  { value: 'PT_CERT', label: 'Chứng chỉ huấn luyện viên chuyên môn' },
  { value: 'NUTRITION', label: 'Dinh dưỡng thể thao' },
  { value: 'FIRST_AID', label: 'Sơ cấp cứu & CPR' },
  { value: 'SPECIALIZED', label: 'Chứng chỉ chuyên sâu' },
  { value: 'DEGREE', label: 'Bằng cấp TDTT' },
  { value: 'OTHER', label: 'Chứng chỉ khác' },
];

export const TRAINER_DOCUMENT_STATUS_META: Record<
  string,
  {
    label: string;
    badgeVariant: 'warning' | 'success' | 'destructive' | 'muted';
  }
> = {
  PENDING: { label: 'Chờ duyệt', badgeVariant: 'warning' },
  VERIFIED: { label: 'Đã duyệt', badgeVariant: 'success' },
  REJECTED: { label: 'Từ chối', badgeVariant: 'destructive' },
  EXPIRED: { label: 'Hết hạn', badgeVariant: 'muted' },
};

export interface TrainerPublicDocument {
  id: string;
  documentType: string;
  documentTypeLabel: string;
  documentName: string;
  issuingOrganization?: string | null;
  documentNumber?: string | null;
  issuedDate?: string | null;
  expiryDate?: string | null;
  fileUrl: string;
}

export interface TrainerPublicListItem {
  id: string;
  employeeId: string;
  fullName: string;
  phoneNumber?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
  specializationName: string;
  experienceYears: number;
  ratingAvg: number;
  ratingCount: number;
  pricePerSession: number;
  description?: string | null;
  verifiedDocuments: TrainerPublicDocument[];
}

export interface TrainerDocumentItem {
  id: string;
  trainerId: string;
  trainerName: string;
  employeeCode: string;
  trainerAvatarUrl?: string | null;
  documentType: string;
  documentTypeLabel: string;
  documentName: string;
  issuingOrganization?: string | null;
  documentNumber?: string | null;
  issuedDate?: string | null;
  expiryDate?: string | null;
  fileUrl: string;
  verificationStatus: TrainerDocumentVerificationStatus | string;
  verifiedBy?: string | null;
  verifiedByName?: string | null;
  verifiedAt?: string | null;
  rejectionReason?: string | null;
  createdAt: string;
}

export interface TrainerDocumentsPageData {
  paged: {
    items: TrainerDocumentItem[];
    pageIndex: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    hasPreviousPage: boolean;
    hasNextPage: boolean;
  };
  pendingCount: number;
  verifiedCount: number;
  rejectedCount: number;
}

export interface TrainerDocumentsQueryParams {
  trainerId?: string;
  search?: string;
  documentType?: string;
  status?: string;
  pageIndex?: number;
  pageSize?: number;
}

export interface CreateMyTrainerDocumentPayload {
  documentType: string;
  documentName: string;
  issuingOrganization: string;
  documentNumber?: string | null;
  issuedDate?: string | null;
  expiryDate?: string | null;
  fileUrl: string;
}

export interface CreateAdminTrainerDocumentPayload extends CreateMyTrainerDocumentPayload {
  trainerId: string;
}

export interface ReviewTrainerDocumentPayload {
  approve: boolean;
  rejectionReason?: string | null;
}
