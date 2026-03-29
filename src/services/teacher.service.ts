import { supabase, USE_MOCK } from '@/lib/supabase'
import { mockTeachers, mockClasses, mockTeacherClasses, mockStudents, getLatestRiskScore } from '@/mock/mockData'
import type { Teacher, Class } from '@/types/database.types'

// ============================================================
// teacher.service.ts
// ============================================================

export interface ClassWithStudents extends Class {
  studentCount: number
  dangerCount: number
}

/** 학교 소속 교사 목록 */
export async function getTeachersBySchool(schoolId: string): Promise<Teacher[]> {
  if (USE_MOCK) {
    return mockTeachers.filter((t) => t.school_id === schoolId)
  }

  const { data, error } = await supabase
    .from('teachers')
    .select('*, profile:profiles(full_name, email)')
    .eq('school_id', schoolId)

  if (error) throw new Error(error.message)
  return (data as Teacher[]) ?? []
}

/** 교사 1인의 담당 학급 목록 */
export async function getClassesByTeacher(teacherId: string): Promise<ClassWithStudents[]> {
  if (USE_MOCK) {
    const myClassIds = mockTeacherClasses
      .filter((tc) => tc.teacher_id === teacherId)
      .map((tc) => tc.class_id)

    return mockClasses
      .filter((c) => myClassIds.includes(c.id))
      .map((c) => {
        const students = mockStudents.filter((s) => {
          const grade = c.grade
          return s.grade === grade && s.school_id === 'sch-001'
        })
        const dangerCount = students.filter(
          (s) => getLatestRiskScore(s.id)?.risk_level === 'danger'
        ).length
        return { ...c, studentCount: students.length, dangerCount }
      })
  }

  // ── REAL ──
  const { data: tcData } = await supabase
    .from('teacher_classes')
    .select('class_id')
    .eq('teacher_id', teacherId)

  const classIds = (tcData ?? []).map((tc: { class_id: string }) => tc.class_id)

  const { data: classData, error } = await supabase
    .from('classes')
    .select('*')
    .in('id', classIds)

  if (error) throw new Error(error.message)
  return (classData ?? []).map((c: Class) => ({ ...c, studentCount: 0, dangerCount: 0 }))
}

/** 학교 내 전체 학급 */
export async function getClassesBySchool(schoolId: string): Promise<ClassWithStudents[]> {
  if (USE_MOCK) {
    return mockClasses
      .filter((c) => c.school_id === schoolId)
      .map((c) => {
        const students = mockStudents.filter((s) => s.grade === c.grade && s.school_id === schoolId)
        const dangerCount = students.filter(
          (s) => getLatestRiskScore(s.id)?.risk_level === 'danger'
        ).length
        return { ...c, studentCount: students.length, dangerCount }
      })
  }

  const { data, error } = await supabase.from('classes').select('*').eq('school_id', schoolId)
  if (error) throw new Error(error.message)
  return (data ?? []).map((c: Class) => ({ ...c, studentCount: 0, dangerCount: 0 }))
}

/** profile_id 로 교사 row 조회 */
export async function getTeacherByProfileId(profileId: string): Promise<Teacher | null> {
  if (USE_MOCK) {
    return mockTeachers.find((t) => t.profile_id === profileId) ?? null
  }

  const { data, error } = await supabase
    .from('teachers')
    .select('*, profile:profiles(full_name, email)')
    .eq('profile_id', profileId)
    .single()

  if (error) return null
  return data as Teacher
}
