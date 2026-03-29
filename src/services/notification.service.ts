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

/**
 * 위험도 등급 변경 시 담당 교사에게 알림 생성
 * recipientId: 담당 교사의 profile_id
 */
export async function createRiskAlert(params: {
  recipientId: string
  studentId: string
  studentName: string
  prevLevel: string
  newLevel: string
}): Promise<void> {
  const { recipientId, studentId, studentName, prevLevel, newLevel } = params
  const levelLabel: Record<string, string> = { normal: '정상', attention: '관심', danger: '위험' }

  const notification: Omit<Notification, 'id' | 'created_at'> = {
    recipient_id: recipientId,
    sender_id: null,
    title: `위험도 변경 알림 — ${studentName}`,
    message: `${studentName} 학생의 위험도가 [${levelLabel[prevLevel]}] → [${levelLabel[newLevel]}] 로 변경되었습니다.`,
    type: 'risk_alert',
    related_student_id: studentId,
    is_read: false,
  }

  if (USE_MOCK) {
    mockNotifications.unshift({
      id: `notif-${Date.now()}`,
      created_at: new Date().toISOString(),
      ...notification,
    })
    useNotificationStore.getState().setNotifications([
      { id: `notif-${Date.now()}`, created_at: new Date().toISOString(), ...notification },
      ...useNotificationStore.getState().notifications,
    ])
    return
  }

  const { data } = await supabase
    .from('notifications')
    .insert(notification)
    .select()
    .single()

  if (data) {
    useNotificationStore.getState().setNotifications([
      data as Notification,
      ...useNotificationStore.getState().notifications,
    ])
  }
}
