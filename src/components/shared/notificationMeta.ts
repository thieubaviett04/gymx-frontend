import type { NotificationItem, NotificationType } from '@/types/notification';

export interface NotificationCategoryMeta {
  label: string;
  badgeClass: string;
  iconBgClass: string;
  accentBarClass: string;
}

export const NOTIFICATION_CATEGORY_FILTERS: Array<{ value: string; label: string }> = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'CONSULTATION', label: 'Khách tư vấn' },
  { value: 'PAYMENT', label: 'Thanh toán' },
  { value: 'SCHEDULE', label: 'Lịch trực' },
  { value: 'DOCUMENT', label: 'Hồ sơ & Chứng từ' },
  { value: 'PAYROLL', label: 'Lương & KPI' },
  { value: 'SYSTEM', label: 'Hệ thống' },
];

export function getNotificationCategoryMeta(type?: NotificationType): NotificationCategoryMeta {
  switch ((type || '').toUpperCase()) {
    case 'CONSULTATION':
      return {
        label: 'Khách tư vấn',
        badgeClass: 'bg-teal-50 text-[#064343] border-teal-200/80',
        iconBgClass: 'bg-teal-100/80 text-[#064343]',
        accentBarClass: 'bg-[#064343]',
      };
    case 'PAYMENT':
      return {
        label: 'Thanh toán',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
        iconBgClass: 'bg-emerald-100/80 text-emerald-700',
        accentBarClass: 'bg-emerald-500',
      };
    case 'SCHEDULE':
      return {
        label: 'Lịch làm việc',
        badgeClass: 'bg-secondary/[0.08] text-secondary border-secondary/20',
        iconBgClass: 'bg-secondary/10 text-secondary',
        accentBarClass: 'bg-secondary',
      };
    case 'PAYROLL':
      return {
        label: 'Lương & Vi phạm',
        badgeClass: 'bg-amber-50 text-amber-700 border-amber-200/80',
        iconBgClass: 'bg-amber-100/80 text-amber-700',
        accentBarClass: 'bg-amber-500',
      };
    case 'DOCUMENT':
      return {
        label: 'Hồ sơ & Chứng từ',
        badgeClass: 'bg-sky-50 text-sky-700 border-sky-200/80',
        iconBgClass: 'bg-sky-100/80 text-sky-700',
        accentBarClass: 'bg-sky-500',
      };
    case 'SYSTEM':
    default:
      return {
        label: 'Hệ thống',
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
        iconBgClass: 'bg-slate-100 text-slate-700',
        accentBarClass: 'bg-slate-500',
      };
  }
}

export function splitActorAndAction(content?: string): {
  actorRole: string | null;
  actorName: string | null;
  detail: string;
} {
  const raw = (content || '').trim();
  const prefixes = ['Quản trị viên ', 'Lễ tân ', 'Huấn luyện viên ', 'HLV ', 'Hội viên ', 'Nhân sự ', 'Hệ thống:'];

  if (raw.startsWith('Hệ thống:')) {
    return {
      actorRole: 'Hệ thống',
      actorName: null,
      detail: raw.slice('Hệ thống:'.length).trim(),
    };
  }

  for (const prefix of prefixes) {
    if (raw.startsWith(prefix)) {
      const colonIdx = raw.indexOf(':');
      if (colonIdx > prefix.length && colonIdx < 80) {
        const actorFull = raw.slice(0, colonIdx).trim();
        const role = prefix.trim();
        const name = actorFull.slice(role.length).trim() || null;
        return {
          actorRole: role,
          actorName: name,
          detail: raw.slice(colonIdx + 1).trim(),
        };
      }
    }
  }

  return { actorRole: null, actorName: null, detail: raw };
}

export function formatNotificationDisplay(content?: string): string {
  let text = (content || '').replace(/\s+/g, ' ').trim();
  if (!text) return '';

  // 1. Đổi tiền tố "Tên (Vai trò)" -> chỉ giữ vai trò gọn (Quản trị viên, Lễ tân, Huấn luyện viên...)
  text = text.replace(
    /^[^()]{1,60}\s*\((Quản trị viên|Lễ tân|Huấn luyện viên|Hội viên|Nhân sự)\)/i,
    '$1',
  );
  text = text.replace(/^Hệ thống\s+hệ thống\b/i, 'Hệ thống');
  text = text.replace(
    /^Hệ thống\s+(hội viên|nhân viên|huấn luyện viên|lễ tân)\b/i,
    (_, role: string) => role.charAt(0).toUpperCase() + role.slice(1),
  );

  // 2. Bỏ các cụm mã kỹ thuật trong dấu ngoặc: (GYM), (HD-...), (HĐ ...), (INV-...), (NV...), (HV...), (Mã GD: ...)
  text = text.replace(
    /\s*\((?:(?:HĐ|HD|INV|GH|BL|CN|HUY|NV|HV|TV|PT|GYM|POS|VP|HVVP|Mã\s*GD)[A-Za-z0-9\-:\s]*|[A-Z0-9]{2,8}(?:-[A-Z0-9]+)*)\)/gi,
    '',
  );

  // 3. Chuyển các cụm trong ngoặc sang câu tự nhiên, không lồng ngoặc
  text = text.replace(/\s*\(\s*Lý do:\s*([^)]+?)\s*\)/gi, ' — lý do: $1');
  text = text.replace(/\s*\(\s*Phạt\s+([^)]+?)\s*\)/gi, ' — phạt $1');
  text = text.replace(/\s*\(\s*Chờ\s+([^)]+?)\s*\)/gi, ', chờ $1');
  text = text.replace(
    /\s*\(\s*(\d{2}\/\d{2}\/\d{4})\s*-\s*(\d{2}\/\d{2}\/\d{4})\s*\)/g,
    ' từ $1 đến $2',
  );
  text = text.replace(/\s*\(([^()]+)\)/g, (_, inner: string) => {
    const clean = inner.trim();
    return clean ? `, ${clean}` : '';
  });

  // 4. Lược bỏ mã phiếu / mã hợp đồng dài dư thừa sau danh từ nghiệp vụ
  text = text.replace(
    /\b(phiếu\s+(?:gia hạn|bảo lưu|chuyển nhượng|sang nhượng|hủy(?:\s+hợp đồng)?)|hợp đồng|hóa đơn(?:\s+thu|\s+thanh toán)?|phiếu\s+(?:thu|chi)|biên bản(?:\s+vi phạm)?|vé(?:\s+ngày)?)\s+(?:GH|BL|CN|HUY|HD|INV|PC|PT|VP|HVVP|POS|VN|TK)-[A-Za-z0-9\-]+(?:\s*-\s*)?/gi,
    '$1 ',
  );

  // 5. Dọn dấu câu & khoảng trắng
  text = text
    .replace(/([,;])\s*[,;]+/g, '$1')
    .replace(/\s+([.,;!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  if (text && !/[.!?…]$/.test(text)) {
    text = `${text}.`;
  }

  return text;
}

export function formatRelativeNotificationTime(dateString?: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '';

  const diffSeconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSeconds < 45) return 'Vừa xong';
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)} phút trước`;
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)} giờ trước`;
  if (diffSeconds < 604800) return `${Math.floor(diffSeconds / 86400)} ngày trước`;

  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatFullNotificationTime(dateString?: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function groupNotificationsByDay(
  items: NotificationItem[],
): Array<{ groupLabel: string; items: NotificationItem[] }> {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterdayStart = todayStart - 86400000;

  const groups: Record<string, NotificationItem[]> = {
    'Hôm nay': [],
    'Hôm qua': [],
    'Trước đó': [],
  };

  for (const item of items) {
    const t = new Date(item.createdDate).getTime();
    if (!Number.isNaN(t) && t >= todayStart) {
      groups['Hôm nay'].push(item);
    } else if (!Number.isNaN(t) && t >= yesterdayStart) {
      groups['Hôm qua'].push(item);
    } else {
      groups['Trước đó'].push(item);
    }
  }

  return (['Hôm nay', 'Hôm qua', 'Trước đó'] as const)
    .filter((label) => groups[label].length > 0)
    .map((groupLabel) => ({ groupLabel, items: groups[groupLabel] }));
}
