# UI/UX 설계 원칙 및 프로젝트 폴더 구조

---

## Part 1. UI/UX 설계 원칙

---

### 1.1 기본 방향

이 플랫폼은 **교육청·학교·교사**가 신뢰할 수 있는 공공형 SaaS이며, 동시에 **초등 저학년 학생**도 쉽게 사용할 수 있어야 한다. 따라서 두 가지 레이어의 UX를 구분하여 설계한다.

| 레이어 | 대상 | 방향 |
|--------|------|------|
| 학생 UI | 초등 1~3학년 | 친근, 단순, 큰 글자, 색상 강조 |
| 관리자 UI | 교사/학교 관리자/교육청 | 정보 중심, 신뢰감, 데이터 가독성 |

---

### 1.2 색상 팔레트

```
공통 베이스
  배경:      #F8FAFC  (Tailwind: bg-slate-50)
  카드:      #FFFFFF  (bg-white)
  테두리:    #E2E8F0  (border-slate-200)
  텍스트 기본: #1E293B (text-slate-800)
  텍스트 보조: #64748B (text-slate-500)

주요 액션 (파란 계열 — 공공기관 신뢰색)
  Primary:   #2563EB  (blue-600) → 버튼, 링크, 강조
  Primary Hover: #1D4ED8 (blue-700)
  Primary Light: #EFF6FF (blue-50) → 배경 강조

위험도 색상
  정상:   #16A34A  (green-600) / bg: #F0FDF4 (green-50)
  관심:   #D97706  (amber-600) / bg: #FFFBEB (amber-50)
  위험:   #DC2626  (red-600)   / bg: #FEF2F2 (red-50)

학생 UI 강조 (밝고 친근한 색상)
  보조 강조: #7C3AED (violet-600) → 학습 버튼
  성공:      #059669 (emerald-600) → 정답 피드백
  경고:      #F59E0B (amber-500) → 오답 피드백
```

---

### 1.3 타이포그래피

```css
/* Tailwind 기준 */

/* 학생 UI */
제목 (h1):    text-3xl font-bold       (30px)
부제목 (h2):  text-2xl font-semibold   (24px)
문제 본문:    text-xl leading-relaxed  (20px, 줄간격 넉넉)
선택지:       text-lg                  (18px)
버튼:         text-base font-semibold  (16px)

/* 관리자 UI */
페이지 제목:  text-2xl font-bold       (24px)
섹션 제목:   text-lg font-semibold    (18px)
데이터 라벨: text-sm text-slate-500   (14px)
테이블 본문: text-sm                  (14px)
통계 숫자:   text-3xl font-bold       (30px, 강조)
```

---

### 1.4 컴포넌트 설계 원칙

#### 카드 (Card)
```
bg-white rounded-xl shadow-sm border border-slate-200 p-6
hover: shadow-md transition-shadow duration-200

사용: 통계 요약, 학생 목록 아이템, 학습 콘텐츠 선택
```

#### 배지/태그 (Badge)
```
정상:  bg-green-100 text-green-700 rounded-full px-2.5 py-0.5 text-xs font-medium
관심:  bg-amber-100 text-amber-700
위험:  bg-red-100   text-red-700
```

#### 버튼 (Button)
```
Primary:   bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 font-semibold
Secondary: bg-white border border-slate-300 hover:bg-slate-50 text-slate-700
Danger:    bg-red-600 hover:bg-red-700 text-white
Disabled:  opacity-50 cursor-not-allowed

학생 학습 버튼: bg-violet-600 hover:bg-violet-700 text-white text-lg py-3 px-6 rounded-xl
```

#### 테이블 (Table)
```
헤더: bg-slate-50 text-slate-600 text-xs font-semibold uppercase tracking-wider
행:   border-b border-slate-100 hover:bg-slate-50
기본 패딩: px-6 py-4
```

#### 입력 필드 (Input)
```
border border-slate-300 rounded-lg px-3 py-2 text-sm
focus: ring-2 ring-blue-500 border-blue-500 outline-none
에러: border-red-500 ring-red-500
```

---

### 1.5 레이아웃 구조

#### 관리자 레이아웃 (교사/학교관리자/교육청)
```
┌───────────────────────────────────────────────────────────┐
│                    TopBar (헤더)                           │
│  [로고]  [현재 페이지명]         [알림벨]  [사용자 아바타] │
├─────────────────┬─────────────────────────────────────────┤
│   Sidebar       │           Main Content                  │
│   (240px 고정)  │           (나머지 전체)                   │
│                 │                                         │
│  [대시보드]     │   ┌── 페이지 제목 ────────────────────┐  │
│  [학생 목록]    │   │                                   │  │
│  [통계/리포트]  │   │   콘텐츠 영역                      │  │
│  [설정]         │   │                                   │  │
│                 │   └───────────────────────────────────┘  │
│                 │                                         │
└─────────────────┴─────────────────────────────────────────┘
```

**반응형**:
- 모바일(< 768px): Sidebar 숨김 + 하단 네비게이션 바
- 태블릿(768~1024px): Sidebar 아이콘만 표시 (64px)
- PC(> 1024px): Sidebar 전체 표시 (240px)

#### 학생 레이아웃
```
┌───────────────────────────────────────────────────────────┐
│  [로고]  안녕하세요, 학생!            [알림벨]             │
├───────────────────────────────────────────────────────────┤
│                                                           │
│          중앙 정렬된 콘텐츠 (max-w-2xl mx-auto)           │
│                                                           │
│          [큰 카드 위주의 학습 인터페이스]                   │
│                                                           │
└───────────────────────────────────────────────────────────┘
```

---

### 1.6 접근성 (Accessibility)

- 모든 이미지·아이콘에 `alt` 또는 `aria-label` 제공
- 색상만으로 정보를 전달하지 않음 (예: 위험도는 색 + 텍스트 + 아이콘 함께)
- 포커스 링 표시: `focus:ring-2 focus:ring-blue-500`
- 학생 화면: 최소 폰트 20px 유지
- 키보드 내비게이션 지원 (Tab, Enter 키)
- WCAG 2.1 AA 기준 준수 목표

---

### 1.7 금지 사항 (공공기관 신뢰성 유지)

- ❌ 자동 재생 동영상
- ❌ 과도한 애니메이션 (transition-duration은 200ms 이하)
- ❌ 팝업 광고 스타일 UI
- ❌ 화려한 그라데이션 배경
- ❌ 불필요한 이모지 남발 (학생 화면에서만 제한적 사용)
- ❌ 정보 밀도가 너무 낮은 화면 (공간 낭비)

---

## Part 2. 프로젝트 폴더 구조

---

### 2.1 전체 디렉토리 구조

```
baikal-smart-literacy/
├── public/
│   └── favicon.ico
├── src/
│   ├── main.tsx                    # React 앱 진입점
│   ├── App.tsx                     # 라우터 + 전역 Provider
│   │
│   ├── pages/                      # 페이지 컴포넌트 (라우트 단위)
│   │   ├── auth/
│   │   │   ├── LoginPage.tsx
│   │   │   └── UnauthorizedPage.tsx
│   │   ├── student/
│   │   │   ├── StudentHomePage.tsx
│   │   │   ├── DiagnosticTestPage.tsx
│   │   │   ├── DiagnosticResultPage.tsx
│   │   │   ├── LearningSessionPage.tsx
│   │   │   └── LearningResultPage.tsx
│   │   ├── teacher/
│   │   │   ├── TeacherDashboardPage.tsx
│   │   │   ├── StudentListPage.tsx
│   │   │   └── StudentDetailPage.tsx
│   │   ├── school-admin/
│   │   │   ├── SchoolDashboardPage.tsx
│   │   │   ├── TeacherManagementPage.tsx
│   │   │   ├── StudentManagementPage.tsx
│   │   │   └── ClassManagementPage.tsx
│   │   ├── edu-office/
│   │   │   ├── EduOfficeDashboardPage.tsx
│   │   │   └── SchoolListPage.tsx
│   │   └── reports/
│   │       └── ReportsPage.tsx
│   │
│   ├── components/                 # 재사용 가능한 UI 컴포넌트
│   │   ├── auth/
│   │   │   └── ProtectedRoute.tsx
│   │   ├── common/
│   │   │   ├── Badge.tsx           # 위험도 배지
│   │   │   ├── Button.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Select.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── Table.tsx
│   │   │   ├── Pagination.tsx
│   │   │   ├── LoadingSpinner.tsx
│   │   │   ├── SkeletonCard.tsx
│   │   │   ├── EmptyState.tsx
│   │   │   └── ErrorBoundary.tsx
│   │   ├── charts/
│   │   │   ├── RiskLevelPieChart.tsx
│   │   │   ├── ScoreTrendLineChart.tsx
│   │   │   ├── GradeComparisonBarChart.tsx
│   │   │   ├── SchoolComparisonBarChart.tsx
│   │   │   └── StudentRadarChart.tsx
│   │   ├── notification/
│   │   │   ├── NotificationBell.tsx
│   │   │   └── NotificationDropdown.tsx
│   │   └── diagnostic/
│   │       ├── QuestionCard.tsx    # 문항 표시 카드
│   │       ├── ProgressBar.tsx     # 진행률 바
│   │       └── AnswerInput.tsx     # 답변 입력 (텍스트/객관식 분기)
│   │
│   ├── features/                   # 기능 단위 모듈 (hooks + 로직 + 타입)
│   │   ├── auth/
│   │   │   ├── useAuth.ts
│   │   │   └── authHelpers.ts
│   │   ├── diagnostic/
│   │   │   ├── useDiagnosticTest.ts
│   │   │   ├── useDiagnosticResult.ts
│   │   │   └── diagnosticHelpers.ts
│   │   ├── learning/
│   │   │   ├── useLearningSession.ts
│   │   │   └── contentRecommender.ts
│   │   ├── risk/
│   │   │   ├── useRiskScore.ts
│   │   │   └── riskCalculator.ts
│   │   ├── teacher/
│   │   │   ├── useTeacherStudents.ts
│   │   │   └── useStudentDetail.ts
│   │   ├── school-admin/
│   │   │   ├── useSchoolStats.ts
│   │   │   └── useAccountManagement.ts
│   │   └── edu-office/
│   │       └── useEduOfficeStats.ts
│   │
│   ├── layouts/                    # 역할별 레이아웃 컴포넌트
│   │   ├── StudentLayout.tsx       # 학생 전용 레이아웃
│   │   ├── AdminLayout.tsx         # 교사/관리자 공통 레이아웃
│   │   ├── Sidebar.tsx             # 역할별 사이드바 메뉴
│   │   └── TopBar.tsx              # 상단 네비게이션
│   │
│   ├── hooks/                      # 공통 커스텀 훅
│   │   ├── useDebounce.ts
│   │   ├── usePagination.ts
│   │   ├── useNotifications.ts
│   │   └── useWindowSize.ts
│   │
│   ├── lib/                        # 라이브러리 설정
│   │   └── supabase.ts             # Supabase 클라이언트 초기화
│   │
│   ├── services/                   # API 서비스 레이어 (Supabase 쿼리 캡슐화)
│   │   ├── auth.service.ts
│   │   ├── student.service.ts
│   │   ├── teacher.service.ts
│   │   ├── diagnostic.service.ts
│   │   ├── learning.service.ts
│   │   ├── risk.service.ts
│   │   ├── report.service.ts
│   │   ├── school.service.ts
│   │   └── notification.service.ts
│   │
│   ├── store/                      # Zustand 전역 상태
│   │   ├── authStore.ts            # 인증 상태 (user, profile, role)
│   │   └── notificationStore.ts   # 알림 상태
│   │
│   ├── types/                      # TypeScript 타입 정의
│   │   ├── database.types.ts       # DB 테이블 타입 (Supabase CLI 생성)
│   │   ├── auth.types.ts
│   │   ├── diagnostic.types.ts
│   │   ├── learning.types.ts
│   │   ├── risk.types.ts
│   │   └── common.types.ts
│   │
│   ├── utils/                      # 순수 유틸리티 함수
│   │   ├── scoreCalculator.ts      # RAS, CS, LCR, RES, TRS 계산
│   │   ├── contentRecommender.ts   # 맞춤 콘텐츠 추천 로직
│   │   ├── formatters.ts           # 날짜, 숫자 포맷
│   │   ├── validators.ts           # Zod 스키마 정의
│   │   └── riskHelpers.ts          # 위험도 색상, 텍스트 매핑
│   │
│   ├── integrations/
│   │   └── supabase/
│   │       ├── client.ts           # supabase 클라이언트 (lib/supabase.ts와 동일 역할)
│   │       └── types.ts            # 자동 생성 타입
│   │
│   └── constants/
│       ├── routes.ts               # 라우트 경로 상수
│       ├── roles.ts                # 역할 상수
│       ├── riskLevels.ts           # 위험도 등급 상수
│       └── queryKeys.ts            # React Query 키 (선택 적용)
│
├── supabase/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql  # 전체 스키마
│   │   ├── 002_rls_policies.sql    # RLS 정책
│   │   └── 003_seed_data.sql       # 시연용 시드 데이터
│   └── functions/
│       └── calculate-risk-score/
│           └── index.ts            # Edge Function
│
├── docs/                           # 설계 문서 (이 파일들)
│   ├── 01-project-overview.md
│   ├── 02-features.md
│   ├── 03-screen-design.md
│   ├── 04-database-design.md
│   ├── 05-permissions-rls.md
│   ├── 06-scoring-logic.md
│   ├── 07-ui-ux-structure.md      ← 현재 문서
│   ├── 08-dev-checklist.md
│   ├── 09-demo-scenario.md
│   └── 10-roadmap.md
│
├── index.html
├── vite.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── .env.example
└── package.json
```

---

### 2.2 핵심 파일 내용 가이드

#### `src/lib/supabase.ts`
```typescript
import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database.types'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey)
```

#### `src/store/authStore.ts`
```typescript
import { create } from 'zustand'
import type { User } from '@supabase/supabase-js'
import type { Profile, UserRole } from '@/types/auth.types'

interface AuthState {
  user: User | null
  profile: Profile | null
  isLoading: boolean
  setUser: (user: User | null) => void
  setProfile: (profile: Profile | null) => void
  setLoading: (loading: boolean) => void
  role: UserRole | null
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  profile: null,
  isLoading: true,
  get role() { return get().profile?.role ?? null },
  setUser: (user) => set({ user }),
  setProfile: (profile) => set({ profile }),
  setLoading: (isLoading) => set({ isLoading }),
}))
```

#### `src/constants/routes.ts`
```typescript
export const ROUTES = {
  LOGIN: '/login',
  UNAUTHORIZED: '/unauthorized',
  
  // 학생
  STUDENT_HOME: '/student/home',
  STUDENT_DIAGNOSTIC: (testId: string) => `/student/diagnostic/${testId}`,
  STUDENT_DIAGNOSTIC_RESULT: (attemptId: string) => `/student/diagnostic/${attemptId}/result`,
  STUDENT_LEARNING: (sessionId: string) => `/student/learning/${sessionId}`,
  STUDENT_LEARNING_RESULT: (sessionId: string) => `/student/learning/${sessionId}/result`,
  
  // 교사
  TEACHER_DASHBOARD: '/teacher/dashboard',
  TEACHER_STUDENTS: '/teacher/students',
  TEACHER_STUDENT_DETAIL: (studentId: string) => `/teacher/students/${studentId}`,
  
  // 학교 관리자
  SCHOOL_DASHBOARD: '/school-admin/dashboard',
  SCHOOL_TEACHERS: '/school-admin/teachers',
  SCHOOL_STUDENTS: '/school-admin/students',
  SCHOOL_CLASSES: '/school-admin/classes',
  
  // 교육청 관리자
  EDU_DASHBOARD: '/edu-office/dashboard',
  EDU_SCHOOLS: '/edu-office/schools',
  
  // 공통
  REPORTS: '/reports',
} as const
```

#### `src/App.tsx` 라우팅 구조
```typescript
function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* 공개 라우트 */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        {/* 학생 라우트 */}
        <Route element={<ProtectedRoute allowedRoles={['student']} />}>
          <Route element={<StudentLayout />}>
            <Route path="/student/home" element={<StudentHomePage />} />
            <Route path="/student/diagnostic/:testId" element={<DiagnosticTestPage />} />
            <Route path="/student/diagnostic/:attemptId/result" element={<DiagnosticResultPage />} />
            <Route path="/student/learning/:sessionId" element={<LearningSessionPage />} />
            <Route path="/student/learning/:sessionId/result" element={<LearningResultPage />} />
          </Route>
        </Route>

        {/* 교사 라우트 */}
        <Route element={<ProtectedRoute allowedRoles={['teacher']} />}>
          <Route element={<AdminLayout />}>
            <Route path="/teacher/dashboard" element={<TeacherDashboardPage />} />
            <Route path="/teacher/students" element={<StudentListPage />} />
            <Route path="/teacher/students/:studentId" element={<StudentDetailPage />} />
          </Route>
        </Route>

        {/* 학교 관리자 라우트 */}
        <Route element={<ProtectedRoute allowedRoles={['school_admin']} />}>
          <Route element={<AdminLayout />}>
            <Route path="/school-admin/dashboard" element={<SchoolDashboardPage />} />
            <Route path="/school-admin/teachers" element={<TeacherManagementPage />} />
            <Route path="/school-admin/students" element={<StudentManagementPage />} />
            <Route path="/school-admin/classes" element={<ClassManagementPage />} />
          </Route>
        </Route>

        {/* 교육청 관리자 라우트 */}
        <Route element={<ProtectedRoute allowedRoles={['education_office_admin']} />}>
          <Route element={<AdminLayout />}>
            <Route path="/edu-office/dashboard" element={<EduOfficeDashboardPage />} />
            <Route path="/edu-office/schools" element={<SchoolListPage />} />
          </Route>
        </Route>

        {/* 공통: 리포트 */}
        <Route element={<ProtectedRoute allowedRoles={['teacher','school_admin','education_office_admin']} />}>
          <Route element={<AdminLayout />}>
            <Route path="/reports" element={<ReportsPage />} />
          </Route>
        </Route>

        {/* 기본 리디렉션 */}
        <Route path="/" element={<RoleBasedRedirect />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
```

---

### 2.3 환경 변수 설정 (`.env.example`)

```
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**주의**: `.env` 파일은 절대 Git에 커밋하지 않는다. `.gitignore`에 반드시 포함.

---

### 2.4 package.json 주요 의존성

```json
{
  "dependencies": {
    "@supabase/supabase-js": "^2.x",
    "react": "^18.x",
    "react-dom": "^18.x",
    "react-router-dom": "^6.x",
    "zustand": "^4.x",
    "react-hook-form": "^7.x",
    "zod": "^3.x",
    "@hookform/resolvers": "^3.x",
    "recharts": "^2.x",
    "clsx": "^2.x",
    "tailwind-merge": "^2.x",
    "date-fns": "^3.x",
    "lucide-react": "^0.x"
  },
  "devDependencies": {
    "@types/react": "^18.x",
    "@types/react-dom": "^18.x",
    "@vitejs/plugin-react": "^4.x",
    "autoprefixer": "^10.x",
    "postcss": "^8.x",
    "tailwindcss": "^3.x",
    "typescript": "^5.x",
    "vite": "^5.x"
  }
}
```
