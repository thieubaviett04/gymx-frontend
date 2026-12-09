import apiClient from '@/lib/api/core/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type {
  NotificationItem,
  NotificationListParams,
  PagedNotificationsResult,
} from '@/types/notification';

interface ApiSuccessEnvelope<T> {
  success?: boolean;
  data?: T;
  message?: string;
}

function unwrapData<T>(raw: ApiSuccessEnvelope<T> | T): T {
  if (raw && typeof raw === 'object' && 'data' in raw && raw.data !== undefined) {
    return raw.data;
  }
  return raw as T;
}

export const notificationService = {
  getNotifications: async (params: NotificationListParams = {}): Promise<PagedNotificationsResult> => {
    const queryParams: Record<string, string | number | boolean> = {
      pageIndex: params.pageIndex ?? 1,
      pageSize: params.pageSize ?? 20,
    };
    if (typeof params.isRead === 'boolean') {
      queryParams.isRead = params.isRead;
    }
    if (params.type && params.type !== 'ALL') {
      queryParams.type = params.type;
    }

    const res = await apiClient.get<unknown, ApiSuccessEnvelope<PagedNotificationsResult> | PagedNotificationsResult>(
      ENDPOINTS.notifications.list,
      { params: queryParams },
    );
    return unwrapData(res);
  },

  getUnreadCount: async (): Promise<number> => {
    const res = await apiClient.get<
      unknown,
      ApiSuccessEnvelope<{ count?: number }> | { count?: number }
    >(ENDPOINTS.notifications.unreadCount);
    const data = unwrapData(res);
    return Number(data?.count ?? 0);
  },

  markAsRead: async (id: string): Promise<void> => {
    await apiClient.patch(ENDPOINTS.notifications.markRead(id));
  },

  markAllAsRead: async (): Promise<void> => {
    await apiClient.patch(ENDPOINTS.notifications.markAllRead);
  },

  deleteNotification: async (id: string): Promise<void> => {
    await apiClient.delete(ENDPOINTS.notifications.delete(id));
  },

  sendTestNotification: async (payload: {
    title: string;
    content: string;
    notificationType?: string;
  }): Promise<NotificationItem> => {
    const res = await apiClient.post<unknown, ApiSuccessEnvelope<NotificationItem> | NotificationItem>(
      ENDPOINTS.notifications.testSend,
      payload,
    );
    return unwrapData(res);
  },
};

export default notificationService;
