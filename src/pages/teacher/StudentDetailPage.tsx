import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, User, Calendar, BarChart2, BookOpen } from 'lucide-react'
import { Card, CardHeader } from '@/components/common/Card'
import { RiskBadge } from '@/components/common/Badge'
import { ScoreTrendLineChart } from '@/components/charts/ScoreTrendLineChart'
import { StudentRadarChart } from '@/components/charts/StudentRadarChart'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { getStudentById, getRiskScoreHistory, getLearningSessions } from '@/services/student.service'
import type { StudentWithRisk } from '@/services/student.service'
import type { RiskScore, LearningSession } from '@/types/database.types'
import { ERROR_CATEGORY_LABELS } from '@/constants/riskLevels'

export default function StudentDetailPage() {
  const { studentId } = useParams<{ studentId: string }>()
  const navigate = useNavigate()

  const [student, setStudent] = useState<StudentWithRisk | null>(null)
  const [riskHistory, setRiskHistory] = useState<RiskScore[]>([])
  const [sessions, setSessions] = useState<LearningSession[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!studentId) return
    const load = async () => {
      try {
        const [s, history, ls] = await Promise.all([
          getStudentById(studentId),
          getRiskScoreHistory(studentId),
          getLearningSessions(studentId),
        ])
        setStudent(s)
        setRiskHistory(history)
        setSessions(ls)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [studentId])

  if (loading) return <LoadingSpinner />
  if (!student) return <div className="p-6 text-gray-500">학생 정보를 찾을 수 없습니다.</div>

  const rs = student.latestRiskScore
  const trendData = riskHistory.map((r) => ({ date: r.calculated_at.slice(0, 10), score: r.total_risk_score }))

  // 레이더 차트 데이터
  const radarData = rs
    ? [
        { skill: '읽기정확도', score: rs.reading_accuracy_score },
        { skill: '이해력', score: rs.comprehension_score },
        { skill: '학습완료율', score: rs.learning_completion_rate },
      ]
    : []

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700"
      >
        <ChevronLeft className="w-4 h-4" /> 학생 목록으로
      </button>

      {/* 학생 정보 헤더 */}
      <Card>
        <div className="flex items-center gap-5">
          <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
            <User className="w-7 h-7 text-blue-500" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold text-gray-900">{student.profile?.full_name}</h2>
              {rs && <RiskBadge level={rs.risk_level} />}
            </div>
            <div className="flex items-center gap-4 mt-1 text-sm text-gray-400">
              <span>{student.grade}학년</span>
              <span>학번: {student.student_number}</span>
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                마지막 측정: {rs?.calculated_at.slice(0, 10) ?? '미측정'}
              </span>
            </div>
          </div>
          {rs && (
            <div className="text-right">
              <p className="text-3xl font-bold text-gray-900">{rs.total_risk_score}</p>
              <p className="text-xs text-gray-400">총합위험도</p>
            </div>
          )}
        </div>
      </Card>

      {rs && (
        <>
          {/* 세부 점수 */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: '읽기 정확도', value: rs.reading_accuracy_score, weight: '×0.40' },
              { label: '이해력', value: rs.comprehension_score, weight: '×0.35' },
              { label: '학습 완료율', value: rs.learning_completion_rate, weight: '×0.15' },
              { label: '반복 오류', value: rs.repeated_error_score, weight: '×0.10 (감점)' },
            ].map((item) => (
              <div key={item.label} className="stat-card">
                <p className="text-2xl font-bold text-gray-800">{item.value}</p>
                <p className="text-xs text-gray-600 mt-1">{item.label}</p>
                <p className="text-[10px] text-gray-400">{item.weight}</p>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* 점수 추이 */}
            {trendData.length > 0 && (
              <Card>
                <CardHeader title="위험도 추이" subtitle="날짜별 총합위험도 변화" />
                <ScoreTrendLineChart data={trendData} />
              </Card>
            )}

            {/* 레이더 차트 */}
            {radarData.length > 0 && (
              <Card>
                <CardHeader title="역량 분석" subtitle="영역별 점수 분포" />
                <StudentRadarChart data={radarData} />
              </Card>
            )}
          </div>
        </>
      )}

      {/* 학습 이력 */}
      <Card>
        <CardHeader title="최근 학습 이력" subtitle={`학습 세션 ${sessions.length}회`} />
        {sessions.length === 0 ? (
          <p className="text-sm text-gray-400 py-4 text-center">학습 이력이 없습니다.</p>
        ) : (
          <div className="space-y-2">
            {sessions.map((ls) => (
              <div key={ls.id} className="flex items-center justify-between p-3 rounded-lg bg-gray-50">
                <div className="flex items-center gap-3">
                  <BookOpen className="w-4 h-4 text-blue-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-700">
                      {(ls.content as { title?: string })?.title ?? ls.content_id}
                    </p>
                    <p className="text-xs text-gray-400">{ls.started_at.slice(0, 10)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {ls.score !== null && (
                    <span className="text-sm font-semibold text-gray-700">{ls.score}점</span>
                  )}
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    ls.status === 'completed' ? 'bg-green-100 text-green-600' : 'bg-amber-100 text-amber-600'
                  }`}>
                    {ls.status === 'completed' ? '완료' : '진행중'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* 반복 오류 패턴 (mock 기반 예시) */}
      {rs && rs.repeated_error_score > 20 && (
        <Card>
          <CardHeader title="반복 오류 패턴" subtitle="자주 틀리는 영역" />
          <div className="flex flex-wrap gap-2">
            {Object.entries(ERROR_CATEGORY_LABELS).map(([key, label]) => (
              <span key={key} className="px-3 py-1.5 rounded-full bg-red-50 text-red-600 text-xs font-medium">
                {label}
              </span>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
