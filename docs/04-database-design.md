# PostgreSQL / Supabase 데이터베이스 설계서

---

## 1. 테이블 관계 전체 구조도

```
auth.users (Supabase 제공)
    │ 1:1
    ▼
profiles ◄──────────────────────────────────────────────────────
    │                                                           │
    ├─── role = 'education_office_admin'                        │
    │         └─── education_offices (1:N)                     │
    │                                                          │
    ├─── role = 'school_admin'                                  │
    │         └─── school_admins (1:1) → schools               │
    │                                                          │
    ├─── role = 'teacher'                                       │
    │         └─── teachers → schools                          │
    │                   └─── teacher_classes (N:M) → classes   │
    │                                                          │
    └─── role = 'student'
              └─── students → schools
                        └─── class_students (N:M) → classes
                        └─── diagnostic_attempts
                        │         └─── diagnostic_results
                        │                   └─── diagnostic_questions
                        │                             └─── diagnostic_tests
                        └─── learning_sessions
                        │         └─── learning_results
                        │                   └─── learning_contents
                        └─── risk_scores
                        └─── reports
                              └─── notifications (recipient=profiles)
```

---

## 2. 테이블 상세 정의

---

### 2.1 `education_offices` — 교육청

**목적**: 교육청 단위 정보 관리. 학교들의 상위 소속 기관.

| 컬럼명 | 데이터 타입 | PK | FK | NOT NULL | 기본값 | 설명 |
|--------|-------------|:--:|:--:|:-------:|--------|------|
| `id` | `uuid` | ✅ | | ✅ | `gen_random_uuid()` | 교육청 고유 ID |
| `name` | `text` | | | ✅ | | 교육청명 예) "서울특별시교육청" |
| `region` | `text` | | | | `null` | 지역 예) "서울", "경기" |
| `contact_email` | `text` | | | | `null` | 대표 연락 이메일 |
| `contact_phone` | `text` | | | | `null` | 대표 전화번호 |
| `created_at` | `timestamptz` | | | ✅ | `now()` | 생성일시 |
| `updated_at` | `timestamptz` | | | ✅ | `now()` | 수정일시 |

**인덱스**: `idx_education_offices_region ON education_offices(region)`

---

### 2.2 `schools` — 학교

**목적**: 개별 학교 정보. 교육청 하위 소속.

| 컬럼명 | 데이터 타입 | PK | FK | NOT NULL | 기본값 | 설명 |
|--------|-------------|:--:|:--:|:-------:|--------|------|
| `id` | `uuid` | ✅ | | ✅ | `gen_random_uuid()` | 학교 고유 ID |
| `education_office_id` | `uuid` | | `education_offices.id` | ✅ | | 소속 교육청 |
| `name` | `text` | | | ✅ | | 학교명 예) "서울행복초등학교" |
| `address` | `text` | | | | `null` | 학교 주소 |
| `principal_name` | `text` | | | | `null` | 교장 성명 |
| `contact_phone` | `text` | | | | `null` | 학교 대표 전화 |
| `school_code` | `text` | | | | `null` | 교육부 학교 코드 (향후 NEIS 연동) |
| `is_active` | `boolean` | | | ✅ | `true` | 서비스 활성 여부 |
| `created_at` | `timestamptz` | | | ✅ | `now()` | 생성일시 |
| `updated_at` | `timestamptz` | | | ✅ | `now()` | 수정일시 |

**인덱스**:
- `idx_schools_education_office ON schools(education_office_id)`
- `idx_schools_name ON schools(name)`

---

### 2.3 `profiles` — 사용자 프로필 (auth.users 연계 핵심)

**목적**: Supabase `auth.users`와 1:1로 연결되는 서비스 사용자 프로필. 역할과 소속을 여기서 관리.

| 컬럼명 | 데이터 타입 | PK | FK | NOT NULL | 기본값 | 설명 |
|--------|-------------|:--:|:--:|:-------:|--------|------|
| `id` | `uuid` | ✅ | `auth.users.id` | ✅ | | auth.users.id와 동일값 사용 |
| `role` | `text` | | | ✅ | | `'student'`\|`'teacher'`\|`'school_admin'`\|`'education_office_admin'` |
| `full_name` | `text` | | | ✅ | | 사용자 실명 |
| `email` | `text` | | | ✅ | | 이메일 (auth.users.email과 동기화) |
| `school_id` | `uuid` | | `schools.id` | | `null` | 소속 학교 (교육청 관리자는 null) |
| `education_office_id` | `uuid` | | `education_offices.id` | | `null` | 소속 교육청 (학생/교사/학교관리자는 null) |
| `avatar_url` | `text` | | | | `null` | 프로필 이미지 URL |
| `created_at` | `timestamptz` | | | ✅ | `now()` | 생성일시 |
| `updated_at` | `timestamptz` | | | ✅ | `now()` | 수정일시 |

**Supabase Auth 연계 방식**:
```sql
-- auth.users에 신규 사용자 생성 시 자동으로 profiles 행 생성
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, role, full_name)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'role', 'student'),
    COALESCE(new.raw_user_meta_data->>'full_name', '')
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
```

**인덱스**:
- `idx_profiles_role ON profiles(role)`
- `idx_profiles_school ON profiles(school_id)`
- `idx_profiles_edu_office ON profiles(education_office_id)`

---

### 2.4 `school_admins` — 학교 관리자

**목적**: school_admin 역할 사용자와 학교의 1:1 연결.

| 컬럼명 | 데이터 타입 | PK | FK | NOT NULL | 기본값 | 설명 |
|--------|-------------|:--:|:--:|:-------:|--------|------|
| `id` | `uuid` | ✅ | | ✅ | `gen_random_uuid()` | |
| `profile_id` | `uuid` | | `profiles.id` | ✅ | | 연결 프로필 |
| `school_id` | `uuid` | | `schools.id` | ✅ | | 담당 학교 |
| `created_at` | `timestamptz` | | | ✅ | `now()` | |

**제약**: `UNIQUE(profile_id, school_id)`

---

### 2.5 `teachers` — 교사

**목적**: teacher 역할 사용자의 교사 정보. 소속 학교와 연결.

| 컬럼명 | 데이터 타입 | PK | FK | NOT NULL | 기본값 | 설명 |
|--------|-------------|:--:|:--:|:-------:|--------|------|
| `id` | `uuid` | ✅ | | ✅ | `gen_random_uuid()` | 교사 고유 ID |
| `profile_id` | `uuid` | | `profiles.id` | ✅ | | 연결 프로필 |
| `school_id` | `uuid` | | `schools.id` | ✅ | | 소속 학교 |
| `employee_number` | `text` | | | | `null` | 교사 사번 (선택) |
| `created_at` | `timestamptz` | | | ✅ | `now()` | |
| `updated_at` | `timestamptz` | | | ✅ | `now()` | |

**인덱스**: `idx_teachers_school ON teachers(school_id)`

---

### 2.6 `students` — 학생

**목적**: student 역할 사용자의 학생 정보. 학번, 학년, 학교 소속.

| 컬럼명 | 데이터 타입 | PK | FK | NOT NULL | 기본값 | 설명 |
|--------|-------------|:--:|:--:|:-------:|--------|------|
| `id` | `uuid` | ✅ | | ✅ | `gen_random_uuid()` | 학생 고유 ID |
| `profile_id` | `uuid` | | `profiles.id` | ✅ | | 연결 프로필 |
| `school_id` | `uuid` | | `schools.id` | ✅ | | 소속 학교 |
| `student_number` | `text` | | | | `null` | 학번 (학교 내 고유 번호) |
| `grade` | `integer` | | | ✅ | | 학년 (1~6) |
| `birth_date` | `date` | | | | `null` | 생년월일 |
| `gender` | `text` | | | | `null` | `'M'`\|`'F'`, CHECK 제약 |
| `created_at` | `timestamptz` | | | ✅ | `now()` | |
| `updated_at` | `timestamptz` | | | ✅ | `now()` | |

**제약**: `CHECK (grade BETWEEN 1 AND 6)`, `CHECK (gender IN ('M', 'F'))`
**인덱스**:
- `idx_students_school ON students(school_id)`
- `idx_students_grade ON students(grade)`

---

### 2.7 `classes` — 학급

**목적**: 학교 내 학급 단위. 학년·반 구분.

| 컬럼명 | 데이터 타입 | PK | FK | NOT NULL | 기본값 | 설명 |
|--------|-------------|:--:|:--:|:-------:|--------|------|
| `id` | `uuid` | ✅ | | ✅ | `gen_random_uuid()` | 학급 고유 ID |
| `school_id` | `uuid` | | `schools.id` | ✅ | | 소속 학교 |
| `name` | `text` | | | ✅ | | 학급명 예) "1학년 2반" |
| `grade` | `integer` | | | ✅ | | 학년 (1~6) |
| `class_number` | `integer` | | | ✅ | | 반 번호 |
| `year` | `integer` | | | ✅ | `EXTRACT(YEAR FROM now())` | 학년도 (예: 2026) |
| `created_at` | `timestamptz` | | | ✅ | `now()` | |
| `updated_at` | `timestamptz` | | | ✅ | `now()` | |

**제약**: `UNIQUE(school_id, grade, class_number, year)`
**인덱스**: `idx_classes_school_year ON classes(school_id, year)`

---

### 2.8 `class_students` — 학급-학생 연결 (N:M)

**목적**: 특정 학급에 속한 학생 목록 관리. 학년도별 재배정 가능.

| 컬럼명 | 데이터 타입 | PK | FK | NOT NULL | 기본값 | 설명 |
|--------|-------------|:--:|:--:|:-------:|--------|------|
| `id` | `uuid` | ✅ | | ✅ | `gen_random_uuid()` | |
| `class_id` | `uuid` | | `classes.id` | ✅ | | 학급 |
| `student_id` | `uuid` | | `students.id` | ✅ | | 학생 |
| `enrolled_at` | `timestamptz` | | | ✅ | `now()` | 배정 일시 |

**제약**: `UNIQUE(class_id, student_id)`
**인덱스**:
- `idx_class_students_class ON class_students(class_id)`
- `idx_class_students_student ON class_students(student_id)`

---

### 2.9 `teacher_classes` — 교사-학급 연결 (N:M)

**목적**: 교사와 담당 학급 연결. 담임 여부 구분.

| 컬럼명 | 데이터 타입 | PK | FK | NOT NULL | 기본값 | 설명 |
|--------|-------------|:--:|:--:|:-------:|--------|------|
| `id` | `uuid` | ✅ | | ✅ | `gen_random_uuid()` | |
| `teacher_id` | `uuid` | | `teachers.id` | ✅ | | 교사 |
| `class_id` | `uuid` | | `classes.id` | ✅ | | 학급 |
| `is_homeroom` | `boolean` | | | ✅ | `false` | 담임 여부 |
| `assigned_at` | `timestamptz` | | | ✅ | `now()` | 배정 일시 |

**제약**: `UNIQUE(teacher_id, class_id)`
**인덱스**:
- `idx_teacher_classes_teacher ON teacher_classes(teacher_id)`
- `idx_teacher_classes_class ON teacher_classes(class_id)`

---

### 2.10 `diagnostic_tests` — 진단 테스트 마스터

**목적**: 진단 테스트 정의. 학년별·난이도별 다양한 테스트 세트.

| 컬럼명 | 데이터 타입 | PK | FK | NOT NULL | 기본값 | 설명 |
|--------|-------------|:--:|:--:|:-------:|--------|------|
| `id` | `uuid` | ✅ | | ✅ | `gen_random_uuid()` | |
| `title` | `text` | | | ✅ | | 테스트명 예) "1학년 기본 읽기 진단" |
| `description` | `text` | | | | `null` | 테스트 설명 |
| `grade_level` | `integer` | | | ✅ | | 대상 학년 (1~3) |
| `difficulty` | `integer` | | | ✅ | `1` | 난이도 (1=쉬움, 5=어려움) |
| `time_limit_seconds` | `integer` | | | | `null` | 제한시간 (초), null=무제한 |
| `is_active` | `boolean` | | | ✅ | `true` | 사용 여부 |
| `created_at` | `timestamptz` | | | ✅ | `now()` | |

**인덱스**: `idx_diagnostic_tests_grade ON diagnostic_tests(grade_level, is_active)`

---

### 2.11 `diagnostic_questions` — 진단 문항

**목적**: 진단 테스트에 속하는 개별 문항.

| 컬럼명 | 데이터 타입 | PK | FK | NOT NULL | 기본값 | 설명 |
|--------|-------------|:--:|:--:|:-------:|--------|------|
| `id` | `uuid` | ✅ | | ✅ | `gen_random_uuid()` | |
| `test_id` | `uuid` | | `diagnostic_tests.id` | ✅ | | 소속 테스트 |
| `question_text` | `text` | | | ✅ | | 문제 내용 (지문 포함 가능) |
| `question_type` | `text` | | | ✅ | | `'reading_sentence'`\|`'comprehension_mc'`\|`'fill_blank'` |
| `correct_answer` | `text` | | | ✅ | | 정답 |
| `choices` | `jsonb` | | | | `null` | 객관식 선택지 `{options:[...], correct:""}` |
| `order_index` | `integer` | | | ✅ | | 문항 순서 |
| `points` | `integer` | | | ✅ | `10` | 배점 |
| `error_category` | `text` | | | | `null` | 오답 분류 카테고리 예) `'batchim'`, `'vocabulary'` |
| `created_at` | `timestamptz` | | | ✅ | `now()` | |

**인덱스**: `idx_diag_questions_test ON diagnostic_questions(test_id, order_index)`

---

### 2.12 `diagnostic_attempts` — 진단 시도 이력

**목적**: 학생이 진단 테스트를 시도한 기록. 진행 중/완료/포기 상태 관리.

| 컬럼명 | 데이터 타입 | PK | FK | NOT NULL | 기본값 | 설명 |
|--------|-------------|:--:|:--:|:-------:|--------|------|
| `id` | `uuid` | ✅ | | ✅ | `gen_random_uuid()` | |
| `student_id` | `uuid` | | `students.id` | ✅ | | 학생 |
| `test_id` | `uuid` | | `diagnostic_tests.id` | ✅ | | 테스트 |
| `started_at` | `timestamptz` | | | ✅ | `now()` | 시작 일시 |
| `completed_at` | `timestamptz` | | | | `null` | 완료 일시 |
| `status` | `text` | | | ✅ | `'in_progress'` | `'in_progress'`\|`'completed'`\|`'abandoned'` |
| `total_score` | `numeric(5,2)` | | | | `null` | 완료 후 계산되는 총점 |
| `created_at` | `timestamptz` | | | ✅ | `now()` | |

**인덱스**:
- `idx_diag_attempts_student ON diagnostic_attempts(student_id)`
- `idx_diag_attempts_status ON diagnostic_attempts(student_id, status)`

---

### 2.13 `diagnostic_results` — 진단 문항별 답변

**목적**: 학생의 문항별 응답, 정오답, 응답시간 저장.

| 컬럼명 | 데이터 타입 | PK | FK | NOT NULL | 기본값 | 설명 |
|--------|-------------|:--:|:--:|:-------:|--------|------|
| `id` | `uuid` | ✅ | | ✅ | `gen_random_uuid()` | |
| `attempt_id` | `uuid` | | `diagnostic_attempts.id` | ✅ | | 진단 시도 |
| `question_id` | `uuid` | | `diagnostic_questions.id` | ✅ | | 문항 |
| `student_answer` | `text` | | | | `null` | 학생 답변 |
| `is_correct` | `boolean` | | | ✅ | `false` | 정답 여부 |
| `response_time_ms` | `integer` | | | | `null` | 응답 소요 시간 (ms) |
| `created_at` | `timestamptz` | | | ✅ | `now()` | |

**제약**: `UNIQUE(attempt_id, question_id)`
**인덱스**: `idx_diag_results_attempt ON diagnostic_results(attempt_id)`

---

### 2.14 `learning_contents` — 학습 콘텐츠 마스터

**목적**: 맞춤 학습에 사용되는 콘텐츠 정의. 수준·유형·집중 스킬 분류.

| 컬럼명 | 데이터 타입 | PK | FK | NOT NULL | 기본값 | 설명 |
|--------|-------------|:--:|:--:|:-------:|--------|------|
| `id` | `uuid` | ✅ | | ✅ | `gen_random_uuid()` | |
| `title` | `text` | | | ✅ | | 콘텐츠명 예) "받침 낱말 집중 훈련 Level 1" |
| `content_type` | `text` | | | ✅ | | `'reading'`\|`'quiz'`\|`'exercise'` |
| `content_body` | `jsonb` | | | ✅ | | 문항 배열 및 설정 (아래 구조 참고) |
| `grade_level` | `integer` | | | ✅ | | 대상 학년 |
| `difficulty_level` | `integer` | | | ✅ | `1` | 난이도 1~5 |
| `skill_focus` | `text[]` | | | ✅ | `'{}'` | 집중 스킬 예) `{'batchim','phonics'}` |
| `description` | `text` | | | | `null` | 콘텐츠 설명 |
| `is_active` | `boolean` | | | ✅ | `true` | 사용 여부 |
| `created_at` | `timestamptz` | | | ✅ | `now()` | |

**content_body jsonb 구조 예시**:
```json
{
  "items": [
    {
      "index": 1,
      "question": "공__의 받침은?",
      "type": "multiple_choice",
      "choices": ["ㅇ", "ㄱ", "ㄴ", "ㄹ"],
      "answer": "ㅇ",
      "hint": "공은 둥근 모양이에요",
      "error_category": "batchim"
    }
  ]
}
```

**인덱스**: `idx_learning_contents_grade_skill ON learning_contents(grade_level, difficulty_level)`

---

### 2.15 `learning_sessions` — 학습 세션

**목적**: 학생이 학습 콘텐츠를 수행한 세션 기록.

| 컬럼명 | 데이터 타입 | PK | FK | NOT NULL | 기본값 | 설명 |
|--------|-------------|:--:|:--:|:-------:|--------|------|
| `id` | `uuid` | ✅ | | ✅ | `gen_random_uuid()` | |
| `student_id` | `uuid` | | `students.id` | ✅ | | 학생 |
| `content_id` | `uuid` | | `learning_contents.id` | ✅ | | 콘텐츠 |
| `started_at` | `timestamptz` | | | ✅ | `now()` | 시작 일시 |
| `completed_at` | `timestamptz` | | | | `null` | 완료 일시 |
| `status` | `text` | | | ✅ | `'in_progress'` | `'in_progress'`\|`'completed'`\|`'abandoned'` |
| `score` | `numeric(5,2)` | | | | `null` | 완료 점수 (0~100) |
| `created_at` | `timestamptz` | | | ✅ | `now()` | |

**인덱스**:
- `idx_learning_sessions_student ON learning_sessions(student_id)`
- `idx_learning_sessions_student_date ON learning_sessions(student_id, started_at)`

---

### 2.16 `learning_results` — 학습 문항별 결과

**목적**: 학습 세션 내 개별 문항의 답변 저장.

| 컬럼명 | 데이터 타입 | PK | FK | NOT NULL | 기본값 | 설명 |
|--------|-------------|:--:|:--:|:-------:|--------|------|
| `id` | `uuid` | ✅ | | ✅ | `gen_random_uuid()` | |
| `session_id` | `uuid` | | `learning_sessions.id` | ✅ | | 학습 세션 |
| `item_index` | `integer` | | | ✅ | | content_body.items 인덱스 |
| `student_answer` | `text` | | | | `null` | 학생 답변 |
| `is_correct` | `boolean` | | | ✅ | `false` | 정답 여부 |
| `error_category` | `text` | | | | `null` | 오답 카테고리 (content_body에서 복사) |
| `created_at` | `timestamptz` | | | ✅ | `now()` | |

**인덱스**: `idx_learning_results_session ON learning_results(session_id)`

---

### 2.17 `risk_scores` — 위험도 점수 이력

**목적**: 학생의 진단 완료 시마다 계산된 위험도 점수 누적 저장. 추이 분석용.

| 컬럼명 | 데이터 타입 | PK | FK | NOT NULL | 기본값 | 설명 |
|--------|-------------|:--:|:--:|:-------:|--------|------|
| `id` | `uuid` | ✅ | | ✅ | `gen_random_uuid()` | |
| `student_id` | `uuid` | | `students.id` | ✅ | | 학생 |
| `attempt_id` | `uuid` | | `diagnostic_attempts.id` | | `null` | 연결된 진단 시도 (null=직접 입력) |
| `calculated_at` | `timestamptz` | | | ✅ | `now()` | 산정 일시 |
| `reading_accuracy_score` | `numeric(5,2)` | | | ✅ | | 읽기 정확도 점수 (0~100) |
| `comprehension_score` | `numeric(5,2)` | | | ✅ | | 이해도 점수 (0~100) |
| `learning_completion_rate` | `numeric(5,2)` | | | ✅ | | 학습 완료율 (0~100) |
| `repeated_error_score` | `numeric(5,2)` | | | ✅ | `0` | 반복 오답 점수 (높을수록 나쁨 0~100) |
| `total_risk_score` | `numeric(5,2)` | | | ✅ | | 종합 위험도 점수 (100점 만점, 낮을수록 위험) |
| `risk_level` | `text` | | | ✅ | | `'normal'`\|`'attention'`\|`'danger'` |
| `notes` | `text` | | | | `null` | 메모 (교사 작성 가능) |
| `created_at` | `timestamptz` | | | ✅ | `now()` | |

**인덱스**:
- `idx_risk_scores_student ON risk_scores(student_id)`
- `idx_risk_scores_student_date ON risk_scores(student_id, calculated_at DESC)`
- `idx_risk_scores_level ON risk_scores(risk_level)` (위험군 필터용)

---

### 2.18 `reports` — 리포트

**목적**: 교사/관리자가 생성한 학생 대상 리포트 저장.

| 컬럼명 | 데이터 타입 | PK | FK | NOT NULL | 기본값 | 설명 |
|--------|-------------|:--:|:--:|:-------:|--------|------|
| `id` | `uuid` | ✅ | | ✅ | `gen_random_uuid()` | |
| `student_id` | `uuid` | | `students.id` | ✅ | | 대상 학생 |
| `generated_by` | `uuid` | | `profiles.id` | ✅ | | 생성자 (교사/관리자) |
| `generated_at` | `timestamptz` | | | ✅ | `now()` | 생성 일시 |
| `report_type` | `text` | | | ✅ | | `'diagnostic'`\|`'monthly'`\|`'comprehensive'` |
| `period_start` | `date` | | | | `null` | 리포트 대상 기간 시작 |
| `period_end` | `date` | | | | `null` | 리포트 대상 기간 종료 |
| `content` | `jsonb` | | | ✅ | | 리포트 상세 내용 (화면 설계서 참고) |
| `created_at` | `timestamptz` | | | ✅ | `now()` | |

**인덱스**: `idx_reports_student ON reports(student_id, generated_at DESC)`

---

### 2.19 `notifications` — 알림

**목적**: 시스템·교사·관리자 발신 알림 저장 및 읽음 관리.

| 컬럼명 | 데이터 타입 | PK | FK | NOT NULL | 기본값 | 설명 |
|--------|-------------|:--:|:--:|:-------:|--------|------|
| `id` | `uuid` | ✅ | | ✅ | `gen_random_uuid()` | |
| `recipient_id` | `uuid` | | `profiles.id` | ✅ | | 수신자 |
| `sender_id` | `uuid` | | `profiles.id` | | `null` | 발신자 (null=시스템 알림) |
| `title` | `text` | | | ✅ | | 알림 제목 |
| `message` | `text` | | | ✅ | | 알림 내용 |
| `type` | `text` | | | ✅ | | `'risk_alert'`\|`'report_ready'`\|`'system'`\|`'assignment'` |
| `related_student_id` | `uuid` | | `students.id` | | `null` | 관련 학생 (위험 알림 시) |
| `is_read` | `boolean` | | | ✅ | `false` | 읽음 여부 |
| `created_at` | `timestamptz` | | | ✅ | `now()` | |

**인덱스**:
- `idx_notifications_recipient ON notifications(recipient_id, is_read)`
- `idx_notifications_created ON notifications(created_at DESC)`

---

## 3. 테이블 관계 요약

| 관계 | 유형 | 설명 |
|------|------|------|
| `education_offices` → `schools` | 1:N | 교육청 1개에 학교 여러 개 |
| `schools` → `teachers` | 1:N | 학교 1개에 교사 여러 명 |
| `schools` → `students` | 1:N | 학교 1개에 학생 여러 명 |
| `schools` → `classes` | 1:N | 학교 1개에 학급 여러 개 |
| `teachers` ↔ `classes` | N:M | `teacher_classes` 연결 테이블 |
| `students` ↔ `classes` | N:M | `class_students` 연결 테이블 |
| `students` → `diagnostic_attempts` | 1:N | 학생별 진단 시도 이력 |
| `diagnostic_attempts` → `diagnostic_results` | 1:N | 시도별 문항 답변 |
| `students` → `learning_sessions` | 1:N | 학생별 학습 세션 이력 |
| `learning_sessions` → `learning_results` | 1:N | 세션별 문항 답변 |
| `students` → `risk_scores` | 1:N | 학생별 위험도 이력 (시계열) |
| `students` → `reports` | 1:N | 학생별 누적 리포트 |
| `auth.users` → `profiles` | 1:1 | Supabase Auth 계정과 서비스 프로필 연결 |

---

## 4. 전체 스키마 SQL (Supabase 적용용)

```sql
-- 1. education_offices
CREATE TABLE education_offices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  region text,
  contact_email text,
  contact_phone text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. schools
CREATE TABLE schools (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  education_office_id uuid NOT NULL REFERENCES education_offices(id) ON DELETE RESTRICT,
  name text NOT NULL,
  address text,
  principal_name text,
  contact_phone text,
  school_code text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_schools_education_office ON schools(education_office_id);

-- 3. profiles
CREATE TABLE profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('student','teacher','school_admin','education_office_admin')),
  full_name text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  school_id uuid REFERENCES schools(id) ON DELETE SET NULL,
  education_office_id uuid REFERENCES education_offices(id) ON DELETE SET NULL,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_school ON profiles(school_id);

-- 4. school_admins
CREATE TABLE school_admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(profile_id, school_id)
);

-- 5. teachers
CREATE TABLE teachers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  employee_number text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_teachers_school ON teachers(school_id);

-- 6. students
CREATE TABLE students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_number text,
  grade integer NOT NULL CHECK (grade BETWEEN 1 AND 6),
  birth_date date,
  gender text CHECK (gender IN ('M', 'F')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_students_school ON students(school_id);
CREATE INDEX idx_students_grade ON students(grade);

-- 7. classes
CREATE TABLE classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name text NOT NULL,
  grade integer NOT NULL CHECK (grade BETWEEN 1 AND 6),
  class_number integer NOT NULL,
  year integer NOT NULL DEFAULT EXTRACT(YEAR FROM now())::integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(school_id, grade, class_number, year)
);
CREATE INDEX idx_classes_school_year ON classes(school_id, year);

-- 8. class_students
CREATE TABLE class_students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(class_id, student_id)
);
CREATE INDEX idx_class_students_class ON class_students(class_id);
CREATE INDEX idx_class_students_student ON class_students(student_id);

-- 9. teacher_classes
CREATE TABLE teacher_classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  is_homeroom boolean NOT NULL DEFAULT false,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(teacher_id, class_id)
);
CREATE INDEX idx_teacher_classes_teacher ON teacher_classes(teacher_id);
CREATE INDEX idx_teacher_classes_class ON teacher_classes(class_id);

-- 10. diagnostic_tests
CREATE TABLE diagnostic_tests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  grade_level integer NOT NULL CHECK (grade_level BETWEEN 1 AND 6),
  difficulty integer NOT NULL DEFAULT 1 CHECK (difficulty BETWEEN 1 AND 5),
  time_limit_seconds integer,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_diagnostic_tests_grade ON diagnostic_tests(grade_level, is_active);

-- 11. diagnostic_questions
CREATE TABLE diagnostic_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id uuid NOT NULL REFERENCES diagnostic_tests(id) ON DELETE CASCADE,
  question_text text NOT NULL,
  question_type text NOT NULL CHECK (question_type IN ('reading_sentence','comprehension_mc','fill_blank')),
  correct_answer text NOT NULL,
  choices jsonb,
  order_index integer NOT NULL,
  points integer NOT NULL DEFAULT 10,
  error_category text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_diag_questions_test ON diagnostic_questions(test_id, order_index);

-- 12. diagnostic_attempts
CREATE TABLE diagnostic_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  test_id uuid NOT NULL REFERENCES diagnostic_tests(id) ON DELETE RESTRICT,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','completed','abandoned')),
  total_score numeric(5,2),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_diag_attempts_student ON diagnostic_attempts(student_id);
CREATE INDEX idx_diag_attempts_status ON diagnostic_attempts(student_id, status);

-- 13. diagnostic_results
CREATE TABLE diagnostic_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id uuid NOT NULL REFERENCES diagnostic_attempts(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES diagnostic_questions(id) ON DELETE RESTRICT,
  student_answer text,
  is_correct boolean NOT NULL DEFAULT false,
  response_time_ms integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(attempt_id, question_id)
);
CREATE INDEX idx_diag_results_attempt ON diagnostic_results(attempt_id);

-- 14. learning_contents
CREATE TABLE learning_contents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content_type text NOT NULL CHECK (content_type IN ('reading','quiz','exercise')),
  content_body jsonb NOT NULL,
  grade_level integer NOT NULL,
  difficulty_level integer NOT NULL DEFAULT 1 CHECK (difficulty_level BETWEEN 1 AND 5),
  skill_focus text[] NOT NULL DEFAULT '{}',
  description text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_learning_contents_grade_skill ON learning_contents(grade_level, difficulty_level);

-- 15. learning_sessions
CREATE TABLE learning_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  content_id uuid NOT NULL REFERENCES learning_contents(id) ON DELETE RESTRICT,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','completed','abandoned')),
  score numeric(5,2),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_learning_sessions_student ON learning_sessions(student_id);
CREATE INDEX idx_learning_sessions_student_date ON learning_sessions(student_id, started_at);

-- 16. learning_results
CREATE TABLE learning_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES learning_sessions(id) ON DELETE CASCADE,
  item_index integer NOT NULL,
  student_answer text,
  is_correct boolean NOT NULL DEFAULT false,
  error_category text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_learning_results_session ON learning_results(session_id);

-- 17. risk_scores
CREATE TABLE risk_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  attempt_id uuid REFERENCES diagnostic_attempts(id) ON DELETE SET NULL,
  calculated_at timestamptz NOT NULL DEFAULT now(),
  reading_accuracy_score numeric(5,2) NOT NULL,
  comprehension_score numeric(5,2) NOT NULL,
  learning_completion_rate numeric(5,2) NOT NULL,
  repeated_error_score numeric(5,2) NOT NULL DEFAULT 0,
  total_risk_score numeric(5,2) NOT NULL,
  risk_level text NOT NULL CHECK (risk_level IN ('normal','attention','danger')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_risk_scores_student ON risk_scores(student_id);
CREATE INDEX idx_risk_scores_student_date ON risk_scores(student_id, calculated_at DESC);
CREATE INDEX idx_risk_scores_level ON risk_scores(risk_level);

-- 18. reports
CREATE TABLE reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  generated_by uuid NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  generated_at timestamptz NOT NULL DEFAULT now(),
  report_type text NOT NULL CHECK (report_type IN ('diagnostic','monthly','comprehensive')),
  period_start date,
  period_end date,
  content jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_reports_student ON reports(student_id, generated_at DESC);

-- 19. notifications
CREATE TABLE notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  sender_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL CHECK (type IN ('risk_alert','report_ready','system','assignment')),
  related_student_id uuid REFERENCES students(id) ON DELETE SET NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_notifications_recipient ON notifications(recipient_id, is_read);
CREATE INDEX idx_notifications_created ON notifications(created_at DESC);
```
