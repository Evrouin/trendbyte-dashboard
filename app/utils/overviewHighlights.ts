import { formatMentions, formatRankChange, formatVibeText, signedGrowth } from './overviewFormat'

export interface Highlight {
  key: string
  label: string
  /** Technology to link to, when the row is about one. */
  name: string | null
  /** Plain text after the name, for example `220 mentions`. */
  detail: string
  tone?: 'up' | 'down'
}

type Content = Record<string, any> | null | undefined

const has = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''

/** Weekly highlights. A row with nothing to say is left out instead of showing a placeholder. */
export function weeklyHighlights(weekly: Content): Highlight[] {
  const w = weekly ?? {}
  const rows: Highlight[] = []
  if (has(w.most_discussed?.name))
    rows.push({
      key: 'discussed',
      label: 'Most discussed',
      name: w.most_discussed.name,
      detail: `${formatMentions(w.most_discussed.mentions)} mentions`,
    })
  if (has(w.rising_tool?.name))
    rows.push({
      key: 'rising',
      label: 'Fastest rising',
      name: w.rising_tool.name,
      detail: `${signedGrowth(w.rising_tool.growth_pct)} week over week`,
      tone: 'up',
    })
  if (has(w.faded?.name))
    rows.push({
      key: 'faded',
      label: 'Fading',
      name: w.faded.name,
      detail: `${signedGrowth(w.faded.growth_pct)} week over week`,
      tone: 'down',
    })
  const vibe = w.community_vibe
  if (vibe && typeof vibe.average_sentiment === 'number')
    rows.push({
      key: 'sentiment',
      label: 'Community sentiment',
      name: null,
      detail: formatVibeText(vibe.average_sentiment),
    })
  if (has(vibe?.top_positive))
    rows.push({
      key: 'positive',
      label: 'Most positive about',
      name: vibe.top_positive,
      detail: '',
    })
  return rows
}

/** Monthly highlights, with the same rule: no value, no row. */
export function monthlyHighlights(monthly: Content): Highlight[] {
  const m = monthly ?? {}
  const rows: Highlight[] = []
  if (has(m.big_mover?.name))
    rows.push({
      key: 'mover',
      label: 'Biggest mover',
      name: m.big_mover.name,
      detail: formatRankChange(m.big_mover.rank_change),
      tone:
        typeof m.big_mover.rank_change === 'number' && m.big_mover.rank_change < 0 ? 'down' : 'up',
    })
  if (has(m.under_radar?.name))
    rows.push({ key: 'radar', label: 'Under the radar', name: m.under_radar.name, detail: '' })
  return rows
}

/** Names with sustained interest this month, at most `max`. */
export const sustainedHype = (monthly: Content, max = 4): string[] =>
  ((monthly?.sustained_hype ?? []) as { name?: string }[])
    .map((t) => t?.name)
    .filter(has)
    .slice(0, max)
