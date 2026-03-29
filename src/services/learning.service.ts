import { supabase, USE_MOCK } from '@/lib/supabase'
import { mockLearningContents, mockLearningSessions } from '@/mock/mockData'
import { upsertRiskScore } from '@/services/student.service'
import type { LearningContent, LearningSession } from '@/types/database.types'

// ============================================================
// learning.service.ts
// ============================================================

/** 학생 학년/난이도 기준 학습 콘텐츠 목록 */
export async function getLearningContents(grade: number, difficulty?: number): Promise<LearningContent[]> {
  if (USE_MOCK) {
    return mockLearningContents.filter(
      (lc) =>
        lc.grade_level === grade &&
        lc.is_active &&
        (difficulty === undefined || lc.difficulty_level === difficulty)
    )
  }

  let query = supabase
    .from('learning_contents')
    .select('*')
    .eq('grade_level', grade)
    .eq('is_active', true)

  if (difficulty !== undefined) query = query.eq('difficulty_level', difficulty)

  const { data, error } = await query.order('difficulty_level')
  if (error) throw new Error(error.message)
  return (data as LearningContent[]) ?? []
}

/** 콘텐츠 단건 */
export async function getLearningContent(contentId: string): Promise<LearningContent | null> {
  if (USE_MOCK) {
    return mockLearningContents.find((lc) => lc.id === contentId) ?? null
  }

  const { data, error } = await supabase
    .from('learning_contents')
    .select('*')
    .eq('id', contentId)
    .single()

  if (error) return null
  return data as LearningContent
}

/** 학습 세션 시작 */
export async function startLearningSession(studentId: string, contentId: string): Promise<LearningSession> {
  if (USE_MOCK) {
    const session: LearningSession = {
      id: `ls-${Date.now()}`,
      student_id: studentId,
      content_id: contentId,
      started_at: new Date().toISOString(),
      completed_at: null,
      status: 'in_progress',
      score: null,
      created_at: new Date().toISOString(),
    }
    mockLearningSessions.push(session)
    return session
  }

  const { data, error } = await supabase
    .from('learning_sessions')
    .insert({
      student_id: studentId,
      content_id: contentId,
      started_at: new Date().toISOString(),
      status: 'in_progress',
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data as LearningSession
}

/** 학습 세션 완료 */
export async function completeLearningSession(sessionId: string, score: number): Promise<void> {
  if (USE_MOCK) {
    const session = mockLearningSessions.find((ls) => ls.id === sessionId)
    if (session) {
      session.completed_at = new Date().toISOString()
      session.status = 'completed'
      session.score = score
      // ── 위험도 재계산 ──
      await upsertRiskScore({ studentId: session.student_id, learningScore: score })
    }
    return
  }

  await supabase
    .from('learning_sessions')
    .update({ completed_at: new Date().toISOString(), status: 'completed', score })
    .eq('id', sessionId)

  // 세션의 student_id 조회 후 위험도 재계산
  const { data: sessionData } = await supabase
    .from('learning_sessions')
    .select('student_id')
    .eq('id', sessionId)
    .single()

  if (sessionData) {
    await upsertRiskScore({ studentId: (sessionData as { student_id: string }).student_id, learningScore: score })
  }
}
