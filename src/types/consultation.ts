export type ConsultationStatusCode = 'NEW' | 'CONTACTED' | 'CONVERTED' | 'CANCELLED';

export type ConsultationTimeSlotCode = 'MORNING' | 'AFTERNOON' | 'EVENING' | 'FLEXIBLE';

export interface CreateConsultationPayload {
  fullName: string;
  phoneNumber: string;
  email?: string;
  interestedPackageId?: string;
  interestedTrainerId?: string;
  preferredTimeSlot?: ConsultationTimeSlotCode;
  note?: string;
}

export interface UpdateConsultationStatusPayload {
  status: ConsultationStatusCode;
  staffNote?: string;
}

export interface ConsultationRequestItem {
  id: string;
  requestCode: string;
  fullName: string;
  phoneNumber: string;
  email?: string | null;
  interestedPackageId?: string | null;
  interestedPackageName?: string | null;
  interestedTrainerId?: string | null;
  interestedTrainerName?: string | null;
  preferredTimeSlot: ConsultationTimeSlotCode;
  note?: string | null;
  status: ConsultationStatusCode;
  handledByEmployeeId?: string | null;
  handledByName?: string | null;
  handledAt?: string | null;
  staffNote?: string | null;
  createdDate: string;
}

export interface ConsultationPagedResponse {
  items: ConsultationRequestItem[];
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  newCount: number;
  contactedCount: number;
  convertedCount: number;
}

export interface ConsultationQueryParams {
  search?: string;
  status?: ConsultationStatusCode;
  pageIndex?: number;
  pageSize?: number;
}
