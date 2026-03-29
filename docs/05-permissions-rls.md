# 권한 체계 및 RLS(Row Level Security) 설계

---

## 1. Supabase Auth 사용자 구조

### 1.1 계정 생성 흐름

```
학교 관리자 (학교 관리자 화면)
    │
    ▼
Supabase Admin API 또는 Edge Function 호출
    │
    ▼
auth.users 생성 (email, password, user_metadata: {role, full_name, school_id})
    │
    ▼ [트리거: on_auth_user_created]
    ▼
profiles 행 자동 생성 (id, role, full_name, email, school_id)
    │
    ▼
역할에 따라 추가 테이블 생성
  - teacher → teachers 행 생성
  - student → students 행 생성
  - school_admin → school_admins 행 생성
```

### 1.2 역할 구분 방식

Supabase는 JWT 토큰 내 `user_metadata` 또는 `app_metadata`를 활용한다.

**보안 권고**: 역할은 `auth.users.app_metadata`에 저장 (사용자가 직접 수정 불가).

```sql
-- Edge Function 또는 서버에서 관리자 API로 역할 설정
-- (클라이언트 app_metadata 직접 수정 금지)
UPDATE auth.users
SET app_metadata = jsonb_set(app_metadata, '{role}', '"teacher"')
WHERE id = 'user-uuid';
```

**또는** RLS 정책에서 `profiles.role`을 기준으로 사용 (MVP 권장 방식):

```sql
-- RLS에서 현재 사용자 역할 조회 헬퍼 함수
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid()
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- 현재 사용자 school_id 조회 헬퍼 함수
CREATE OR REPLACE FUNCTION public.get_my_school_id()
RETURNS uuid AS $$
  SELECT school_id FROM public.profiles WHERE id = auth.uid()
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- 현재 사용자 education_office_id 조회 헬퍼 함수
CREATE OR REPLACE FUNCTION public.get_my_education_office_id()
RETURNS uuid AS $$
  SELECT education_office_id FROM public.profiles WHERE id = auth.uid()
$$ LANGUAGE sql STABLE SECURITY DEFINER;
```

---

## 2. RLS 정책 전체 설계

> **원칙**: 모든 테이블에 RLS를 활성화하고, 필요한 역할에만 최소 권한을 부여한다.

### 2.1 RLS 활성화 (모든 테이블)

```sql
ALTER TABLE education_offices ENABLE ROW LEVEL SECURITY;
ALTER TABLE schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE school_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_students ENABLE ROW LEVEL SECURITY;
ALTER TABLE teacher_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE diagnostic_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE diagnostic_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE diagnostic_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE diagnostic_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_contents ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE risk_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
```

---

### 2.2 `profiles` 테이블 RLS

```sql
-- 본인 프로필 읽기: 항상 허용
CREATE POLICY "profiles: 본인 읽기"
ON profiles FOR SELECT
USING (id = auth.uid());

-- 학교 관리자: 소속 학교 프로필 읽기
CREATE POLICY "profiles: 학교관리자 소속학교 읽기"
ON profiles FOR SELECT
USING (
  get_my_role() = 'school_admin'
  AND school_id = get_my_school_id()
);

-- 교육청 관리자: 소속 교육청 내 학교 프로필 읽기
CREATE POLICY "profiles: 교육청관리자 읽기"
ON profiles FOR SELECT
USING (
  get_my_role() = 'education_office_admin'
  AND school_id IN (
    SELECT id FROM schools WHERE education_office_id = get_my_education_office_id()
  )
);

-- 본인 프로필 수정
CREATE POLICY "profiles: 본인 수정"
ON profiles FOR UPDATE
USING (id = auth.uid())
WITH CHECK (id = auth.uid());
```

---

### 2.3 `students` 테이블 RLS

```sql
-- 학생 본인: 자신의 레코드만 읽기
CREATE POLICY "students: 본인 읽기"
ON students FOR SELECT
USING (
  get_my_role() = 'student'
  AND profile_id = auth.uid()
);

-- 교사: 담당 학급 학생만 읽기
CREATE POLICY "students: 교사 담당학생 읽기"
ON students FOR SELECT
USING (
  get_my_role() = 'teacher'
  AND id IN (
    SELECT cs.student_id
    FROM class_students cs
    JOIN teacher_classes tc ON cs.class_id = tc.class_id
    JOIN teachers t ON tc.teacher_id = t.id
    WHERE t.profile_id = auth.uid()
  )
);

-- 학교 관리자: 소속 학교 학생 전체 읽기/쓰기
CREATE POLICY "students: 학교관리자 읽기"
ON students FOR SELECT
USING (
  get_my_role() = 'school_admin'
  AND school_id = get_my_school_id()
);

CREATE POLICY "students: 학교관리자 삽입"
ON students FOR INSERT
WITH CHECK (
  get_my_role() = 'school_admin'
  AND school_id = get_my_school_id()
);

CREATE POLICY "students: 학교관리자 수정"
ON students FOR UPDATE
USING (
  get_my_role() = 'school_admin'
  AND school_id = get_my_school_id()
)
WITH CHECK (school_id = get_my_school_id());

-- 교육청 관리자: 소속 학교 학생 집계용 읽기 (개인정보 최소화)
CREATE POLICY "students: 교육청관리자 읽기"
ON students FOR SELECT
USING (
  get_my_role() = 'education_office_admin'
  AND school_id IN (
    SELECT id FROM schools WHERE education_office_id = get_my_education_office_id()
  )
);
```

---

### 2.4 `diagnostic_attempts` 테이블 RLS

```sql
-- 학생: 본인 시도 읽기/쓰기
CREATE POLICY "diag_attempts: 학생 본인"
ON diagnostic_attempts FOR ALL
USING (
  get_my_role() = 'student'
  AND student_id = (SELECT id FROM students WHERE profile_id = auth.uid())
)
WITH CHECK (
  get_my_role() = 'student'
  AND student_id = (SELECT id FROM students WHERE profile_id = auth.uid())
);

-- 교사: 담당 학생 시도 읽기
CREATE POLICY "diag_attempts: 교사 읽기"
ON diagnostic_attempts FOR SELECT
USING (
  get_my_role() = 'teacher'
  AND student_id IN (
    SELECT cs.student_id
    FROM class_students cs
    JOIN teacher_classes tc ON cs.class_id = tc.class_id
    JOIN teachers t ON tc.teacher_id = t.id
    WHERE t.profile_id = auth.uid()
  )
);

-- 학교 관리자: 소속 학교 학생 시도 읽기
CREATE POLICY "diag_attempts: 학교관리자 읽기"
ON diagnostic_attempts FOR SELECT
USING (
  get_my_role() = 'school_admin'
  AND student_id IN (
    SELECT id FROM students WHERE school_id = get_my_school_id()
  )
);
```

---

### 2.5 `diagnostic_results` 테이블 RLS

```sql
-- 학생: 본인 결과 읽기/쓰기
CREATE POLICY "diag_results: 학생 본인"
ON diagnostic_results FOR ALL
USING (
  attempt_id IN (
    SELECT id FROM diagnostic_attempts
    WHERE student_id = (SELECT id FROM students WHERE profile_id = auth.uid())
  )
)
WITH CHECK (
  attempt_id IN (
    SELECT id FROM diagnostic_attempts
    WHERE student_id = (SELECT id FROM students WHERE profile_id = auth.uid())
  )
);

-- 교사: 담당 학생 결과 읽기
CREATE POLICY "diag_results: 교사 읽기"
ON diagnostic_results FOR SELECT
USING (
  get_my_role() = 'teacher'
  AND attempt_id IN (
    SELECT da.id FROM diagnostic_attempts da
    WHERE da.student_id IN (
      SELECT cs.student_id
      FROM class_students cs
      JOIN teacher_classes tc ON cs.class_id = tc.class_id
      JOIN teachers t ON tc.teacher_id = t.id
      WHERE t.profile_id = auth.uid()
    )
  )
);
```

---

### 2.6 `risk_scores` 테이블 RLS

```sql
-- 학생: 본인 위험도 읽기
CREATE POLICY "risk_scores: 학생 본인 읽기"
ON risk_scores FOR SELECT
USING (
  get_my_role() = 'student'
  AND student_id = (SELECT id FROM students WHERE profile_id = auth.uid())
);

-- 시스템/Edge Function: 쓰기 (service_role key 사용 시 RLS 우회)
-- 또는 학교관리자/교사권한으로 insert 허용

-- 교사: 담당 학생 위험도 읽기/쓰기
CREATE POLICY "risk_scores: 교사 읽기"
ON risk_scores FOR SELECT
USING (
  get_my_role() IN ('teacher', 'school_admin', 'education_office_admin')
  AND student_id IN (
    SELECT cs.student_id
    FROM class_students cs
    JOIN teacher_classes tc ON cs.class_id = tc.class_id
    JOIN teachers t ON tc.teacher_id = t.id
    WHERE t.profile_id = auth.uid()
  )
);

CREATE POLICY "risk_scores: 학교관리자 읽기"
ON risk_scores FOR SELECT
USING (
  get_my_role() = 'school_admin'
  AND student_id IN (
    SELECT id FROM students WHERE school_id = get_my_school_id()
  )
);
```

---

### 2.7 `learning_sessions` / `learning_results` RLS

```sql
-- learning_sessions: 학생 본인
CREATE POLICY "learning_sessions: 학생 본인"
ON learning_sessions FOR ALL
USING (
  get_my_role() = 'student'
  AND student_id = (SELECT id FROM students WHERE profile_id = auth.uid())
)
WITH CHECK (
  get_my_role() = 'student'
  AND student_id = (SELECT id FROM students WHERE profile_id = auth.uid())
);

-- learning_sessions: 교사 읽기
CREATE POLICY "learning_sessions: 교사 읽기"
ON learning_sessions FOR SELECT
USING (
  get_my_role() IN ('teacher', 'school_admin')
  AND student_id IN (
    SELECT cs.student_id
    FROM class_students cs
    JOIN teacher_classes tc ON cs.class_id = tc.class_id
    JOIN teachers t ON tc.teacher_id = t.id
    WHERE t.profile_id = auth.uid()
  )
);
```

---

### 2.8 `notifications` RLS

```sql
-- 본인 수신 알림만 읽기/수정 (읽음 처리)
CREATE POLICY "notifications: 본인 읽기"
ON notifications FOR SELECT
USING (recipient_id = auth.uid());

CREATE POLICY "notifications: 본인 읽음 처리"
ON notifications FOR UPDATE
USING (recipient_id = auth.uid())
WITH CHECK (recipient_id = auth.uid());

-- 교사/관리자: 알림 발송 (INSERT)
CREATE POLICY "notifications: 교사/관리자 생성"
ON notifications FOR INSERT
WITH CHECK (
  get_my_role() IN ('teacher', 'school_admin', 'education_office_admin')
  AND sender_id = auth.uid()
);
```

---

### 2.9 `diagnostic_tests` / `learning_contents` RLS (공개 읽기)

```sql
-- 진단 테스트와 학습 콘텐츠는 인증된 모든 사용자가 읽을 수 있다
CREATE POLICY "diagnostic_tests: 인증 사용자 읽기"
ON diagnostic_tests FOR SELECT
USING (auth.role() = 'authenticated' AND is_active = true);

CREATE POLICY "diagnostic_questions: 인증 사용자 읽기"
ON diagnostic_questions FOR SELECT
USING (auth.role() = 'authenticated');

CREATE POLICY "learning_contents: 인증 사용자 읽기"
ON learning_contents FOR SELECT
USING (auth.role() = 'authenticated' AND is_active = true);

-- 콘텐츠 관리: service_role (관리자 전용, 현재 MVP에서는 Supabase 대시보드에서 직접 관리)
```

---

## 3. 역할별 접근 요약 표

| 테이블 | 학생 | 교사 | 학교관리자 | 교육청관리자 |
|--------|:----:|:----:|:----------:|:------------:|
| `education_offices` | ❌ | ❌ | R | R(본인) |
| `schools` | ❌ | R(본인) | R/W(본인) | R(소속) |
| `profiles` | R(본인) | R(담당) | R/W(소속) | R(소속집계) |
| `teachers` | ❌ | R(본인) | R/W(소속) | ❌ |
| `students` | R(본인) | R(담당) | R/W(소속) | R(집계) |
| `classes` | ❌ | R(담당) | R/W(소속) | ❌ |
| `diagnostic_attempts` | R/W(본인) | R(담당) | R(소속) | ❌ |
| `diagnostic_results` | R/W(본인) | R(담당) | R(소속) | ❌ |
| `learning_sessions` | R/W(본인) | R(담당) | R(소속) | ❌ |
| `learning_results` | R/W(본인) | R(담당) | R(소속) | ❌ |
| `risk_scores` | R(본인) | R/W(담당) | R(소속) | R(집계) |
| `reports` | R(본인) | R/W(담당) | R(소속) | R(집계) |
| `notifications` | R(본인) | R/W(해당) | R/W | R |
| `diagnostic_tests` | R | R | R | R |
| `learning_contents` | R | R | R | R |

> R=읽기, W=쓰기, ❌=접근 불가

---

## 4. 보안 운영 원칙

### 4.1 API 키 관리

| 키 종류 | 사용처 | 주의사항 |
|---------|--------|----------|
| `anon key` | 클라이언트 (브라우저) | 공개 노출 가능, RLS가 보호 담당 |
| `service_role key` | 서버/Edge Function만 | 절대 클라이언트에 노출 금지 |

### 4.2 계정 생성 보안

- 학생/교사 계정은 **학교 관리자가 직접 생성** (자가 가입 차단)
- `auth.users.email_confirm` 설정: MVP에서는 이메일 확인 없이 즉시 활성화 (내부망 대상)
- **비밀번호 정책**: 최소 8자, 숫자+문자 조합 (Supabase Auth 설정)

### 4.3 Edge Function을 통한 위험도 계산

민감한 점수 계산 로직은 클라이언트에서 직접 DB를 수정하지 않고, Supabase Edge Function을 통해 처리한다.

```
클라이언트 진단 완료
    │
    ▼
POST /functions/v1/calculate-risk-score
    │ (서비스 역할로 실행)
    ▼
risk_scores INSERT (service_role key로 RLS 우회 또는 Definer 함수)
```

### 4.4 개인정보 보호

- 학생 이름, 생년월일은 최소 수집
- 교육청 관리자는 **집계 통계만** 접근 (개별 학생 상세 접근 불가)
- 리포트 content(jsonb)에 민감 개인정보 최소화

---

## 5. 프론트엔드 ProtectedRoute 구현 방향

```typescript
// src/components/auth/ProtectedRoute.tsx

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

const ProtectedRoute = ({ allowedRoles, children }: ProtectedRouteProps) => {
  const { user, profile, isLoading } = useAuthStore();

  if (isLoading) return <LoadingSpinner />;
  
  if (!user) return <Navigate to="/login" replace />;
  
  if (!allowedRoles.includes(profile?.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
};

// 사용 예:
// <ProtectedRoute allowedRoles={['teacher', 'school_admin']}>
//   <TeacherDashboard />
// </ProtectedRoute>
```
