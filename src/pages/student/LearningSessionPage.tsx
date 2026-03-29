import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, CheckCircle } from 'lucide-react'
import { Card } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { getLearningContent, startLearningSession, completeLearningSession } from '@/services/learning.service'
import { useAuthStore } from '@/store/authStore'
import { mockStudents } from '@/mock/mockData'
import { ROUTES } from '@/constants/routes'
import type { LearningContent } from '@/types/database.types'
import { clsx } from 'clsx'

interface ContentItem {
  index: number
  question: string
  type: string
  choices: string[]
  answer: string
  hint?: string
  error_category?: string
}

export default function LearningSessionPage() {
  const { contentId } = useParams<{ contentId: string }>()
  const navigate = useNavigate()
  const profile = useAuthStore((s) => s.profile)

  const [content, setContent] = useState<LearningContent | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [currentIdx, setCurrentIdx] = useState(0)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [revealed, setRevealed] = useState<Record<number, boolean>>({})
  const [finished, setFinished] = useState(false)
  const [loading, setLoading] = useState(true)

  const studentRow = mockStudents.find((s) => s.profile_id === profile?.id)

  useEffect(() => {
    if (!contentId || !studentRow) return
    const init = async () => {
      try {
        const lc = await getLearningContent(contentId)
        setContent(lc)
        const sess = await startLearningSession(studentRow.id, contentId)
        setSessionId(sess.id)
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [contentId, studentRow?.id])

  const items: ContentItem[] = (content?.content_body as { items: ContentItem[] })?.items ?? []
  const currentItem = items[currentIdx]

  const handleSelect = (answer: string) => {
    if (revealed[currentIdx]) return
    setAnswers((prev) => ({ ...prev, [currentIdx]: answer }))
    setRevealed((prev) => ({ ...prev, [currentIdx]: true }))
  }

  const handleFinish = useCallback(async () => {
    if (!sessionId) return
    const correct = items.filter((item, i) => answers[i] === item.answer).length
    const score = Math.round((correct / items.length) * 100)
    await completeLearningSession(sessionId, score)
    setFinished(true)
  }, [sessionId, items, answers])

  if (loading) return <LoadingSpinner />
  if (!content || !currentItem) return <div className="p-6 text-gray-500">콘텐츠를 불러올 수 없습니다.</div>

  const selectedAnswer = answers[currentIdx]
  const isRevealed = revealed[currentIdx]
  const isCorrect = selectedAnswer === currentItem.answer
  const isLast = currentIdx === items.length - 1

  if (finished) {
    const correct = items.filter((item, i) => answers[i] === item.answer).length
    const score = Math.round((correct / items.length) * 100)
    return (
      <div className="p-6 max-w-lg mx-auto text-center">
        <div className="w-20 h-20 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-5">
          <CheckCircle className="w-10 h-10 text-blue-500" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">학습 완료!</h2>
        <p className="text-gray-500 text-sm mb-6">
          {correct}/{items.length} 문제 정답 · {score}점
        </p>
        <div className="space-y-3">
          <Button fullWidth onClick={() => navigate(ROUTES.student.learning)}>다른 콘텐츠 학습하기</Button>
          <Button fullWidth variant="outline" onClick={() => navigate(ROUTES.student.home)}>홈으로</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-5"
      >
        <ChevronLeft className="w-4 h-4" /> 돌아가기
      </button>

      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-bold text-gray-900">{content.title}</h2>
        <span className="text-sm text-gray-400">{currentIdx + 1} / {items.length}</span>
      </div>

      {/* 진행 바 */}
      <div className="w-full h-1.5 bg-gray-100 rounded-full mb-6">
        <div
          className="h-full bg-blue-600 rounded-full transition-all"
          style={{ width: `${((currentIdx + 1) / items.length) * 100}%` }}
        />
      </div>

      {/* 문항 */}
      <Card className="mb-5">
        <p className="text-sm font-medium text-gray-800 mb-5 leading-relaxed whitespace-pre-line">
          {currentItem.question}
        </p>

        <div className="space-y-2">
          {currentItem.choices.map((choice) => {
            const isSelected = selectedAnswer === choice
            const isAnswer = choice === currentItem.answer

            return (
              <button
                key={choice}
                onClick={() => handleSelect(choice)}
                className={clsx(
                  'diagnostic-option',
                  !isRevealed && isSelected && 'selected',
                  isRevealed && isAnswer && 'correct',
                  isRevealed && isSelected && !isAnswer && 'incorrect'
                )}
              >
                {choice}
              </button>
            )
          })}
        </div>

        {/* 정답/오답 피드백 */}
        {isRevealed && (
          <div
            className={clsx(
              'mt-4 p-3 rounded-lg text-sm',
              isCorrect ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
            )}
          >
            {isCorrect ? (
              <>✅ 정답입니다!</>
            ) : (
              <>❌ 정답은 <strong>{currentItem.answer}</strong>입니다.</>
            )}
            {currentItem.hint && !isCorrect && (
              <p className="mt-1 text-xs opacity-80">힌트: {currentItem.hint}</p>
            )}
          </div>
        )}
      </Card>

      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
          disabled={currentIdx === 0}
        >
          <ChevronLeft className="w-4 h-4" /> 이전
        </Button>

        {isLast ? (
          <Button onClick={handleFinish} disabled={!isRevealed}>
            <CheckCircle className="w-4 h-4" /> 완료
          </Button>
        ) : (
          <Button
            onClick={() => setCurrentIdx((i) => i + 1)}
            disabled={!isRevealed}
          >
            다음 <ChevronRight className="w-4 h-4" />
          </Button>
        )}
      </div>
    </div>
  )
}
