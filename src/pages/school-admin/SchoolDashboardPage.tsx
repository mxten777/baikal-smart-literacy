import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Users, GraduationCap, AlertTriangle, TrendingUp, ChevronRight } from 'lucide-react'
import { Card, CardHeader } from '@/components/common/Card'
import { RiskLevelPieChart } from '@/components/charts/RiskLevelPieChart'
import { GradeComparisonBarChart } from '@/components/charts/GradeComparisonBarChart'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { useAuthStore } from '@/store/authStore'
import { getSchoolDashboardSummary, getSchoolById } from '@/services/school.service'
import { getStudentsBySchool } from '@/services/student.service'
import { getTeachersBySchool } from '@/services/teacher.service'
import { fetchNotifications } from '@/services/notification.service'
import { ROUTES } from '@/constants/routes'
import type { RiskLevel } from '@/types/common.types'

export default function SchoolDashboardPage() {
  const navigate = useNavigate()
  const profile = useAuthStore((s) => s.profile)
  const [loading, setLoading] = useState(true)
  const [summary, setSummary] = useState({ totalStudents: 0, totalTeachers: 0, dangerCount: 0, attentionCount: 0, normalCount: 0, avgScore: 0 })
  const [schoolName, setSchoolName] = useState('')
  const [gradeData, setGradeData] = useState<Array<{ grade: string; danger: number; attention: number; normal: number }>>([])

  useEffect(() => {
    if (!profile?.school_id) return
    const load = async () => {
      try {
        const [summ, school, students] = await Promise.all([
          getSchoolDashboardSummary(profile.school_id!),
          getSchoolById(profile.school_id!),
          getStudentsBySchool(profile.school_id!),
        ])
        setSummary(summ)
        setSchoolName(school?.name ?? '')

        const gd = [1, 2, 3, 4, 5, 6].map((g) => {
          const gs = students.filter((s) => s.grade === g)
          return {
            grade: `${g}학년`,
            danger: gs.filter((s) => s.latestRiskScore?.risk_level === 'danger').length,
            attention: gs.filter((s) => s.latestRiskScore?.risk_level === 'attention').length,
            normal: gs.filter((s) => s.latestRiskScore?.risk_level === 'normal').length,
          }
        })
        setGradeData(gd)

        if (profile.id) await fetchNotifications(profile.id)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [profile])

  if (loading) return <LoadingSpinner />

  const riskSummary: Record<RiskLevel, number> = {
    danger: summary.dangerCount,
    attention: summary.attentionCount,
    normal: summary.normalCount,
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">{schoolName} 대시보드</h2>
        <p className="text-sm text-gray-400 mt-1">2026학년도 현황</p>
      </div>

      {/* 통계 */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          { label: '전체 학생', value: summary.totalStudents, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: '교원 수', value: summary.totalTeachers, icon: GraduationCap, color: 'text-purple-600', bg: 'bg-purple-50' },
          { label: '위험 학생', value: summary.dangerCount, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
          { label: '관심 학생', value: summary.attentionCount, icon: TrendingUp, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: '정상 학생', value: summary.normalCount, icon: Users, color: 'text-green-600', bg: 'bg-green-50' },
          { label: '평균 위험도 점수', value: summary.avgScore, icon: TrendingUp, color: 'text-indigo-600', bg: 'bg-indigo-50' },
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
        <Card>
          <CardHeader title="위험 등급 분포" />
          <RiskLevelPieChart data={riskSummary} />
        </Card>
        <Card>
          <CardHeader title="학년별 위험 현황" />
          <GradeComparisonBarChart data={gradeData} />
        </Card>
      </div>

      {/* 빠른 이동 */}
      <div className="grid sm:grid-cols-2 gap-4">
        {[
          { label: '교사 관리', desc: '교사 목록 및 담당 학급 확인', path: ROUTES.schoolAdmin.teachers },
          { label: '학생 관리', desc: '전체 학생 현황 및 위험도 확인', path: ROUTES.schoolAdmin.students },
        ].map((item) => (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            className="flex items-center justify-between p-5 bg-white rounded-xl border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-colors text-left shadow-sm"
          >
            <div>
              <p className="text-sm font-semibold text-gray-800">{item.label}</p>
              <p className="text-xs text-gray-400 mt-1">{item.desc}</p>
            </div>
            <ChevronRight className="w-5 h-5 text-gray-400" />
          </button>
        ))}
      </div>
    </div>
  )
}
