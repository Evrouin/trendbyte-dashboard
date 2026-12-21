import type { TrendDetail } from '../types'
import { formatGrowthSigned, formatScore } from './formatTrend'

/** One-sentence description for search results, for example `Rust: emergence score 73/100, +12.3% week over week, phase rising.` */
export function trendSeoDescription(detail: TrendDetail): string {
  const t = detail.trend
  const parts = [`emergence score ${formatScore(t.score)}/100`]
  if (Number.isFinite(t.growth_pct))
    parts.push(`${formatGrowthSigned(t.growth_pct)} week over week`)
  const phase = detail.lifecycle?.phase
  if (phase) parts.push(`phase ${phase}`)
  return `${t.name}: ${parts.join(', ')}.`
}
