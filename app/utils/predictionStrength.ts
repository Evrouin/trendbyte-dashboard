import type { Prediction } from '../types'
import { formatSignal } from './formatSignal'

/** The text shown for a prediction's reasons: only non-empty strings, at most 4. */
export const visibleReasons = (reasons: string[] | undefined): string[] =>
  (reasons ?? []).filter((r) => typeof r === 'string' && r.trim() !== '').slice(0, 4)

/**
 * Lines explaining a prediction. Non-empty `reasons` win. Otherwise rule rows show their
 * signals and model rows show nothing.
 */
export const predictionDetails = (
  p: Pick<Prediction, 'reasons' | 'signals' | 'source'>,
): string[] => {
  const reasons = visibleReasons(p.reasons)
  if (reasons.length) return reasons
  if (p.source === 'model') return []
  return (p.signals ?? []).map(formatSignal)
}

/** "Jan 5, 2026" in UTC, or null for a missing or invalid date. */
export const formatAsOf = (asOf: string | null | undefined): string | null => {
  if (!asOf) return null
  const d = new Date(asOf)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}
