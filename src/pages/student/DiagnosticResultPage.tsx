import { useNavigate, useParams } from 'react-router-dom'
import { CheckCircle, XCircle, Home, RotateCcw, BookOpen } from 'lucide-react'
import { Card } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { RiskBadge } from '@/components/common/Badge'
import { ROUTES } from '@/constants/routes'
import { mockDiagnosticAttempts } from '@/mock/mockData'
import { computeRiskLevel } from '@/utils/scoreCalculator'
import { useAuthStore } from '@/store/authStore'
import { mockStudents } from '@/mock/mockData'

export default function DiagnosticResultPage() {
  const { testId } = useParams<{ testId: string }>()
  const navigate = useNavigate()
  const profile = useAuthStore((s) => s.profile)
  const studentRow = mockStudents.find((s) => s.profile_id === profile?.id)

  const lastAttempt = mockDiagnosticAttempts
    .filter((a) => a.student_id === studentRow?.id && (!testId || a.test_id === testId))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0]

  const score = lastAttempt?.total_score ?? 0
  const riskLevel = score >= 85 ? 'normal' : score >= 60 ? 'attention' : 'danger'

  const feedback =
    riskLevel === 'normal'
      ? '훌륭해요! 읽기 능력이 우수합니다. 계속 유지하세요.'
      : riskLevel === 'attention'
      ? '조금 더 연습이 필요해요. 추천 학습으로 실력을 키워보세요!'
      : '선생님과 함께 집중 지도를 받아볼게요. 함께하면 반드시 나아집니다!'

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
