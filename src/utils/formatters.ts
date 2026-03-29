import { format } from 'date-fns'
import { ko } from 'date-fns/locale'

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '-'
  try {
    return format(new Date(dateStr), 'yyyy.MM.dd', { locale: ko })
  } catch {
    return '-'
  }
}

export function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return '-'
  try {
    return format(new Date(dateStr), 'yyyy.MM.dd HH:mm', { locale: ko })
  } catch {
    return '-'
  }
}

export function formatScore(score: number | null | undefined): string {
  if (score == null) return '-'
  return `${Math.round(score)}점`
}

export function formatPercent(value: number | null | undefined): string {
  if (value == null) return '-'
  return `${Math.round(value)}%`
}

export function formatGrade(grade: number, classNumber?: number): string {
  if (classNumber) return `${grade}학년 ${classNumber}반`
  return `${grade}학년`
}
