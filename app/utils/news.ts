export interface NewsLike {
  source: string
  name: string
  url: string
  description: string
  stars: number
  collected_at: string
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const dayMs = 86_400_000

/** The UTC calendar day of a timestamp, as `YYYY-MM-DD`. */
export const newsDay = (iso: string): string => new Date(iso).toISOString().slice(0, 10)

/** `14:05` in UTC, or `n/a`. */
export function newsTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'n/a'
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`
}

/** `Today`, `Yesterday`, `Mar 5`, or `Mar 5, 2025` for another year. */
export function dayHeading(day: string, now: number = Date.now()): string {
  const d = new Date(`${day}T00:00:00Z`)
  if (Number.isNaN(d.getTime())) return 'n/a'
  const today = new Date(now)
  const startToday = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
  const diff = Math.round((startToday - d.getTime()) / dayMs)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  const base = `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`
  return d.getUTCFullYear() === today.getUTCFullYear() ? base : `${base}, ${d.getUTCFullYear()}`
}

export interface NewsGroup<T extends NewsLike> {
  day: string
  heading: string
  items: T[]
}

/** Groups items by UTC day, newest day first, newest item first within a day. */
export function groupByDay<T extends NewsLike>(
  items: T[],
  now: number = Date.now(),
): NewsGroup<T>[] {
  const valid = items.filter((i) => !Number.isNaN(new Date(i.collected_at).getTime()))
  const sorted = [...valid].sort((a, b) => b.collected_at.localeCompare(a.collected_at))
  const groups = new Map<string, T[]>()
  for (const item of sorted) {
    const day = newsDay(item.collected_at)
    groups.set(day, [...(groups.get(day) ?? []), item])
  }
  return [...groups.entries()].map(([day, list]) => ({
    day,
    heading: dayHeading(day, now),
    items: list,
  }))
}

/** `example.com` for a URL, without `www.`, or null when it is not a valid URL. */
export function domainOf(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, '') || null
  } catch {
    return null
  }
}

/** The text of a row: the description, else the site, never the raw URL. */
export const headline = (item: Pick<NewsLike, 'description' | 'url'>): string =>
  item.description?.trim() || domainOf(item.url) || 'Untitled post'

const MEANING: [RegExp, string][] = [
  [/hacker\s?news|^hn$/i, 'points on Hacker News'],
  [/github/i, 'stars on GitHub'],
  [/reddit/i, 'upvotes on Reddit'],
]

/** Explains the points column using only sources that appear in the list. */
export function pointsCaption(sources: string[]): string {
  const parts: string[] = []
  for (const [re, text] of MEANING) {
    if (sources.some((s) => re.test(s)) && !parts.includes(text)) parts.push(text)
  }
  if (!parts.length) return 'Points are the score each source gives a post.'
  const list =
    parts.length === 1 ? parts[0]! : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`
  return `Points are ${list}.`
}

/** `Mar 1 to Mar 8, 2026 (UTC)` for the active range. */
export function rangeText(from: string, to: string): string {
  if (!from || !to) return ''
  const f = new Date(`${from}T00:00:00Z`)
  const t = new Date(`${to}T00:00:00Z`)
  if (Number.isNaN(f.getTime()) || Number.isNaN(t.getTime())) return ''
  return `${MONTHS[f.getUTCMonth()]} ${f.getUTCDate()} to ${MONTHS[t.getUTCMonth()]} ${t.getUTCDate()}, ${t.getUTCFullYear()} (UTC)`
}
