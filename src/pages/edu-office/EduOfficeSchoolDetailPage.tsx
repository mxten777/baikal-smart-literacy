import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Users, AlertTriangle, TrendingUp, CheckCircle } from 'lucide-react'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { getStudentsBySchool } from '@/services/student.service'
import { getSchoolById } from '@/services/school.service'
import type { StudentWithRisk } from '@/services/student.service'
import type { School } from '@/types/database.types'

const GRADE_LABEL = ['', '1학년', '2학년', '3학년', '4학년', '5학년', '6학년']

const riskBadge = (level?: string) => {
  if (level === 'danger')
    return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700">위험</span>
  if (level === 'attention')
    return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">관심</span>
  if (level === 'normal')
    return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700">정상</span>
  return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-500">미검사</span>
}

export default function EduOfficeSchoolDetailPage() {
  const { schoolId } = useParams<{ schoolId: string }>()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [school, setSchool] = useState<School | null>(null)
  const [students, setStudents] = useState<StudentWithRisk[]>([])
  const [gradeFilter, setGradeFilter] = useState<number>(0)
  const [riskFilter, setRiskFilter] = useState<string>('all')

  useEffect(() => {
    if (!schoolId) return
    const load = async () => {
      try {
        const [sc, sts] = await Promise.all([
          getSchoolById(schoolId),
          getStudentsBySchool(schoolId),
        ])
        setSchool(sc)
        setStudents(sts)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [schoolId])

  if (loading) return <LoadingSpinner />

  const danger = students.filter((s) => s.latestRiskScore?.risk_level === 'danger').length
  const attention = students.filter((s) => s.latestRiskScore?.risk_level === 'attention').length
  const normal = students.filter((s) => s.latestRiskScore?.risk_level === 'normal').length

  const filtered = students.filter((s) => {
    const gradeOk = gradeFilter === 0 || s.grade === gradeFilter
    const riskOk =
      riskFilter === 'all' || s.latestRiskScore?.risk_level === riskFilter ||
      (riskFilter === 'none' && !s.latestRiskScore)
    return gradeOk && riskOk
  })

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-xl font-bold text-gray-900">{school?.name ?? '학교 상세'}</h2>
          <p className="text-sm text-gray-400 mt-0.5">
            {school?.address ?? ''}{school?.principal_name ? ` · 교장 ${school.principal_name}` : ''}
          </p>
        </div>
      </div>

      {/* 요약 카드 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: '전체 학생', value: `${students.length}명`, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: '위험', value: `${danger}명`, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
          { label: '관심', value: `${attention}명`, icon: TrendingUp, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: '정상', value: `${normal}명`, icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50' },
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

      {/* 필터 */}
      <div className="flex flex-wrap gap-2">
        <select
          value={gradeFilter}
          onChange={(e) => setGradeFilter(Number(e.target.value))}
          className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value={0}>전체 학년</option>
          {[1, 2, 3, 4, 5, 6].map((g) => (
            <option key={g} value={g}>{GRADE_LABEL[g]}</option>
          ))}
        </select>
        <select
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)}
          className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">전체 위험도</option>
          <option value="danger">위험</option>
          <option value="attention">관심</option>
          <option value="normal">정상</option>
          <option value="none">미검사</option>
        </select>
        <span className="self-center text-sm text-gray-400 ml-1">{filtered.length}명</span>
      </div>

      {/* 학생 목록 테이블 */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[480px]">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200 text-xs text-gray-500 font-medium">
              <th className="text-left px-5 py-3">이름</th>
              <th className="text-center px-4 py-3">학년</th>
              <th className="text-center px-4 py-3 hidden sm:table-cell">성별</th>
              <th className="text-center px-4 py-3">위험도</th>
              <th className="text-right px-5 py-3">종합 점수</th>
              <th className="text-right px-5 py-3 hidden md:table-cell">읽기 정확도</th>
              <th className="text-right px-5 py-3 hidden md:table-cell">이해력</th>
              <th className="text-right px-5 py-3 hidden sm:table-cell">검사일</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-10 text-gray-400">
                  해당하는 학생이 없습니다.
                </td>
              </tr>
            ) : (
              filtered.map((s) => {
                const rs = s.latestRiskScore
                const name = (s as unknown as { profile?: { full_name?: string } }).profile?.full_name
                  ?? s.student_number ?? s.id.slice(0, 6)
                return (
                  <tr key={s.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3.5 font-medium text-gray-900">{name}</td>
                    <td className="px-4 py-3.5 text-center text-gray-600">{GRADE_LABEL[s.grade]}</td>
                    <td className="px-4 py-3.5 text-center text-gray-600 hidden sm:table-cell">
                      {s.gender === 'M' ? '남' : s.gender === 'F' ? '여' : '-'}
                    </td>
                    <td className="px-4 py-3.5 text-center">{riskBadge(rs?.risk_level)}</td>
                    <td className="px-5 py-3.5 text-right font-semibold text-gray-800">
                      {rs ? `${Number(rs.total_risk_score).toFixed(1)}점` : '-'}
                    </td>
                    <td className="px-5 py-3.5 text-right text-gray-600 hidden md:table-cell">
                      {rs ? `${Number(rs.reading_accuracy_score).toFixed(1)}` : '-'}
                    </td>
                    <td className="px-5 py-3.5 text-right text-gray-600 hidden md:table-cell">
                      {rs ? `${Number(rs.comprehension_score).toFixed(1)}` : '-'}
                    </td>
                    <td className="px-5 py-3.5 text-right text-xs text-gray-400 hidden sm:table-cell">
                      {rs ? rs.calculated_at.slice(0, 10) : '-'}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  )
}
