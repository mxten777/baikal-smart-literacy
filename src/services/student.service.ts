import { supabase, USE_MOCK } from '@/lib/supabase'
import {
  mockStudents,
  mockRiskScores,
  mockLearningSessions,
  mockDiagnosticAttempts,
  mockTeachers,
  getLatestRiskScore,
} from '@/mock/mockData'
import { calculateReadingAccuracyScore, calculateComprehensionScore, calculateTotalRiskScore } from '@/utils/scoreCalculator'
import { determineRiskLevel } from '@/constants/riskLevels'
import { createRiskAlert } from '@/services/notification.service'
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

export interface UpsertRiskScoreInput {
  studentId: string
  attemptId?: string | null
  answers?: Array<{ question_type?: string; is_correct: boolean }>
  learningScore?: number      // 학습 완료 점수 0~100
}

/**
 * 진단 제출 또는 학습 완료 후 risk_scores 를 계산해서 upsert 한다.
 * - answers 가 있으면 진단 기반 RAS/CS 계산
 * - learningScore 가 있으면 기존 최신 점수를 가중 평균으로 갱신
 */
export async function upsertRiskScore(input: UpsertRiskScoreInput): Promise<RiskScore | null> {
  const { studentId, attemptId, answers, learningScore } = input

  // 현재 최신 risk_score 가져오기 (학습완료 시 참조용)
  const latest = await (async () => {
    if (USE_MOCK) return getLatestRiskScore(studentId)
    const { data } = await supabase
      .from('risk_scores')
      .select('*')
      .eq('student_id', studentId)
      .order('calculated_at', { ascending: false })
      .limit(1)
      .single()
    return data as RiskScore | null
  })()

  // ── 점수 계산 ──
  let ras = latest?.reading_accuracy_score ?? 0
  let cs = latest?.comprehension_score ?? 0
  const lcr = latest?.learning_completion_rate ?? 0
  const res = latest?.repeated_error_score ?? 0

  if (answers && answers.length > 0) {
    const typed = answers.map((a) => ({
      question_type: (a.question_type ?? 'reading_sentence') as 'reading_sentence' | 'comprehension_mc' | 'fill_blank',
      is_correct: a.is_correct,
    }))
    ras = calculateReadingAccuracyScore(typed)
    cs = calculateComprehensionScore(typed) || ras  // 이해도 문항 없으면 ras 사용
  }

  // 학습 완료 점수가 있으면 기존 점수와 7:3 가중 평균
  const effectiveRas = learningScore !== undefined ? Math.round(ras * 0.7 + learningScore * 0.3) : ras
  const effectiveCs = learningScore !== undefined ? Math.round(cs * 0.7 + learningScore * 0.3) : cs
  const newLcr = learningScore !== undefined ? Math.min(100, lcr + 5) : lcr  // 학습 완료 시 5점 누적

  const trs = calculateTotalRiskScore(effectiveRas, effectiveCs, newLcr, res)
  const riskLevel = determineRiskLevel(trs)

  // ── 위험도 등급 변경 감지 → 알림 생성 ──
  const prevLevel = latest?.risk_level
  const levelChanged = prevLevel && prevLevel !== riskLevel
  // 정상→관심, 정상→위험, 관심→위험 시 알림 발송
  const shouldAlert = levelChanged && (
    (prevLevel === 'normal' && riskLevel !== 'normal') ||
    (prevLevel === 'attention' && riskLevel === 'danger')
  )

  const record = {
    student_id: studentId,
    attempt_id: attemptId ?? null,
    calculated_at: new Date().toISOString(),
    reading_accuracy_score: effectiveRas,
    comprehension_score: effectiveCs,
    learning_completion_rate: newLcr,
    repeated_error_score: res,
    total_risk_score: trs,
    risk_level: riskLevel,
    notes: null,
  }

  if (USE_MOCK) {
    const newEntry: RiskScore = { id: `rs-${Date.now()}`, created_at: new Date().toISOString(), ...record }
    mockRiskScores.push(newEntry)
    // 알림 생성 (Mock)
    if (shouldAlert) {
      const student = mockStudents.find((s) => s.id === studentId)
      const studentName = student?.profile?.full_name ?? student?.student_number ?? studentId.slice(0, 6)
      const teacher = mockTeachers.find((t) => t.school_id === student?.school_id)
      if (teacher) {
        await createRiskAlert({ recipientId: teacher.profile_id, studentId, studentName, prevLevel: prevLevel!, newLevel: riskLevel })
      }
    }
    return newEntry
  }

  const { data, error } = await supabase
    .from('risk_scores')
    .insert(record)
    .select()
    .single()

  if (error) {
    console.error('upsertRiskScore error:', error.message)
    return null
  }

  // 알림 생성 (Real)
  if (shouldAlert) {
    const { data: studentData } = await supabase
      .from('students')
      .select('student_number, school_id, profile:profiles(full_name)')
      .eq('id', studentId)
      .single()
    if (studentData) {
      const studentName = (studentData as { profile?: { full_name?: string }; student_number?: string }).profile?.full_name ?? (studentData as { student_number?: string }).student_number ?? studentId.slice(0, 6)
      const schoolId = (studentData as { school_id: string }).school_id
      // 담당 교사 조회
      const { data: teacherData } = await supabase
        .from('teachers')
        .select('profile_id')
        .eq('school_id', schoolId)
        .limit(1)
        .single()
      if (teacherData) {
        await createRiskAlert({ recipientId: (teacherData as { profile_id: string }).profile_id, studentId, studentName, prevLevel: prevLevel!, newLevel: riskLevel })
      }
    }
  }

  return data as RiskScore
}

export interface CreateStudentInput {
  schoolId: string
  fullName: string
  grade: number
  gender: 'M' | 'F' | null
  studentNumber: string
  birthDate?: string
}

/** 학생 생성 */
export async function createStudent(input: CreateStudentInput): Promise<{ success: boolean; message: string }> {
  if (USE_MOCK) {
    const id = `student-mock-${Date.now()}`
    const profileId = `profile-mock-${Date.now()}`
    mockStudents.push({
      id,
      profile_id: profileId,
      school_id: input.schoolId,
      student_number: input.studentNumber,
      grade: input.grade,
      birth_date: input.birthDate ?? null,
      gender: input.gender,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      profile: { full_name: input.fullName, email: '' },
    } as Student)
    return { success: true, message: `${input.fullName} 학생이 등록되었습니다. (Mock)` }
  }

  const { data: profileData, error: profileError } = await supabase
    .from('profiles')
    .insert({ full_name: input.fullName, email: `${input.studentNumber}@student.local`, role: 'student' })
    .select('id')
    .single()

  if (profileError) return { success: false, message: profileError.message }

  const { error: studentError } = await supabase.from('students').insert({
    profile_id: profileData.id,
    school_id: input.schoolId,
    student_number: input.studentNumber,
    grade: input.grade,
    gender: input.gender,
    birth_date: input.birthDate ?? null,
  })

  if (studentError) return { success: false, message: studentError.message }
  return { success: true, message: `${input.fullName} 학생이 등록되었습니다.` }
}

/** 학생 삭제 */
export async function deleteStudent(studentId: string): Promise<void> {
  if (USE_MOCK) {
    const idx = mockStudents.findIndex((s) => s.id === studentId)
    if (idx !== -1) mockStudents.splice(idx, 1)
    return
  }
  await supabase.from('students').delete().eq('id', studentId)
}
