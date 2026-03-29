-- ============================================================
-- 베이칼 스마트 리터러시 — RLS 정책 보완
-- education_office_admin이 관할 학교 학생/위험도를 볼 수 있게 수정
-- Supabase SQL Editor에서 실행하세요
-- ============================================================

-- ── students: 기존 정책 교체 ──
DROP POLICY IF EXISTS "students_select_admin" ON public.students;

CREATE POLICY "students_select_admin" ON public.students
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM   public.profiles p
      JOIN   public.schools  sc ON sc.id = students.school_id
      WHERE  p.id = auth.uid()
        AND (
          -- 교사 / 학교 관리자: 같은 학교
          (p.role IN ('teacher','school_admin')
           AND p.school_id = students.school_id)
          OR
          -- 교육청 관리자: 관할 교육청 산하 학교
          (p.role = 'education_office_admin'
           AND p.education_office_id = sc.education_office_id)
        )
    )
  );

-- ── risk_scores: 기존 정책 교체 ──
DROP POLICY IF EXISTS "risk_scores_select_admin" ON public.risk_scores;

CREATE POLICY "risk_scores_select_admin" ON public.risk_scores
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM   public.students s
      JOIN   public.schools  sc ON sc.id = s.school_id
      JOIN   public.profiles p  ON p.id  = auth.uid()
      WHERE  s.id = risk_scores.student_id
        AND (
          (p.role IN ('teacher','school_admin')
           AND p.school_id = s.school_id)
          OR
          (p.role = 'education_office_admin'
           AND p.education_office_id = sc.education_office_id)
        )
    )
  );

-- ── profiles: education_office_admin이 관할 학교 교직원/학생 프로필 조회 가능 ──
-- 기존 profiles_select_admin은 school_id/education_office_id 기준 —
-- education_office_id가 NULL인 일반 학생도 포함되도록 별도 정책 추가
CREATE POLICY "profiles_select_edu_office" ON public.profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM   public.get_my_profile_info() me
      JOIN   public.schools sc ON sc.id = profiles.school_id
      WHERE  me.role = 'education_office_admin'
        AND  sc.education_office_id = me.education_office_id
    )
  );
