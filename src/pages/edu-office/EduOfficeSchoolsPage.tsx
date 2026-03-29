import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Building2, Users, AlertTriangle, TrendingUp, Search, Plus, X } from 'lucide-react'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { useAuthStore } from '@/store/authStore'
import { getSchoolStatsByOffice, createSchool } from '@/services/school.service'
import type { SchoolStat } from '@/services/school.service'

export default function EduOfficeSchoolsPage() {
  const navigate = useNavigate()
  const profile = useAuthStore((s) => s.profile)
  const [loading, setLoading] = useState(true)
  const [schoolStats, setSchoolStats] = useState<SchoolStat[]>([])
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [form, setForm] = useState({
    name: '',
    address: '',
    principal_name: '',
    contact_phone: '',
    school_code: '',
  })

  const loadData = async () => {
    if (!profile?.education_office_id) return
    try {
      const stats = await getSchoolStatsByOffice(profile.education_office_id!)
      setSchoolStats(stats)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [profile])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) { setFormError('학교명을 입력해주세요.'); return }
    if (!profile?.education_office_id) return
    setSaving(true)
    setFormError('')
    try {
      await createSchool({
        education_office_id: profile.education_office_id,
        name: form.name.trim(),
        address: form.address.trim() || undefined,
        principal_name: form.principal_name.trim() || undefined,
        contact_phone: form.contact_phone.trim() || undefined,
        school_code: form.school_code.trim() || undefined,
      })
      setShowModal(false)
      setForm({ name: '', address: '', principal_name: '', contact_phone: '', school_code: '' })
      await loadData()
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : '저장 중 오류가 발생했습니다.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingSpinner />

  const filtered = schoolStats.filter((s) =>
    s.school_name.toLowerCase().includes(search.toLowerCase())
  )

  const riskLabel = (level: string) => {
    if (level === 'danger') return { text: '위험', cls: 'bg-red-100 text-red-700' }
    if (level === 'attention') return { text: '관심', cls: 'bg-amber-100 text-amber-700' }
    return { text: '정상', cls: 'bg-green-100 text-green-700' }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">학교 관리</h2>
          <p className="text-sm text-gray-400 mt-1">관할 학교 현황 및 학생 통계</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          학교 추가
        </button>
      </div>

      {/* 요약 카드 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: '관할 학교',
            value: `${schoolStats.length}개교`,
            icon: Building2,
            color: 'text-indigo-600',
            bg: 'bg-indigo-50',
          },
          {
            label: '전체 학생',
            value: `${schoolStats.reduce((a, s) => a + s.total_students, 0)}명`,
            icon: Users,
            color: 'text-blue-600',
            bg: 'bg-blue-50',
          },
          {
            label: '위험 학생',
            value: `${schoolStats.reduce((a, s) => a + s.danger_count, 0)}명`,
            icon: AlertTriangle,
            color: 'text-red-600',
            bg: 'bg-red-50',
          },
          {
            label: '관심 학생',
            value: `${schoolStats.reduce((a, s) => a + s.attention_count, 0)}명`,
            icon: TrendingUp,
            color: 'text-amber-600',
            bg: 'bg-amber-50',
          },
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

      {/* 검색 */}
      <div className="relative w-full sm:w-64">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="학교 검색..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* 학교 목록 테이블 */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[520px]">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="text-left px-5 py-3 font-medium text-gray-500">학교명</th>
              <th className="text-center px-4 py-3 font-medium text-gray-500">전체 학생</th>
              <th className="text-center px-4 py-3 font-medium text-gray-500">위험</th>
              <th className="text-center px-4 py-3 font-medium text-gray-500">관심</th>
              <th className="text-center px-4 py-3 font-medium text-gray-500 hidden sm:table-cell">정상</th>
              <th className="text-center px-4 py-3 font-medium text-gray-500 hidden sm:table-cell">평균점수</th>
              <th className="text-center px-4 py-3 font-medium text-gray-500">위험비율</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-10 text-gray-400">
                  {search ? '검색 결과가 없습니다.' : '등록된 학교가 없습니다.'}
                </td>
              </tr>
            ) : (
              filtered.map((school) => {
                const dangerRatio =
                  school.total_students > 0
                    ? Math.round((school.danger_count / school.total_students) * 100)
                    : 0
                const label = dangerRatio >= 20 ? riskLabel('danger') : dangerRatio >= 10 ? riskLabel('attention') : riskLabel('normal')
                return (
                  <tr
                    key={school.school_id}
                    className="border-b border-gray-100 hover:bg-blue-50 transition-colors cursor-pointer"
                    onClick={() => navigate(`/edu-office/schools/${school.school_id}`)}
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center">
                          <Building2 className="w-3.5 h-3.5 text-indigo-600" />
                        </div>
                        <span className="font-medium text-gray-800">{school.school_name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-center text-gray-700">{school.total_students}명</td>
                    <td className="px-4 py-4 text-center">
                      <span className="text-red-600 font-medium">{school.danger_count}</span>
                    </td>
                    <td className="px-4 py-4 text-center">
                      <span className="text-amber-600 font-medium">{school.attention_count}</span>
                    </td>
                    <td className="px-4 py-4 text-center hidden sm:table-cell">
                      <span className="text-green-600 font-medium">{school.normal_count}</span>
                    </td>
                    <td className="px-4 py-4 text-center text-gray-700 hidden sm:table-cell">{school.avg_score.toFixed(1)}</td>
                    <td className="px-4 py-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${label.cls}`}>
                        {dangerRatio}% {label.text}
                      </span>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
        </div>
      </div>

      {/* 학교 추가 모달 */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-gray-100">
              <h3 className="text-base font-semibold text-gray-900">학교 추가</h3>
              <button onClick={() => { setShowModal(false); setFormError('') }} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">학교명 <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="예: 베이칼 제2초등학교"
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">학교 코드</label>
                <input
                  type="text"
                  value={form.school_code}
                  onChange={(e) => setForm((f) => ({ ...f, school_code: e.target.value }))}
                  placeholder="예: BK002"
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">주소</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                  placeholder="예: 강원도 춘천시 ..."
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">교장명</label>
                  <input
                    type="text"
                    value={form.principal_name}
                    onChange={(e) => setForm((f) => ({ ...f, principal_name: e.target.value }))}
                    placeholder="홍길동"
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">연락처</label>
                  <input
                    type="text"
                    value={form.contact_phone}
                    onChange={(e) => setForm((f) => ({ ...f, contact_phone: e.target.value }))}
                    placeholder="033-000-0000"
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              {formError && <p className="text-xs text-red-500">{formError}</p>}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); setFormError('') }}
                  className="flex-1 px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving ? '저장 중...' : '저장'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
