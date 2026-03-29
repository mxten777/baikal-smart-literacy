import { supabase, USE_MOCK } from '@/lib/supabase'
import { mockSchools, mockTeachers, mockStudents, mockSchoolStats, mockMonthlyTrend, getLatestRiskScore } from '@/mock/mockData'
import type { School } from '@/types/database.types'

// ============================================================
// school.service.ts
// ============================================================

export interface SchoolStat {
  school_id: string
  school_name: string
  total_students: number
  danger_count: number
  attention_count: number
  normal_count: number
  avg_score: number
  last_activity: string
}

export interface MonthlyTrend {
  month: string
  avg_score: number
  danger_count: number
}

/** 교육청 소속 전체 학교 통계 (교육청 대시보드용) */
interface SchoolStatRaw {
  school_id: string
  school_name: string
  total_students: number
  danger_count: number
  attention_count: number
  normal_count: number
  avg_score: number | null
  last_activity: string | null
}

export async function getSchoolStatsByOffice(_educationOfficeId: string): Promise<SchoolStat[]> {
  if (USE_MOCK) {
    return mockSchoolStats
  }

  const { data, error } = await supabase
    .rpc('get_school_stats_by_office', { p_office_id: _educationOfficeId })

  if (error) throw new Error(error.message)
  return (data as SchoolStatRaw[] ?? []).map((s) => ({
    school_id: s.school_id,
    school_name: s.school_name,
    total_students: Number(s.total_students) || 0,
    danger_count: Number(s.danger_count) || 0,
    attention_count: Number(s.attention_count) || 0,
    normal_count: Number(s.normal_count) || 0,
    avg_score: Number(s.avg_score) || 0,
    last_activity: s.last_activity ?? '',
  }))
}

/** 월별 추이 */
export async function getMonthlyTrend(_educationOfficeId: string): Promise<MonthlyTrend[]> {
  if (USE_MOCK) return mockMonthlyTrend

  const { data, error } = await supabase
    .rpc('get_monthly_trend', { p_office_id: _educationOfficeId })

  if (error) throw new Error(error.message)
  return (data as Array<{ month: string; avg_score: number | null; danger_count: number }> ?? []).map((m) => ({
    month: m.month,
    avg_score: Number(m.avg_score) || 0,
    danger_count: Number(m.danger_count) || 0,
  }))
}

export interface CreateSchoolInput {
  education_office_id: string
  name: string
  address?: string
  principal_name?: string
  contact_phone?: string
  school_code?: string
}

/** 학교 생성 */
export async function createSchool(input: CreateSchoolInput): Promise<School> {
  const { data, error } = await supabase
    .from('schools')
    .insert(input)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data as School
}

/** 단일 학교 */
export async function getSchoolById(schoolId: string): Promise<School | null> {
  if (USE_MOCK) {
    return mockSchools.find((s) => s.id === schoolId) ?? null
  }

  const { data, error } = await supabase
    .from('schools')
    .select('*')
    .eq('id', schoolId)
    .single()

  if (error) return null
  return data as School
}

/** 학교 대시보드 요약 */
export async function getSchoolDashboardSummary(schoolId: string) {
  if (USE_MOCK) {
    const students = mockStudents.filter((s) => s.school_id === schoolId)
    const teachers = mockTeachers.filter((t) => t.school_id === schoolId)

    let danger = 0, attention = 0, normal = 0
    let totalScore = 0, scoredCount = 0

    students.forEach((s) => {
      const rs = getLatestRiskScore(s.id)
      if (rs) {
        if (rs.risk_level === 'danger') danger++
        else if (rs.risk_level === 'attention') attention++
        else normal++
        totalScore += rs.total_risk_score
        scoredCount++
      }
    })

    return {
      totalStudents: students.length,
      totalTeachers: teachers.length,
      dangerCount: danger,
      attentionCount: attention,
      normalCount: normal,
      avgScore: scoredCount > 0 ? Math.round(totalScore / scoredCount) : 0,
    }
  }

  // ── REAL ──
  const [studentsRes, teachersRes, riskRes] = await Promise.all([
    supabase.from('students').select('id').eq('school_id', schoolId),
    supabase.from('teachers').select('id').eq('school_id', schoolId),
    supabase
      .from('risk_scores')
      .select('student_id, risk_level, total_risk_score, calculated_at')
      .in(
        'student_id',
        (await supabase.from('students').select('id').eq('school_id', schoolId)).data?.map(
          (s: { id: string }) => s.id
        ) ?? []
      )
      .order('calculated_at', { ascending: false }),
  ])

  const totalStudents = studentsRes.data?.length ?? 0
  const totalTeachers = teachersRes.data?.length ?? 0

  // student_id 기준 최신 위험도만 집계
  const seen = new Set<string>()
  let danger = 0, attention = 0, normal = 0, totalScore = 0, scoredCount = 0
  for (const r of riskRes.data ?? []) {
    if (seen.has(r.student_id)) continue
    seen.add(r.student_id)
    if (r.risk_level === 'danger') danger++
    else if (r.risk_level === 'attention') attention++
    else normal++
    totalScore += Number(r.total_risk_score)
    scoredCount++
  }

  return {
    totalStudents,
    totalTeachers,
    dangerCount: danger,
    attentionCount: attention,
    normalCount: normal,
    avgScore: scoredCount > 0 ? Math.round(totalScore / scoredCount) : 0,
  }
}
