import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { ROUTES } from '@/constants/routes'
import type { UserRole } from '@/types/auth.types'

interface ProtectedRouteProps {
  allowedRoles?: UserRole[]
}

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { user, profile, isLoading } = useAuthStore()

  if (isLoading) {
    return <LoadingSpinner fullScreen message="인증 확인 중..." />
  }

  if (!user || !profile) {
    return <Navigate to={ROUTES.auth.login} replace />
  }

  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    // 권한 없는 역할은 자신의 기본 홈으로 리다이렉트
    const roleHome: Record<UserRole, string> = {
      student: ROUTES.student.home,
      teacher: ROUTES.teacher.dashboard,
      school_admin: ROUTES.schoolAdmin.dashboard,
      education_office_admin: ROUTES.eduOffice.dashboard,
    }
    return <Navigate to={roleHome[profile.role]} replace />
  }

  return <Outlet />
}
