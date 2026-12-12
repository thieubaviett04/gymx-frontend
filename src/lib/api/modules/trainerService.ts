import apiClient from '@/lib/api/core/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse, PaginatedResponse } from '@/types/api';
import type {
  BookingRequest,
  CompletePtSessionPayload,
  CompletePtSessionResult,
  CreateAdminTrainerDocumentPayload,
  CreateMyTrainerDocumentPayload,
  ReviewTrainerDocumentPayload,
  SessionQueryParams,
  TrainerClientDetail,
  TrainerClientsPageData,
  TrainerClientsQueryParams,
  TrainerDocumentItem,
  TrainerDocumentsPageData,
  TrainerDocumentsQueryParams,
  TrainerOverview,
  TrainerProfile,
  TrainerPublicListItem,
  TrainerQueryParams,
  TrainingSession,
} from '@/types/trainer';

export const trainerService = {
  /** Danh sách HLV (public) */
  list: (params?: TrainerQueryParams) =>
    apiClient.get<unknown, ApiResponse<PaginatedResponse<TrainerProfile>>>(ENDPOINTS.trainers.list, { params }),

  /** Danh sách HLV công khai kèm chứng chỉ đã xác minh */
  listPublic: (params?: TrainerQueryParams) =>
    apiClient.get<unknown, ApiResponse<TrainerPublicListItem[]>>(ENDPOINTS.trainers.list, { params }),

  /** Chi tiết HLV */
  byId: (id: string) =>
    apiClient.get<unknown, ApiResponse<TrainerProfile>>(ENDPOINTS.trainers.byId(id)),

  /** Danh sách buổi tập của HLV */
  sessions: (trainerId: string, params?: SessionQueryParams) =>
    apiClient.get<unknown, ApiResponse<PaginatedResponse<TrainingSession>>>(
      ENDPOINTS.trainers.sessions(trainerId),
      { params },
    ),

  /** Lịch làm việc của HLV (để hiện slot available khi booking) */
  schedule: (trainerId: string, week?: string) =>
    apiClient.get<unknown, ApiResponse<Record<string, string[]>>>(ENDPOINTS.trainers.schedule(trainerId), {
      params: week ? { week } : undefined,
    }),

  /** Đặt lịch buổi tập PT */
  bookSession: (payload: BookingRequest) =>
    apiClient.post<unknown, ApiResponse<TrainingSession>>(ENDPOINTS.sessions.book, payload),

  /** Hủy buổi tập */
  cancelSession: (sessionId: string) =>
    apiClient.patch<unknown, ApiResponse<TrainingSession>>(ENDPOINTS.sessions.cancel(sessionId)),

  /** [Trainer only] Đánh dấu hoàn thành */
  completeSession: (sessionId: string, notes?: string) =>
    apiClient.patch<unknown, ApiResponse<TrainingSession>>(ENDPOINTS.sessions.complete(sessionId), { notes }),

  /** [Trainer only] Đánh dấu vắng mặt */
  noShowSession: (sessionId: string) =>
    apiClient.patch<unknown, ApiResponse<TrainingSession>>(ENDPOINTS.sessions.noShow(sessionId)),

  getMyOverview: () =>
    apiClient.get<unknown, ApiResponse<TrainerOverview>>(ENDPOINTS.trainers.myOverview),

  getMyClients: (params?: TrainerClientsQueryParams) =>
    apiClient.get<unknown, ApiResponse<TrainerClientsPageData>>(ENDPOINTS.trainers.myClients, { params }),

  getMyClientById: (memberPackageId: string) =>
    apiClient.get<unknown, ApiResponse<TrainerClientDetail>>(ENDPOINTS.trainers.myClientById(memberPackageId)),

  completePtSession: (memberPackageId: string, payload?: CompletePtSessionPayload) =>
    apiClient.post<unknown, ApiResponse<CompletePtSessionResult>>(
      ENDPOINTS.trainers.completeSession(memberPackageId),
      payload ?? {},
    ),

  uploadDocument: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post<unknown, ApiResponse<{ fileUrl: string }>>(
      ENDPOINTS.trainers.uploadDocument,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      },
    );
  },

  getMyDocuments: (params?: TrainerDocumentsQueryParams) =>
    apiClient.get<unknown, ApiResponse<TrainerDocumentsPageData>>(ENDPOINTS.trainers.myDocuments, { params }),

  getMyDocumentById: (documentId: string) =>
    apiClient.get<unknown, ApiResponse<TrainerDocumentItem>>(ENDPOINTS.trainers.myDocumentById(documentId)),

  createMyDocument: (payload: CreateMyTrainerDocumentPayload) =>
    apiClient.post<unknown, ApiResponse<TrainerDocumentItem>>(ENDPOINTS.trainers.myDocuments, payload),

  deleteMyDocument: (documentId: string) =>
    apiClient.delete<unknown, ApiResponse<void>>(ENDPOINTS.trainers.myDocumentById(documentId)),

  getAdminDocuments: (params?: TrainerDocumentsQueryParams) =>
    apiClient.get<unknown, ApiResponse<TrainerDocumentsPageData>>(ENDPOINTS.trainers.documents, { params }),

  getAdminDocumentById: (documentId: string) =>
    apiClient.get<unknown, ApiResponse<TrainerDocumentItem>>(ENDPOINTS.trainers.documentById(documentId)),

  createAdminDocument: (payload: CreateAdminTrainerDocumentPayload) =>
    apiClient.post<unknown, ApiResponse<TrainerDocumentItem>>(ENDPOINTS.trainers.documents, payload),

  reviewDocument: (documentId: string, payload: ReviewTrainerDocumentPayload) =>
    apiClient.patch<unknown, ApiResponse<TrainerDocumentItem>>(ENDPOINTS.trainers.reviewDocument(documentId), payload),

  deleteAdminDocument: (documentId: string) =>
    apiClient.delete<unknown, ApiResponse<void>>(ENDPOINTS.trainers.documentById(documentId)),
};

export default trainerService;
