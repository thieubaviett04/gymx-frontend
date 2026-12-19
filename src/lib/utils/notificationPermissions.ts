import type { NotificationItem, NotificationType } from '@/types/notification';

export interface NotificationAudienceUser {
  roles?: string[];
  hasEmployeeProfile?: boolean;
}

const ADMIN_TYPES: NotificationType[] = [
  'SCHEDULE',
  'PAYMENT',
  'PAYROLL',
  'DOCUMENT',
  'CONSULTATION',
  'SYSTEM',
];

const DESK_RECEPTIONIST_TYPES: NotificationType[] = [
  'CONSULTATION',
  'PAYMENT',
  'DOCUMENT',
  'SYSTEM',
];

const PERSONAL_RECEPTIONIST_TYPES: NotificationType[] = [
  'SCHEDULE',
  'PAYROLL',
  'SYSTEM',
];

const TRAINER_TYPES: NotificationType[] = [
  'SCHEDULE',
  'PAYROLL',
  'DOCUMENT',
  'SYSTEM',
];

const MEMBER_TYPES: NotificationType[] = [
  'PAYMENT',
  'DOCUMENT',
  'SYSTEM',
];

const FALLBACK_TYPES: NotificationType[] = ['SYSTEM'];

function normalizeRoles(roles?: string[]): string[] {
  return (roles ?? []).map((r) => r.trim().toUpperCase());
}

export function getAllowedNotificationTypes(
  user?: NotificationAudienceUser | null,
): NotificationType[] {
  const roles = normalizeRoles(user?.roles);
  if (roles.length === 0) return FALLBACK_TYPES;

  if (roles.includes('ADMIN')) {
    return ADMIN_TYPES;
  }

  const allowed = new Set<NotificationType>();

  if (roles.includes('RECEPTIONIST')) {
    const isPersonal = user?.hasEmployeeProfile === true;
    const recTypes = isPersonal ? PERSONAL_RECEPTIONIST_TYPES : DESK_RECEPTIONIST_TYPES;
    for (const type of recTypes) allowed.add(type);
  }

  if (roles.includes('TRAINER')) {
    for (const type of TRAINER_TYPES) allowed.add(type);
  }

  if (roles.includes('MEMBER')) {
    for (const type of MEMBER_TYPES) allowed.add(type);
  }

  return allowed.size > 0 ? Array.from(allowed) : FALLBACK_TYPES;
}

export function canUserReceiveNotification(
  user: NotificationAudienceUser | null | undefined,
  notificationType?: string | null,
): boolean {
  const normalized = ((notificationType || 'SYSTEM').trim().toUpperCase() || 'SYSTEM') as NotificationType;
  const allowed = getAllowedNotificationTypes(user);
  return allowed.includes(normalized);
}

export function resolveNotificationTargetRoute(
  item: NotificationItem,
  user: NotificationAudienceUser | null | undefined,
  pathname: string,
): string | null {
  const roles = normalizeRoles(user?.roles);
  const isAdmin = roles.includes('ADMIN');
  const isReceptionist = roles.includes('RECEPTIONIST') && !isAdmin;
  const isPersonalReceptionist = isReceptionist && user?.hasEmployeeProfile === true;
  const isDeskReceptionist = isReceptionist && user?.hasEmployeeProfile !== true;
  const isTrainer = roles.includes('TRAINER') && !isAdmin;

  const type = (item.notificationType || '').toUpperCase();
  const titleLower = (item.title || '').toLowerCase();
  const contentUpper = (item.content || '').toUpperCase();

  const isConsultation =
    type === 'CONSULTATION' ||
    titleLower.includes('tư vấn') ||
    titleLower.includes('lịch hẹn') ||
    contentUpper.includes('TV-');

  if (isConsultation) {
    if (isAdmin || isDeskReceptionist) {
      return '/receptionist/consultations';
    }
    return null;
  }

  const isMemberViolation =
    titleLower.includes('vi phạm hội viên') || contentUpper.includes('HVVP-');

  if (isMemberViolation) {
    if (isDeskReceptionist || (isAdmin && pathname.includes('/receptionist'))) {
      return '/receptionist/member-violations';
    }
    if (isAdmin) {
      return '/admin/violations?tab=member';
    }
    return null;
  }

  const isTrainerCertificate =
    titleLower.includes('chứng chỉ pt') ||
    titleLower.includes('chứng chỉ huấn luyện viên') ||
    titleLower.includes('chứng chỉ');

  if (isTrainerCertificate) {
    if (isTrainer) return '/trainer/certificates';
    if (isAdmin) return '/admin/trainer-certificates';
    return null;
  }

  if (titleLower.includes('kpi')) {
    if (isTrainer) return '/trainer/my-kpi';
    if (isPersonalReceptionist) return '/receptionist/my-kpi';
    if (isAdmin) return '/admin/kpi';
    return null;
  }

  if (titleLower.includes('vi phạm')) {
    if (isTrainer) return '/trainer/my-violations';
    if (isPersonalReceptionist) return '/receptionist/my-violations';
    if (isAdmin) return '/admin/violations';
    return null;
  }

  if (
    type === 'PAYROLL' &&
    (titleLower.includes('phiếu lương') ||
      titleLower.includes('kỳ lương') ||
      titleLower.includes('bảng lương') ||
      titleLower.includes('thưởng'))
  ) {
    if (isTrainer) return '/trainer/my-payroll';
    if (isPersonalReceptionist) return '/receptionist/my-payroll';
    if (isAdmin) return '/admin/payroll';
    return null;
  }

  if (type === 'SCHEDULE') {
    if (isTrainer) return '/trainer/my-schedule';
    if (isPersonalReceptionist) return '/receptionist/my-schedule';
    if (isAdmin) return '/admin/schedules';
    return null;
  }

  if (type === 'PAYMENT') {
    if (isDeskReceptionist) return '/receptionist/contracts';
    if (isAdmin) return '/admin/finance';
    return null;
  }

  if (type === 'DOCUMENT') {
    if (isTrainer) return '/trainer/clients';
    if (isDeskReceptionist) return '/receptionist/contracts';
    if (isAdmin) return '/admin/contracts';
    return null;
  }

  return null;
}
