# TrendByte Dashboard

Frontend for [TrendByte](https://github.com/Evrouin/trendbyte) — a tech trend intelligence system tracking emerging technologies across developer communities.

- Live: https://trendbytedashboard.evrouin.com
- API: https://trendbyte.evrouin.com
- Backend repo: https://github.com/Evrouin/trendbyte

## Pages

| Route              | Description                                                                             |
| ------------------ | --------------------------------------------------------------------------------------- |
| `/`                | Overview: key facts, today's signal, top trends, rising stars, weekly and monthly notes |
| `/news`            | Day-grouped posts with source, date range and search filters                            |
| `/trends`          | Ranked table of technologies with sort, search, time window and CSV export              |
| `/trends/:name`    | Score, history, sources, top posts and related technologies for one technology          |
| `/predictions`     | Model predictions with probability, reasons and the model's track record                |
| `/track-record`    | How past predictions turned out: hits, precision, lift, weekly results                  |
| `/about`           | About the data: score formula, sources, models, coverage, review process                |
| `/categories`      | Summary table of categories and the top technologies in each                            |
| `/tools/lookup`    | Brief for any technology, shareable with `?name=`                                       |
| `/tools/compare`   | Up to five technologies on one chart and table, shareable with `?t=`                    |
| `/tools/watchlist` | Monitoring table for technologies you follow, saved in the browser                      |

All pages share one document style: numbered sections, hairline tables with captions, tabular numbers, and theme tokens for dark and light mode.

## Features

- Shareable URLs for search, sort, window and comparisons
- Technology icons with backups for AI products and other names
- Loading skeletons that mirror each page, a notice for the free-tier API cold start, retries with backoff
- Stale-data banner and "updated" labels driven by `/api/status`
- Same-origin API proxy that signs requests with a server-only HMAC secret
- Keyboard-friendly navigation with a skip link, menus that follow arrow keys, and 44px touch targets
- Dark and light themes, including charts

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
