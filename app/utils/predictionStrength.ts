import type { ConfidenceLabel, Prediction } from '../types'
import { formatSignal } from './formatSignal'

/**
 * Strength bucket for a prediction. Uses the API's `confidence_label` when present.
 * Otherwise falls back to the position in the list (top third high, middle third medium,
 * rest low). Raw `confidence` never decides the bucket.
 */
export const predictionStrength = (
  p: Pick<Prediction, 'confidence_label'>,
  index: number,
  total: number,
): ConfidenceLabel => {
  if (p.confidence_label) return p.confidence_label
  if (total <= 0) return 'low'
  const third = total / 3
  if (index < third) return 'high'
  if (index < third * 2) return 'medium'
  return 'low'
}

/** Pairs each prediction with its strength bucket, preserving list order. */
export const withStrength = <T extends Pick<Prediction, 'confidence_label'>>(
  list: T[],
): { prediction: T; strength: ConfidenceLabel }[] =>
  list.map((prediction, i) => ({
    prediction,
    strength: predictionStrength(prediction, i, list.length),
  }))

/** "about 2.5 times the usual rate", or null when `baseRate` is missing or not positive. */
export const formatTimesBaseRate = (
  confidence: number,
  baseRate: number | null | undefined,
): string | null => {
  if (baseRate == null || !Number.isFinite(baseRate) || baseRate <= 0) return null
  return `about ${(confidence / baseRate).toFixed(1)} times the usual rate`
}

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
