import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, SlidersHorizontal, ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react'
import { Card } from '@/components/common/Card'
import { RiskBadge } from '@/components/common/Badge'
import { Input } from '@/components/common/Input'
import { Pagination } from '@/components/common/Pagination'
import { EmptyState } from '@/components/common/EmptyState'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { useAuthStore } from '@/store/authStore'
import { getStudentsBySchool } from '@/services/student.service'
import { ROUTES } from '@/constants/routes'
import type { StudentWithRisk } from '@/services/student.service'
import type { RiskLevel } from '@/types/common.types'
import { clsx } from 'clsx'

type SortKey = 'name' | 'student_number' | 'grade' | 'total_risk_score' | 'reading_accuracy_score' | 'comprehension_score'
type SortDir = 'asc' | 'desc'

const PAGE_SIZE = 10

export default function StudentListPage() {
  const navigate = useNavigate()
  const profile = useAuthStore((s) => s.profile)

  const [students, setStudents] = useState<StudentWithRisk[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [gradeFilter, setGradeFilter] = useState<number | 'all'>('all')
  const [riskFilter, setRiskFilter] = useState<RiskLevel | 'all'>('all')
  const [page, setPage] = useState(1)
  const [sortKey, setSortKey] = useState<SortKey>('total_risk_score')
  const [sortDir, setSortDir] = useState<SortDir>('asc')

  function handleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else { setSortKey(key); setSortDir('asc') }
    setPage(1)
  }

  function SortIcon({ col }: { col: SortKey }) {
    if (sortKey !== col) return <ChevronsUpDown className="inline w-3 h-3 ml-0.5 text-gray-300" />
    return sortDir === 'asc'
      ? <ChevronUp className="inline w-3 h-3 ml-0.5 text-blue-500" />
      : <ChevronDown className="inline w-3 h-3 ml-0.5 text-blue-500" />
  }

  useEffect(() => {
    if (!profile?.school_id) return
    getStudentsBySchool(profile.school_id)
      .then(setStudents)
      .finally(() => setLoading(false))
  }, [profile?.school_id])

  const filtered = students.filter((s) => {
    const name = s.profile?.full_name ?? ''
    const matchSearch = name.includes(search) || (s.student_number ?? '').includes(search)
    const matchGrade = gradeFilter === 'all' || s.grade === gradeFilter
    const matchRisk = riskFilter === 'all' || s.latestRiskScore?.risk_level === riskFilter
    return matchSearch && matchGrade && matchRisk
  })

  const sorted = [...filtered].sort((a, b) => {
    let av: string | number = 0
    let bv: string | number = 0
    switch (sortKey) {
      case 'name':
        av = a.profile?.full_name ?? ''; bv = b.profile?.full_name ?? ''; break
      case 'student_number':
        av = a.student_number ?? ''; bv = b.student_number ?? ''; break
      case 'grade':
        av = a.grade; bv = b.grade; break
      case 'total_risk_score':
        av = a.latestRiskScore?.total_risk_score ?? 999
        bv = b.latestRiskScore?.total_risk_score ?? 999; break
      case 'reading_accuracy_score':
        av = a.latestRiskScore?.reading_accuracy_score ?? 999
        bv = b.latestRiskScore?.reading_accuracy_score ?? 999; break
      case 'comprehension_score':
        av = a.latestRiskScore?.comprehension_score ?? 999
        bv = b.latestRiskScore?.comprehension_score ?? 999; break
    }
    if (av < bv) return sortDir === 'asc' ? -1 : 1
    if (av > bv) return sortDir === 'asc' ? 1 : -1
    return 0
  })

  const totalPages = Math.ceil(sorted.length / PAGE_SIZE)
  const paginated = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">학생 목록</h2>
        <span className="text-sm text-gray-400">총 {sorted.length}명</span>
      </div>

      {/* 필터 */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="이름 또는 학번 검색"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-gray-400" />
          {(['all', 1, 2, 3] as const).map((g) => (
            <button
              key={g}
              onClick={() => { setGradeFilter(g); setPage(1) }}
              className={clsx(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                gradeFilter === g ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              )}
            >
              {g === 'all' ? '전체 학년' : `${g}학년`}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {(['all', 'danger', 'attention', 'normal'] as const).map((r) => (
            <button
              key={r}
              onClick={() => { setRiskFilter(r); setPage(1) }}
              className={clsx(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                riskFilter === r
                  ? r === 'danger' ? 'bg-red-600 text-white'
                    : r === 'attention' ? 'bg-amber-500 text-white'
                    : r === 'normal' ? 'bg-green-600 text-white'
                    : 'bg-gray-800 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              )}
            >
              {r === 'all' ? '전체' : r === 'danger' ? '위험' : r === 'attention' ? '관심' : '정상'}
            </button>
          ))}
        </div>
      </div>

      {/* 테이블 */}
      <Card padding="none">
        {paginated.length === 0 ? (
          <EmptyState title="해당 조건의 학생이 없습니다." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr className="text-left text-xs text-gray-400">
                  {(
                    [
                      { label: '이름', key: 'name' },
                      { label: '학번', key: 'student_number' },
                      { label: '학년', key: 'grade' },
                      { label: '총합위험도', key: 'total_risk_score' },
                      { label: '등급', key: null },
                      { label: '읽기정확도', key: 'reading_accuracy_score' },
                      { label: '이해력', key: 'comprehension_score' },
                      { label: '', key: null },
                    ] as { label: string; key: SortKey | null }[]
                  ).map(({ label, key }) => (
                    <th
                      key={label || 'action'}
                      className={clsx('px-5 py-3 font-medium', key && 'cursor-pointer select-none hover:text-gray-700')}
                      onClick={() => key && handleSort(key)}
                    >
                      {label}
                      {key && <SortIcon col={key} />}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {paginated.map((s) => {
                  const rs = s.latestRiskScore
                  return (
                    <tr
                      key={s.id}
                      className="hover:bg-gray-50 cursor-pointer"
                      onClick={() => navigate(ROUTES.teacher.studentDetail.replace(':studentId', s.id))}
                    >
                      <td className="px-5 py-3.5 font-medium text-gray-900">{s.profile?.full_name}</td>
                      <td className="px-5 py-3.5 text-gray-500 font-mono text-xs">{s.student_number}</td>
                      <td className="px-5 py-3.5 text-gray-600">{s.grade}학년</td>
                      <td className="px-5 py-3.5">
                        <span className={clsx(
                          'font-semibold',
                          rs?.risk_level === 'danger' ? 'text-red-600' :
                          rs?.risk_level === 'attention' ? 'text-amber-600' : 'text-green-600'
                        )}>
                          {rs?.total_risk_score ?? '-'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        {rs ? <RiskBadge level={rs.risk_level} /> : <span className="text-gray-300">미측정</span>}
                      </td>
                      <td className="px-5 py-3.5 text-gray-600">{rs?.reading_accuracy_score ?? '-'}</td>
                      <td className="px-5 py-3.5 text-gray-600">{rs?.comprehension_score ?? '-'}</td>
                      <td className="px-5 py-3.5 text-right">
                        <span className="text-xs text-blue-600">상세 →</span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      </Card>
    </div>
  )
}
