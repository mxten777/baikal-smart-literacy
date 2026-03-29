import type { RiskLevel } from '@/types/common.types'

// 위험도 등급별 설정
export const RISK_LEVEL_CONFIG: Record<
  RiskLevel,
  {
    label: string
    color: string
    bgColor: string
    borderColor: string
    textColor: string
    icon: string
    description: string
    threshold: number
  }
> = {
  normal: {
    label: '정상',
    color: 'green',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
    textColor: 'text-green-700',
    icon: '🟢',
    description: '읽기 능력 정상 범위',
    threshold: 85,
  },
  attention: {
    label: '관심',
    color: 'amber',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    textColor: 'text-amber-700',
    icon: '🟡',
    description: '일부 영역 보완 필요',
    threshold: 60,
  },
  danger: {
    label: '위험',
    color: 'red',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200',
    textColor: 'text-red-700',
    icon: '🔴',
    description: '집중 지도 및 전문 지원 필요',
    threshold: 0,
  },
}

// TRS → 위험도 판정
export function determineRiskLevel(trs: number): RiskLevel {
  if (trs >= 85) return 'normal'
  if (trs >= 60) return 'attention'
  return 'danger'
}

// 오답 카테고리 레이블
export const ERROR_CATEGORY_LABELS: Record<string, string> = {
  batchim: '받침 오류',
  initial_consonant: '초성 오류',
  vowel: '모음 오류',
  vocabulary: '어휘 혼동',
  sentence_structure: '문장 구조',
  phonics: '음운 오류',
}
