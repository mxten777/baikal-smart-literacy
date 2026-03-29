import { useEffect, useState } from 'react'
import { Mail, Phone, Users } from 'lucide-react'
import { Card, CardHeader } from '@/components/common/Card'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { EmptyState } from '@/components/common/EmptyState'
import { useAuthStore } from '@/store/authStore'
import { getTeachersBySchool, getClassesByTeacher } from '@/services/teacher.service'
import type { Teacher } from '@/types/database.types'

export default function TeacherManagementPage() {
  const profile = useAuthStore((s) => s.profile)
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [loading, setLoading] = useState(true)
  const [classMap, setClassMap] = useState<Record<string, number>>({})

  useEffect(() => {
    if (!profile?.school_id) return
    const load = async () => {
      try {
        const ts = await getTeachersBySchool(profile.school_id!)
        setTeachers(ts)

        const results = await Promise.all(ts.map((t) => getClassesByTeacher(t.id)))
        const map: Record<string, number> = {}
        ts.forEach((t, i) => { map[t.id] = results[i].length })
        setClassMap(map)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [profile])

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">교사 관리</h2>
        <span className="text-sm text-gray-400">총 {teachers.length}명</span>
      </div>

      {teachers.length === 0 ? (
        <EmptyState title="등록된 교사가 없습니다." />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {teachers.map((t) => (
            <Card key={t.id}>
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
    </div>
  )
}
