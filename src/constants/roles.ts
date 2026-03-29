import type { UserRole } from '@/types/auth.types'

export const ROLE_LABELS: Record<UserRole, string> = {
  student: '학생',
  teacher: '교사',
  school_admin: '학교 관리자',
  education_office_admin: '교육청 관리자',
}

// 역할별 기본 이동 경로
export const ROLE_DEFAULT_ROUTES: Record<UserRole, string> = {
  student: '/student/home',
  teacher: '/teacher/dashboard',
  school_admin: '/school-admin/dashboard',
  education_office_admin: '/edu-office/dashboard',
}
