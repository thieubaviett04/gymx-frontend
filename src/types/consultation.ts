export type ConsultationStatusCode = 'PENDING' | 'CONFIRMED' | 'REJECTED';

export type ConsultationSourceCode = 'WEBSITE' | 'AI_ASSISTANT';

export type ConsultationTimeSlotCode = 'MORNING' | 'AFTERNOON' | 'EVENING' | 'FLEXIBLE';

export const CONSULTATION_SOURCE_LABELS: Record<ConsultationSourceCode, string> = {
  WEBSITE: 'Website',
  AI_ASSISTANT: 'Trợ lý AI',
};

export const CONSULTATION_STATUS_META: Record<
  ConsultationStatusCode,
  { label: string; badgeVariant: 'warning' | 'active' | 'discontinued' }
> = {
  PENDING: { label: 'Chờ xác nhận', badgeVariant: 'warning' },
  CONFIRMED: { label: 'Đã xác nhận', badgeVariant: 'active' },
  REJECTED: { label: 'Từ chối', badgeVariant: 'discontinued' },
};

export function normalizeConsultationStatus(status?: string | null): ConsultationStatusCode {
  const upper = (status ?? '').trim().toUpperCase();
  if (upper === 'CONFIRMED' || upper === 'CONTACTED' || upper === 'CONVERTED') {
    return 'CONFIRMED';
  }
  if (upper === 'REJECTED' || upper === 'CANCELLED') {
    return 'REJECTED';
  }
  return 'PENDING';
}

export const APPOINTMENT_TIME_OPTIONS: string[] = (() => {
  const slots: string[] = [];
  for (let minutes = 5 * 60 + 30; minutes <= 22 * 60; minutes += 30) {
    const h = String(Math.floor(minutes / 60)).padStart(2, '0');
    const m = String(minutes % 60).padStart(2, '0');
    slots.push(`${h}:${m}`);
  }
  return slots;
})();

export function formatAppointmentDateTime(dateStr?: string | null): string {
  if (!dateStr) return 'Chưa có lịch hẹn';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return 'Chưa có lịch hẹn';
  const time = date.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const day = date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  return `${time} · ${day}`;
}

export const CONSULTATION_TIME_SLOT_LABELS: Record<ConsultationTimeSlotCode, string> = {
  MORNING: 'Buổi sáng (05:30 – 11:30)',
  AFTERNOON: 'Buổi chiều (11:30 – 17:00)',
  EVENING: 'Buổi tối (17:00 – 22:30)',
  FLEXIBLE: 'Linh hoạt trong ngày',
};

const AI_CONSULTATION_NOTE_PREFIX = /^\[Trợ lý AI\]\s*/i;

export function resolveConsultationSource(
  source?: string | null,
  note?: string | null,
): {
  sourceCode: ConsultationSourceCode;
  isFromAi: boolean;
  sourceLabel: string;
  cleanNote: string;
} {
  const rawNote = note?.trim() ?? '';
  const hasLegacyPrefix = AI_CONSULTATION_NOTE_PREFIX.test(rawNote);
  const normalized = (source ?? '').trim().toUpperCase();
  const sourceCode: ConsultationSourceCode =
    normalized === 'AI_ASSISTANT' || (!normalized && hasLegacyPrefix) ? 'AI_ASSISTANT' : 'WEBSITE';

  return {
    sourceCode,
    isFromAi: sourceCode === 'AI_ASSISTANT',
    sourceLabel: CONSULTATION_SOURCE_LABELS[sourceCode],
    cleanNote: hasLegacyPrefix ? rawNote.replace(AI_CONSULTATION_NOTE_PREFIX, '').trim() : rawNote,
  };
}

export interface CreateConsultationPayload {
  fullName: string;
  phoneNumber: string;
  email?: string;
  interestedPackageId?: string;
  interestedTrainerId?: string;
  preferredTimeSlot?: ConsultationTimeSlotCode;
  appointmentAt?: string;
  source?: ConsultationSourceCode;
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
  appointmentAt?: string | null;
  source?: ConsultationSourceCode;
  note?: string | null;
  status: ConsultationStatusCode;
  handledByEmployeeId?: string | null;
  handledByName?: string | null;
  handledAt?: string | null;
  staffNote?: string | null;
  createdDate: string;
  emailNotificationSent?: boolean;
}

export interface ConsultationPagedResponse {
  items: ConsultationRequestItem[];
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  pendingCount: number;
  confirmedCount: number;
  rejectedCount: number;
}

export interface ConsultationQueryParams {
  search?: string;
  status?: ConsultationStatusCode;
  pageIndex?: number;
  pageSize?: number;
}
