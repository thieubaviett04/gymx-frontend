import apiClient from '@/lib/api/core/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse, PaginatedResponse, PenaltyRuleLookupItem } from '@/types';
import type {
  CreateMemberViolationPayload,
  MemberViolationDetail,
  MemberViolationQueryParams,
  MemberViolationSummaryItem,
  ReviewMemberViolationPayload,
} from '@/types/memberViolation';

const memberViolationService = {
  getMemberViolations: (params?: MemberViolationQueryParams) =>
    apiClient.get<unknown, ApiResponse<PaginatedResponse<MemberViolationSummaryItem>>>(
      ENDPOINTS.memberViolations.list,
      { params }
    ),

  getMemberViolationById: (id: string) =>
    apiClient.get<unknown, ApiResponse<MemberViolationDetail>>(
      ENDPOINTS.memberViolations.byId(id)
    ),

  getMemberPenaltyRulesLookup: () =>
    apiClient.get<unknown, ApiResponse<PenaltyRuleLookupItem[]>>(
      ENDPOINTS.memberViolations.penaltyRulesLookup
    ),

  createMemberViolation: (payload: CreateMemberViolationPayload) =>
    apiClient.post<unknown, ApiResponse<MemberViolationDetail>>(
      ENDPOINTS.memberViolations.list,
      payload
    ),

  reviewMemberViolation: (id: string, payload: ReviewMemberViolationPayload) =>
    apiClient.patch<unknown, ApiResponse<MemberViolationDetail>>(
      ENDPOINTS.memberViolations.review(id),
      payload
    ),

  uploadEvidence: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post<unknown, ApiResponse<{ evidenceUrl: string }>>(
      ENDPOINTS.memberViolations.uploadEvidence,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
  },
};

export default memberViolationService;
