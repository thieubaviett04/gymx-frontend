export type ElectronicContractStatus =
  | 'PENDING_SIGNATURE'
  | 'PARTIALLY_SIGNED'
  | 'SIGNED'
  | 'EXPIRED'
  | 'CANCELLED'
  | string;

export type ElectronicContractDocumentType =
  | 'REGISTRATION'
  | 'RENEWAL'
  | 'TRANSFER'
  | string;

export type ElectronicContractSignerRole = 'PRIMARY' | 'SECONDARY' | string;

export interface ElectronicContractClause {
  heading: string;
  content: string;
}

export interface ElectronicContractSnapshot {
  templateVersion: string;
  documentType: ElectronicContractDocumentType;
  contractNumber: string;
  contractDate: string;
  organizationName: string;
  organizationAddress: string;
  organizationHotline: string;
  organizationEmail: string;
  representativeName: string;
  representativeTitle: string;
  memberCode: string;
  memberFullName: string;
  memberEmail: string;
  memberPhone?: string | null;
  memberNationalId?: string | null;
  memberAddress?: string | null;
  memberHealthNote?: string | null;
  packageName: string;
  packageCode: string;
  isPtPackage: boolean;
  trainerName?: string | null;
  startDate: string;
  endDate: string;
  totalSessions?: number | null;
  bonusMonths: number;
  bonusDays: number;
  bonusSessions: number;
  basePrice: number;
  discountPercent: number;
  discountAmount: number;
  effectivePrice: number;
  applyVat: boolean;
  vatPercent: number;
  vatAmount: number;
  finalTotalAmount: number;
  promotionName?: string | null;
  couponCode?: string | null;
  additionalTerms?: string | null;
  clauses: ElectronicContractClause[];
  organizationTaxCode?: string | null;
  organizationWebsite?: string | null;
  memberDateOfBirth?: string | null;
  memberGender?: string | null;
  finalTotalAmountInWords?: string | null;
  legalBases?: string[] | null;
  originalContractNumber?: string | null;
  newContractNumber?: string | null;
  renewalNumber?: number | null;
  previousStartDate?: string | null;
  previousEndDate?: string | null;
  addedMonths?: number | null;
  addedDays?: number | null;
  addedSessions?: number | null;
  extensionDate?: string | null;
  transferDate?: string | null;
  remainingDays?: number | null;
  remainingSessions?: number | null;
  transferFee?: number | null;
  trainerUpgradeFee?: number | null;
  transferredDebtAmount?: number | null;
  feePayer?: string | null;
  sourceTrainerName?: string | null;
  targetTrainerName?: string | null;
  secondaryMemberCode?: string | null;
  secondaryMemberFullName?: string | null;
  secondaryMemberEmail?: string | null;
  secondaryMemberPhone?: string | null;
  secondaryMemberNationalId?: string | null;
  secondaryMemberAddress?: string | null;
  secondaryMemberHealthNote?: string | null;
}

export interface ElectronicContractSummary {
  id: string;
  documentType: ElectronicContractDocumentType;
  referenceId: string;
  memberId: string;
  contractNumber: string;
  templateVersion: string;
  status: ElectronicContractStatus;
  memberEmail: string;
  signingTokenExpiresAtUtc: string;
  signingUrl?: string | null;
  otpVerifiedAtUtc?: string | null;
  primarySignedAtUtc?: string | null;
  signedAtUtc?: string | null;
  signerIpAddress?: string | null;
  signerUserAgent?: string | null;
  requiresDualSignature?: boolean;
  secondaryMemberId?: string | null;
  secondaryMemberEmail?: string | null;
  secondarySigningTokenExpiresAtUtc?: string | null;
  secondarySigningUrl?: string | null;
  secondaryOtpVerifiedAtUtc?: string | null;
  secondarySignedAtUtc?: string | null;
  hasSignedPdf: boolean;
  documentHashSha256?: string | null;
  certificateSubject?: string | null;
  certificateIssuer?: string | null;
  certificateThumbprint?: string | null;
  certificateSerialNumber?: string | null;
  signatureAlgorithm?: string | null;
  verifyUrl?: string | null;
}

export interface PublicContractSigningData {
  contractId: string;
  contractNumber: string;
  documentType: ElectronicContractDocumentType;
  status: ElectronicContractStatus;
  signerRole?: ElectronicContractSignerRole;
  requiresDualSignature?: boolean;
  currentPartySigned?: boolean;
  primarySignedAtUtc?: string | null;
  secondarySignedAtUtc?: string | null;
  maskedMemberEmail: string;
  signingTokenExpiresAtUtc: string;
  isExpired: boolean;
  isSigned: boolean;
  signedAtUtc?: string | null;
  documentHashSha256?: string | null;
  certificateSubject?: string | null;
  certificateSerialNumber?: string | null;
  verifyUrl?: string | null;
  snapshot?: ElectronicContractSnapshot | null;
}

export interface ContractOtpResponse {
  maskedEmail: string;
  expiresAtUtc: string;
  cooldownSeconds: number;
}

export interface SignElectronicContractPayload {
  otpCode: string;
  signatureImageBase64: string;
  acceptedTerms: boolean;
}

export interface SignElectronicContractResult {
  contractId: string;
  contractNumber: string;
  documentType?: ElectronicContractDocumentType;
  status: ElectronicContractStatus;
  signerRole?: ElectronicContractSignerRole;
  isFullySigned?: boolean;
  primarySignedAtUtc?: string | null;
  secondarySignedAtUtc?: string | null;
  signedAtUtc: string;
  documentHashSha256: string;
  certificateSubject: string;
  certificateIssuer: string;
  certificateThumbprint: string;
  certificateSerialNumber: string;
  signatureAlgorithm: string;
  verifyUrl: string;
  emailDelivered: boolean;
}

export interface ContractVerificationResult {
  isValid: boolean;
  verificationMode: 'CONTRACT_CODE' | 'PDF_FILE' | string;
  status: string;
  message: string;
  hasDigitalSignature: boolean;
  isCryptographicallyValid: boolean;
  matchesConfiguredCertificate: boolean;
  matchesDatabaseRecord: boolean;
  computedHashSha256?: string | null;
  storedHashSha256?: string | null;
  contractNumber?: string | null;
  documentType?: ElectronicContractDocumentType | null;
  memberFullName?: string | null;
  secondaryMemberFullName?: string | null;
  packageName?: string | null;
  signedAtUtc?: string | null;
  certificateSubject?: string | null;
  certificateIssuer?: string | null;
  certificateThumbprint?: string | null;
  certificateSerialNumber?: string | null;
  signatureAlgorithm?: string | null;
}

export interface ContractSigningDisplayPayload {
  memberPackageId: string;
  electronicContractId: string;
  contractNumber: string;
  memberFullName: string;
  memberCode: string;
  packageName: string;
  finalTotalAmount: number;
  signingUrl: string;
  expiresAtUtc: string;
  documentType?: ElectronicContractDocumentType;
  secondaryMemberFullName?: string | null;
  secondaryMemberCode?: string | null;
  secondarySigningUrl?: string | null;
  primarySignedAtUtc?: string | null;
  secondarySignedAtUtc?: string | null;
}

export interface ContractSignedRealtimePayload {
  memberPackageId: string;
  electronicContractId: string;
  contractNumber: string;
  memberFullName: string;
  signedAtUtc: string;
  documentHashSha256: string;
  documentType?: ElectronicContractDocumentType;
  status?: ElectronicContractStatus;
  signedByRole?: ElectronicContractSignerRole | null;
  primarySignedAtUtc?: string | null;
  secondarySignedAtUtc?: string | null;
}
