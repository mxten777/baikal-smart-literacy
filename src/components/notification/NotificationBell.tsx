import { Bell } from 'lucide-react'
import { useState, useRef, useEffect } from 'react'
import { clsx } from 'clsx'
import { useNotificationStore } from '@/store/notificationStore'
import { markNotificationRead, markAllNotificationsRead } from '@/services/notification.service'
import { useAuthStore } from '@/store/authStore'

export function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const { notifications, unreadCount } = useNotificationStore()
  const profile = useAuthStore((s) => s.profile)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleMarkRead = async (id: string) => {
    await markNotificationRead(id)
  }

  const handleMarkAll = async () => {
    if (profile?.id) {
      await markAllNotificationsRead(profile.id)
    }
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setIsOpen((o) => !o)}
        className="relative p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
        aria-label={`알림 ${unreadCount > 0 ? `${unreadCount}개 미읽음` : ''}`}
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl border border-gray-200 shadow-lg z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <span className="text-sm font-semibold text-gray-800">알림</span>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAll}
                className="text-xs text-blue-600 hover:underline"
              >
                모두 읽음
              </button>
            )}
          </div>

          <ul className="max-h-80 overflow-y-auto divide-y divide-gray-50">
            {notifications.length === 0 ? (
              <li className="py-8 text-center text-sm text-gray-400">알림이 없습니다.</li>
            ) : (
              notifications.map((n) => (
                <li
                  key={n.id}
                  onClick={() => handleMarkRead(n.id)}
                  className={clsx(
                    'px-4 py-3 cursor-pointer hover:bg-gray-50 transition-colors',
                    !n.is_read && 'bg-blue-50/40'
                  )}
                >
                  <div className="flex items-start gap-2">
                    {!n.is_read && (
                      <span className="mt-1.5 flex-shrink-0 w-1.5 h-1.5 rounded-full bg-blue-500" />
                    )}
                    <div className={clsx(!n.is_read ? '' : 'ml-3.5')}>
                      <p className="text-xs font-semibold text-gray-700">{n.title}</p>
                      <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{n.message}</p>
                      <p className="text-[10px] text-gray-400 mt-1">
                        {new Date(n.created_at).toLocaleDateString('ko-KR')}
                      </p>
                    </div>
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  )
}
