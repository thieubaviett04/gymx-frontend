import apiClient from '../core/client';
import { ENDPOINTS } from '../endpoints';
import type { ApiResponse } from '@/types/api';
import type {
  AdminMemberPackageDetailDto,
  AdminMemberPackageListResponse,
  AdminMemberPackageQueryParams,
  AdminMemberPackageSummaryDto,
  CancellationTicketDetailDto,
  CancellationTicketSummaryDto,
  CancelPreviewDto,
  FreezeTicketDetailDto,
  FreezeTicketSummaryDto,
  PagedTicketResponse,
  PayContractTicketPayload,
  PayMemberPackagePayload,
  RenewalTicketDetailDto,
  RenewalTicketSummaryDto,
  TicketPaymentResultDto,
  TicketQueryParams,
  TransferPreviewDto,
  TransferTicketDetailDto,
  TransferTicketSummaryDto,
  UpdateCancellationTicketPayload,
  UpdateFreezeTicketPayload,
  UpdateRenewalTicketPayload,
  UpdateTransferTicketPayload,
} from '@/types/memberPackage';
import type {
  CreateCancellationTicketRequest,
  FreezePackageRequest,
  MemberPackageDetail,
  RegisterPackageRequest,
  RenewPackageRequest,
  TransferPackageRequest,
} from '@/types/member';

const buildTicketQueryString = (params: TicketQueryParams = {}) => {
  const searchParams = new URLSearchParams();
  if (params.search?.trim()) {
    searchParams.set('search', params.search.trim());
  }
  if (params.status && params.status !== 'ALL') {
    searchParams.set('status', params.status);
  }
  if (params.fromDate) {
    searchParams.set('fromDate', params.fromDate);
  }
  if (params.toDate) {
    searchParams.set('toDate', params.toDate);
  }
  if (params.page !== undefined) {
    searchParams.set('page', String(params.page));
  }
  if (params.pageSize !== undefined) {
    searchParams.set('pageSize', String(params.pageSize));
  }
  if (params.memberPackageId) {
    searchParams.set('memberPackageId', params.memberPackageId);
  }
  return searchParams.toString();
};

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
    if (params.includeExpired !== undefined) {
      searchParams.set('includeExpired', String(params.includeExpired));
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

  reinstatePackage: (memberId: string, packageId: string, resumeDate?: string) =>
    apiClient.patch<unknown, ApiResponse<MemberPackageDetail>>(
      ENDPOINTS.adminMembers.reinstate(memberId, packageId),
      resumeDate ? { resumeDate } : {}
    ),

  activatePackage: (memberId: string, packageId: string, activationDate?: string) =>
    apiClient.patch<unknown, ApiResponse<MemberPackageDetail>>(
      ENDPOINTS.adminMembers.activate(memberId, packageId),
      activationDate ? { activationDate } : {}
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

  getTransferPreview: (memberId: string, packageId: string, targetMemberId?: string, trainerId?: string) =>
    apiClient.get<unknown, ApiResponse<TransferPreviewDto>>(
      ENDPOINTS.adminMembers.transferPreview(memberId, packageId, targetMemberId, trainerId)
    ),

  getCancelPreview: (memberId: string, packageId: string) =>
    apiClient.get<unknown, ApiResponse<CancelPreviewDto>>(
      ENDPOINTS.adminMembers.cancelPreview(memberId, packageId)
    ),

  createCancellationTicket: (memberId: string, packageId: string, payload: CreateCancellationTicketRequest) =>
    apiClient.post<unknown, ApiResponse<CancellationTicketDetailDto>>(
      ENDPOINTS.adminMembers.cancellations(memberId, packageId),
      payload
    ),

  updatePackage: (memberId: string, packageId: string, payload: Record<string, unknown>) =>
    apiClient.put<unknown, ApiResponse<MemberPackageDetail>>(
      `${ENDPOINTS.adminMembers.list}/${memberId}/packages/${packageId}`,
      payload
    ),

  payPackage: (memberId: string, packageId: string, payload: PayMemberPackagePayload | Record<string, unknown>) =>
    apiClient.post<unknown, ApiResponse<MemberPackageDetail>>(
      ENDPOINTS.adminMembers.pay(memberId, packageId),
      payload
    ),

  getRenewalTickets: (params: TicketQueryParams = {}) => {
    const query = buildTicketQueryString(params);
    const url = query ? `${ENDPOINTS.packageRenewals.list}?${query}` : ENDPOINTS.packageRenewals.list;
    return apiClient.get<unknown, ApiResponse<PagedTicketResponse<RenewalTicketSummaryDto>>>(url);
  },

  getRenewalTicketDetail: (ticketId: string) =>
    apiClient.get<unknown, ApiResponse<RenewalTicketDetailDto>>(ENDPOINTS.packageRenewals.byId(ticketId)),

  updateRenewalTicket: (ticketId: string, payload: UpdateRenewalTicketPayload) =>
    apiClient.put<unknown, ApiResponse<RenewalTicketDetailDto>>(ENDPOINTS.packageRenewals.byId(ticketId), payload),

  cancelRenewalTicket: (ticketId: string, reason?: string) =>
    apiClient.patch<unknown, ApiResponse<RenewalTicketDetailDto>>(ENDPOINTS.packageRenewals.cancel(ticketId), { reason }),

  payRenewalTicket: (ticketId: string, payload: PayContractTicketPayload) =>
    apiClient.post<unknown, ApiResponse<TicketPaymentResultDto>>(ENDPOINTS.packageRenewals.pay(ticketId), payload),

  getFreezeTickets: (params: TicketQueryParams = {}) => {
    const query = buildTicketQueryString(params);
    const url = query ? `${ENDPOINTS.packageFreezes.list}?${query}` : ENDPOINTS.packageFreezes.list;
    return apiClient.get<unknown, ApiResponse<PagedTicketResponse<FreezeTicketSummaryDto>>>(url);
  },

  getFreezeTicketDetail: (ticketId: string) =>
    apiClient.get<unknown, ApiResponse<FreezeTicketDetailDto>>(ENDPOINTS.packageFreezes.byId(ticketId)),

  updateFreezeTicket: (ticketId: string, payload: UpdateFreezeTicketPayload) =>
    apiClient.put<unknown, ApiResponse<FreezeTicketDetailDto>>(ENDPOINTS.packageFreezes.byId(ticketId), payload),

  cancelFreezeTicket: (ticketId: string, reason?: string) =>
    apiClient.patch<unknown, ApiResponse<FreezeTicketDetailDto>>(ENDPOINTS.packageFreezes.cancel(ticketId), { reason }),

  payFreezeTicket: (ticketId: string, payload: PayContractTicketPayload) =>
    apiClient.post<unknown, ApiResponse<TicketPaymentResultDto>>(ENDPOINTS.packageFreezes.pay(ticketId), payload),

  deleteFreezeTicket: (ticketId: string) =>
    apiClient.delete<unknown, ApiResponse<boolean>>(ENDPOINTS.packageFreezes.byId(ticketId)),

  getTransferTickets: (params: TicketQueryParams = {}) => {
    const query = buildTicketQueryString(params);
    const url = query ? `${ENDPOINTS.packageTransfers.list}?${query}` : ENDPOINTS.packageTransfers.list;
    return apiClient.get<unknown, ApiResponse<PagedTicketResponse<TransferTicketSummaryDto>>>(url);
  },

  getTransferTicketDetail: (ticketId: string) =>
    apiClient.get<unknown, ApiResponse<TransferTicketDetailDto>>(ENDPOINTS.packageTransfers.byId(ticketId)),

  updateTransferTicket: (ticketId: string, payload: UpdateTransferTicketPayload) =>
    apiClient.put<unknown, ApiResponse<TransferTicketDetailDto>>(ENDPOINTS.packageTransfers.byId(ticketId), payload),

  cancelTransferTicket: (ticketId: string, reason?: string) =>
    apiClient.patch<unknown, ApiResponse<TransferTicketDetailDto>>(ENDPOINTS.packageTransfers.cancel(ticketId), { reason }),

  payTransferTicket: (ticketId: string, payload: PayContractTicketPayload) =>
    apiClient.post<unknown, ApiResponse<TicketPaymentResultDto>>(ENDPOINTS.packageTransfers.pay(ticketId), payload),

  getCancellationTickets: (params: TicketQueryParams = {}) => {
    const query = buildTicketQueryString(params);
    const url = query ? `${ENDPOINTS.packageCancellations.list}?${query}` : ENDPOINTS.packageCancellations.list;
    return apiClient.get<unknown, ApiResponse<PagedTicketResponse<CancellationTicketSummaryDto>>>(url);
  },

  getCancellationTicketDetail: (ticketId: string) =>
    apiClient.get<unknown, ApiResponse<CancellationTicketDetailDto>>(ENDPOINTS.packageCancellations.byId(ticketId)),

  updateCancellationTicket: (ticketId: string, payload: UpdateCancellationTicketPayload) =>
    apiClient.put<unknown, ApiResponse<CancellationTicketDetailDto>>(ENDPOINTS.packageCancellations.byId(ticketId), payload),

  revokeCancellationTicket: (ticketId: string, reason?: string) =>
    apiClient.patch<unknown, ApiResponse<CancellationTicketDetailDto>>(ENDPOINTS.packageCancellations.revoke(ticketId), { reason }),

  payCancellationTicket: (ticketId: string, payload: PayContractTicketPayload) =>
    apiClient.post<unknown, ApiResponse<TicketPaymentResultDto>>(ENDPOINTS.packageCancellations.pay(ticketId), payload),

  deleteCancellationTicket: (ticketId: string) =>
    apiClient.delete<unknown, ApiResponse<boolean>>(ENDPOINTS.packageCancellations.byId(ticketId)),
};

export default adminMemberPackageService;
