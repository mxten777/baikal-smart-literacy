import { determineRiskLevel } from '@/constants/riskLevels'
import type { RiskLevel } from '@/types/common.types'

// ============================================================
// 읽기 정확도 점수 (RAS)
// ============================================================
export interface DiagnosticResultItem {
  question_type: 'reading_sentence' | 'comprehension_mc' | 'fill_blank'
  is_correct: boolean
}

export function calculateReadingAccuracyScore(
  results: DiagnosticResultItem[]
): number {
  const items = results.filter(
    (r) =>
      r.question_type === 'reading_sentence' ||
      r.question_type === 'fill_blank'
  )
  if (items.length === 0) return 0
  const correct = items.filter((r) => r.is_correct).length
  return Math.round((correct / items.length) * 100)
}

// ============================================================
// 이해도 점수 (CS)
// ============================================================
export function calculateComprehensionScore(
  results: DiagnosticResultItem[]
): number {
  const items = results.filter((r) => r.question_type === 'comprehension_mc')
  if (items.length === 0) return 0
  const correct = items.filter((r) => r.is_correct).length
  return Math.round((correct / items.length) * 100)
}

// ============================================================
// 학습 완료율 (LCR)
// ============================================================
export function calculateLearningCompletionRate(
  totalSessions: number,
  completedSessions: number
): number {
  if (totalSessions === 0) return 0
  return Math.round((completedSessions / totalSessions) * 100)
}

// ============================================================
// 종합 위험도 점수 (TRS)
// TRS = (RAS×0.40) + (CS×0.35) + (LCR×0.15) − (RES×0.10)
// ============================================================
export function calculateTotalRiskScore(
  ras: number,
  cs: number,
  lcr: number,
  res: number = 0
): number {
  const trs = ras * 0.4 + cs * 0.35 + lcr * 0.15 - res * 0.1
  return Math.max(0, Math.min(100, Math.round(trs)))
}

export function computeRiskLevel(ras: number, cs: number, lcr: number, res = 0): {
  trs: number
  riskLevel: RiskLevel
} {
  const trs = calculateTotalRiskScore(ras, cs, lcr, res)
  return { trs, riskLevel: determineRiskLevel(trs) }
}

// ============================================================
// 학생 학습 수준에 맞는 콘텐츠 난이도 결정
// ============================================================
export function recommendDifficultyLevel(trs: number): number {
  if (trs >= 85) return 3
  if (trs >= 70) return 2
  if (trs >= 55) return 2
  return 1
}
