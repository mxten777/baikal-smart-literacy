# 개발 단계별 체크리스트 및 데모 시나리오

---

## Part 1. 개발 단계별 체크리스트

---

### 1단계: 프로젝트 기반 구축 (예상 소요: 3~5일)

**목표**: 개발 환경 세팅, Supabase 연결, 인증 동작 확인

```
[ ] 프로젝트 초기화
    [ ] `npm create vite@latest baikal-smart-literacy -- --template react-ts`
    [ ] TailwindCSS 설치 및 설정 (tailwind.config.ts, postcss.config.js)
    [ ] 절대 경로 설정 (tsconfig.json + vite.config.ts의 @/ alias)
    [ ] 주요 패키지 설치
        [ ] @supabase/supabase-js
        [ ] react-router-dom
        [ ] zustand
        [ ] react-hook-form + @hookform/resolvers + zod
        [ ] recharts
        [ ] lucide-react
        [ ] clsx + tailwind-merge
        [ ] date-fns

[ ] Supabase 프로젝트 설정
    [ ] Supabase 프로젝트 생성 (supabase.com)
    [ ] .env 파일에 VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY 설정
    [ ] src/lib/supabase.ts 생성

[ ] 데이터베이스 구축
    [ ] Supabase SQL Editor에서 001_initial_schema.sql 실행
    [ ] 002_rls_policies.sql 실행
    [ ] 헬퍼 함수 생성 (get_my_role, get_my_school_id, get_my_education_office_id)
    [ ] on_auth_user_created 트리거 생성

[ ] Supabase Auth 설정
    [ ] 이메일/비밀번호 인증 활성화
    [ ] 이메일 확인 비활성화 (내부 사용 MVP)
    [ ] MVP 테스트 계정 생성 (4개 역할별 1개씩)

[ ] 기본 폴더 구조 생성
    [ ] src/pages, components, features, layouts, hooks, lib, services, store, types, utils, constants 디렉토리 생성
    [ ] 각 디렉토리에 index.ts barrel 파일 생성

[ ] 기본 라우팅 구조
    [ ] App.tsx에 BrowserRouter + Routes 구성
    [ ] 역할별 ProtectedRoute 컴포넌트 구현
    [ ] 로그인 페이지 구현
    [ ] RoleBasedRedirect 컴포넌트 구현

[ ] 인증 상태 관리
    [ ] authStore.ts (Zustand) 구현
    [ ] useAuth 훅 구현
    [ ] Supabase Auth 세션 복원 로직 (onAuthStateChange)

[ ] 역할별 레이아웃
    [ ] StudentLayout.tsx (상단 네비게이션 바 + 콘텐츠)
    [ ] AdminLayout.tsx (사이드바 + 상단 바 + 콘텐츠)
    [ ] Sidebar.tsx (역할에 따른 메뉴 동적 렌더링)
    [ ] TopBar.tsx (알림, 사용자 아바타, 로그아웃)

[ ] 1단계 산출물 확인
    [ ] 4개 역할 계정으로 로그인 → 각 대시보드 이동 확인
    [ ] 미인가 역할 접근 시 Unauthorized 페이지 이동 확인
    [ ] 로그아웃 후 로그인 페이지 이동 확인
```

---

### 2단계: 학생 진단·학습 기능 (예상 소요: 7~10일)

**목표**: 학생이 진단 테스트를 수행하고, 결과를 저장하고, 맞춤 학습을 받을 수 있다.

```
[ ] 시드 데이터 입력
    [ ] education_offices 1개
    [ ] schools 1개 (시범학교)
    [ ] diagnostic_tests 3개 (1~3학년 각 1개)
    [ ] diagnostic_questions 각 테스트당 10문항 (문장형 6 + 이해도 4)
    [ ] learning_contents 10개 (난이도별, 스킬별 분류)

[ ] 학생 홈 화면 (StudentHomePage.tsx)
    [ ] 최신 risk_scores 조회 및 요약 카드 표시
    [ ] 최근 7일 점수 LineChart (Recharts)
    [ ] 최근 학습 내역 카드 목록
    [ ] 진단 테스트 / 맞춤 학습 버튼 액션
    [ ] 첫 로그인 Empty State 처리

[ ] 읽기 진단 테스트 (DiagnosticTestPage.tsx)
    [ ] diagnostic_tests 조회 (학년 기반 배정)
    [ ] diagnostic_attempts 생성 (시작 시)
    [ ] 문항 렌더링 (question_type별 AnswerInput 분기)
    [ ] 문항별 응답시간 측정 (Date.now() diff)
    [ ] 문항별 diagnostic_results 저장
    [ ] 진행률 바 업데이트
    [ ] 중단 시 status='in_progress' 유지

[ ] 이해도 문제 (동일 페이지 내 question_type으로 분기)
    [ ] comprehension_mc 문항 객관식 UI
    [ ] 선택지 하이라이트 처리

[ ] 진단 완료 처리
    [ ] diagnostic_attempts.status = 'completed' 업데이트
    [ ] calculate-risk-score Edge Function 호출
    [ ] 또는 클라이언트 사이드 점수 계산 + risk_scores INSERT
    [ ] 결과 페이지 이동

[ ] 진단 결과 화면 (DiagnosticResultPage.tsx)
    [ ] risk_scores 최신 데이터 조회
    [ ] 항목별 점수 프로그레스바
    [ ] 오답 유형 태그 표시
    [ ] 맞춤 학습 추천 카드 (3개)

[ ] 맞춤 학습 세션 (LearningSessionPage.tsx)
    [ ] learning_sessions 생성
    [ ] content_body items 렌더링
    [ ] 정답/오답 피드백 처리
    [ ] learning_results 저장
    [ ] 세션 완료 처리 (score 계산 후 저장)

[ ] 학습 결과 화면 (LearningResultPage.tsx)
    [ ] 세션 점수, 정오답 요약 표시
    [ ] 다음 학습 / 홈으로 버튼

[ ] 2단계 산출물 확인
    [ ] 학생 로그인 → 홈 → 진단 테스트 수행 → 결과 확인 → 학습 수행 완전 동작
    [ ] risk_scores에 데이터 정상 저장 확인
    [ ] 학습 완료 시 learning_sessions.status = 'completed' 확인
```

---

### 3단계: 교사·학교 관리자 기능 (예상 소요: 7~10일)

**목표**: 교사가 학생 현황을 모니터링하고, 학교 관리자가 계정을 관리할 수 있다.

```
[ ] 시드 데이터 확장
    [ ] teachers 3명
    [ ] students 15명 (각 교사 담당 5명)
    [ ] classes 3개
    [ ] class_students, teacher_classes 연결
    [ ] risk_scores 각 학생별 3~5개 이력

[ ] 교사 대시보드 (TeacherDashboardPage.tsx)
    [ ] 담당 학생 수 집계 카드
    [ ] 위험군 학생 알림 카드 (risk_level='danger')
    [ ] 최근 2주 학습 현황 BarChart
    [ ] 위험도 분포 PieChart

[ ] 교사 학생 목록 (StudentListPage.tsx)
    [ ] teacher_classes → class_students JOIN 조회
    [ ] 학급 필터 드롭다운
    [ ] 위험도 필터
    [ ] 이름 검색 (디바운스 처리)
    [ ] 위험도 배지 정렬 (danger → attention → normal)
    [ ] 페이지네이션

[ ] 교사 학생 상세 (StudentDetailPage.tsx)
    [ ] 요약 카드 (RAS, CS, LCR)
    [ ] 위험도 추이 LineChart (최근 6회)
    [ ] 영역별 레이더 차트 (RadarChart)
    [ ] 오답 유형 빈도 막대 차트
    [ ] 진단 이력 테이블 (페이지네이션)
    [ ] 학습 이력 테이블 (페이지네이션)
    [ ] 리포트 생성 버튼 → reports INSERT

[ ] 학교 관리자 대시보드 (SchoolDashboardPage.tsx)
    [ ] 학교 전체 통계 집계 카드
    [ ] 학년별 위험도 분포 BarChart
    [ ] 위험군 학생 목록 테이블

[ ] 교사 계정 관리 (TeacherManagementPage.tsx)
    [ ] 교사 목록 조회 (학교 내)
    [ ] 교사 추가 모달 (이름, 이메일, 비밀번호 입력)
      → Supabase Admin API 또는 Edge Function으로 계정 생성
    [ ] 교사 정보 수정
    [ ] 교사 계정 비활성화

[ ] 학생 계정 관리 (StudentManagementPage.tsx)
    [ ] 학생 목록 조회 (학교 내)
    [ ] 학생 추가 모달 (이름, 학년, 이메일, 비밀번호)
    [ ] 학생 정보 수정
    [ ] CSV 일괄 등록 (선택 구현)

[ ] 학급 구성 (ClassManagementPage.tsx)
    [ ] 학급 목록 조회
    [ ] 학급 생성/수정
    [ ] 학급에 학생 배정 (class_students)
    [ ] 학급에 교사 배정 (teacher_classes)

[ ] 알림 시스템 (기본)
    [ ] 위험군 진단 시 교사 알림 자동 생성
    [ ] NotificationBell + NotificationDropdown
    [ ] 읽음 처리 (is_read = true)

[ ] 3단계 산출물 확인
    [ ] 교사 로그인 → 대시보드 → 학생 목록 → 학생 상세 정상 동작
    [ ] 학교 관리자 로그인 → 교사/학생 CRUD 정상 동작
    [ ] 위험 학생 알림 교사에게 전달 확인
```

---

### 4단계: 교육청 대시보드 및 통계/리포트 (예상 소요: 5~7일)

**목표**: 교육청 통합 대시보드와 통계 리포트 화면 구현.

```
[ ] 시드 데이터 확장
    [ ] schools 5개 (교육청 소속)
    [ ] 각 학교별 학생 20~30명 + risk_scores 이력

[ ] 교육청 대시보드 (EduOfficeDashboardPage.tsx)
    [ ] 소속 학교 수, 전체 학생 수, 위험군 수, 지역 평균 점수 카드
    [ ] 학교별 평균 점수 수평 BarChart
    [ ] 지역 위험도 분포 PieChart
    [ ] 학교별 사용 현황 테이블 (학생 수, 진단 완료, 위험군, 평균점수)

[ ] 소속 학교 목록 (SchoolListPage.tsx)
    [ ] 학교 카드/테이블 목록
    [ ] 학교 클릭 시 해당 학교 상세 통계 모달

[ ] 통계/리포트 화면 (ReportsPage.tsx)
    [ ] 탭 구성 (점수 추이 / 위험도 변화 / 학습 현황 / 개별 리포트)
    [ ] 기간 선택 DateRange 입력
    [ ] 월별 평균 점수 LineChart
    [ ] 학년별 비교 BarChart
    [ ] 학생별 리포트 생성 및 조회
    [ ] 인쇄 기능 (window.print() + 인쇄 CSS)

[ ] 4단계 산출물 확인
    [ ] 교육청 로그인 → 통합 대시보드 → 학교 비교 차트 정상 동작
    [ ] 리포트 생성 → reports 테이블 저장 확인
    [ ] 기간 필터 동작 확인
```

---

### 5단계: QA, RLS 점검, 배포 (예상 소요: 3~5일)

**목표**: 운영 배포 준비 및 시연용 데이터 구성.

```
[ ] RLS 점검
    [ ] 학생 계정으로 다른 학생 데이터 접근 시도 → 403 확인
    [ ] 교사 계정으로 타 학교 학생 접근 시도 → 빈 결과 확인
    [ ] 학교 관리자로 다른 학교 데이터 접근 불가 확인
    [ ] Postman 또는 Supabase Studio로 쿼리 테스트

[ ] 에러 핸들링 점검
    [ ] 네트워크 오류 시 에러 메시지 표시
    [ ] 빈 데이터 시 EmptyState 표시
    [ ] 로딩 중 Skeleton UI 표시

[ ] 반응형 점검
    [ ] 모바일(375px) 기준 주요 화면 점검
    [ ] 태블릿(768px) 기준 점검
    [ ] PC(1280px) 기준 점검

[ ] 시연용 데이터 최종 구성 (003_seed_data.sql)
    [ ] 교육청 1개
    [ ] 학교 3개
    [ ] 교사 9명 (학교당 3명)
    [ ] 학생 45명 (학교당 15명, 학년 1~3)
    [ ] 진단 결과 이력 (학생당 2~4회)
    [ ] 학습 세션 이력 (학생당 5~10개)
    [ ] risk_scores 이력 (학생당 2~4개, 위험군 비율 약 20%)
    [ ] 알림 3~5개

[ ] Vercel 배포
    [ ] GitHub 레포지토리 연결
    [ ] VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY 환경변수 설정
    [ ] 빌드 명령: `npm run build`, 출력 디렉토리: `dist`
    [ ] 배포 후 모든 라우트 동작 확인 (SPA 리디렉션 설정)
      → vercel.json에 rewrites 설정

[ ] 최종 시연 점검
    [ ] 전체 시나리오 1회 완전 실행 (아래 데모 시나리오 참고)
```

**vercel.json (SPA 라우팅 설정)**:
```json
{
  "rewrites": [
    { "source": "/((?!api/.*).*)", "destination": "/index.html" }
  ]
}
```

---

## Part 2. 시험사업용 데모 시나리오

---

### 시나리오 1: 학생 진단 및 맞춤 학습 (약 8분)

**목적**: 학생이 플랫폼을 어떻게 사용하는지 보여준다.

```
[준비] student01@demo.co.kr / password1234 으로 로그인 준비

[Step 1] 학생 로그인
  → 학생 홈 화면 표시
  → "현재 읽기 점수: 62점 / 관심 등급" 카드 표시
  → "오늘의 학습이 있어요!" 알림 표시

[Step 2] 읽기 진단 테스트 시작
  → "읽기 진단 테스트 받기" 버튼 클릭
  → 1학년 기본 읽기 진단 테스트 시작
  → 문항 1: 빈칸 채우기 (받침 오류가 발생하도록 일부러 오답 입력)
    예: "공_" → 오답: "ㄱ" 입력
  → 문항 2~6: 각기 다른 문장 읽기 문항 수행
  → 문항 7~10: 이해도 확인 문항 (짧은 지문 + 객관식)

[Step 3] 진단 결과 확인
  → 결과 화면 표시
  → "읽기 정확도: 72점 / 이해도: 65점 / 위험도: 관심"
  → 약점 분석: "받침 오류 3건 반복 감지"
  → 추천 학습: "받침 낱말 집중 훈련 Level 1" 카드 표시

[Step 4] 맞춤 학습 수행
  → "맞춤 학습 시작하기" 클릭
  → 받침 낱말 학습 문항 8개 수행
  → 일부 정답, 일부 오답으로 진행하여 피드백 보여주기
  → 학습 완료

[Step 5] 학습 결과 확인
  → "이번 학습 점수: 80점" 표시
  → 오답 정리 표시
  → 홈으로 이동 → 점수 업데이트 확인

[포인트] 학생이 복잡한 설명 없이 직관적으로 사용 가능함을 강조
```

---

### 시나리오 2: 교사의 위험 학생 모니터링 (약 5분)

**목적**: 교사가 어떻게 학생을 관리하고 데이터를 활용하는지 보여준다.

```
[준비] teacher01@demo.co.kr / password1234 로그인

[Step 1] 교사 대시보드 확인
  → "❗ 위험군 학생 3명" 알림 카드 표시
  → "이번 주 신규 진단 완료: 5명"
  → 위험도 분포 파이 차트: 정상 60% / 관심 27% / 위험 13%

[Step 2] 학생 목록 조회
  → 위험도 필터: "위험"으로 필터링
  → 위험군 3명 표시 (빨간 배지)
  → "김민준" 학생 클릭

[Step 3] 학생 상세 분석 화면
  → 요약: 읽기 52점 / 이해도 48점 / 학습 완료율 30%
  → 위험도 추이 그래프: 최근 3회 모두 "위험" 등급
  → 레이더 차트: 읽기 정확도와 이해도 영역 시각적으로 약점 표시
  → 오답 유형: "받침 오류 12건" 가장 높음
  → 담임 선생님에게: "집중적인 개별 지도 및 전문 검사 권고" 권고사항 표시

[Step 4] 리포트 생성
  → "리포트 생성" 버튼 클릭
  → 월간 리포트 생성 → reports 테이블 저장
  → 리포트 미리보기 화면 표시

[포인트] 교사가 별도 자료 작성 없이 데이터 기반 판단이 가능함을 강조
```

---

### 시나리오 3: 학교 관리자 운영 관리 (약 4분)

**목적**: 학교 관리자의 계정 관리 및 학교 통계 파악.

```
[준비] school_admin01@demo.co.kr / password1234 로그인

[Step 1] 학교 대시보드
  → 전체 학생 156명, 교사 12명
  → 위험군 18명 (11.5%)
  → 학년별 분포 차트: 1학년 위험군 7명으로 가장 많음

[Step 2] 위험군 현황 확인
  → 위험 학생 전체 목록 표시
  → 담당 교사별 분류 보기

[Step 3] 학생 계정 추가 시연
  → "학생 계정 관리" → "학생 추가"
  → 이름: 홍길동, 학년: 1, 이메일: hong01@demo.co.kr 입력
  → 비밀번호: Student1234 설정
  → 추가 완료 → 목록에 표시됨

[포인트] 학교 자체적으로 계정 관리가 가능한 자율 운영 구조 강조
```

---

### 시나리오 4: 교육청 정책 참고 대시보드 (약 3분)

**목적**: 교육청 담당자가 지역 전체 문해력 현황을 파악하고 정책 근거 자료로 활용.

```
[준비] edu_admin01@demo.co.kr / password1234 로그인

[Step 1] 교육청 통합 대시보드
  → 소속 학교: 3개교
  → 전체 학생: 456명, 전체 위험군: 52명 (11.4%)
  → 지역 평균 점수: 71점

[Step 2] 학교별 비교 차트
  → 수평 막대 차트: A초 82점 / B초 74점 / C초 63점
  → C초등학교의 낮은 점수 확인
  → "C초등학교 집중 지원 필요" 판단 근거

[Step 3] 통계 리포트 화면
  → 기간 선택: 2026년 1월 ~ 3월
  → 월별 위험군 변화 추이 LineChart 표시
  → "2월 이후 C초 위험군 비율 증가" 확인

[포인트] 데이터 기반으로 지원 학교를 선정하고 정책 결정이 가능함을 강조
[포인트] 이 통계가 시범사업 성과 근거로 활용 가능함을 설명
```

---

## Part 3. 시연 데이터 구성 (SQL 시드)

```sql
-- 시연용 기본 데이터 (003_seed_data.sql 일부)

-- 교육청
INSERT INTO education_offices (id, name, region) VALUES
('eo-uuid-1', '○○시교육청', '○○시');

-- 학교
INSERT INTO schools (id, education_office_id, name, address) VALUES
('sch-uuid-1', 'eo-uuid-1', '○○초등학교 (시범)', '○○시 행복동 1번지'),
('sch-uuid-2', 'eo-uuid-1', '△△초등학교', '○○시 희망동 2번지'),
('sch-uuid-3', 'eo-uuid-1', '□□초등학교', '○○시 미래동 3번지');

-- (교사, 학생, 진단 결과, risk_scores 등 상세 시드는 별도 SQL 파일로 관리)
-- risk_scores: 학생별 최소 2개씩, 위험군(danger) 약 10~15%, 관심(attention) 약 25~30%로 구성
```
