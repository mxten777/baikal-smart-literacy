import { useEffect, useState } from 'react'
import { UserPlus, Trash2, X, Search } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { RiskBadge } from '@/components/common/Badge'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { EmptyState } from '@/components/common/EmptyState'
import { useAuthStore } from '@/store/authStore'
import { getStudentsBySchool, createStudent, deleteStudent } from '@/services/student.service'
import type { StudentWithRisk } from '@/services/student.service'

export default function StudentManagementPage() {
  const profile = useAuthStore((s) => s.profile)
  const [students, setStudents] = useState<StudentWithRisk[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [gradeFilter, setGradeFilter] = useState(0)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ fullName: '', grade: '1', gender: '' as 'M' | 'F' | '', studentNumber: '', birthDate: '' })
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const schoolId = profile?.school_id

  const load = async () => {
    if (!schoolId) return
    const data = await getStudentsBySchool(schoolId)
    setStudents(data)
  }

  useEffect(() => {
    if (!schoolId) return
    load().finally(() => setLoading(false))
  }, [schoolId])

  const filtered = students.filter((s) => {
    const name = s.profile?.full_name ?? s.student_number ?? ''
    const matchSearch = name.includes(search) || (s.student_number ?? '').includes(search)
    const matchGrade = gradeFilter === 0 || s.grade === gradeFilter
    return matchSearch && matchGrade
  })

  const handleCreate = async () => {
    if (!schoolId || !form.fullName) return
    setSubmitting(true)
    try {
      const result = await createStudent({
        schoolId,
        fullName: form.fullName,
        grade: Number(form.grade),
        gender: form.gender || null,
        studentNumber: form.studentNumber,
        birthDate: form.birthDate || undefined,
      })
      setMessage({ type: result.success ? 'success' : 'error', text: result.message })
      if (result.success) {
        setShowModal(false)
        setForm({ fullName: '', grade: '1', gender: '', studentNumber: '', birthDate: '' })
        await load()
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (studentId: string, name: string) => {
    if (!confirm(`${name} 학생을 삭제하시겠습니까?`)) return
    await deleteStudent(studentId)
    setStudents((prev) => prev.filter((s) => s.id !== studentId))
  }

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">학생 관리</h2>
          <p className="text-sm text-gray-400 mt-0.5">총 {students.length}명</p>
        </div>
        <Button variant="primary" size="sm" onClick={() => { setShowModal(true); setMessage(null) }}>
          <UserPlus className="w-4 h-4" /> 학생 등록
        </Button>
      </div>

      {message && (
        <div className={`text-sm px-4 py-3 rounded-lg flex items-center justify-between ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
          <span>{message.text}</span>
          <button onClick={() => setMessage(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* 필터 */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            placeholder="이름 또는 학번 검색"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          value={gradeFilter}
          onChange={(e) => setGradeFilter(Number(e.target.value))}
        >
          <option value={0}>전체 학년</option>
          {[1,2,3,4,5,6].map((g) => <option key={g} value={g}>{g}학년</option>)}
        </select>
      </div>

      {/* 학생 테이블 */}
      {filtered.length === 0 ? (
        <EmptyState title="학생이 없습니다." description="학생 등록 버튼으로 추가하세요." />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm min-w-[520px]">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr className="text-left text-xs text-gray-400">
                <th className="px-5 py-3 font-medium">이름</th>
                <th className="px-4 py-3 font-medium">학년</th>
                <th className="px-4 py-3 font-medium hidden sm:table-cell">학번</th>
                <th className="px-4 py-3 font-medium hidden sm:table-cell">성별</th>
                <th className="px-4 py-3 font-medium">위험도</th>
                <th className="px-4 py-3 font-medium text-right">관리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((s) => {
                const name = s.profile?.full_name ?? s.student_number ?? s.id.slice(0, 6)
                return (
                  <tr key={s.id} className="hover:bg-gray-50">
                    <td className="px-5 py-3.5 font-medium text-gray-800">{name}</td>
                    <td className="px-4 py-3.5 text-gray-600">{s.grade}학년</td>
                    <td className="px-4 py-3.5 text-gray-400 hidden sm:table-cell">{s.student_number ?? '-'}</td>
                    <td className="px-4 py-3.5 text-gray-400 hidden sm:table-cell">{s.gender === 'M' ? '남' : s.gender === 'F' ? '여' : '-'}</td>
                    <td className="px-4 py-3.5">
                      {s.latestRiskScore ? <RiskBadge level={s.latestRiskScore.risk_level} /> : <span className="text-gray-300 text-xs">미검사</span>}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button onClick={() => handleDelete(s.id, name)} className="text-gray-300 hover:text-red-500 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* 학생 등록 모달 */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-bold text-gray-900">학생 등록</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">이름 *</label>
                <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                  placeholder="홍길동" value={form.fullName}
                  onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">학년 *</label>
                  <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                    value={form.grade} onChange={(e) => setForm((p) => ({ ...p, grade: e.target.value }))}>
                    {[1,2,3,4,5,6].map((g) => <option key={g} value={g}>{g}학년</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">성별</label>
                  <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                    value={form.gender} onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value as 'M' | 'F' | '' }))}>
                    <option value="">선택</option>
                    <option value="M">남</option>
                    <option value="F">여</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">학번</label>
                <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                  placeholder="20260101" value={form.studentNumber}
                  onChange={(e) => setForm((p) => ({ ...p, studentNumber: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">생년월일</label>
                <input type="date" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                  value={form.birthDate} onChange={(e) => setForm((p) => ({ ...p, birthDate: e.target.value }))} />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <Button variant="outline" fullWidth onClick={() => setShowModal(false)}>취소</Button>
              <Button variant="primary" fullWidth onClick={handleCreate}
                disabled={submitting || !form.fullName}>
                {submitting ? '처리 중...' : '등록'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

