// ============================================================
// DB 테이블 타입 — 04-database-design.md 기준
// ============================================================

// Supabase 제너릭용 Database 타입 (실제 연동 시 supabase gen types로 교체)
export type Database = Record<string, unknown>

export interface EducationOffice {
  id: string
  name: string
  region: string | null
  contact_email: string | null
  contact_phone: string | null
  created_at: string
  updated_at: string
}

export interface School {
  id: string
  education_office_id: string
  name: string
  address: string | null
  principal_name: string | null
  contact_phone: string | null
  school_code: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Teacher {
  id: string
  profile_id: string
  school_id: string
  employee_number: string | null
  created_at: string
  updated_at: string
  // 조인 데이터 (profiles)
  profile?: {
    full_name: string
    email: string
  }
}

export interface Student {
  id: string
  profile_id: string
  school_id: string
  student_number: string | null
  grade: number
  birth_date: string | null
  gender: 'M' | 'F' | null
  created_at: string
  updated_at: string
  // 조인 데이터
  profile?: {
    full_name: string
    email: string
  }
}

export interface Class {
  id: string
  school_id: string
  name: string
  grade: number
  class_number: number
  year: number
  created_at: string
  updated_at: string
}

export interface ClassStudent {
  id: string
  class_id: string
  student_id: string
  enrolled_at: string
}

export interface TeacherClass {
  id: string
  teacher_id: string
  class_id: string
  is_homeroom: boolean
  assigned_at: string
}

export interface DiagnosticTest {
  id: string
  title: string
  description: string | null
  grade_level: number
  difficulty: number
  time_limit_seconds: number | null
  is_active: boolean
  created_at: string
}

export interface DiagnosticQuestion {
  id: string
  test_id: string
  question_text: string
  question_type: 'reading_sentence' | 'comprehension_mc' | 'fill_blank'
  correct_answer: string
  choices: { options: string[]; correct: string } | null
  order_index: number
  points: number
  error_category: string | null
  created_at: string
}

export interface DiagnosticAttempt {
  id: string
  student_id: string
  test_id: string
  started_at: string
  completed_at: string | null
  status: 'in_progress' | 'completed' | 'abandoned'
  total_score: number | null
  created_at: string
}

export interface DiagnosticResult {
  id: string
  attempt_id: string
  question_id: string
  student_answer: string | null
  is_correct: boolean
  response_time_ms: number | null
  created_at: string
}

export interface LearningContent {
  id: string
  title: string
  content_type: 'reading' | 'quiz' | 'exercise'
  content_body: {
    items: LearningItem[]
  }
  grade_level: number
  difficulty_level: number
  skill_focus: string[]
  description: string | null
  is_active: boolean
  created_at: string
}

export interface LearningItem {
  index: number
  question: string
  type: 'multiple_choice' | 'fill_blank' | 'sentence_read'
  choices?: string[]
  answer: string
  hint?: string
  error_category?: string
}

export interface LearningSession {
  id: string
  student_id: string
  content_id: string
  started_at: string
  completed_at: string | null
  status: 'in_progress' | 'completed' | 'abandoned'
  score: number | null
  created_at: string
  // 조인 데이터
  content?: {
    title: string
    skill_focus: string[]
  }
}

export interface LearningResult {
  id: string
  session_id: string
  item_index: number
  student_answer: string | null
  is_correct: boolean
  error_category: string | null
  created_at: string
}

export interface RiskScore {
  id: string
  student_id: string
  attempt_id: string | null
  calculated_at: string
  reading_accuracy_score: number
  comprehension_score: number
  learning_completion_rate: number
  repeated_error_score: number
  total_risk_score: number
  risk_level: 'normal' | 'attention' | 'danger'
  notes: string | null
  created_at: string
}

export interface Report {
  id: string
  student_id: string
  generated_by: string
  generated_at: string
  report_type: 'diagnostic' | 'monthly' | 'comprehensive'
  period_start: string | null
  period_end: string | null
  content: ReportContent
  created_at: string
}

export interface ReportContent {
  period: { start: string; end: string }
  student: { id: string; name: string; grade: number; class: string }
  summary: {
    reading_accuracy_avg: number
    comprehension_avg: number
    learning_completion_rate: number
    risk_level: string
  }
  trend: { date: string; score: number }[]
  error_analysis: Record<string, number>
  recommendation: string
}

export interface Notification {
  id: string
  recipient_id: string
  sender_id: string | null
  title: string
  message: string
  type: 'risk_alert' | 'report_ready' | 'system' | 'assignment'
  related_student_id: string | null
  is_read: boolean
  created_at: string
}
