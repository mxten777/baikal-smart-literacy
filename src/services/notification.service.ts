import { supabase, USE_MOCK } from '@/lib/supabase'
import { mockNotifications } from '@/mock/mockData'
import type { Notification } from '@/types/database.types'
import { useNotificationStore } from '@/store/notificationStore'

// ============================================================
// notification.service.ts
// ============================================================

/** 수신자별 알림 목록 로드 */
export async function fetchNotifications(recipientId: string): Promise<void> {
  let notifications: Notification[]

  if (USE_MOCK) {
    notifications = mockNotifications.filter((n) => n.recipient_id === recipientId)
  } else {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('recipient_id', recipientId)
      .order('created_at', { ascending: false })
      .limit(50)

    if (error) throw new Error(error.message)
    notifications = (data as Notification[]) ?? []
  }

  useNotificationStore.getState().setNotifications(notifications)
}

/** 알림 읽음 처리 */
export async function markNotificationRead(notificationId: string): Promise<void> {
  useNotificationStore.getState().markAsRead(notificationId)

  if (USE_MOCK) return

  await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)
}

/** 전체 읽음 */
export async function markAllNotificationsRead(recipientId: string): Promise<void> {
  useNotificationStore.getState().markAllAsRead()

  if (USE_MOCK) return

  await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('recipient_id', recipientId)
    .eq('is_read', false)
}
