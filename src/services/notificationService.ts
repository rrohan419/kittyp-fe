import axiosInstance from '@/config/axionInstance';

export type NotificationType =
  | 'VACCINATION_DUE'
  | 'MISSED_NUTRITION_LOG'
  | 'FOOD_REMINDER'
  | 'APPOINTMENT_REMINDER';

export interface AppNotification {
  id: number | string;
  type: string;
  title: string;
  body: string;
  url?: string | null;
  petUuid?: string | null;
  sentAt: string;
  readAt?: string | null;
}

export interface NotificationPage {
  content: AppNotification[];
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first?: boolean;
  last?: boolean;
}

export interface NotificationPreference {
  channel: 'PUSH';
  type: NotificationType;
  petUuid: string | null;
  enabled: boolean;
}

interface AppEnvelope<T> {
  data: T;
  message?: string;
}

export const notificationKeys = {
  all: ['notifications'] as const,
  list: (page: number, size: number) =>
    [...notificationKeys.all, 'list', page, size] as const,
  unreadCount: () => [...notificationKeys.all, 'unread-count'] as const,
  preferences: (petUuid?: string | null) =>
    [...notificationKeys.all, 'preferences', petUuid ?? null] as const,
};

export async function fetchNotifications(params: {
  page?: number;
  size?: number;
  unreadOnly?: boolean;
} = {}): Promise<NotificationPage> {
  const response = await axiosInstance.get<AppEnvelope<NotificationPage>>(
    '/notifications',
    {
      params: {
        page: params.page ?? 0,
        size: params.size ?? 30,
        unreadOnly: params.unreadOnly,
      },
    }
  );
  return response.data.data;
}

export async function fetchUnreadNotificationCount(): Promise<number> {
  const response = await axiosInstance.get<AppEnvelope<{ count: number }>>(
    '/notifications/unread-count'
  );
  return response.data.data.count;
}

export async function markNotificationRead(id: AppNotification['id']): Promise<void> {
  await axiosInstance.patch(`/notifications/${encodeURIComponent(String(id))}/read`);
}

export async function markAllNotificationsRead(): Promise<void> {
  await axiosInstance.patch('/notifications/read-all');
}

export async function fetchNotificationPreferences(
  petUuid?: string | null
): Promise<NotificationPreference[]> {
  const response = await axiosInstance.get<AppEnvelope<NotificationPreference[]>>(
    '/notifications/preferences'
  );
  const preferences = response.data.data ?? [];
  return petUuid
    ? preferences.filter((preference) => preference.petUuid === petUuid)
    : preferences;
}

export async function updateNotificationPreferences(
  preferences: NotificationPreference[]
): Promise<NotificationPreference[]> {
  const response = await axiosInstance.put<AppEnvelope<NotificationPreference[]>>(
    '/notifications/preferences',
    preferences
  );
  return response.data.data ?? [];
}

export const NOTIFICATION_REFRESH_EVENT = 'kittyp-notification-refresh';

export function requestNotificationRefresh() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(NOTIFICATION_REFRESH_EVENT));
  }
}
