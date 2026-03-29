import { useEffect, useState } from 'react'
import { BarChart3, TrendingUp, AlertTriangle, Users, Download } from 'lucide-react'
import { GradeComparisonBarChart } from '@/components/charts/GradeComparisonBarChart'
import { ScoreTrendLineChart } from '@/components/charts/ScoreTrendLineChart'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { useAuthStore } from '@/store/authStore'
import { getSchoolStatsByOffice, getMonthlyTrend } from '@/services/school.service'
import type { SchoolStat, MonthlyTrend } from '@/services/school.service'

export default function EduOfficeReportsPage() {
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
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [profile])

  if (loading) return <LoadingSpinner />

  function downloadCSV() {
    const header = ['학교명', '전체 학생', '위험', '관심', '정상', '평균 점수']
    const rows = schoolStats.map((s) => [
      s.school_name,
      s.total_students,
      s.danger_count,
      s.attention_count,
      s.normal_count,
      s.avg_score.toFixed(1),
    ])
    const csv = [header, ...rows].map((r) => r.join(',')).join('\n')
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `baikal-report-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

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

  const avgScore =
    schoolStats.length > 0
      ? (schoolStats.reduce((a, s) => a + s.avg_score, 0) / schoolStats.length).toFixed(1)
      : '—'

  const dangerRate =
    totals.students > 0
      ? `${Math.round((totals.danger / totals.students) * 100)}%`
      : '—'

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">통계 / 리포트</h2>
          <p className="text-sm text-gray-400 mt-1">교육청 전체 학습 현황 분석</p>
        </div>
        <button
          onClick={downloadCSV}
          className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Download className="w-4 h-4" />
          CSV 내보내기
        </button>
      </div>

      {/* 요약 지표 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: '전체 학생', value: `${totals.students}명`, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: '평균 점수', value: avgScore, icon: BarChart3, color: 'text-indigo-600', bg: 'bg-indigo-50' },
          { label: '위험 비율', value: dangerRate, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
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

      {/* 차트 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">월별 평균 점수 추이</h3>
          {trendData.length > 0 ? (
            <ScoreTrendLineChart data={trendData} />
          ) : (
            <div className="h-48 flex items-center justify-center text-gray-400 text-sm">
              데이터가 없습니다
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">학교별 위험 학생 분포</h3>
          {barData.length > 0 ? (
            <GradeComparisonBarChart data={barData} />
          ) : (
            <div className="h-48 flex items-center justify-center text-gray-400 text-sm">
              데이터가 없습니다
            </div>
          )}
        </div>
      </div>

      {/* 학교별 상세 통계 표 */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-gray-700">학교별 상세 현황</h3>
        </div>
        <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[400px]">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="text-left px-5 py-3 font-medium text-gray-500">학교명</th>
              <th className="text-center px-4 py-3 font-medium text-gray-500">전체</th>
              <th className="text-center px-4 py-3 font-medium text-gray-500">위험</th>
              <th className="text-center px-4 py-3 font-medium text-gray-500">관심</th>
              <th className="text-center px-4 py-3 font-medium text-gray-500 hidden sm:table-cell">정상</th>
              <th className="text-center px-4 py-3 font-medium text-gray-500 hidden sm:table-cell">평균</th>
            </tr>
          </thead>
          <tbody>
            {schoolStats.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-10 text-gray-400">
                  데이터가 없습니다
                </td>
              </tr>
            ) : (
              schoolStats.map((school) => (
                <tr key={school.school_id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-3 font-medium text-gray-800">{school.school_name}</td>
                  <td className="px-4 py-3 text-center text-gray-700">{school.total_students}</td>
                  <td className="px-4 py-3 text-center text-red-600 font-medium">{school.danger_count}</td>
                  <td className="px-4 py-3 text-center text-amber-600 font-medium">{school.attention_count}</td>
                  <td className="px-4 py-3 text-center text-green-600 font-medium hidden sm:table-cell">{school.normal_count}</td>
                  <td className="px-4 py-3 text-center font-semibold text-gray-800 hidden sm:table-cell">{school.avg_score.toFixed(1)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  )
}
