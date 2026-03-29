import { useLocation, useNavigate } from 'react-router-dom'
import { clsx } from 'clsx'
import {
  LayoutDashboard,
  BookOpen,
  ClipboardList,
  Users,
  BarChart3,
  Building2,
  GraduationCap,
  LogOut,
  BookOpenCheck,
} from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { logout } from '@/services/auth.service'
import { ROUTES } from '@/constants/routes'
import type { UserRole } from '@/types/auth.types'

interface NavItem {
  label: string
  path: string
  icon: React.ElementType
}

const NAV_ITEMS: Record<UserRole, NavItem[]> = {
  student: [
    { label: '홈', path: ROUTES.student.home, icon: LayoutDashboard },
    { label: '학습하기', path: ROUTES.student.learning, icon: BookOpen },
    { label: '진단검사', path: ROUTES.student.diagnostic, icon: ClipboardList },
  ],
  teacher: [
    { label: '대시보드', path: ROUTES.teacher.dashboard, icon: LayoutDashboard },
    { label: '학생 목록', path: ROUTES.teacher.students, icon: Users },
    { label: '학급 관리', path: ROUTES.teacher.classes, icon: GraduationCap },
  ],
  school_admin: [
    { label: '학교 대시보드', path: ROUTES.schoolAdmin.dashboard, icon: LayoutDashboard },
    { label: '교사 관리', path: ROUTES.schoolAdmin.teachers, icon: Users },
    { label: '학생 관리', path: ROUTES.schoolAdmin.students, icon: GraduationCap },
    { label: '리포트', path: ROUTES.schoolAdmin.reports, icon: BarChart3 },
  ],
  education_office_admin: [
    { label: '교육청 현황', path: ROUTES.eduOffice.dashboard, icon: LayoutDashboard },
    { label: '학교 관리', path: ROUTES.eduOffice.schools, icon: Building2 },
    { label: '통계/리포트', path: ROUTES.eduOffice.reports, icon: BarChart3 },
  ],
}

const ROLE_LABEL: Record<UserRole, string> = {
  student: '학생',
  teacher: '교사',
  school_admin: '학교 관리자',
  education_office_admin: '교육청 관리자',
}

export function Sidebar({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const location = useLocation()
  const navigate = useNavigate()
  const profile = useAuthStore((s) => s.profile)

  const role = profile?.role
  const navItems = role ? NAV_ITEMS[role] : []

  const handleLogout = async () => {
    await logout()
    navigate(ROUTES.auth.login)
  }

  const handleNav = (path: string) => {
    navigate(path)
    onClose()
  }

  return (
    <aside
      className={clsx(
        'fixed lg:static inset-y-0 left-0 z-30 w-60 flex-shrink-0 h-screen',
        'bg-white border-r border-gray-200 flex flex-col',
        'transition-transform duration-300 ease-in-out',
        'lg:translate-x-0',
        isOpen ? 'translate-x-0' : '-translate-x-full'
      )}
    >
      {/* 로고 */}
      <div className="px-5 py-5 border-b border-gray-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
            <BookOpenCheck className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900 leading-none">베이칼 리터러시</p>
            <p className="text-[10px] text-gray-400 mt-0.5">문해력 개선 플랫폼</p>
          </div>
        </div>
      </div>

      {/* 프로필 */}
      <div className="px-4 py-4 border-b border-gray-100">
        <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center mb-2">
          <span className="text-blue-600 font-semibold text-sm">
            {profile?.full_name?.[0] ?? '?'}
          </span>
        </div>
        <p className="text-sm font-semibold text-gray-800 truncate">{profile?.full_name ?? '사용자'}</p>
        <p className="text-xs text-gray-400 mt-0.5">{role ? ROLE_LABEL[role] : ''}</p>
      </div>

      {/* 네비게이션 */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const active = location.pathname === item.path ||
              (item.path !== '/' && location.pathname.startsWith(item.path))
            return (
              <li key={item.path}>
                <button
                  onClick={() => handleNav(item.path)}
                  className={clsx('nav-item w-full', active && 'active')}
                >
                  <item.icon className="w-4 h-4 flex-shrink-0" />
                  {item.label}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* 로그아웃 */}
      <div className="px-3 py-3 border-t border-gray-100">
        <button
          onClick={handleLogout}
          className="nav-item w-full text-red-500 hover:bg-red-50 hover:text-red-600"
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          로그아웃
        </button>
      </div>
    </aside>
  )
}
