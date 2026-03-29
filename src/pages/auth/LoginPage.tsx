import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { BookOpenCheck, Eye, EyeOff } from 'lucide-react'
import { loginWithEmail } from '@/services/auth.service'
import { ROLE_DEFAULT_ROUTES } from '@/constants/roles'
import { Button } from '@/components/common/Button'
import { Input } from '@/components/common/Input'
import { DEMO_ACCOUNTS } from '@/mock/mockData'
import { USE_MOCK } from '@/lib/supabase'

const schema = z.object({
  email: z.string().email('올바른 이메일을 입력해주세요.'),
  password: z.string().min(6, '비밀번호는 6자 이상이어야 합니다.'),
})

type FormData = z.infer<typeof schema>

export default function LoginPage() {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const { register, handleSubmit, formState: { errors, isSubmitting }, setValue } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    try {
      setError('')
      const profile = await loginWithEmail(data.email, data.password)
      navigate(ROLE_DEFAULT_ROUTES[profile.role])
    } catch (e) {
      setError(e instanceof Error ? e.message : '로그인에 실패했습니다.')
    }
  }

  const handleDemoLogin = (email: string, password: string) => {
    setValue('email', email)
    setValue('password', password)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* 카드 */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
          {/* 로고 */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center">
              <BookOpenCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">베이칼 리터러시</h1>
              <p className="text-xs text-gray-400">AI 기반 문해력 개선 플랫폼</p>
            </div>
          </div>

          <h2 className="text-xl font-semibold text-gray-800 mb-6">로그인</h2>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Input
              id="email"
              label="이메일"
              type="email"
              placeholder="이메일을 입력하세요"
              autoComplete="username"
              error={errors.email?.message}
              {...register('email')}
            />

            <div className="relative">
              <Input
                id="password"
                label="비밀번호"
                type={showPassword ? 'text' : 'password'}
                placeholder="비밀번호를 입력하세요"
                autoComplete="current-password"
                error={errors.password?.message}
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-[34px] text-gray-400 hover:text-gray-600"
                aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {error && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <Button type="submit" fullWidth isLoading={isSubmitting} size="lg">
              로그인
            </Button>
          </form>

          {/* 데모 계정 (MOCK 모드일 때만 표시) */}
          {USE_MOCK && (
            <div className="mt-6 pt-5 border-t border-gray-100">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
                데모 계정으로 빠른 접속
              </p>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((account) => (
                  <button
                    key={account.email}
                    type="button"
                    onClick={() => handleDemoLogin(account.email, account.password)}
                    className="flex items-start text-left px-3 py-2 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-colors"
                  >
                    <div>
                      <p className="text-xs font-semibold text-gray-700">{account.name}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5 truncate">{account.email}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-gray-400 mt-4">
          © 2026 베이칼 스마트 리터러시. All rights reserved.
        </p>
      </div>
    </div>
  )
}
