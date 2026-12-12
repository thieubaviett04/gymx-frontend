export type NotificationType =
  | 'SCHEDULE'
  | 'PAYMENT'
  | 'PAYROLL'
  | 'DOCUMENT'
  | 'CONSULTATION'
  | 'SYSTEM'
  | string;

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  content: string;
  notificationType: NotificationType;
  isRead: boolean;
  readAt?: string | null;
  createdDate: string;
}

export interface PagedNotificationsResult {
  items: NotificationItem[];
  totalCount: number;
  pageIndex: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface NotificationListParams {
  isRead?: boolean;
  type?: string;
  pageIndex?: number;
  pageSize?: number;
}
