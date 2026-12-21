import { formatGrowthSigned } from './formatTrend'
import { formatCount } from './formatTrend'

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/** Community sentiment as a word. A real 0 is "Neutral", missing data is "n/a". */
export const formatVibe = (value: number | null | undefined): string => {
  if (!isNum(value)) return 'n/a'
  if (value > 0.2) return 'Positive'
  if (value < -0.2) return 'Negative'
  return 'Neutral'
}

/** Sentiment with its score, for example `Positive (+0.31)`. */
export const formatVibeText = (value: number | null | undefined): string => {
  if (!isNum(value)) return 'n/a'
  const sign = value > 0 ? '+' : ''
  return `${formatVibe(value)} (${sign}${value.toFixed(2)})`
}

/** Rank movement, for example `+3 ranks`, `-1 rank` or `no change`. */
export const formatRankChange = (value: number | null | undefined): string => {
  if (!isNum(value)) return 'n/a'
  const n = Math.round(value)
  if (n === 0) return 'no change'
  const abs = Math.abs(n)
  return `${n > 0 ? '+' : '-'}${abs} ${abs === 1 ? 'rank' : 'ranks'}`
}

/** Growth with one sign. The 999 clamp reads `999%+`, never `+999%+`. */
export const signedGrowth = (value: number | null | undefined): string => formatGrowthSigned(value)

/** Mention counts, rounded and separated the same way in every layout. */
export const formatMentions = (value: number | null | undefined): string => formatCount(value)
