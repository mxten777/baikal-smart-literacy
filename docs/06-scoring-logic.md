# 점수 및 위험도 산정 로직

---

## 1. 점수 체계 개요

### 1.1 4가지 핵심 측정 지표

| 지표 | 약어 | 범위 | 설명 |
|------|------|------|------|
| 읽기 정확도 점수 | RAS | 0~100 | 문장 읽기 문항의 정답 비율 |
| 이해도 점수 | CS | 0~100 | 독해 문항(객관식/단답형)의 정답 비율 |
| 학습 완료율 | LCR | 0~100 | 배정된 학습 콘텐츠 완료 비율 |
| 반복 오답 가중치 | RES | 0~100 | 동일 유형 오답이 반복될수록 높아짐 (위험 신호) |

### 1.2 종합 위험도 점수 (Total Risk Score, TRS)

**공식**:

$$TRS = (RAS \times 0.40) + (CS \times 0.35) + (LCR \times 0.15) - (RES \times 0.10)$$

- TRS 범위: 0 ~ 100 (높을수록 양호, 낮을수록 위험)
- 소수점 2자리까지 저장

---

## 2. 읽기 정확도 점수 (RAS) 계산

### 2.1 계산 기준

진단 시도의 **읽기 문항** (`question_type = 'reading_sentence'` 또는 `'fill_blank'`)만을 대상으로 계산한다.

```
RAS = (읽기 정답 문항 수 / 읽기 전체 문항 수) × 100
```

**예시**:
- 읽기 문항 총 8개 중 6개 정답
- RAS = (6/8) × 100 = **75점**

### 2.2 TypeScript 구현 예시

```typescript
// src/utils/scoreCalculator.ts

interface DiagnosticResultItem {
  question_type: 'reading_sentence' | 'comprehension_mc' | 'fill_blank';
  is_correct: boolean;
  points: number;
}

export function calculateReadingAccuracyScore(results: DiagnosticResultItem[]): number {
  const readingItems = results.filter(
    r => r.question_type === 'reading_sentence' || r.question_type === 'fill_blank'
  );
  
  if (readingItems.length === 0) return 0;
  
  const correctCount = readingItems.filter(r => r.is_correct).length;
  return Math.round((correctCount / readingItems.length) * 100 * 100) / 100;
}
```

---

## 3. 이해도 점수 (CS) 계산

### 3.1 계산 기준

진단 시도의 **이해도 문항** (`question_type = 'comprehension_mc'`)을 대상으로 계산한다.

```
CS = (이해도 정답 문항 수 / 이해도 전체 문항 수) × 100
```

**예시**:
- 이해도 문항 5개 중 3개 정답
- CS = (3/5) × 100 = **60점**

### 3.2 TypeScript 구현 예시

```typescript
export function calculateComprehensionScore(results: DiagnosticResultItem[]): number {
  const comprehensionItems = results.filter(
    r => r.question_type === 'comprehension_mc'
  );
  
  if (comprehensionItems.length === 0) return 0;
  
  const correctCount = comprehensionItems.filter(r => r.is_correct).length;
  return Math.round((correctCount / comprehensionItems.length) * 100 * 100) / 100;
}
```

---

## 4. 학습 완료율 (LCR) 계산

### 4.1 계산 기준

최근 **30일** 내 배정된 학습 세션의 완료 비율로 계산한다.

```
LCR = (status='completed'인 세션 수 / 전체 세션 수) × 100
```

**예시**:
- 최근 30일 내 10개 세션 배정, 7개 완료
- LCR = (7/10) × 100 = **70점**

### 4.2 TypeScript 구현 예시

```typescript
interface LearningSessionSummary {
  total_sessions: number;
  completed_sessions: number;
}

export function calculateLearningCompletionRate(summary: LearningSessionSummary): number {
  if (summary.total_sessions === 0) return 0;
  return Math.round((summary.completed_sessions / summary.total_sessions) * 100 * 100) / 100;
}
```

---

## 5. 반복 오답 가중치 (RES) 계산

### 5.1 계산 기준

동일한 `error_category`에서 반복 오답이 발생할 경우 위험도가 높아진다.

**계산 방법**:
1. 최근 3회의 진단 시도에서 오답 `error_category`를 수집
2. 동일 카테고리 오답 누적 수를 기반으로 가중치를 부여
3. 정규화하여 0~100으로 표현

```
error_category별 오답 발생 횟수 집계
→ 가장 많은 카테고리의 오답 횟수 / 최근 3회 전체 문항 수 × 100
```

**예시**:
- `batchim` 오답: 최근 3회 진단에서 15건 / 총 30문항
- RES = (15/30) × 100 = **50점**

### 5.2 오답 카테고리 정의

| 카테고리 코드 | 설명 | 주요 오류 패턴 |
|--------------|------|----------------|
| `batchim` | 받침 오류 | 받침 글자 혼동, 누락 |
| `initial_consonant` | 초성 오류 | 초성 혼동 (예: ㄱ↔ㅋ) |
| `vowel` | 모음 오류 | 모음 혼동 (예: ㅐ↔ㅔ) |
| `vocabulary` | 어휘 혼동 | 단어 의미 오해 |
| `sentence_structure` | 문장 구조 오류 | 문장 전체 의미 파악 실패 |
| `phonics` | 음운 오류 | 소리와 글자 연결 오류 |

---

## 6. 종합 위험도 점수 (TRS) 및 위험 등급 산정

### 6.1 종합 점수 계산

```typescript
export interface RiskScoreInput {
  reading_accuracy_score: number;    // RAS (0~100)
  comprehension_score: number;       // CS  (0~100)
  learning_completion_rate: number;  // LCR (0~100)
  repeated_error_score: number;      // RES (0~100)
}

export function calculateTotalRiskScore(input: RiskScoreInput): number {
  const trs =
    input.reading_accuracy_score * 0.40 +
    input.comprehension_score * 0.35 +
    input.learning_completion_rate * 0.15 -
    input.repeated_error_score * 0.10;

  // 0~100 범위로 클램핑
  return Math.max(0, Math.min(100, Math.round(trs * 100) / 100));
}
```

### 6.2 위험도 등급 판정

| TRS 범위 | 등급 | 표시 | 설명 |
|----------|------|------|------|
| 85점 이상 | `normal` (정상) | 🟢 초록 | 읽기 능력 정상 범위 |
| 60 ~ 84점 | `attention` (관심) | 🟡 노랑 | 일부 영역 보완 필요 |
| 59점 이하 | `danger` (위험) | 🔴 빨강 | 집중 지도 및 전문 지원 필요 |

```typescript
export type RiskLevel = 'normal' | 'attention' | 'danger';

export function determineRiskLevel(trs: number): RiskLevel {
  if (trs >= 85) return 'normal';
  if (trs >= 60) return 'attention';
  return 'danger';
}
```

---

## 7. 맞춤 학습 콘텐츠 추천 로직

### 7.1 추천 흐름

```
진단 결과 분석
    │
    ▼
약점 카테고리 추출 (오답 비율 상위 2개)
    │
    ▼
학생 학년 + 현재 TRS 기반 난이도 결정
    │
    ▼
learning_contents 필터링
  WHERE grade_level = 학생학년
    AND difficulty_level = 결정된 난이도
    AND skill_focus @> '{약점 카테고리}'
    AND is_active = true
    AND id NOT IN (최근 14일 완료 세션의 content_id)  -- 반복 방지
    │
    ▼
최대 3개 추천 콘텐츠 반환
```

### 7.2 난이도 결정 규칙

| TRS 범위 | 배정 난이도 | 이유 |
|----------|------------|------|
| 85점 이상 | 3~4 (상) | 도전적 콘텐츠로 성장 |
| 70~84점 | 2~3 (중상) | 취약 부분 보완 |
| 55~69점 | 2 (중) | 기본 개념 다지기 |
| 54점 이하 | 1 (기초) | 기초 음운 인식부터 재시작 |

### 7.3 TypeScript 구현 예시

```typescript
// src/utils/contentRecommender.ts

export interface ContentRecommendationInput {
  studentGrade: number;
  trs: number;
  weakCategories: string[];      // 오답 비율 상위 카테고리
  recentContentIds: string[];    // 최근 14일 완료 콘텐츠 ID
}

export function determineDifficultyLevel(trs: number): number {
  if (trs >= 85) return 3;
  if (trs >= 70) return 2;
  if (trs >= 55) return 2;
  return 1;
}

export function buildContentRecommendationQuery(input: ContentRecommendationInput) {
  const difficulty = determineDifficultyLevel(input.trs);
  return {
    grade_level: input.studentGrade,
    difficulty_level: difficulty,
    skill_focus: input.weakCategories,
    exclude_ids: input.recentContentIds,
    limit: 3,
  };
}
```

---

## 8. 진단 완료 후 전체 처리 흐름

```
1. 학생이 진단 테스트 마지막 문항 제출
    │
    ▼
2. diagnostic_attempts.status = 'completed'
   diagnostic_attempts.completed_at = now()
   diagnostic_attempts.total_score = 계산된 총점
    │
    ▼
3. 점수 계산 (클라이언트 또는 Edge Function)
   - RAS 계산
   - CS 계산
   - LCR 계산 (학생의 최근 30일 세션 집계)
   - RES 계산 (최근 3회 진단 오답 집계)
   - TRS = 가중합 계산
   - risk_level 판정
    │
    ▼
4. risk_scores INSERT
   (student_id, attempt_id, RAS, CS, LCR, RES, TRS, risk_level)
    │
    ▼
5. 맞춤 학습 콘텐츠 추천 계산
   - 약점 카테고리 추출
   - 적절한 콘텐츠 3개 선정
    │
    ▼
6. 결과 화면 표시 (SCR-05)
   + 추천 콘텐츠 카드 표시
    │
    ▼
7. (TRS < 60이면) 교사 알림 생성
   notifications INSERT
   (recipient=담당교사, type='risk_alert', related_student_id=학생ID)
```

---

## 9. 학생 상세 페이지 약점 분석 표시

학생 상세 화면(SCR-10)에서 어떤 항목이 약한지 시각화하는 방법:

### 9.1 영역별 점수 레이더 차트 데이터

```typescript
// 레이더 차트용 데이터 구조
const radarData = [
  { subject: '읽기 정확도', score: ras, fullMark: 100 },
  { subject: '이해도',      score: cs,  fullMark: 100 },
  { subject: '학습 완료율', score: lcr, fullMark: 100 },
  { subject: '오답 안정성', score: 100 - res, fullMark: 100 }, // 반전: 낮을수록 위험
];
```

### 9.2 오답 유형 빈도 분석

```sql
-- 특정 학생의 오답 유형별 빈도 (최근 3회 진단)
SELECT
  dq.error_category,
  COUNT(*) AS error_count
FROM diagnostic_results dr
JOIN diagnostic_questions dq ON dr.question_id = dq.id
JOIN diagnostic_attempts da ON dr.attempt_id = da.id
WHERE da.student_id = '{student_id}'
  AND dr.is_correct = false
  AND dq.error_category IS NOT NULL
  AND da.status = 'completed'
  AND da.created_at > now() - INTERVAL '90 days'
GROUP BY dq.error_category
ORDER BY error_count DESC;
```

### 9.3 약점 항목 텍스트 표시 규칙

| 조건 | 표시 메시지 |
|------|------------|
| RAS < 60 | "⚠ 읽기 정확도가 낮습니다. 기초 음운 인식 훈련이 필요합니다." |
| CS < 60 | "⚠ 문장 이해도가 낮습니다. 짧은 지문 독해 연습이 필요합니다." |
| LCR < 40 | "⚠ 꾸준한 학습 참여가 필요합니다." |
| batchim 오류 > 5건 | "반복 오류: 받침 글자 혼동이 자주 발생합니다." |
| vocabulary 오류 > 5건 | "반복 오류: 어휘 의미 파악에 어려움이 있습니다." |

---

## 10. Edge Function: `calculate-risk-score` 구현 방향

```typescript
// supabase/functions/calculate-risk-score/index.ts

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

serve(async (req) => {
  const { attempt_id } = await req.json()
  
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!  // service_role: RLS 무시
  )

  // 1. 진단 결과 조회
  const { data: results } = await supabase
    .from('diagnostic_results')
    .select('*, diagnostic_questions(question_type, error_category, points)')
    .eq('attempt_id', attempt_id)

  // 2. 시도 정보 조회
  const { data: attempt } = await supabase
    .from('diagnostic_attempts')
    .select('student_id')
    .eq('id', attempt_id)
    .single()

  // 3. 점수 계산
  const ras = calculateReadingAccuracyScore(results)
  const cs = calculateComprehensionScore(results)
  
  // 4. 학습 완료율 조회
  const { data: sessions } = await supabase
    .from('learning_sessions')
    .select('status')
    .eq('student_id', attempt.student_id)
    .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
  
  const lcr = calculateLearningCompletionRate({
    total_sessions: sessions?.length ?? 0,
    completed_sessions: sessions?.filter(s => s.status === 'completed').length ?? 0,
  })
  
  const res = await calculateRepeatedErrorScore(supabase, attempt.student_id)
  const trs = calculateTotalRiskScore({ reading_accuracy_score: ras, comprehension_score: cs, learning_completion_rate: lcr, repeated_error_score: res })
  const riskLevel = determineRiskLevel(trs)

  // 5. risk_scores 저장
  await supabase.from('risk_scores').insert({
    student_id: attempt.student_id,
    attempt_id,
    reading_accuracy_score: ras,
    comprehension_score: cs,
    learning_completion_rate: lcr,
    repeated_error_score: res,
    total_risk_score: trs,
    risk_level: riskLevel,
  })

  // 6. 위험 시 교사에게 알림
  if (riskLevel === 'danger') {
    await sendRiskAlert(supabase, attempt.student_id)
  }

  return new Response(JSON.stringify({ trs, riskLevel }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
```
