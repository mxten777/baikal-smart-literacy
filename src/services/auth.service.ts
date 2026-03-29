import { supabase, USE_MOCK } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { DEMO_ACCOUNTS, mockProfiles } from '@/mock/mockData'
import type { Profile } from '@/types/auth.types'

// ============================================================
// auth.service.ts
// ============================================================
// [MOCK 모드]  : DEMO_ACCOUNTS 목록에서 이메일/비밀번호 비교
// [REAL 모드]  : supabase.auth.signInWithPassword + profiles 테이블 조회
// ============================================================

export async function loginWithEmail(email: string, password: string): Promise<Profile> {
  if (USE_MOCK) {
    // ── MOCK 로직 ──────────────────────────────────────────
    const account = DEMO_ACCOUNTS.find(
      (a) => a.email.toLowerCase() === email.toLowerCase() && a.password === password
    )
    if (!account) throw new Error('이메일 또는 비밀번호가 올바르지 않습니다.')

    const profile = mockProfiles.find((p) => p.id === account.profileId)
    if (!profile) throw new Error('프로필 정보를 찾을 수 없습니다.')

    // mock 유저 객체 주입
    useAuthStore.getState().setUser({
      id: account.profileId,
      email: account.email,
    })
    useAuthStore.getState().setProfile(profile)
    return profile
    // ── END MOCK ──────────────────────────────────────────
  }

  // ── REAL Supabase 로직 ────────────────────────────────────
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ email, password })
  if (authError) throw new Error(authError.message)
  if (!authData.user) throw new Error('로그인에 실패했습니다.')

  const { data: profileData, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authData.user.id)
    .single()

  if (profileError) {
    console.error('[auth] profileError:', profileError)
    throw new Error(`프로필 정보를 불러오지 못했습니다. (${profileError.message})`)
  }

  useAuthStore.getState().setUser({ id: authData.user.id, email: authData.user.email ?? '' })
  useAuthStore.getState().setProfile(profileData as Profile)
  return profileData as Profile
  // ── END REAL ──────────────────────────────────────────────
}

export async function logout(): Promise<void> {
  if (!USE_MOCK) {
    await supabase.auth.signOut()
  }
  useAuthStore.getState().clear()
}

export async function initializeAuth(): Promise<void> {
  useAuthStore.getState().setIsLoading(true)

  if (USE_MOCK) {
    useAuthStore.getState().setIsLoading(false)
    return
  }

  // ── REAL ──
  const { data: { session } } = await supabase.auth.getSession()
  if (session?.user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .single()

    useAuthStore.getState().setUser({ id: session.user.id, email: session.user.email ?? '' })
    useAuthStore.getState().setProfile(profile as Profile | null)
  }

  useAuthStore.getState().setIsLoading(false)

  // 세션 바뀍 이벤트 수신 (토귰 만료 / 다른 탭 로그아웃 동기화)
  supabase.auth.onAuthStateChange((event, changedSession) => {
    if (event === 'SIGNED_OUT' || !changedSession) {
      useAuthStore.getState().clear()
    } else if (event === 'TOKEN_REFRESHED' && changedSession.user) {
      useAuthStore.getState().setUser({
        id: changedSession.user.id,
        email: changedSession.user.email ?? '',
      })
    }
  })
}
