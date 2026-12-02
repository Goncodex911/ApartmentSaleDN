import { apiClient } from './client.js';

export interface AppNotification {
  _id: string;
  type: 'NEW_CHAT_LEAD' | 'APARTMENT_MATCH' | 'LISTING_SUBMITTED' | 'LISTING_APPROVED' | 'LISTING_REJECTED' | 'LEASE_EXPIRING' | 'LISTING_FLAGGED' | 'SOURCE_AVAILABLE_AGAIN' | 'LEAD_DEPOSITED' | 'SESSION_REVOKED' | 'SECURITY_ALERT' | 'SERVICE_INCIDENT' | 'ANNOUNCEMENT' | 'TELEGRAM_DISCONNECTED' | 'MISSING_INFO_DIGEST' | 'MISSING_INFO_SUGGESTED' | 'APPOINTMENT_REMINDER';
  title: string;
  body: string;
  leadId?: string;
  apartmentId?: string;
  readAt?: string;
  createdAt: string;
}

// Thông báo trong app (Story 6.2, 6.3)
export const notificationApi = {
  list: async (): Promise<{ items: AppNotification[]; unreadCount: number }> => {
    const res = await apiClient.get('/notifications');
    return res.data.data;
  },
  markRead: (id: string) => apiClient.patch(`/notifications/${id}/read`),
  markAllRead: () => apiClient.patch('/notifications/read-all'),
  // Web Push nhắc lịch hẹn (Story 27.3): khóa công khai lấy từ máy chủ, frontend không cần biến môi trường
  pushKey: async (): Promise<{ enabled: boolean; publicKey: string | null }> => (await apiClient.get('/notifications/push-key')).data.data,
  pushSubscribe: (subscription: PushSubscriptionJSON) => apiClient.post('/notifications/push-subscribe', subscription),
  pushUnsubscribe: (endpoint: string) => apiClient.delete('/notifications/push-subscribe', { data: { endpoint } }),
  pushTest: async (): Promise<{ delivered: number }> => (await apiClient.post('/notifications/push-test')).data.data,
};
