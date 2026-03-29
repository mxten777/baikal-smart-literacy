# Baikal Smart Literacy
## AI 기반 학생 문해력·난독증 개선 플랫폼 — MVP 설계 문서

> 문서 버전: v1.0 | 작성일: 2026-03-29  
> 분류: 시범사업용 MVP 설계 / 기술 구현 가이드

---

## 📋 문서 목차

| # | 문서명 | 내용 |
|---|--------|------|
| 01 | [프로젝트 개요 및 서비스 구조](./docs/01-project-overview.md) | 프로젝트 목적, 전체 아키텍처, 기술 스택 |
| 02 | [사용자 역할 및 전체 기능 목록](./docs/02-features.md) | 4개 역할 정의, 기능ID별 입력/처리/출력 |
| 03 | [상세 화면 설계서](./docs/03-screen-design.md) | 13개 핵심 화면, UI 컴포넌트, 상태 및 예외처리 |
| 04 | [PostgreSQL DB 설계서](./docs/04-database-design.md) | 19개 테이블 컬럼 정의, 관계도, 전체 SQL |
| 05 | [권한 체계 및 RLS 설계](./docs/05-permissions-rls.md) | Supabase Auth, 역할별 RLS 정책 SQL |
| 06 | [점수 및 위험도 산정 로직](./docs/06-scoring-logic.md) | 4개 지표, TRS 공식, 추천 로직, Edge Function |
| 07 | [UI/UX 설계 원칙 및 폴더 구조](./docs/07-ui-ux-structure.md) | 색상/타이포/레이아웃, 전체 파일 구조 |
| 08 | [개발 단계별 체크리스트 및 데모 시나리오](./docs/08-dev-checklist.md) | 5단계 체크리스트, 4개 시연 시나리오 |
| 09 | [향후 확장 로드맵](./docs/10-roadmap.md) | 2~4단계 기능 확장, 비즈니스 모델 |

---

## 🏗 프로젝트 한눈에 보기

### 무엇을 만드는가?

초등학교 1~3학년 학생의 **읽기 능력 조기 진단 + AI 맞춤 학습 + 교육청 통합 관리**를 하나의 플랫폼에서 제공하는 **공공형 교육 SaaS**.

### 누가 쓰는가?

```
교육청 관리자 ──── 소속 학교 전체 통계 파악, 정책 근거 자료
      │
   학교 관리자 ─── 교사/학생 계정 관리, 학교 현황 파악
      │
     교사 ─────── 담당 학생 위험도 모니터링, 개별 분석
      │
    학생 ─────── 읽기 진단 테스트, 맞춤 학습 수행
```

### 핵심 가치

| 대상 | 제공 가치 |
|------|-----------|
| 학생 | 수준에 맞는 맞춤 읽기 훈련, 성장 피드백 |
| 교사 | 자동 위험군 감지, 데이터 기반 지도 지원 |
| 학교 | 학교 단위 문해력 현황, 교사 관리 부담 감소 |
| 교육청 | 지역 단위 통계, 시범사업 성과 근거 자료 |

---

## 🛠 기술 스택

| 영역 | 기술 |
|------|------|
| Frontend | Vite + React 18 + TypeScript |
| UI | TailwindCSS |
| 상태관리 | Zustand |
| 라우팅 | React Router v6 |
| 폼/검증 | React Hook Form + Zod |
| 차트 | Recharts |
| Backend/DB | Supabase (PostgreSQL + Auth + Storage) |
| 서버리스 | Supabase Edge Functions (Deno) |
| 배포 | Vercel |

---

## 📊 데이터베이스 테이블 요약 (19개)

```
계층 구조
education_offices → schools → (teachers, students, classes)

연결 테이블
teacher_classes (N:M), class_students (N:M)

진단 관련
diagnostic_tests → diagnostic_questions
diagnostic_attempts → diagnostic_results

학습 관련
learning_contents
learning_sessions → learning_results

분석/관리
risk_scores, reports, notifications, profiles
```

---

## 🎯 위험도 산정 공식

$$TRS = (RAS \times 0.40) + (CS \times 0.35) + (LCR \times 0.15) - (RES \times 0.10)$$

| TRS | 등급 | 표시 |
|-----|------|------|
| 85점 이상 | 정상 (normal) | 🟢 |
| 60~84점 | 관심 (attention) | 🟡 |
| 59점 이하 | 위험 (danger) | 🔴 |

- **RAS**: 읽기 정확도 점수 (Reading Accuracy Score)
- **CS**: 이해도 점수 (Comprehension Score)
- **LCR**: 학습 완료율 (Learning Completion Rate)
- **RES**: 반복 오답 가중치 (Repeated Error Score)

---

## 🚀 빠른 시작

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경 변수 설정

```bash
cp .env.example .env
# .env 파일에 Supabase URL과 anon key 입력
```

### 3. 데이터베이스 구축

Supabase SQL Editor에서 순서대로 실행:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_rls_policies.sql`
3. `supabase/migrations/003_seed_data.sql` (시연 데이터)

### 4. 개발 서버 실행

```bash
npm run dev
```

### 5. 빌드 및 배포

```bash
npm run build
# Vercel에 dist/ 폴더 배포
```

---

## 👤 테스트 계정 (시연용)

| 역할 | 이메일 | 비밀번호 |
|------|--------|----------|
| 학생 | student01@demo.co.kr | Student1234 |
| 교사 | teacher01@demo.co.kr | Teacher1234 |
| 학교 관리자 | school_admin01@demo.co.kr | Admin1234! |
| 교육청 관리자 | edu_admin01@demo.co.kr | Admin1234! |

> ⚠️ 시연용 계정입니다. 운영 환경에서는 반드시 변경하세요.

---

## 📁 주요 폴더 구조

```
src/
├── pages/          # 화면별 페이지 컴포넌트
│   ├── auth/       # 로그인
│   ├── student/    # 학생 화면 (홈, 진단, 학습)
│   ├── teacher/    # 교사 화면 (대시보드, 학생 목록)
│   ├── school-admin/ # 학교 관리자
│   └── edu-office/ # 교육청 관리자
├── components/     # 재사용 UI 컴포넌트
├── features/       # 기능별 훅 + 로직
├── layouts/        # 역할별 레이아웃
├── services/       # Supabase API 서비스
├── store/          # Zustand 전역 상태
├── types/          # TypeScript 타입
└── utils/          # 순수 유틸 (점수 계산, 추천 로직)
```

---

## 🔐 보안 원칙

- 모든 테이블에 **Row Level Security (RLS)** 활성화
- 학생은 본인 데이터만, 교사는 담당 학생만 접근
- `anon key`는 클라이언트, `service_role key`는 Edge Function에서만 사용
- 교육청 관리자는 개별 학생 상세정보 직접 열람 불가 (집계만)

---

## 📅 개발 일정 (예상)

| 단계 | 기간 | 산출물 |
|------|------|--------|
| 1단계 기반 구축 | 3~5일 | 인증, 라우팅, 레이아웃 |
| 2단계 학생 기능 | 7~10일 | 진단 테스트, 학습, 점수 계산 |
| 3단계 교사/학교 관리자 | 7~10일 | 모니터링 대시보드, 계정 관리 |
| 4단계 교육청/리포트 | 5~7일 | 통합 대시보드, 통계 차트 |
| 5단계 QA/배포 | 3~5일 | 시연 데이터, Vercel 배포 |
| **합계** | **25~37일** | **운영 가능한 MVP** |

---

## 📞 문의 및 기여

이 플랫폼은 시범사업 적용을 목표로 설계되었습니다.  
교육청 제안서, 시범사업 협약, 기술 협력 문의는 별도 채널을 통해 진행합니다.
