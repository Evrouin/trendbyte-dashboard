# TrendByte Dashboard

Frontend for [TrendByte](https://github.com/Evrouin/trendbyte) — a tech trend intelligence system tracking emerging technologies across developer communities.

- Live: https://trendbytedashboard.evrouin.com
- API: https://trendbyte.evrouin.com
- Backend repo: https://github.com/Evrouin/trendbyte

## Pages

| Route           | Description                                                                 |
| --------------- | --------------------------------------------------------------------------- |
| `/`             | Dashboard with content cards, stats, trend chart, top trends, rising stars  |
| `/news`         | Latest posts with source filter, search, and date range picker              |
| `/trends`       | Full trend list with search, date filter, and CSV export                    |
| `/trends/:name` | Trend detail with score history, lifecycle, score breakdown, related trends |
| `/predictions`  | Rising Stars: model predictions with strength, reasons and base rate        |
| `/track-record` | How past predictions turned out: hits, precision, lift, weekly results      |
| `/about`        | About the data: score formula, sources, models, coverage, review process    |
| `/categories`   | Category breakdown with per-category trends                                 |
| `/tools`        | Tech Lookup, Compare, Watchlist, Export Trends                              |

## Features

- Content cards (daily signal, weekly recap with gradient vibe bar)
- Tech icons via Devicon integration
- Rank badges (gold, silver, bronze) on top trends
- Trend badges (Rising, Multi-source, and more)
- Custom date range picker component (calendar popup)
- Dark/light mode toggle with localStorage persistence
- Sticky navigation bar (hides on scroll down)
- Loading skeletons that mirror each page, a thin progress bar on refetch, and an "Updated X ago" indicator
- Cold start handling for the free-tier API: a notice after 4 s, retries with backoff, and a warm-up ping on load
- Error pages (404 and others) and per-section error states with retry
- Stale-data banner driven by `/api/status`
- Prediction strength labels, reasons, and an Experimental tag (one constant in `app/utils/experimental.ts`)
- Responsive layout (card view on mobile, table on desktop)
- Same-origin API proxy that signs requests with a server-only HMAC secret
- Pinia store with 5-minute cache TTL for instant navigation
- Animated counters on stat cards
- Share button with clipboard copy
- Keyboard shortcut: `/` focuses search
- Tooltips on interactive elements

## Tools

| Tool          | Description                                                    |
| ------------- | -------------------------------------------------------------- |
| Tech Lookup   | Search and view details for any tracked technology             |
| Compare       | Compare up to 5 trends with overlaid score history             |
| Watchlist     | Save trends to a personal watchlist (localStorage persistence) |
| Export Trends | Export trends data as CSV or JSON via modal                    |

## Tech Stack

- Nuxt 4 (Vue 3) + TypeScript (strict)
- Tailwind CSS v4
- Pinia (state management)
- Chart.js (vue-chartjs)
- Vitest (unit tests)
- Vercel (deployment)

## Setup

```bash
nvm use 22
npm install
npm run dev
```

The browser only calls this app's own `/api/*`. A server route (`server/api/[...path].get.ts`) signs each request with the HMAC secret and forwards it to the backend, along with the visitor's IP as `X-Client-IP`. Only GET requests to a fixed list of backend endpoints are allowed.

Configure it with server-only environment variables (see `.env.example`):

| Variable           | Description                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------ |
| `NUXT_API_URL`     | Backend base URL. Defaults to `https://trendbyte.evrouin.com`.                                               |
| `NUXT_HMAC_SECRET` | Shared secret used to sign requests. Must match the backend's `HMAC_SECRET`. Never expose it to the browser. |

`NUXT_PUBLIC_API_URL` and `NUXT_PUBLIC_HMAC_SECRET` are still read as fallbacks, so older deployments keep working. Rename them when you can: the `NUXT_PUBLIC_` prefix means "sent to the browser" in Nuxt, and these values no longer are.

For a local backend:

```
NUXT_API_URL=http://localhost:8000
```

## Scripts

| Command             | Description              |
| ------------------- | ------------------------ |
| `npm run dev`       | Development server       |
| `npm run build`     | Production build         |
| `npm run preview`   | Preview production build |
| `npm run format`    | Prettier                 |
| `npm run lint`      | ESLint                   |
| `npm run test`      | Vitest unit tests        |
| `npm run typecheck` | Vue-tsc type checking    |

## Design

Dark blue glassmorphism theme:

- Background: `#0d1117` to `#1c2a3a` gradient
- Glass panels: `rgba(56, 139, 253, 0.06)` with backdrop blur
- Accent: `#58a6ff`
- Text: `#f0f6fc` / `#8b949e`
- Font: Inter

Light mode available via toggle in the navigation bar.

## License

MIT
