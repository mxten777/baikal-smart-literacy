import { supabase, USE_MOCK } from '@/lib/supabase'
import { mockDiagnosticTests, mockDiagnosticQuestions, mockDiagnosticAttempts } from '@/mock/mockData'
import { upsertRiskScore } from '@/services/student.service'
import type { DiagnosticTest, DiagnosticQuestion, DiagnosticAttempt } from '@/types/database.types'

// ============================================================
// diagnostic.service.ts
// ============================================================

/** 학년별 활성 테스트 목록 */
export async function getDiagnosticTestsByGrade(grade: number): Promise<DiagnosticTest[]> {
  if (USE_MOCK) {
    return mockDiagnosticTests.filter((t) => t.grade_level === grade && t.is_active)
  }

  const { data, error } = await supabase
    .from('diagnostic_tests')
    .select('*')
    .eq('grade_level', grade)
    .eq('is_active', true)
    .order('difficulty')

  if (error) throw new Error(error.message)
  return (data as DiagnosticTest[]) ?? []
}

/** 테스트 단건 */
export async function getDiagnosticTest(testId: string): Promise<DiagnosticTest | null> {
  if (USE_MOCK) {
    return mockDiagnosticTests.find((t) => t.id === testId) ?? null
  }

  const { data, error } = await supabase
    .from('diagnostic_tests')
    .select('*')
    .eq('id', testId)
    .single()

  if (error) return null
  return data as DiagnosticTest
}

/** 테스트의 문항 목록 */
export async function getDiagnosticQuestions(testId: string): Promise<DiagnosticQuestion[]> {
  if (USE_MOCK) {
    return mockDiagnosticQuestions
      .filter((q) => q.test_id === testId)
      .sort((a, b) => a.order_index - b.order_index)
  }

  const { data, error } = await supabase
    .from('diagnostic_questions')
    .select('*')
    .eq('test_id', testId)
    .order('order_index')

  if (error) throw new Error(error.message)
  return (data as DiagnosticQuestion[]) ?? []
}

export interface AnswerItem {
  question_id: string
  answer: string
  is_correct: boolean
  response_time_ms?: number
}

/** 진단 시도 저장 (답안 제출) */
export async function submitDiagnosticAttempt(
  studentId: string,
  testId: string,
  answers: AnswerItem[]
): Promise<DiagnosticAttempt> {
  const totalPoints = answers.length * 10
  const earnedPoints = answers.filter((a) => a.is_correct).length * 10
  const totalScore = Math.round((earnedPoints / totalPoints) * 100)

  if (USE_MOCK) {
    const attempt: DiagnosticAttempt = {
      id: `da-${Date.now()}`,
      student_id: studentId,
      test_id: testId,
      started_at: new Date().toISOString(),
      completed_at: new Date().toISOString(),
      status: 'completed',
      total_score: totalScore,
      created_at: new Date().toISOString(),
    }
    mockDiagnosticAttempts.push(attempt)
    // ── 위험도 자동 갱신 ──
    await upsertRiskScore({ studentId, attemptId: attempt.id, answers })
    return attempt
  }

  // ── REAL ──
  const { data: attemptData, error: attemptError } = await supabase
    .from('diagnostic_attempts')
    .insert({
      student_id: studentId,
      test_id: testId,
      started_at: new Date().toISOString(),
      completed_at: new Date().toISOString(),
      status: 'completed',
      total_score: totalScore,
    })
    .select()
    .single()

  if (attemptError) throw new Error(attemptError.message)

  // 결과 상세 저장
  const results = answers.map((a) => ({
    attempt_id: (attemptData as DiagnosticAttempt).id,
    question_id: a.question_id,
    student_answer: a.answer,
    is_correct: a.is_correct,
    response_time_ms: a.response_time_ms ?? null,
  }))

  await supabase.from('diagnostic_results').insert(results)

  // ── 위험도 자동 갱신 ──
  await upsertRiskScore({ studentId, attemptId: (attemptData as DiagnosticAttempt).id, answers })

  return attemptData as DiagnosticAttempt
}
