import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookOpen, ChevronRight, Tag } from 'lucide-react'
import { Card, CardHeader } from '@/components/common/Card'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { EmptyState } from '@/components/common/EmptyState'
import { getLearningContents } from '@/services/learning.service'
import { useAuthStore } from '@/store/authStore'
import { mockStudents } from '@/mock/mockData'
import { ROUTES } from '@/constants/routes'
import type { LearningContent } from '@/types/database.types'

const DIFFICULTY_LABEL = ['', '초급', '중급', '고급']

export default function LearningListPage() {
  const navigate = useNavigate()
  const profile = useAuthStore((s) => s.profile)
  const [contents, setContents] = useState<LearningContent[]>([])
  const [loading, setLoading] = useState(true)

  const studentRow = mockStudents.find((s) => s.profile_id === profile?.id)

  useEffect(() => {
    if (!studentRow) return
    getLearningContents(studentRow.grade).then(setContents).finally(() => setLoading(false))
  }, [studentRow?.id])

  if (loading) return <LoadingSpinner />

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h2 className="text-xl font-bold text-gray-900 mb-5">학습하기</h2>

      {contents.length === 0 ? (
        <EmptyState title="학습 콘텐츠가 없습니다." description="선생님이 콘텐츠를 추가하면 여기에 나타납니다." />
      ) : (
        <div className="space-y-3">
          {contents.map((lc) => (
            <button
              key={lc.id}
              onClick={() => navigate(ROUTES.student.learningSession.replace(':contentId', lc.id))}
              className="w-full flex items-center gap-4 p-4 rounded-xl border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-colors text-left bg-white shadow-sm"
            >
              <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
                <BookOpen className="w-6 h-6 text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-800">{lc.title}</p>
                <p className="text-xs text-gray-400 mt-1 truncate">{lc.description}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-[10px] bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full font-medium">
                    {DIFFICULTY_LABEL[lc.difficulty_level] ?? '기본'}
                  </span>
                  {(lc.skill_focus as string[]).map((skill) => (
                    <span key={skill} className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Tag className="w-2.5 h-2.5" /> {skill}
                    </span>
                  ))}
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
