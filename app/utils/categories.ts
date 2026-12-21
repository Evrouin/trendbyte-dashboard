export interface CategoryTrend {
  name: string
  mentions?: number
  score: number
}

export interface CategoryEntry {
  category: string
  trends: CategoryTrend[]
}

const NAMES: Record<string, string> = {
  ai: 'AI',
  web: 'Web',
  devops: 'DevOps',
  languages: 'Languages',
  databases: 'Databases',
  security: 'Security',
  mobile: 'Mobile',
  gaming: 'Gaming',
  crypto: 'Crypto',
  tools: 'Tools',
}

/** Display name for an API category key. Unknown keys are capitalised. */
export const categoryLabel = (key: string): string =>
  NAMES[key] ?? (key ? key.charAt(0).toUpperCase() + key.slice(1) : 'n/a')

/** URL-safe anchor id for a category. */
export const categoryId = (key: string): string =>
  `cat-${key.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

export interface CategorySummary extends Record<string, unknown> {
  id: string
  key: string
  label: string
  topName: string | null
  topScore: number | null
  count: number
}

/** One row per category with data, best top score first. Ties keep the API order. */
export function summarizeCategories(categories: CategoryEntry[]): CategorySummary[] {
  return categories
    .filter((c) => c.trends.length > 0)
    .map((c, order) => {
      const top = [...c.trends].sort((a, b) => b.score - a.score)[0]!
      return {
        id: categoryId(c.category),
        key: c.category,
        label: categoryLabel(c.category),
        topName: top.name,
        topScore: top.score,
        count: c.trends.length,
        order,
      }
    })
    .sort((a, b) => (b.topScore ?? 0) - (a.topScore ?? 0) || a.order - b.order)
    .map(({ order: _order, ...rest }) => rest as CategorySummary)
}

/** Categories that came back with no technologies. */
export const emptyCategories = (categories: CategoryEntry[]): string[] =>
  categories.filter((c) => c.trends.length === 0).map((c) => categoryLabel(c.category))

/** Categories with data, in the same order as the summary, for the sections below it. */
export function orderedSections(categories: CategoryEntry[]): CategoryEntry[] {
  const order = summarizeCategories(categories).map((s) => s.key)
  return order.map((k) => categories.find((c) => c.category === k)!)
}

/** True when any listed technology carries a mentions figure, so the column is worth showing. */
export const hasMentions = (categories: CategoryEntry[]): boolean =>
  categories.some((c) => c.trends.some((t) => typeof t.mentions === 'number'))
