import apiClient from '../core/client';
import { ENDPOINTS } from '../endpoints';
import type { ApiResponse } from '@/types/api';
import type {
  ContractOtpResponse,
  ContractVerificationResult,
  ElectronicContractSummary,
  PublicContractSigningData,
  SignElectronicContractPayload,
  SignElectronicContractResult,
} from '@/types/electronicContract';

export const electronicContractService = {
  getPublicContractByToken: (token: string) =>
    apiClient.get<unknown, ApiResponse<PublicContractSigningData>>(
      ENDPOINTS.electronicContracts.publicByToken(token)
    ),

  requestContractOtp: (token: string) =>
    apiClient.post<unknown, ApiResponse<ContractOtpResponse>>(
      ENDPOINTS.electronicContracts.requestOtp(token)
    ),

  signContract: (token: string, payload: SignElectronicContractPayload) =>
    apiClient.post<unknown, ApiResponse<SignElectronicContractResult>>(
      ENDPOINTS.electronicContracts.sign(token),
      payload
    ),

  downloadPublicSignedPdf: (token: string) =>
    apiClient.get<unknown, Blob>(ENDPOINTS.electronicContracts.publicPdf(token), {
      responseType: 'blob',
    }),

  verifyByContractNumber: (contractNumber: string) =>
    apiClient.get<unknown, ApiResponse<ContractVerificationResult>>(
      ENDPOINTS.electronicContracts.verifyByCode(contractNumber)
    ),

  verifyUploadedPdf: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post<unknown, ApiResponse<ContractVerificationResult>>(
      ENDPOINTS.electronicContracts.verifyPdf,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
  },

  getByMemberPackageId: (memberPackageId: string) =>
    apiClient.get<unknown, ApiResponse<ElectronicContractSummary | null>>(
      ENDPOINTS.electronicContracts.adminByPackage(memberPackageId)
    ),

  getByReference: (documentType: string, referenceId: string) =>
    apiClient.get<unknown, ApiResponse<ElectronicContractSummary | null>>(
      ENDPOINTS.electronicContracts.adminByReference(documentType, referenceId)
    ),

  resendSigningLink: (memberPackageId: string) =>
    apiClient.post<unknown, ApiResponse<ElectronicContractSummary>>(
      ENDPOINTS.electronicContracts.adminResendLink(memberPackageId)
    ),

  resendSigningLinkByReference: (documentType: string, referenceId: string, signerRole?: string) =>
    apiClient.post<unknown, ApiResponse<ElectronicContractSummary>>(
      ENDPOINTS.electronicContracts.adminResendLinkByReference(documentType, referenceId, signerRole)
    ),

  downloadAdminSignedPdf: (contractId: string) =>
    apiClient.get<unknown, Blob>(ENDPOINTS.electronicContracts.adminDownloadPdf(contractId), {
      responseType: 'blob',
    }),
};
