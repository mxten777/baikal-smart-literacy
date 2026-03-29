import { useEffect, useState } from 'react'
import { Mail, Users, UserPlus, Trash2, X } from 'lucide-react'
import { Card, CardHeader } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { EmptyState } from '@/components/common/EmptyState'
import { useAuthStore } from '@/store/authStore'
import { getTeachersBySchool, getClassesByTeacher, inviteTeacher, deleteTeacher } from '@/services/teacher.service'
import type { Teacher } from '@/types/database.types'

export default function TeacherManagementPage() {
  const profile = useAuthStore((s) => s.profile)
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [loading, setLoading] = useState(true)
  const [classMap, setClassMap] = useState<Record<string, number>>({})
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ fullName: '', email: '', employeeNumber: '' })
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const schoolId = profile?.school_id

  const load = async () => {
    if (!schoolId) return
    const ts = await getTeachersBySchool(schoolId)
    setTeachers(ts)
    const results = await Promise.all(ts.map((t) => getClassesByTeacher(t.id)))
    const map: Record<string, number> = {}
    ts.forEach((t, i) => { map[t.id] = results[i].length })
    setClassMap(map)
  }

  useEffect(() => {
    if (!schoolId) return
    load().finally(() => setLoading(false))
  }, [schoolId])

  const handleInvite = async () => {
    if (!schoolId || !form.fullName || !form.email) return
    setSubmitting(true)
    try {
      const result = await inviteTeacher(schoolId, form.email, form.fullName, form.employeeNumber)
      setMessage({ type: result.success ? 'success' : 'error', text: result.message })
      if (result.success) {
        setShowModal(false)
        setForm({ fullName: '', email: '', employeeNumber: '' })
        await load()
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (teacherId: string, name: string) => {
    if (!confirm(`${name} 교사를 삭제하시겠습니까?`)) return
    await deleteTeacher(teacherId)
    setTeachers((prev) => prev.filter((t) => t.id !== teacherId))
  }

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">교사 관리</h2>
          <p className="text-sm text-gray-400 mt-0.5">총 {teachers.length}명</p>
        </div>
        <Button variant="primary" size="sm" onClick={() => { setShowModal(true); setMessage(null) }}>
          <UserPlus className="w-4 h-4" /> 교사 초대
        </Button>
      </div>

      {message && (
        <div className={`text-sm px-4 py-3 rounded-lg flex items-center justify-between ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
          <span>{message.text}</span>
          <button onClick={() => setMessage(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {teachers.length === 0 ? (
        <EmptyState title="등록된 교사가 없습니다." description="교사 초대 버튼으로 등록하세요." />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {teachers.map((t) => (
            <Card key={t.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-blue-600 font-semibold text-sm">
                      {t.profile?.full_name?.[0] ?? '?'}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800">{t.profile?.full_name}</p>
                    <p className="text-xs text-gray-400 mt-0.5 font-mono">{t.employee_number}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(t.id, t.profile?.full_name ?? '교사')}
                  className="text-gray-300 hover:text-red-500 transition-colors mt-0.5"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-4 space-y-2 text-xs text-gray-500">
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-gray-400" />
                  <span className="truncate">{t.profile?.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-gray-400" />
                  <span>담당 학급 {classMap[t.id] ?? 0}개</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* 교사 초대 모달 */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-bold text-gray-900">교사 초대</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">이름 *</label>
                <input
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                  placeholder="홍길동"
                  value={form.fullName}
                  onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">이메일 *</label>
                <input
                  type="email"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                  placeholder="teacher@school.kr"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">교번</label>
                <input
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                  placeholder="T2026001"
                  value={form.employeeNumber}
                  onChange={(e) => setForm((p) => ({ ...p, employeeNumber: e.target.value }))}
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <Button variant="outline" fullWidth onClick={() => setShowModal(false)}>취소</Button>
              <Button
                variant="primary"
                fullWidth
                onClick={handleInvite}
                disabled={submitting || !form.fullName || !form.email}
              >
                {submitting ? '처리 중...' : '초대 등록'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
