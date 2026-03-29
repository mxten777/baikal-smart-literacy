import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Users, AlertTriangle, BookOpen, TrendingUp, ChevronRight } from 'lucide-react'
import { Card, CardHeader } from '@/components/common/Card'
import { RiskBadge } from '@/components/common/Badge'
import { RiskLevelPieChart } from '@/components/charts/RiskLevelPieChart'
import { GradeComparisonBarChart } from '@/components/charts/GradeComparisonBarChart'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { useAuthStore } from '@/store/authStore'
import { getTeacherByProfileId } from '@/services/teacher.service'
import { getStudentsBySchool, getRiskSummaryBySchool } from '@/services/student.service'
import { fetchNotifications } from '@/services/notification.service'
import { ROUTES } from '@/constants/routes'
import type { StudentWithRisk } from '@/services/student.service'
import type { RiskLevel } from '@/types/common.types'

export default function TeacherDashboardPage() {
  const navigate = useNavigate()
  const profile = useAuthStore((s) => s.profile)
  const [loading, setLoading] = useState(true)
  const [students, setStudents] = useState<StudentWithRisk[]>([])
  const [riskSummary, setRiskSummary] = useState<Record<RiskLevel, number>>({ normal: 0, attention: 0, danger: 0 })

  useEffect(() => {
    if (!profile) return
    const load = async () => {
      try {
        const teacher = await getTeacherByProfileId(profile.id)
        const schoolId = teacher?.school_id ?? profile.school_id
        if (!schoolId) { setLoading(false); return }

        const [sts, summary] = await Promise.all([
          getStudentsBySchool(schoolId),
          getRiskSummaryBySchool(schoolId),
        ])
        setStudents(sts)
        setRiskSummary(summary)
        if (profile.id) await fetchNotifications(profile.id)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [profile])

  if (loading) return <LoadingSpinner />

  const dangerStudents = students
    .filter((s) => s.latestRiskScore?.risk_level === 'danger')
    .slice(0, 5)

  const attentionStudents = students
    .filter((s) => s.latestRiskScore?.risk_level === 'attention')
    .sort((a, b) => (a.latestRiskScore?.total_risk_score ?? 100) - (b.latestRiskScore?.total_risk_score ?? 100))
    .slice(0, 5)

  // 학년별 집계
  const gradeChartData = [1, 2, 3, 4, 5, 6].map((g) => {
    const gs = students.filter((s) => s.grade === g)
    return {
      grade: `${g}학년`,
      danger: gs.filter((s) => s.latestRiskScore?.risk_level === 'danger').length,
      attention: gs.filter((s) => s.latestRiskScore?.risk_level === 'attention').length,
      normal: gs.filter((s) => s.latestRiskScore?.risk_level === 'normal').length,
    }
  })

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">교사 대시보드</h2>
        <p className="text-sm text-gray-400 mt-1">{profile?.full_name} 선생님 · 담당 학급 현황</p>
      </div>

      {/* 통계 카드 4개 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: '전체 학생', value: students.length, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: '위험 학생', value: riskSummary.danger, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
          { label: '관심 학생', value: riskSummary.attention, icon: TrendingUp, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: '정상 학생', value: riskSummary.normal, icon: BookOpen, color: 'text-green-600', bg: 'bg-green-50' },
        ].map((item) => (
          <div key={item.label} className="stat-card">
            <div className={`w-9 h-9 rounded-lg ${item.bg} ${item.color} flex items-center justify-center mb-3`}>
              <item.icon className="w-5 h-5" />
            </div>
            <p className="text-2xl font-bold text-gray-900">{item.value}</p>
            <p className="text-xs text-gray-400 mt-1">{item.label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* 위험 등급 파이 차트 */}
        <Card>
          <CardHeader title="위험 등급 분포" subtitle="전체 학생 기준" />
          <RiskLevelPieChart data={riskSummary} />
        </Card>

        {/* 학년별 바 차트 */}
        <Card>
          <CardHeader title="학년별 위험 현황" subtitle="학년 그룹별 등급 분포" />
          <GradeComparisonBarChart data={gradeChartData} />
        </Card>
      </div>

      {/* 위험 학생 목록 */}
      <Card>
        <CardHeader
          title="⚠️ 위험(🔴) 학생 목록"
          subtitle={`즉각적인 지도가 필요한 학생 ${riskSummary.danger}명`}
          action={
            <button
              onClick={() => navigate(ROUTES.teacher.students)}
              className="text-xs text-blue-600 hover:underline flex items-center gap-1"
            >
              전체보기 <ChevronRight className="w-3 h-3" />
            </button>
          }
        />
        {dangerStudents.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">위험 학생이 없습니다. 👍</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
                  <th className="pb-2 font-medium">이름</th>
                  <th className="pb-2 font-medium">학년</th>
                  <th className="pb-2 font-medium">총합위험도</th>
                  <th className="pb-2 font-medium">등급</th>
                  <th className="pb-2 font-medium"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {dangerStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50">
                    <td className="py-3 font-medium text-gray-800">{s.profile?.full_name}</td>
                    <td className="py-3 text-gray-500">{s.grade}학년</td>
                    <td className="py-3 font-semibold text-red-600">
                      {s.latestRiskScore?.total_risk_score ?? '-'}
                    </td>
                    <td className="py-3">
                      <RiskBadge level={s.latestRiskScore?.risk_level ?? 'danger'} />
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => navigate(ROUTES.teacher.studentDetail.replace(':studentId', s.id))}
                        className="text-xs text-blue-600 hover:underline"
                      >
                        상세보기
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* 관심 학생 목록 */}
      <Card>
        <CardHeader
          title="👀 관심(🟡) 학생 목록"
          subtitle={`지속적인 관찰이 필요한 학생 ${riskSummary.attention}명`}
          action={
            <button
              onClick={() => navigate(ROUTES.teacher.students)}
              className="text-xs text-blue-600 hover:underline flex items-center gap-1"
            >
              전체보기 <ChevronRight className="w-3 h-3" />
            </button>
          }
        />
        {attentionStudents.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">관심 학생이 없습니다. 🎉</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
                  <th className="pb-2 font-medium">이름</th>
                  <th className="pb-2 font-medium">학년</th>
                  <th className="pb-2 font-medium">총합위험도</th>
                  <th className="pb-2 font-medium">등급</th>
                  <th className="pb-2 font-medium"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {attentionStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-amber-50">
                    <td className="py-3 font-medium text-gray-800">{s.profile?.full_name}</td>
                    <td className="py-3 text-gray-500">{s.grade}학년</td>
                    <td className="py-3 font-semibold text-amber-600">
                      {s.latestRiskScore?.total_risk_score ?? '-'}
                    </td>
                    <td className="py-3">
                      <RiskBadge level={s.latestRiskScore?.risk_level ?? 'attention'} />
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => navigate(ROUTES.teacher.studentDetail.replace(':studentId', s.id))}
                        className="text-xs text-blue-600 hover:underline"
                      >
                        상세보기
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
