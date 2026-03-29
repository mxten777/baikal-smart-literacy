// ============================================================
// 사용자 역할 타입
// ============================================================
export type UserRole =
  | 'student'
  | 'teacher'
  | 'school_admin'
  | 'education_office_admin'

// ============================================================
// auth.users와 연결되는 profiles 테이블 타입
// ============================================================
export interface Profile {
  id: string
  role: UserRole
  full_name: string
  email: string
  school_id: string | null
  education_office_id: string | null
  avatar_url: string | null
  created_at: string
  updated_at: string
}

// ============================================================
// 인증 상태 (Zustand store에서 사용)
// ============================================================
export interface AuthUser {
  id: string
  email: string
}

export interface AuthState {
  user: AuthUser | null
  profile: Profile | null
  isLoading: boolean
}
