import { useEffect, useState } from 'react'
import { Building2, Users, AlertTriangle, TrendingUp } from 'lucide-react'
import { Card, CardHeader } from '@/components/common/Card'
import { GradeComparisonBarChart } from '@/components/charts/GradeComparisonBarChart'
import { ScoreTrendLineChart } from '@/components/charts/ScoreTrendLineChart'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { useAuthStore } from '@/store/authStore'
import { getSchoolStatsByOffice, getMonthlyTrend } from '@/services/school.service'
import { fetchNotifications } from '@/services/notification.service'
import { ROUTES } from '@/constants/routes'
import type { SchoolStat, MonthlyTrend } from '@/services/school.service'

export default function EduOfficeDashboardPage() {
  const profile = useAuthStore((s) => s.profile)
  const [loading, setLoading] = useState(true)
  const [schoolStats, setSchoolStats] = useState<SchoolStat[]>([])
  const [monthlyTrend, setMonthlyTrend] = useState<MonthlyTrend[]>([])

  useEffect(() => {
    if (!profile?.education_office_id) return
    const load = async () => {
      try {
        const [stats, trend] = await Promise.all([
          getSchoolStatsByOffice(profile.education_office_id!),
          getMonthlyTrend(profile.education_office_id!),
        ])
        setSchoolStats(stats)
        setMonthlyTrend(trend)
        if (profile.id) await fetchNotifications(profile.id)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [profile])

  if (loading) return <LoadingSpinner />

  const totals = schoolStats.reduce(
    (acc, s) => ({
      students: acc.students + s.total_students,
      danger: acc.danger + s.danger_count,
      attention: acc.attention + s.attention_count,
      normal: acc.normal + s.normal_count,
    }),
    { students: 0, danger: 0, attention: 0, normal: 0 }
  )

  const trendData = monthlyTrend.map((m) => ({ date: m.month, score: m.avg_score }))

  const barData = schoolStats.map((s) => ({
    grade: s.school_name.replace('초등학교', ''),
    danger: s.danger_count,
    attention: s.attention_count,
    normal: s.normal_count,
  }))

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">교육청 현황 대시보드</h2>
        <p className="text-sm text-gray-400 mt-1">○○시교육청 · 2026학년도</p>
      </div>

      {/* 통계 요약 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: '관할 학교', value: `${schoolStats.length}개교`, icon: Building2, color: 'text-indigo-600', bg: 'bg-indigo-50' },
          { label: '전체 학생', value: `${totals.students}명`, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: '위험 학생', value: `${totals.danger}명`, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
          { label: '관심 학생', value: `${totals.attention}명`, icon: TrendingUp, color: 'text-amber-600', bg: 'bg-amber-50' },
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
        {/* 월별 추이 */}
        {trendData.length > 0 && (
          <Card>
            <CardHeader title="월별 평균 점수 추이" subtitle="교육청 전체 기준" />
            <ScoreTrendLineChart data={trendData} height={200} />
          </Card>
        )}

        {/* 학교별 위험 현황 바 차트 */}
        <Card>
          <CardHeader title="학교별 위험 학생 현황" subtitle="학교 그룹별 등급 분포" />
          <GradeComparisonBarChart data={barData} height={200} />
        </Card>
      </div>

      {/* 학교별 상세 테이블 */}
      <Card padding="none">
        <div className="px-5 pt-5 pb-3 border-b border-gray-100">
          <h3 className="text-base font-semibold text-gray-800">학교별 상세 현황</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[560px]">
            <thead className="bg-gray-50">
              <tr className="text-left text-xs text-gray-400">
                <th className="px-5 py-3 font-medium">학교명</th>
                <th className="px-5 py-3 font-medium">전체 학생</th>
                <th className="px-5 py-3 font-medium">위험</th>
                <th className="px-5 py-3 font-medium">관심</th>
                <th className="px-5 py-3 font-medium">정상</th>
                <th className="px-5 py-3 font-medium hidden sm:table-cell">평균 점수</th>
                <th className="px-5 py-3 font-medium hidden md:table-cell">최근 활동</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {schoolStats.map((s) => (
                <tr key={s.school_id} className="hover:bg-gray-50">
                  <td className="px-5 py-3.5 font-medium text-gray-900">{s.school_name}</td>
                  <td className="px-5 py-3.5 text-gray-600">{s.total_students}명</td>
                  <td className="px-5 py-3.5 text-red-600 font-semibold">{s.danger_count}명</td>
                  <td className="px-5 py-3.5 text-amber-600 font-semibold">{s.attention_count}명</td>
                  <td className="px-5 py-3.5 text-green-600 font-semibold">{s.normal_count}명</td>
                  <td className="px-5 py-3.5 font-semibold text-gray-800 hidden sm:table-cell">{s.avg_score}점</td>
                  <td className="px-5 py-3.5 text-gray-400 text-xs hidden md:table-cell">{s.last_activity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
