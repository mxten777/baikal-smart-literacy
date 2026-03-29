import { clsx } from 'clsx'
import type { RiskLevel } from '@/types/common.types'

interface BadgeProps {
  level: RiskLevel
  className?: string
}

const CONFIG: Record<RiskLevel, { label: string; className: string }> = {
  danger: { label: '위험', className: 'badge-danger' },
  attention: { label: '관심', className: 'badge-attention' },
  normal: { label: '정상', className: 'badge-normal' },
}

export function RiskBadge({ level, className }: BadgeProps) {
  const { label, className: base } = CONFIG[level]
  return (
    <span className={clsx(base, className)}>
      <span className="inline-block w-1.5 h-1.5 rounded-full bg-current" />
      {label}
    </span>
  )
}
