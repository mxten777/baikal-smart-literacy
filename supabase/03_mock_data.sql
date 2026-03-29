-- ============================================================
-- 베이칼 스마트 리터러시 — Mock 학생 + 위험도 데이터 생성
-- Supabase SQL Editor에서 02_functions.sql 실행 후 실행하세요
-- 총 150명 학생 (학교당 10명) + 900건 위험도 기록 (학생당 6개월치)
-- ============================================================

CREATE OR REPLACE FUNCTION public._baikal_gen_mock_data()
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_school        RECORD;
  v_user_id       UUID;
  v_student_id    UUID;
  v_name          TEXT;
  v_risk_level    TEXT;
  v_base_score    NUMERIC;
  v_month_score   NUMERIC;
  v_grade         SMALLINT;
  v_total         INT := 0;
  name_idx        INT := 0;
  i               INT;
  m               INT;
  months_back     INT;

  korean_names TEXT[] := ARRAY[
    '김민준', '이서연', '박지호', '최예은', '정민서',
    '윤하준', '강수아', '임도현', '한채원', '오준혁',
    '신지안', '류은서', '권태양', '황나연', '문재원',
    '고서현', '백민재', '차유나', '남도윤', '표라온',
    '장시우', '조하은', '송지민', '홍예준', '전가은',
    '양수호', '배다인', '노현우', '심소율', '천이준'
  ];

  -- 학교당 risk 분포: 위험 2명, 관심 3명, 정상 5명
  risk_cycle TEXT[] := ARRAY[
    'danger','danger',
    'attention','attention','attention',
    'normal','normal','normal','normal','normal'
  ];
BEGIN
  FOR v_school IN
    SELECT id, school_code,
           (SELECT education_office_id FROM public.schools x WHERE x.id = s.id) AS office_id
    FROM   public.schools s
    ORDER  BY school_code
  LOOP
    FOR i IN 1..10 LOOP
      v_user_id    := gen_random_uuid();
      name_idx     := (name_idx % 30) + 1;
      v_name       := korean_names[name_idx];
      v_grade      := (((i - 1) % 6) + 1)::SMALLINT;
      v_risk_level := risk_cycle[((i - 1) % 10) + 1];

      -- 위험도별 기본 점수 (낮을수록 위험)
      IF v_risk_level = 'danger' THEN
        v_base_score := (RANDOM() * 15 + 8)::NUMERIC(5,2);   -- 8~23점
      ELSIF v_risk_level = 'attention' THEN
        v_base_score := (RANDOM() * 20 + 32)::NUMERIC(5,2);  -- 32~52점
      ELSE
        v_base_score := (RANDOM() * 25 + 62)::NUMERIC(5,2);  -- 62~87점
      END IF;

      -- auth.users 삽입 (트리거가 profiles 자동 생성)
      INSERT INTO auth.users (
        id, aud, role, email,
        encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data,
        created_at, updated_at
      ) VALUES (
        v_user_id,
        'authenticated', 'authenticated',
        v_school.school_code || i || '@mock.baikal',
        '',
        NOW() - INTERVAL '6 months',
        '{"provider":"email","providers":["email"]}',
        jsonb_build_object('role', 'student', 'full_name', v_name),
        NOW() - INTERVAL '6 months',
        NOW() - INTERVAL '6 months'
      ) ON CONFLICT DO NOTHING;

      -- profiles 에 school_id / education_office_id 설정
      UPDATE public.profiles
      SET    school_id           = v_school.id,
             education_office_id = v_school.office_id
      WHERE  id = v_user_id;

      -- students 삽입
      INSERT INTO public.students (
        profile_id, school_id, grade, student_number, gender
      ) VALUES (
        v_user_id,
        v_school.id,
        v_grade,
        v_school.school_code || LPAD(i::TEXT, 3, '0'),
        CASE WHEN i % 2 = 0 THEN 'F' ELSE 'M' END
      )
      ON CONFLICT (profile_id) DO NOTHING
      RETURNING id INTO v_student_id;

      -- ON CONFLICT 시 기존 ID 조회
      IF v_student_id IS NULL THEN
        SELECT id INTO v_student_id
        FROM   public.students
        WHERE  profile_id = v_user_id;
      END IF;

      CONTINUE WHEN v_student_id IS NULL;

      -- 최근 6개월치 위험도 기록 삽입 (점수는 시간이 갈수록 개선)
      FOR m IN 0..5 LOOP
        months_back   := 5 - m;  -- m=0 → 5달 전, m=5 → 이번 달
        v_month_score := GREATEST(5, LEAST(100,
          (v_base_score + (m * 2.5) + (RANDOM() * 8 - 4))::NUMERIC(5,2)
        ));

        INSERT INTO public.risk_scores (
          student_id, calculated_at,
          reading_accuracy_score, comprehension_score,
          learning_completion_rate, repeated_error_score,
          total_risk_score, risk_level
        ) VALUES (
          v_student_id,
          DATE_TRUNC('month', NOW())
            - (months_back * INTERVAL '1 month')
            + (RANDOM() * INTERVAL '20 days'),
          GREATEST(0, LEAST(100, v_month_score + (RANDOM() * 6 - 3))),
          GREATEST(0, LEAST(100, v_month_score + (RANDOM() * 6 - 3))),
          GREATEST(0, LEAST(100, v_month_score + (RANDOM() * 10 - 5))),
          GREATEST(0, 100 - v_month_score - (RANDOM() * 10)),
          v_month_score,
          CASE
            WHEN v_month_score < 30 THEN 'danger'
            WHEN v_month_score < 60 THEN 'attention'
            ELSE 'normal'
          END
        );
      END LOOP;

      v_total := v_total + 1;
    END LOOP;
  END LOOP;

  RETURN '완료: 학생 ' || v_total || '명 생성, 위험도 기록 ' || (v_total * 6) || '건 삽입';
END;
$$;

-- 실행
SELECT public._baikal_gen_mock_data();

-- 임시 함수 정리
DROP FUNCTION IF EXISTS public._baikal_gen_mock_data();
