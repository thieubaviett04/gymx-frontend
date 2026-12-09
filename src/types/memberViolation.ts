export type MemberViolationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type MemberViolationPolicy = 'WARNING' | 'FINE' | 'SUSPEND' | 'BAN';

export interface MemberViolationSummaryItem {
  id: string;
  violationCode: string;
  memberId: string;
  memberCode: string;
  memberName: string;
  memberPhone?: string | null;
  memberAvatarUrl?: string | null;
  memberStatus: string;
  penaltyRuleId: string;
  ruleCode: string;
  ruleName: string;
  severityLevel: string;
  fineAmount: number;
  occurredAt: string;
  evidenceUrl?: string | null;
  note?: string | null;
  status: MemberViolationStatus | string;
  appliedPolicy?: MemberViolationPolicy | string | null;
  suspensionDays?: number | null;
  recordedBy: string;
  recordedByName: string;
  reviewedAt?: string | null;
  reviewedByName?: string | null;
  reviewNote?: string | null;
  createdDate: string;
  approvedViolationsCount?: number;
}

export interface MemberViolationDetail extends MemberViolationSummaryItem {
  targetAudience: string;
  reviewedBy?: string | null;
}

export interface CreateMemberViolationPayload {
  memberId: string;
  penaltyRuleId: string;
  occurredAt: string;
  evidenceUrl?: string | null;
  note?: string | null;
  suspensionDays?: number | null;
  recordedBy?: string | null;
}

export interface ReviewMemberViolationPayload {
  approve: boolean;
  appliedPolicy?: MemberViolationPolicy;
  suspensionDays?: number | null;
  reviewNote?: string | null;
}

export interface MemberViolationQueryParams {
  search?: string;
  memberId?: string;
  status?: string;
  fromDate?: string;
  toDate?: string;
  pageIndex?: number;
  pageSize?: number;
}

export const MEMBER_VIOLATION_STATUS_META: Record<
  string,
  { label: string; variant: 'active' | 'warning' | 'inactive' }
> = {
  PENDING: { label: 'Chờ duyệt', variant: 'warning' },
  APPROVED: { label: 'Đã duyệt', variant: 'active' },
  REJECTED: { label: 'Từ chối', variant: 'inactive' },
};

export function getMemberOffenseProjection(approvedViolationsCount?: number): {
  offenseNumber: number;
  summaryText: string;
  badgeText: string;
  tone: 'neutral' | 'warning' | 'danger';
} {
  const previousCount = Math.max(0, approvedViolationsCount ?? 0);
  const offenseNumber = previousCount + 1;

  if (offenseNumber === 1) {
    return {
      offenseNumber,
      summaryText: 'Vi phạm lần 1 · Nhắc nhở',
      badgeText: 'Lần 1 · Mặc định nhắc nhở',
      tone: 'neutral',
    };
  }

  if (offenseNumber === 2) {
    return {
      offenseNumber,
      summaryText: 'Vi phạm lần 2 · Đề xuất ngưng dịch vụ',
      badgeText: 'Lần 2 · Vượt nhắc nhở (Báo Admin)',
      tone: 'warning',
    };
  }

  return {
    offenseNumber,
    summaryText: `Vi phạm lần ${offenseNumber} · Đề xuất khóa TK & HĐ`,
    badgeText: `Lần ${offenseNumber} · Cảnh báo khóa TK & HĐ`,
    tone: 'danger',
  };
}

export function getRecommendedMemberViolationPolicy(approvedCount?: number): {
  policy: MemberViolationPolicy;
  offenseNumber: number;
  tierLabel: string;
  hint: string;
} {
  const count = Math.max(0, approvedCount ?? 0);
  if (count === 0) {
    return {
      policy: 'WARNING',
      offenseNumber: 1,
      tierLabel: 'Vi phạm lần 1 · Đề xuất Nhắc nhở',
      hint: 'Hội viên chưa có vi phạm đã duyệt trước đó.',
    };
  }
  if (count === 1) {
    return {
      policy: 'SUSPEND',
      offenseNumber: 2,
      tierLabel: 'Vi phạm lần 2 · Đề xuất Ngưng dịch vụ',
      hint: 'Hội viên đã bị nhắc nhở 1 lần, vượt ngưỡng nhắc nhở.',
    };
  }
  return {
    policy: 'BAN',
    offenseNumber: count + 1,
    tierLabel: `Vi phạm lần ${count + 1} · Đề xuất Khóa tài khoản & gói tập`,
    hint: `Hội viên đã có ${count} lần vi phạm đã duyệt trước đó.`,
  };
}

export function formatSuggestedViolationPolicy(policy?: string | null): string {
  switch ((policy || '').toUpperCase()) {
    case 'WARNING':
      return 'Nhắc nhở vi phạm';
    case 'SUSPEND':
      return 'Ngưng sử dụng dịch vụ';
    case 'BAN':
      return 'Khóa tài khoản & hợp đồng';
    case 'NONE':
    default:
      return 'Chưa áp dụng';
  }
}

export function formatMemberViolationPolicyLabel(
  policy?: string | null,
  suspensionDays?: number | null
): string {
  switch ((policy || '').toUpperCase()) {
    case 'WARNING':
      return 'Nhắc nhở';
    case 'FINE':
      return 'Phạt tiền';
    case 'SUSPEND':
      return suspensionDays ? `Ngưng dịch vụ ${suspensionDays} ngày` : 'Ngưng dịch vụ';
    case 'BAN':
      return 'Khóa TK & gói tập';
    default:
      return '—';
  }
}

export function getMemberViolationCreateAlertMessage(
  approvedViolationsCount: number | undefined,
  canReview: boolean,
  appliedPolicy?: string | null,
  suspensionDays?: number | null
): string {
  if (canReview) {
    switch ((appliedPolicy || '').toUpperCase()) {
      case 'SUSPEND':
        return `Đã ghi nhận và ngưng dịch vụ ${suspensionDays ?? 7} ngày.`;
      case 'BAN':
        return 'Đã ghi nhận và khóa tài khoản hội viên.';
      default:
        return 'Đã ghi nhận nhắc nhở vi phạm.';
    }
  }

  const nextCount = Math.max(0, approvedViolationsCount ?? 0) + 1;
  if (nextCount >= 2) {
    return `Đã gửi biên bản vi phạm lần ${nextCount} chờ duyệt.`;
  }

  return 'Đã gửi biên bản nhắc nhở vi phạm chờ duyệt.';
}

export function getMemberViolationReviewAlertMessage(
  approve: boolean,
  policy?: string | null,
  suspensionDays?: number | null
): string {
  if (!approve) {
    return 'Đã từ chối biên bản vi phạm.';
  }

  switch ((policy || '').toUpperCase()) {
    case 'SUSPEND':
      return `Đã duyệt và ngưng dịch vụ ${suspensionDays ?? 7} ngày.`;
    case 'BAN':
      return 'Đã duyệt và khóa tài khoản hội viên.';
    default:
      return 'Đã duyệt biên bản nhắc nhở vi phạm.';
  }
}
