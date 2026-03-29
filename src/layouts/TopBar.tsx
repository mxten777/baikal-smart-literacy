import { Menu } from 'lucide-react'
import { NotificationBell } from '@/components/notification/NotificationBell'
import { useAuthStore } from '@/store/authStore'

interface TopBarProps {
  title?: string
  onMenuClick?: () => void
}

export function TopBar({ title, onMenuClick }: TopBarProps) {
  const profile = useAuthStore((s) => s.profile)

  return (
    <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:px-5 flex-shrink-0">
      <div className="flex items-center gap-3">
        {/* 모바일 햄버거 버튼 */}
        <button
          className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 lg:hidden"
          onClick={onMenuClick}
        >
          <Menu className="w-5 h-5" />
        </button>
        {title && <h1 className="text-base font-semibold text-gray-700">{title}</h1>}
      </div>

      <div className="flex items-center gap-2">
        <NotificationBell />
        <div className="flex items-center gap-2 pl-2 border-l border-gray-200">
          <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center">
            <span className="text-blue-600 font-semibold text-xs">
              {profile?.full_name?.[0] ?? '?'}
            </span>
          </div>
          <span className="text-sm text-gray-600 hidden sm:block">{profile?.full_name}</span>
        </div>
      </div>
    </header>
  )
}
