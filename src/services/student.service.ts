import { supabase, USE_MOCK } from '@/lib/supabase'
import {
  mockStudents,
  mockRiskScores,
  mockLearningSessions,
  mockDiagnosticAttempts,
  getLatestRiskScore,
} from '@/mock/mockData'
import type { Student, RiskScore, LearningSession, DiagnosticAttempt } from '@/types/database.types'
import type { RiskLevel } from '@/types/common.types'

// ============================================================
// student.service.ts
// ============================================================

export interface StudentWithRisk extends Student {
  latestRiskScore?: RiskScore
}

/** 학교 기준 전체 학생 목록 (최신 위험도 포함) */
export async function getStudentsBySchool(schoolId: string): Promise<StudentWithRisk[]> {
  if (USE_MOCK) {
    // ── MOCK ──
    return mockStudents
      .filter((s) => s.school_id === schoolId)
      .map((s) => ({ ...s, latestRiskScore: getLatestRiskScore(s.id) }))
    // ── END MOCK ──
  }

  // ── REAL ──
  const { data, error } = await supabase
    .from('students')
    .select('*, profile:profiles(full_name, email)')
    .eq('school_id', schoolId)
    .order('grade')

  if (error) throw new Error(error.message)

  const students = (data as Student[]) ?? []
  const studentIds = students.map((s) => s.id)

  const { data: riskData } = await supabase
    .from('risk_scores')
    .select('*')
    .in('student_id', studentIds)
    .order('calculated_at', { ascending: false })

  return students.map((s) => ({
    ...s,
    latestRiskScore: (riskData as RiskScore[]).find((r) => r.student_id === s.id),
  }))
}

/** 학생 단순 목록 (grade 필터 옵션) */
export async function getStudents(options?: { schoolId?: string; grade?: number }): Promise<StudentWithRisk[]> {
  if (!options?.schoolId) return []
  const all = await getStudentsBySchool(options.schoolId)
  if (options.grade) return all.filter((s) => s.grade === options.grade)
  return all
}

/** 단일 학생 */
export async function getStudentById(studentId: string): Promise<StudentWithRisk | null> {
  if (USE_MOCK) {
    const s = mockStudents.find((s) => s.id === studentId) ?? null
    if (!s) return null
    return { ...s, latestRiskScore: getLatestRiskScore(s.id) }
  }

  const { data, error } = await supabase
    .from('students')
    .select('*, profile:profiles(full_name, email)')
    .eq('id', studentId)
    .single()

  if (error) return null
  return data as StudentWithRisk
}

/** profile_id 로 학생 조회 */
export async function getStudentByProfileId(profileId: string): Promise<StudentWithRisk | null> {
  if (USE_MOCK) {
    const s = mockStudents.find((s) => s.profile_id === profileId) ?? null
    if (!s) return null
    return { ...s, latestRiskScore: getLatestRiskScore(s.id) }
  }

  const { data, error } = await supabase
    .from('students')
    .select('*, profile:profiles(full_name, email)')
    .eq('profile_id', profileId)
    .single()

  if (error) return null

  const s = data as StudentWithRisk
  const { data: riskData } = await supabase
    .from('risk_scores')
    .select('*')
    .eq('student_id', s.id)
    .order('calculated_at', { ascending: false })
    .limit(1)
    .single()

  return { ...s, latestRiskScore: riskData ?? undefined }
}

/** 위험도 이력 */
export async function getRiskScoreHistory(studentId: string): Promise<RiskScore[]> {
  if (USE_MOCK) {
    return mockRiskScores
      .filter((r) => r.student_id === studentId)
      .sort((a, b) => a.calculated_at.localeCompare(b.calculated_at))
  }

  const { data, error } = await supabase
    .from('risk_scores')
    .select('*')
    .eq('student_id', studentId)
    .order('calculated_at')

  if (error) throw new Error(error.message)
  return (data as RiskScore[]) ?? []
}

/** 학습 세션 이력 */
export async function getLearningSessions(studentId: string): Promise<LearningSession[]> {
  if (USE_MOCK) {
    return mockLearningSessions.filter((ls) => ls.student_id === studentId)
  }

  const { data, error } = await supabase
    .from('learning_sessions')
    .select('*, content:learning_contents(title, skill_focus)')
    .eq('student_id', studentId)
    .order('started_at', { ascending: false })

  if (error) throw new Error(error.message)
  return (data as LearningSession[]) ?? []
}

/** 진단 시도 이력 */
export async function getDiagnosticAttempts(studentId: string): Promise<DiagnosticAttempt[]> {
  if (USE_MOCK) {
    return mockDiagnosticAttempts.filter((a) => a.student_id === studentId)
  }

  const { data, error } = await supabase
    .from('diagnostic_attempts')
    .select('*')
    .eq('student_id', studentId)
    .order('started_at', { ascending: false })

  if (error) throw new Error(error.message)
  return (data as DiagnosticAttempt[]) ?? []
}

/** 학교별 위험 등급 요약 */
export async function getRiskSummaryBySchool(schoolId: string): Promise<Record<RiskLevel, number>> {
  const students = await getStudentsBySchool(schoolId)
  const summary: Record<RiskLevel, number> = { normal: 0, attention: 0, danger: 0 }
  students.forEach((s) => {
    const level = s.latestRiskScore?.risk_level
    if (level) summary[level]++
  })
  return summary
}
