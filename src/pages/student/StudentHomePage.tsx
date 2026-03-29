import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookOpen, ClipboardList, TrendingUp, Award, ChevronRight } from 'lucide-react'
import { Card, CardHeader } from '@/components/common/Card'
import { RiskBadge } from '@/components/common/Badge'
import { ScoreTrendLineChart } from '@/components/charts/ScoreTrendLineChart'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { useAuthStore } from '@/store/authStore'
import { getStudentById, getRiskScoreHistory } from '@/services/student.service'
import { getLearningContents } from '@/services/learning.service'
import { getDiagnosticTestsByGrade } from '@/services/diagnostic.service'
import { ROUTES } from '@/constants/routes'
import { mockStudents } from '@/mock/mockData'
import type { RiskScore, LearningContent, DiagnosticTest } from '@/types/database.types'
import type { StudentWithRisk } from '@/services/student.service'

export default function StudentHomePage() {
  const navigate = useNavigate()
  const profile = useAuthStore((s) => s.profile)
  const [student, setStudent] = useState<StudentWithRisk | null>(null)
  const [riskHistory, setRiskHistory] = useState<RiskScore[]>([])
  const [learningContents, setLearningContents] = useState<LearningContent[]>([])
  const [diagnosticTest, setDiagnosticTest] = useState<DiagnosticTest | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile) return
    const load = async () => {
      try {
        // profile_id 로 student row 찾기
        const studentRow = mockStudents.find((s) => s.profile_id === profile.id)
        if (!studentRow) return

        const [s, history, contents, tests] = await Promise.all([
          getStudentById(studentRow.id),
          getRiskScoreHistory(studentRow.id),
          getLearningContents(studentRow.grade),
          getDiagnosticTestsByGrade(studentRow.grade),
        ])

        setStudent(s)
        setRiskHistory(history)
        setLearningContents(contents.slice(0, 3))
        setDiagnosticTest(tests[0] ?? null)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [profile])

  if (loading) return <LoadingSpinner />
  if (!student) return <div className="p-6 text-gray-500">학생 정보를 찾을 수 없습니다.</div>

  const latestScore = student.latestRiskScore
  const trendData = riskHistory.map((rs) => ({
    date: rs.calculated_at.slice(0, 10),
    score: rs.total_risk_score,
  }))

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      {/* 인사말 */}
      <div>
        <h2 className="text-xl font-bold text-gray-900">
          안녕하세요, {profile?.full_name}님! 👋
        </h2>
        <p className="text-sm text-gray-500 mt-1">{student.grade}학년 · 오늘도 함께 공부해요.</p>
      </div>

      {/* 내 위험도 카드 */}
      {latestScore && (
        <Card className="border-l-4" style={{ borderLeftColor: latestScore.risk_level === 'danger' ? '#dc2626' : latestScore.risk_level === 'attention' ? '#d97706' : '#16a34a' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 mb-1">내 문해력 점수</p>
              <div className="flex items-center gap-3">
                <span className="text-4xl font-bold text-gray-800">{latestScore.total_risk_score}</span>
                <span className="text-gray-400 text-lg">/100</span>
                <RiskBadge level={latestScore.risk_level} />
              </div>
              <p className="text-xs text-gray-400 mt-2">
                마지막 측정: {latestScore.calculated_at.slice(0, 10)}
              </p>
            </div>
            <Award className="w-12 h-12 text-blue-200" />
          </div>

          {/* 세부 점수 */}
          <div className="grid grid-cols-3 gap-4 mt-5 pt-4 border-t border-gray-100">
            {[
              { label: '읽기 정확도', value: latestScore.reading_accuracy_score },
              { label: '이해력', value: latestScore.comprehension_score },
              { label: '학습 완료율', value: latestScore.learning_completion_rate },
            ].map((item) => (
              <div key={item.label} className="text-center">
                <p className="text-lg font-bold text-gray-700">{item.value}</p>
                <p className="text-xs text-gray-400">{item.label}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* 점수 추이 */}
      {trendData.length > 1 && (
        <Card>
          <CardHeader title="점수 변화 추이" subtitle="날짜별 총합위험도 점수" />
          <ScoreTrendLineChart data={trendData} />
        </Card>
      )}

      {/* 오늘의 학습 */}
      <Card>
        <CardHeader
          title="추천 학습"
          subtitle="나에게 맞는 학습 콘텐츠"
          action={
            <button
              onClick={() => navigate(ROUTES.student.learning)}
              className="text-xs text-blue-600 hover:underline flex items-center gap-1"
            >
              전체보기 <ChevronRight className="w-3 h-3" />
            </button>
          }
        />
        <div className="space-y-3">
          {learningContents.length === 0 ? (
            <p className="text-sm text-gray-400">학습 콘텐츠가 없습니다.</p>
          ) : (
            learningContents.map((lc) => (
              <button
                key={lc.id}
                onClick={() => navigate(ROUTES.student.learningSession.replace(':contentId', lc.id))}
                className="w-full flex items-center gap-4 p-3 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-colors text-left"
              >
                <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <BookOpen className="w-5 h-5 text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{lc.title}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    난이도 {lc.difficulty_level} · {(lc.skill_focus as string[]).join(', ')}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
              </button>
            ))
          )}
        </div>
      </Card>

      {/* 진단검사 */}
      {diagnosticTest && (
        <Card className="bg-gradient-to-r from-blue-600 to-indigo-600 border-0">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-xs mb-1">진단검사</p>
              <h3 className="text-white font-bold text-base">{diagnosticTest.title}</h3>
              <p className="text-blue-200 text-sm mt-1">내 수준을 정확히 파악해보세요</p>
            </div>
            <ClipboardList className="w-8 h-8 text-blue-300 flex-shrink-0" />
          </div>
          <button
            onClick={() => navigate(ROUTES.student.diagnosticTest.replace(':testId', diagnosticTest.id))}
            className="mt-4 w-full py-2.5 rounded-lg bg-white text-blue-600 text-sm font-semibold hover:bg-blue-50 transition-colors"
          >
            검사 시작하기 →
          </button>
        </Card>
      )}

      {/* 통계 미니 */}
      <div className="grid grid-cols-2 gap-4">
        <Card className="text-center">
          <TrendingUp className="w-6 h-6 text-blue-400 mx-auto mb-2" />
          <p className="text-2xl font-bold text-gray-800">{riskHistory.length}</p>
          <p className="text-xs text-gray-400 mt-1">누적 측정 횟수</p>
        </Card>
        <Card className="text-center">
          <BookOpen className="w-6 h-6 text-green-400 mx-auto mb-2" />
          <p className="text-2xl font-bold text-gray-800">{learningContents.length}</p>
          <p className="text-xs text-gray-400 mt-1">학습 가능 콘텐츠</p>
        </Card>
      </div>
    </div>
  )
}
