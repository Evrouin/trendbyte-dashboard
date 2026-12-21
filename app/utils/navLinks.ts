export interface NavLink {
  to: string
  label: string
}

export interface NavItem extends NavLink {
  /** True when the item opens something instead of navigating. */
  action?: boolean
}

export const primaryLinks: NavLink[] = [
  { to: '/', label: 'Overview' },
  { to: '/news', label: 'News' },
  { to: '/trends', label: 'Trends' },
  { to: '/predictions', label: 'Predictions' },
  { to: '/categories', label: 'Categories' },
]

export const toolsItems: NavItem[] = [
  { to: '/tools/lookup', label: 'Tech Lookup' },
  { to: '/tools/compare', label: 'Compare' },
  { to: '/tools/watchlist', label: 'Watchlist' },
  { to: '', label: 'Export trends', action: true },
]

export const aboutItems: NavLink[] = [
  { to: '/about', label: 'Data' },
  { to: '/track-record', label: 'Track Record' },
]

/** Links offered on error pages: the main sections plus the lookup tool. */
export const errorPageLinks: NavLink[] = [
  ...primaryLinks,
  ...toolsItems.filter((i) => !i.action).slice(0, 1),
]

/** True when `path` is the current page or inside it. The home page matches only itself. */
export const isActivePath = (current: string, path: string): boolean =>
  path === '/' ? current === '/' : !!path && (current === path || current.startsWith(`${path}/`))
