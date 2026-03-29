import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AuthState, AuthUser, Profile } from '@/types/auth.types'

interface AuthStore extends AuthState {
  setUser: (user: AuthUser | null) => void
  setProfile: (profile: Profile | null) => void
  setIsLoading: (loading: boolean) => void
  clear: () => void
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      profile: null,
      isLoading: true,

      setUser: (user) => set({ user }),
      setProfile: (profile) => set({ profile }),
      setIsLoading: (isLoading) => set({ isLoading }),
      clear: () => set({ user: null, profile: null, isLoading: false }),
    }),
    {
      name: 'baikal-auth',
      // 저장에서 isLoading 제외
      partialize: (state) => ({ user: state.user, profile: state.profile }),
    }
  )
)
