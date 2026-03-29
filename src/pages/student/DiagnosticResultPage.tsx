import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CheckCircle, XCircle, Home, RotateCcw, BookOpen } from 'lucide-react'
import { Card } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { RiskBadge } from '@/components/common/Badge'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { ROUTES } from '@/constants/routes'
import { useAuthStore } from '@/store/authStore'
import { getStudentByProfileId, getDiagnosticAttempts } from '@/services/student.service'
import type { RiskLevel } from '@/types/common.types'

export default function DiagnosticResultPage() {
  const { testId } = useParams<{ testId: string }>()
  const navigate = useNavigate()
  const profile = useAuthStore((s) => s.profile)
  const [score, setScore] = useState<number | null>(null)
  const [riskLevel, setRiskLevel] = useState<RiskLevel>('normal')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile) return
    const load = async () => {
      try {
        const studentRow = await getStudentByProfileId(profile.id)
        if (!studentRow) return
        const attempts = await getDiagnosticAttempts(studentRow.id)
        const last = attempts.find((a) => !testId || a.test_id === testId) ?? attempts[0]
        const s = last?.total_score ?? 0
        setScore(s)
        setRiskLevel(s >= 85 ? 'normal' : s >= 60 ? 'attention' : 'danger')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [profile, testId])

  const feedback =
    riskLevel === 'normal'
      ? '훌륭해요! 읽기 능력이 우수합니다. 계속 유지하세요.'
      : riskLevel === 'attention'
      ? '조금 더 연습이 필요해요. 추천 학습으로 실력을 키워보세요!'
      : '선생님과 함께 집중 지도를 받아볼게요. 함께하면 반드시 나아집니다!'

  if (loading) return <LoadingSpinner />
  if (score === null) return <div className="p-6 text-gray-500">결과를 불러올 수 없습니다.</div>

  return (
    <div className="p-6 max-w-lg mx-auto text-center">
      {/* 결과 아이콘 */}
      <div className="flex items-center justify-center mb-6">
        {riskLevel === 'normal' ? (
          <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center">
            <CheckCircle className="w-10 h-10 text-green-500" />
          </div>
        ) : riskLevel === 'attention' ? (
          <div className="w-20 h-20 rounded-full bg-amber-100 flex items-center justify-center">
            <CheckCircle className="w-10 h-10 text-amber-500" />
          </div>
        ) : (
          <div className="w-20 h-20 rounded-full bg-red-100 flex items-center justify-center">
            <XCircle className="w-10 h-10 text-red-500" />
          </div>
        )}
      </div>

      <h2 className="text-xl font-bold text-gray-900 mb-2">진단 완료!</h2>
      <p className="text-gray-500 text-sm mb-6">{feedback}</p>

      {/* 점수 카드 */}
      <Card className="mb-6">
        <div className="flex items-center justify-center gap-4">
          <div>
            <p className="text-5xl font-bold text-gray-900">{score}</p>
            <p className="text-gray-400 text-sm mt-1">/ 100점</p>
          </div>
          <RiskBadge level={riskLevel} className="text-base px-4 py-1.5" />
        </div>
      </Card>

      {/* 버튼 */}
      <div className="space-y-3">
        <Button
          fullWidth
          onClick={() => navigate(ROUTES.student.learning)}
          variant="primary"
          size="lg"
        >
          <BookOpen className="w-4 h-4" /> 추천 학습 시작하기
        </Button>
        <Button
          fullWidth
          onClick={() => navigate(ROUTES.student.diagnostic)}
          variant="outline"
        >
          <RotateCcw className="w-4 h-4" /> 다시 검사하기
        </Button>
        <Button
          fullWidth
          onClick={() => navigate(ROUTES.student.home)}
          variant="ghost"
        >
          <Home className="w-4 h-4" /> 홈으로
        </Button>
      </div>
    </div>
  )
}
