-- ============================================================
-- 베이칼 스마트 리터러시 — Supabase DB 스키마
-- Supabase SQL Editor에서 전체 복사 후 실행하세요
-- ============================================================

-- UUID 확장 활성화
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- 1. education_offices (교육청)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.education_offices (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          TEXT NOT NULL,
  region        TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 2. schools (학교)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.schools (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  education_office_id   UUID NOT NULL REFERENCES public.education_offices(id) ON DELETE CASCADE,
  name                  TEXT NOT NULL,
  address               TEXT,
  principal_name        TEXT,
  contact_phone         TEXT,
  school_code           TEXT UNIQUE,
  is_active             BOOLEAN NOT NULL DEFAULT TRUE,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 3. profiles (사용자 프로필 — auth.users 연동)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id                      UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role                    TEXT NOT NULL CHECK (role IN ('student','teacher','school_admin','education_office_admin')),
  full_name               TEXT NOT NULL,
  email                   TEXT NOT NULL,
  school_id               UUID REFERENCES public.schools(id) ON DELETE SET NULL,
  education_office_id     UUID REFERENCES public.education_offices(id) ON DELETE SET NULL,
  avatar_url              TEXT,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 4. teachers (교사)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.teachers (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  school_id       UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  employee_number TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (profile_id)
);

-- ============================================================
-- 5. students (학생)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.students (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  school_id       UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_number  TEXT,
  grade           SMALLINT NOT NULL CHECK (grade BETWEEN 1 AND 6),
  birth_date      DATE,
  gender          CHAR(1) CHECK (gender IN ('M','F')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (profile_id)
);

-- ============================================================
-- 6. classes (학급)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.classes (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  school_id    UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  grade        SMALLINT NOT NULL CHECK (grade BETWEEN 1 AND 6),
  class_number SMALLINT NOT NULL,
  year         SMALLINT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 7. class_students (학급-학생 매핑)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.class_students (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  class_id    UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  student_id  UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (class_id, student_id)
);

-- ============================================================
-- 8. teacher_classes (교사-학급 매핑)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.teacher_classes (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  teacher_id  UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  class_id    UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  is_homeroom BOOLEAN NOT NULL DEFAULT FALSE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (teacher_id, class_id)
);

-- ============================================================
-- 9. diagnostic_tests (진단 검사)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.diagnostic_tests (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title               TEXT NOT NULL,
  description         TEXT,
  grade_level         SMALLINT NOT NULL CHECK (grade_level BETWEEN 1 AND 6),
  difficulty          SMALLINT NOT NULL DEFAULT 1 CHECK (difficulty BETWEEN 1 AND 5),
  time_limit_seconds  INTEGER,
  is_active           BOOLEAN NOT NULL DEFAULT TRUE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 10. diagnostic_questions (진단 문항)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.diagnostic_questions (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  test_id        UUID NOT NULL REFERENCES public.diagnostic_tests(id) ON DELETE CASCADE,
  question_text  TEXT NOT NULL,
  question_type  TEXT NOT NULL CHECK (question_type IN ('reading_sentence','comprehension_mc','fill_blank')),
  correct_answer TEXT NOT NULL,
  choices        JSONB,           -- { "options": ["a","b","c","d"], "correct": "a" }
  order_index    SMALLINT NOT NULL DEFAULT 0,
  points         SMALLINT NOT NULL DEFAULT 1,
  error_category TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 11. diagnostic_attempts (진단 시도)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.diagnostic_attempts (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id    UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  test_id       UUID NOT NULL REFERENCES public.diagnostic_tests(id) ON DELETE CASCADE,
  started_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at  TIMESTAMPTZ,
  status        TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','completed','abandoned')),
  total_score   NUMERIC(5,2),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 12. diagnostic_results (진단 결과 상세)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.diagnostic_results (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  attempt_id       UUID NOT NULL REFERENCES public.diagnostic_attempts(id) ON DELETE CASCADE,
  question_id      UUID NOT NULL REFERENCES public.diagnostic_questions(id) ON DELETE CASCADE,
  student_answer   TEXT,
  is_correct       BOOLEAN NOT NULL DEFAULT FALSE,
  response_time_ms INTEGER,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 13. learning_contents (학습 콘텐츠)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.learning_contents (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title            TEXT NOT NULL,
  content_type     TEXT NOT NULL CHECK (content_type IN ('reading','quiz','exercise')),
  content_body     JSONB NOT NULL,   -- { "items": [...] }
  grade_level      SMALLINT NOT NULL CHECK (grade_level BETWEEN 1 AND 6),
  difficulty_level SMALLINT NOT NULL DEFAULT 1 CHECK (difficulty_level BETWEEN 1 AND 5),
  skill_focus      TEXT[] NOT NULL DEFAULT '{}',
  description      TEXT,
  is_active        BOOLEAN NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 14. learning_sessions (학습 세션)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.learning_sessions (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id    UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  content_id    UUID NOT NULL REFERENCES public.learning_contents(id) ON DELETE CASCADE,
  started_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at  TIMESTAMPTZ,
  status        TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','completed','abandoned')),
  score         NUMERIC(5,2),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 15. learning_results (학습 결과 상세)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.learning_results (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id     UUID NOT NULL REFERENCES public.learning_sessions(id) ON DELETE CASCADE,
  item_index     SMALLINT NOT NULL,
  student_answer TEXT,
  is_correct     BOOLEAN NOT NULL DEFAULT FALSE,
  error_category TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 16. risk_scores (위험도 점수)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.risk_scores (
  id                       UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id               UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  attempt_id               UUID REFERENCES public.diagnostic_attempts(id) ON DELETE SET NULL,
  calculated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reading_accuracy_score   NUMERIC(5,2) NOT NULL DEFAULT 0,
  comprehension_score      NUMERIC(5,2) NOT NULL DEFAULT 0,
  learning_completion_rate NUMERIC(5,2) NOT NULL DEFAULT 0,
  repeated_error_score     NUMERIC(5,2) NOT NULL DEFAULT 0,
  total_risk_score         NUMERIC(5,2) NOT NULL DEFAULT 0,
  risk_level               TEXT NOT NULL CHECK (risk_level IN ('normal','attention','danger')),
  notes                    TEXT,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 17. reports (보고서)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.reports (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id    UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  generated_by  UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  generated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  report_type   TEXT NOT NULL CHECK (report_type IN ('diagnostic','monthly','comprehensive')),
  period_start  DATE,
  period_end    DATE,
  content       JSONB NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 18. notifications (알림)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  recipient_id        UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_id           UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  title               TEXT NOT NULL,
  message             TEXT NOT NULL,
  type                TEXT NOT NULL CHECK (type IN ('risk_alert','report_ready','system','assignment')),
  related_student_id  UUID REFERENCES public.students(id) ON DELETE SET NULL,
  is_read             BOOLEAN NOT NULL DEFAULT FALSE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 인덱스
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_students_school_id        ON public.students(school_id);
CREATE INDEX IF NOT EXISTS idx_teachers_school_id        ON public.teachers(school_id);
CREATE INDEX IF NOT EXISTS idx_risk_scores_student_id    ON public.risk_scores(student_id);
CREATE INDEX IF NOT EXISTS idx_risk_scores_calculated_at ON public.risk_scores(calculated_at DESC);
CREATE INDEX IF NOT EXISTS idx_diagnostic_attempts_student ON public.diagnostic_attempts(student_id);
CREATE INDEX IF NOT EXISTS idx_learning_sessions_student  ON public.learning_sessions(student_id);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient   ON public.notifications(recipient_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_school_id        ON public.profiles(school_id);

-- ============================================================
-- updated_at 자동 갱신 트리거 함수
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trg_education_offices_updated_at
  BEFORE UPDATE ON public.education_offices
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE TRIGGER trg_schools_updated_at
  BEFORE UPDATE ON public.schools
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE TRIGGER trg_teachers_updated_at
  BEFORE UPDATE ON public.teachers
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE TRIGGER trg_students_updated_at
  BEFORE UPDATE ON public.students
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE TRIGGER trg_classes_updated_at
  BEFORE UPDATE ON public.classes
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================
-- profiles 자동 생성 트리거 (auth.users 회원가입 시)
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '이름없음'),
    COALESCE(NEW.raw_user_meta_data->>'role', 'student')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- RLS (Row Level Security) 활성화
-- ============================================================
ALTER TABLE public.profiles            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schools             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.education_offices   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teachers            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_students      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_classes     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diagnostic_tests    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diagnostic_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diagnostic_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diagnostic_results  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_contents   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_sessions   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_results    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_scores         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports             ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- RLS 정책
-- ============================================================

-- profiles: 본인 프로필은 읽기/수정 가능
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- profiles: school_admin / education_office_admin 은 같은 학교/교육청 프로필 조회 가능
-- SECURITY DEFINER 함수로 무한 재귀 방지
CREATE OR REPLACE FUNCTION public.get_my_profile_info()
RETURNS TABLE(role TEXT, school_id UUID, education_office_id UUID) AS $$
  SELECT role, school_id, education_office_id
  FROM public.profiles
  WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE POLICY "profiles_select_admin" ON public.profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.get_my_profile_info() p
      WHERE p.role IN ('school_admin','education_office_admin')
        AND (p.school_id = profiles.school_id
             OR p.education_office_id = profiles.education_office_id)
    )
  );

-- education_offices: 인증된 사용자 모두 조회
CREATE POLICY "education_offices_select" ON public.education_offices
  FOR SELECT USING (auth.role() = 'authenticated');

-- schools: 인증된 사용자 모두 조회
CREATE POLICY "schools_select" ON public.schools
  FOR SELECT USING (auth.role() = 'authenticated');

-- students: 본인 학생 레코드 조회
CREATE POLICY "students_select_own" ON public.students
  FOR SELECT USING (profile_id = auth.uid());

-- students: 교사/관리자는 같은 학교 학생 조회
CREATE POLICY "students_select_admin" ON public.students
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('teacher','school_admin','education_office_admin')
        AND p.school_id = students.school_id
    )
  );

-- risk_scores: 본인 점수 조회
CREATE POLICY "risk_scores_select_own" ON public.risk_scores
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.id = risk_scores.student_id AND s.profile_id = auth.uid()
    )
  );

-- risk_scores: 교사/관리자는 같은 학교 학생 위험도 조회
CREATE POLICY "risk_scores_select_admin" ON public.risk_scores
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.students s
      JOIN public.profiles p ON p.id = auth.uid()
      WHERE s.id = risk_scores.student_id
        AND p.role IN ('teacher','school_admin','education_office_admin')
        AND p.school_id = s.school_id
    )
  );

-- diagnostic_tests: 인증된 사용자 모두 조회 (is_active = true)
CREATE POLICY "diagnostic_tests_select" ON public.diagnostic_tests
  FOR SELECT USING (auth.role() = 'authenticated' AND is_active = TRUE);

-- diagnostic_questions: 인증된 사용자 모두 조회
CREATE POLICY "diagnostic_questions_select" ON public.diagnostic_questions
  FOR SELECT USING (auth.role() = 'authenticated');

-- diagnostic_attempts: 본인 시도 조회/삽입
CREATE POLICY "diagnostic_attempts_select_own" ON public.diagnostic_attempts
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.students s WHERE s.id = student_id AND s.profile_id = auth.uid()
    )
  );

CREATE POLICY "diagnostic_attempts_insert_own" ON public.diagnostic_attempts
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.students s WHERE s.id = student_id AND s.profile_id = auth.uid()
    )
  );

CREATE POLICY "diagnostic_attempts_update_own" ON public.diagnostic_attempts
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.students s WHERE s.id = student_id AND s.profile_id = auth.uid()
    )
  );

-- diagnostic_attempts: 교사/관리자 조회
CREATE POLICY "diagnostic_attempts_select_admin" ON public.diagnostic_attempts
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.students s
      JOIN public.profiles p ON p.id = auth.uid()
      WHERE s.id = student_id
        AND p.role IN ('teacher','school_admin','education_office_admin')
        AND p.school_id = s.school_id
    )
  );

-- diagnostic_results: 본인 결과 조회/삽입
CREATE POLICY "diagnostic_results_select_own" ON public.diagnostic_results
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.diagnostic_attempts a
      JOIN public.students s ON s.id = a.student_id
      WHERE a.id = attempt_id AND s.profile_id = auth.uid()
    )
  );

CREATE POLICY "diagnostic_results_insert_own" ON public.diagnostic_results
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.diagnostic_attempts a
      JOIN public.students s ON s.id = a.student_id
      WHERE a.id = attempt_id AND s.profile_id = auth.uid()
    )
  );

-- learning_contents: 인증된 사용자 모두 조회
CREATE POLICY "learning_contents_select" ON public.learning_contents
  FOR SELECT USING (auth.role() = 'authenticated' AND is_active = TRUE);

-- learning_sessions: 본인 세션
CREATE POLICY "learning_sessions_select_own" ON public.learning_sessions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.students s WHERE s.id = student_id AND s.profile_id = auth.uid()
    )
  );

CREATE POLICY "learning_sessions_insert_own" ON public.learning_sessions
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.students s WHERE s.id = student_id AND s.profile_id = auth.uid()
    )
  );

CREATE POLICY "learning_sessions_update_own" ON public.learning_sessions
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.students s WHERE s.id = student_id AND s.profile_id = auth.uid()
    )
  );

-- notifications: 본인 수신 알림
CREATE POLICY "notifications_select_own" ON public.notifications
  FOR SELECT USING (recipient_id = auth.uid());

CREATE POLICY "notifications_update_own" ON public.notifications
  FOR UPDATE USING (recipient_id = auth.uid());

-- notifications: 관리자는 INSERT 가능
CREATE POLICY "notifications_insert_admin" ON public.notifications
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('teacher','school_admin','education_office_admin')
    )
  );

-- reports: 본인 보고서 조회
CREATE POLICY "reports_select_own" ON public.reports
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.students s WHERE s.id = student_id AND s.profile_id = auth.uid()
    )
    OR generated_by = auth.uid()
  );

-- reports: 교사/관리자 조회
CREATE POLICY "reports_select_admin" ON public.reports
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.students s
      JOIN public.profiles p ON p.id = auth.uid()
      WHERE s.id = student_id
        AND p.role IN ('teacher','school_admin','education_office_admin')
        AND p.school_id = s.school_id
    )
  );

-- ============================================================
-- 초기 데이터: 교육청 + 학교 1개 (첫 관리자 계정용)
-- 실제 값으로 변경 후 사용하세요
-- ============================================================
INSERT INTO public.education_offices (id, name, region)
VALUES ('00000000-0000-0000-0000-000000000001', '베이칼 교육청', '강원도')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.schools (id, education_office_id, name, school_code)
VALUES (
  '00000000-0000-0000-0000-000000000010',
  '00000000-0000-0000-0000-000000000001',
  '베이칼 초등학교',
  'BK001'
) ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- 첫 번째 관리자 계정 설정
-- Supabase Authentication > Users에서 계정 생성 후
-- 아래 SQL에서 이메일을 실제 값으로 변경하여 실행하세요
-- ============================================================
-- UPDATE public.profiles
-- SET role = 'education_office_admin',
--     education_office_id = '00000000-0000-0000-0000-000000000001'
-- WHERE email = 'admin@example.com';
