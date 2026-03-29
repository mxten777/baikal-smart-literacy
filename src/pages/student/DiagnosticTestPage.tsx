import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, CheckCircle, Clock } from 'lucide-react'
import { Card } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { getDiagnosticTest, getDiagnosticQuestions, submitDiagnosticAttempt } from '@/services/diagnostic.service'
import { getStudentByProfileId } from '@/services/student.service'
import { useAuthStore } from '@/store/authStore'
import { ROUTES } from '@/constants/routes'
import type { DiagnosticTest, DiagnosticQuestion } from '@/types/database.types'
import { clsx } from 'clsx'

export default function DiagnosticTestPage() {
  const { testId } = useParams<{ testId: string }>()
  const navigate = useNavigate()
  const profile = useAuthStore((s) => s.profile)

  const [test, setTest] = useState<DiagnosticTest | null>(null)
  const [questions, setQuestions] = useState<DiagnosticQuestion[]>([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!testId) return
    const load = async () => {
      try {
        const [t, qs] = await Promise.all([
          getDiagnosticTest(testId),
          getDiagnosticQuestions(testId),
        ])
        setTest(t)
        setQuestions(qs)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [testId])

  const currentQuestion = questions[currentIdx]
  const isLast = currentIdx === questions.length - 1
  const totalAnswered = Object.keys(answers).length

  const handleSelect = (questionId: string, answer: string) => {
    if (submitted) return
    setAnswers((prev) => ({ ...prev, [questionId]: answer }))
  }

  const handleSubmit = useCallback(async () => {
    if (!test || !profile) return
    setSubmitting(true)
    try {
      const studentRow = await getStudentByProfileId(profile.id)
      if (!studentRow) return

      const answerItems = questions.map((q) => {
        const givenAnswer = answers[q.id] ?? ''
        return {
          question_id: q.id,
          answer: givenAnswer,
          is_correct: givenAnswer === q.correct_answer,
        }
      })

      await submitDiagnosticAttempt(studentRow.id, test.id, answerItems)
      setSubmitted(true)
      // 결과 페이지로 이동
      navigate(ROUTES.student.diagnosticResult.replace(':testId', test.id))
    } finally {
      setSubmitting(false)
    }
  }, [test, profile, questions, answers, navigate])

  if (loading) return <LoadingSpinner />
  if (!test || !currentQuestion) return <div className="p-6 text-gray-500">테스트 정보를 불러올 수 없습니다.</div>

  const choices = (currentQuestion.choices as { options: string[] })?.options ?? []
  const selectedAnswer = answers[currentQuestion.id]

  return (
    <div className="p-6 max-w-2xl mx-auto">
      {/* 헤더 */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-5"
      >
        <ChevronLeft className="w-4 h-4" /> 돌아가기
      </button>

      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-bold text-gray-900">{test.title}</h2>
        <div className="flex items-center gap-1.5 text-sm text-gray-500">
          <Clock className="w-4 h-4" />
          <span>{currentIdx + 1} / {questions.length}</span>
        </div>
      </div>

      {/* 진행 바 */}
      <div className="w-full h-1.5 bg-gray-100 rounded-full mb-6">
        <div
          className="h-full bg-blue-600 rounded-full transition-all"
          style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
        />
      </div>

      {/* 문항 카드 */}
      <Card className="mb-5">
        <div className="flex items-start gap-3 mb-5">
          <span className="flex-shrink-0 w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
            {currentIdx + 1}
          </span>
          <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-line">
            {currentQuestion.question_text}
          </p>
        </div>

        <div className="space-y-2">
          {choices.map((choice: string) => (
            <button
              key={choice}
              onClick={() => handleSelect(currentQuestion.id, choice)}
              className={clsx(
                'diagnostic-option',
                selectedAnswer === choice && 'selected'
              )}
            >
              {choice}
            </button>
          ))}
        </div>
      </Card>

      {/* 네비게이션 */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
          disabled={currentIdx === 0}
        >
          <ChevronLeft className="w-4 h-4" /> 이전
        </Button>

        <span className="text-xs text-gray-400">{totalAnswered}/{questions.length} 답변</span>

        {isLast ? (
          <Button
            onClick={handleSubmit}
            isLoading={submitting}
            disabled={totalAnswered < questions.length}
          >
            <CheckCircle className="w-4 h-4" /> 제출하기
          </Button>
        ) : (
          <Button
            onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
            disabled={!selectedAnswer}
          >
            다음 <ChevronRight className="w-4 h-4" />
          </Button>
        )}
      </div>

      {/* 문항 번호 맵 */}
      <div className="flex flex-wrap gap-2 mt-6 justify-center">
        {questions.map((q, i) => (
          <button
            key={q.id}
            onClick={() => setCurrentIdx(i)}
            className={clsx(
              'w-8 h-8 rounded-lg text-xs font-medium transition-colors',
              i === currentIdx ? 'bg-blue-600 text-white' :
              answers[q.id] ? 'bg-green-100 text-green-700' :
              'bg-gray-100 text-gray-500 hover:bg-gray-200'
            )}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  )
}
