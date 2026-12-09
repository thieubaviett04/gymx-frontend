import apiClient from '@/lib/api/core/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse, PaginatedResponse } from '@/types/api';
import type {
  CreateMemberRequest,
  FreezePackageRequest,
  MemberCheckin,
  MemberDetail,
  MemberPackageDetail,
  MemberQueryParams,
  MemberSummary,
  MemberTransaction,
  RegisterPackageRequest,
  RenewPackageRequest,
  TransferPackageRequest,
  UpdateMemberProfileRequest,
} from '@/types/member';

const adminMemberService = {
  list: (params?: MemberQueryParams) =>
    apiClient.get<unknown, ApiResponse<PaginatedResponse<MemberSummary>>>(
      ENDPOINTS.adminMembers.list,
      { params }
    ),

  byId: (id: string) =>
    apiClient.get<unknown, ApiResponse<MemberDetail>>(
      ENDPOINTS.adminMembers.byId(id)
    ),

  create: (payload: CreateMemberRequest) =>
    apiClient.post<unknown, ApiResponse<MemberDetail>>(
      ENDPOINTS.adminMembers.create,
      payload
    ),

  update: (id: string, payload: UpdateMemberProfileRequest) =>
    apiClient.patch<unknown, ApiResponse<MemberDetail>>(
      ENDPOINTS.adminMembers.update(id),
      payload
    ),

  delete: (id: string) =>
    apiClient.delete<unknown, ApiResponse<{ success: boolean }>>(
      ENDPOINTS.adminMembers.delete(id)
    ),

  changeStatus: (id: string, status: string, effectiveDate?: string | null) =>
    apiClient.patch<unknown, ApiResponse<boolean>>(
      `${ENDPOINTS.adminMembers.byId(id)}/status`,
      effectiveDate ? { status, effectiveDate } : { status }
    ),

  packages: (id: string) =>
    apiClient.get<unknown, ApiResponse<MemberPackageDetail[]>>(
      ENDPOINTS.adminMembers.packages(id)
    ),

  checkins: (id: string, params?: { page?: number; pageSize?: number }) =>
    apiClient.get<unknown, ApiResponse<PaginatedResponse<MemberCheckin>>>(
      ENDPOINTS.adminMembers.checkins(id),
      { params }
    ),

  transactions: (id: string, params?: { page?: number; pageSize?: number }) =>
    apiClient.get<unknown, ApiResponse<PaginatedResponse<MemberTransaction>>>(
      ENDPOINTS.adminMembers.transactions(id),
      { params }
    ),

  registerPackage: (memberId: string, payload: RegisterPackageRequest) =>
    apiClient.post<unknown, ApiResponse<MemberPackageDetail>>(
      ENDPOINTS.adminMembers.registerPackage(memberId),
      payload
    ),

  renewPackage: (memberId: string, payload: RenewPackageRequest) =>
    apiClient.post<unknown, ApiResponse<MemberPackageDetail>>(
      ENDPOINTS.adminMembers.renew(memberId),
      payload
    ),

  suspendPackage: (memberId: string, packageId: string, payload: FreezePackageRequest) =>
    apiClient.patch<unknown, ApiResponse<MemberPackageDetail>>(
      ENDPOINTS.adminMembers.suspend(memberId, packageId),
      payload
    ),

  reinstatePackage: (memberId: string, packageId: string) =>
    apiClient.patch<unknown, ApiResponse<MemberPackageDetail>>(
      ENDPOINTS.adminMembers.reinstate(memberId, packageId),
      {}
    ),

  transferPackage: (memberId: string, packageId: string, payload: TransferPackageRequest) =>
    apiClient.post<unknown, ApiResponse<MemberPackageDetail>>(
      ENDPOINTS.adminMembers.transfer(memberId, packageId),
      payload
    ),

  registerFace: (memberId: string, file: Blob, fileName = 'face-capture.jpg') => {
    const formData = new FormData();
    formData.append('file', file, fileName);
    return apiClient.post<unknown, ApiResponse<{
      memberId: string;
      userId: string;
      memberCode: string;
      fullName: string;
      hasFaceEnrolled: boolean;
      status: string;
      provider?: string;
      externalFaceId?: string;
      enrolledAt?: string;
      enrolledBy?: string;
      enrolledByName?: string | null;
      updatedAt?: string | null;
    }>>(
      `${ENDPOINTS.adminMembers.byId(memberId)}/face`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
  },

  getFaceDetail: (memberId: string) =>
    apiClient.get<unknown, ApiResponse<{
      memberId: string;
      userId: string;
      memberCode: string;
      fullName: string;
      hasFaceEnrolled: boolean;
      status: string;
      provider?: string;
      externalFaceId?: string;
      enrolledAt?: string;
      enrolledBy?: string;
      enrolledByName?: string | null;
      updatedAt?: string | null;
    }>>(`${ENDPOINTS.adminMembers.byId(memberId)}/face`),
};

export default adminMemberService;
