import apiClient from '@/lib/api/core/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse } from '@/types/api';
import type {
  CreatePackagePayload,
  MemberPackage,
  Package,
  PackageCategoryLookup,
  PackageDetail,
  PackageQueryParams,
  PagedPackageActiveMemberResult,
  PagedPackageResult,
  UpdatePackagePayload,
} from '@/types/package';

export const packageService = {
  getPackages: (params?: PackageQueryParams) =>
    apiClient.get<unknown, ApiResponse<PagedPackageResult>>(ENDPOINTS.packages.list, { params }),

  list: (params?: PackageQueryParams) =>
    apiClient.get<unknown, ApiResponse<PagedPackageResult>>(ENDPOINTS.packages.list, { params }),

  byId: (id: string) =>
    apiClient.get<unknown, ApiResponse<Package>>(ENDPOINTS.packages.byId(id)),

  purchase: (packageId: string, memberId: string) =>
    apiClient.post<unknown, ApiResponse<MemberPackage>>(ENDPOINTS.packages.purchase, { packageId, memberId }),

  memberPackages: (memberId: string) =>
    apiClient.get<unknown, ApiResponse<MemberPackage[]>>(ENDPOINTS.members.packages(memberId)),

  adminList: (params?: PackageQueryParams) =>
    apiClient.get<unknown, ApiResponse<PagedPackageResult>>(ENDPOINTS.adminPackages.list, { params }),

  adminById: (id: string) =>
    apiClient.get<unknown, ApiResponse<PackageDetail>>(ENDPOINTS.adminPackages.byId(id)),

  activeMembers: (id: string, params?: { pageIndex?: number; pageSize?: number }) =>
    apiClient.get<unknown, ApiResponse<PagedPackageActiveMemberResult>>(
      ENDPOINTS.adminPackages.members(id),
      { params }
    ),

  create: (payload: CreatePackagePayload) =>
    apiClient.post<unknown, ApiResponse<PackageDetail>>(ENDPOINTS.adminPackages.create, payload),

  update: (id: string, payload: UpdatePackagePayload) =>
    apiClient.put<unknown, ApiResponse<PackageDetail>>(ENDPOINTS.adminPackages.update(id), payload),

  delete: (id: string) =>
    apiClient.delete<unknown, ApiResponse<null>>(ENDPOINTS.adminPackages.delete(id)),

  discontinue: (id: string) =>
    apiClient.patch<unknown, ApiResponse<null>>(ENDPOINTS.adminPackages.discontinue(id)),

  categoryLookup: () =>
    apiClient.get<unknown, ApiResponse<PackageCategoryLookup[]>>(ENDPOINTS.adminPackageCategories.lookup),
};

export default packageService;
