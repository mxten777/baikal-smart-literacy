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

/** 교사 초대 (Supabase Auth 초대 이메일 발송 + teachers row 생성) */
export async function inviteTeacher(
  schoolId: string,
  email: string,
  fullName: string,
  employeeNumber: string
): Promise<{ success: boolean; message: string }> {
  if (USE_MOCK) {
    const id = `teacher-mock-${Date.now()}`
    mockTeachers.push({
      id,
      school_id: schoolId,
      profile_id: `profile-mock-${Date.now()}`,
      employee_number: employeeNumber,
      created_at: new Date().toISOString(),
      profile: { full_name: fullName, email },
    } as Teacher)
    return { success: true, message: `${fullName} 교사가 등록되었습니다. (Mock)` }
  }

  // Supabase Admin API 가 없으므로 profiles + teachers row 직접 생성
  // (실제 운영 시에는 Edge Function 또는 관리자 패널 사용 권장)
  const { data: profileData, error: profileError } = await supabase
    .from('profiles')
    .insert({ full_name: fullName, email, role: 'teacher' })
    .select('id')
    .single()

  if (profileError) return { success: false, message: profileError.message }

  const { error: teacherError } = await supabase
    .from('teachers')
    .insert({ school_id: schoolId, profile_id: profileData.id, employee_number: employeeNumber })

  if (teacherError) return { success: false, message: teacherError.message }
  return { success: true, message: `${fullName} 교사가 등록되었습니다.` }
}

/** 교사 삭제 */
export async function deleteTeacher(teacherId: string): Promise<void> {
  if (USE_MOCK) {
    const idx = mockTeachers.findIndex((t) => t.id === teacherId)
    if (idx !== -1) mockTeachers.splice(idx, 1)
    return
  }
  await supabase.from('teachers').delete().eq('id', teacherId)
}
