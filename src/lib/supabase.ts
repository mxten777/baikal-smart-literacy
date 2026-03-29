import { createClient } from '@supabase/supabase-js'

// ============================================================
// Supabase 클라이언트
// VITE_USE_MOCK=true 환경에서는 이 클라이언트가 실제 호출되지 않습니다.
// 서비스 레이어에서 USE_MOCK 플래그를 통해 분기됩니다.
// ============================================================

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

// 환경변수가 없어도 mock 모드에서는 URL이 호출되지 않습니다.
const FALLBACK_URL = 'https://placeholder.supabase.co'
const FALLBACK_KEY = 'placeholder-anon-key'

export const supabase = createClient(
  supabaseUrl || FALLBACK_URL,
  supabaseAnonKey || FALLBACK_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  }
)

// mock 모드 여부 (VITE_USE_MOCK=true 일 때)
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'
