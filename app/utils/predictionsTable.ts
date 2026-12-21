import type { Prediction, TrackRecordResponse } from '../types'
import { predictionDetails } from './predictionStrength'
import { formatHitCounts, formatRatio, isSmallSample } from './trackRecord'

export interface PredictionRow extends Record<string, unknown> {
  rank: number
  name: string
  strength: string | null
  probability: number
  /** Probability divided by the base rate, or null when the base rate is unknown. */
  times: number | null
  predicted: string
  why: string
  model: string | null
}

const dayMs = 86_400_000

/** `today`, `yesterday` or `3 days ago`, or `n/a` for an invalid date. */
export function relativeDay(iso: string, now: number = Date.now()): string {
  const days = Math.floor((now - new Date(iso).getTime()) / dayMs)
  if (!Number.isFinite(days)) return 'n/a'
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  return `${days} days ago`
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function buildPredictionRows(
  predictions: Prediction[],
  baseRate: number | null,
  now: number = Date.now(),
): PredictionRow[] {
  return predictions.map((p, i) => ({
    rank: p.rank ?? i + 1,
    name: p.name,
    // Strength comes from the API only. A position-derived bucket would be an invented ranking.
    strength: p.confidence_label ? cap(p.confidence_label) : null,
    probability: p.confidence,
    times: baseRate && baseRate > 0 ? p.confidence / baseRate : null,
    predicted: relativeDay(p.predicted_at, now),
    why: predictionDetails(p).join('; '),
    model: p.model_version ?? null,
  }))
}

/** One model version when every row shares it, otherwise null. */
export const sharedModel = (rows: PredictionRow[]): string | null => {
  const versions = new Set(rows.map((r) => r.model))
  return versions.size === 1 ? ([...versions][0] ?? null) : null
}

export interface Evidence {
  model: string
  hits: number
  resolved: number
  /** `3 of 20 resolved, 15%`, or `no predictions have resolved yet`. */
  text: string
  small: boolean
}

/**
 * The track record of the model that made these predictions. A model without resolved results
 * says so, instead of borrowing another model's record. Without a known model, the first
 * model with results is used.
 */
export function evidenceFor(
  record: TrackRecordResponse | null | undefined,
  modelVersion: string | null,
): Evidence | null {
  const models = record?.models ?? []
  if (modelVersion) {
    const m = models.find((x) => x.model_version === modelVersion)
    if (!m || !m.resolved)
      return {
        model: modelVersion,
        hits: 0,
        resolved: 0,
        text: 'no predictions have resolved yet',
        small: false,
      }
    return {
      model: m.model_version,
      hits: m.hits,
      resolved: m.resolved,
      text: formatHitCounts(m.hits, m.resolved, m.precision),
      small: isSmallSample(m.resolved),
    }
  }
  const m = models.find((x) => x.resolved)
  if (!m) return null
  return {
    model: m.model_version,
    hits: m.hits,
    resolved: m.resolved,
    text: formatHitCounts(m.hits, m.resolved, m.precision),
    small: isSmallSample(m.resolved),
  }
}

export const probabilityText = (p: number): string => formatRatio(p)
