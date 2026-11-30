import apiClient from '../core/client';
import { ENDPOINTS } from '../endpoints';
import type { ApiResponse } from '@/types/api';
import type {
  AdminMemberPackageDetailDto,
  AdminMemberPackageListResponse,
  AdminMemberPackageQueryParams,
  AdminMemberPackageSummaryDto,
} from '@/types/memberPackage';
import type {
  FreezePackageRequest,
  MemberPackageDetail,
  RegisterPackageRequest,
  RenewPackageRequest,
  TransferPackageRequest,
} from '@/types/member';

export const adminMemberPackageService = {
  getMemberPackages: (params: AdminMemberPackageQueryParams = {}) => {
    const searchParams = new URLSearchParams();
    if (params.search?.trim()) {
      searchParams.set('search', params.search.trim());
    }
    if (params.status && params.status !== 'ALL') {
      searchParams.set('status', params.status);
    }
    if (params.expiringInDays !== undefined && params.expiringInDays !== null) {
      searchParams.set('expiringInDays', String(params.expiringInDays));
    }
    if (params.page !== undefined) {
      searchParams.set('page', String(params.page));
    }
    if (params.pageSize !== undefined) {
      searchParams.set('pageSize', String(params.pageSize));
    }

    const query = searchParams.toString();
    const url = query ? `${ENDPOINTS.adminMemberPackages.list}?${query}` : ENDPOINTS.adminMemberPackages.list;

    return apiClient.get<unknown, ApiResponse<AdminMemberPackageListResponse | AdminMemberPackageSummaryDto[]>>(url);
  },

  getMemberPackageDetail: (id: string) =>
    apiClient.get<unknown, ApiResponse<AdminMemberPackageDetailDto>>(
      ENDPOINTS.adminMemberPackages.byId(id)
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

  freezePackage: (memberId: string, packageId: string, payload: FreezePackageRequest) =>
    apiClient.patch<unknown, ApiResponse<MemberPackageDetail>>(
      ENDPOINTS.adminMembers.suspend(memberId, packageId),
      payload
    ),

  reinstatePackage: (memberId: string, packageId: string) =>
    apiClient.patch<unknown, ApiResponse<MemberPackageDetail>>(
      ENDPOINTS.adminMembers.reinstate(memberId, packageId),
      {}
    ),

  activatePackage: (memberId: string, packageId: string) =>
    apiClient.patch<unknown, ApiResponse<MemberPackageDetail>>(
      ENDPOINTS.adminMembers.activate(memberId, packageId),
      {}
    ),

  cancelPackage: (memberId: string, packageId: string, reason?: string) =>
    apiClient.patch<unknown, ApiResponse<boolean>>(
      ENDPOINTS.adminMembers.cancelPackage(memberId, packageId),
      { reason }
    ),

  transferPackage: (memberId: string, packageId: string, payload: TransferPackageRequest) =>
    apiClient.post<unknown, ApiResponse<MemberPackageDetail>>(
      ENDPOINTS.adminMembers.transfer(memberId, packageId),
      payload
    ),

  updatePackage: (memberId: string, packageId: string, payload: Record<string, unknown>) =>
    apiClient.put<unknown, ApiResponse<MemberPackageDetail>>(
      `${ENDPOINTS.adminMembers.list}/${memberId}/packages/${packageId}`,
      payload
    ),

  payPackage: (memberId: string, packageId: string, payload: Record<string, unknown>) =>
    apiClient.post<unknown, ApiResponse<MemberPackageDetail>>(
      `${ENDPOINTS.adminMembers.list}/${memberId}/packages/${packageId}/pay`,
      payload
    ),
};

export default adminMemberPackageService;
