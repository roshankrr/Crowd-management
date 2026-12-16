# Crowd Management System — Frontend

## 1. What This Is

A responsive React + TypeScript dashboard for monitoring site occupancy, footfall, dwell time, visitor demographics, and live zone entry/exit alerts in real time.

- **Live URL:** Pending deployment (`netlify` / `vercel` CLIs are not installed in this environment; `dist/` is built and ready with `public/_redirects` for Netlify and `vercel.json` for Vercel). Note: the staging API is on an internal host (`hiring-dev.internal.kloudspot.com`) and was not reachable from the deployed build, so `VITE_USE_MOCK=true` is included for standalone demos.

## 2. Stack and Versions

- **React:** `18.3.1` (`react`, `react-dom`)
- **TypeScript:** `~7.0.2` (strict mode enabled)
- **Vite:** `8.4.3`
- **Tailwind CSS:** `4.3.5` (`@tailwindcss/vite`)
- **React Router:** `7.18.7` (`react-router-dom`)
- **HTTP Client:** `1.22.0` (`axios`)
- **Charts:** `3.11.3` (`recharts`)
- **Real-time:** `4.8.4` (`socket.io-client`)

## 3. Local Setup

```bash
git clone <repo-url>
cd Kloudspot
npm install
cp .env.example .env
npm run dev
```

### Environment Keys

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Yes (unless mocking) | Backend origin (e.g. `https://hiring-dev.internal.kloudspot.com`). Trailing `/` or `/api` is normalized automatically. |
| `VITE_SOCKET_URL` | No | Socket.IO server origin. Defaults to `VITE_API_BASE_URL`. |
| `VITE_USE_MOCK` | No | Set to `true` to serve recorded JSON fixtures and simulated socket events without a backend. |

## 4. API Contract Actually Used

All analytics endpoints use `POST` with `Authorization: Bearer <token>` and JSON bodies.

1. **`POST /api/auth/login`**
   - Request: `{ email, password }`
   - Response: `{ token, user?: { id, email, role } }` (`readToken` also checks `accessToken` / `access_token` and nested `data.*` — confirm exact envelope with Swagger).
2. **`POST /api/analytics/footfall`**
   - Request: `{ siteId, fromUtc, toUtc }` (`siteId` is a UUID; `fromUtc`/`toUtc` are epoch ms)
   - Response: `{ siteId, fromUtc, toUtc, footfall }` (`footfall` counts entry events).
3. **`POST /api/analytics/dwell`**
   - Request: `{ siteId, fromUtc, toUtc }`
   - Response: `{ siteId, fromUtc, toUtc, avgDwellMinutes, dwellRecords }`.
4. **`POST /api/analytics/occupancy`**
   - Request: `{ siteId, fromUtc, toUtc }`
   - Response: Hourly occupancy buckets (normalized in `src/api/analytics.ts` from `avg` / `count` / `occupancy` — confirm exact bucket key names with Swagger).
5. **`POST /api/analytics/demographics`**
   - Request: `{ siteId, fromUtc, toUtc }`
   - Response: Hourly male/female buckets (normalized from `male`/`female` counts; totals are summed from buckets when `totalMale`/`totalFemale` are not provided directly — confirm exact shape with Swagger).
6. **`POST /api/analytics/entry-exit`**
   - Request: `{ siteId, fromUtc, toUtc, pageNumber, pageSize }` (`pageNumber` starts at `1`, `pageSize` is `10`)
   - Response: `{ siteId, pageNumber, pageSize, totalPages, totalRecords, records }`, where each record has `personId`, `personName`, `entryUtc`, `entryLocal`, `exitUtc`, `exitLocal`, `dwellMinutes`, `zoneId`, `zoneName`, `severity` (and optional `gender`/`sex`).

## 5. Decisions and Trade-offs

- **Derived Comparison Percentage (`formatDelta`):** Because the analytics endpoints return a single time window, `Dashboard.tsx` fetches yesterday's identical UTC window in parallel and derives the percentage change in `formatDelta(current, previous)` (`src/utils/format.ts`). This is the only derived value on the Overview page; if yesterday's request fails, the comparison line is hidden rather than fabricated.
- **"Crowd Entries" Page Title:** The entries page uses `"Crowd Entries"` as its `<h1>` heading to match the sidebar navigation label, rather than `"Overview"` shown in the reference mockup.
- **Sex Column Fallback:** `/api/analytics/entry-exit` does not include a gender field by default, so `DataTable` renders `record.gender ?? record.sex ?? '--'` instead of guessing from `personName`.
- **Socket Event Names:** `SOCKET_EVENTS` in `src/hooks/useSocket.ts` defines `EVENT_ALERT = 'alert'` and accepts both `'live occupancy'` and `'liveOccupancy'`. Both names should be confirmed against the live Socket.IO server.

## 6. Real-Time

- **`alert` (`AlertEvent`):** `{ actionType: 'entry' | 'exit', zoneId, zoneName?, siteId, severity }`. Raises a non-blocking, `aria-live="polite"` toast in the bottom-right corner with severity styling, `Entry`/`Exit` label, zone name, and relative time. Alerts for the same `zoneId` within 2 seconds coalesce into a single toast with a count. Toasts auto-dismiss after 6 seconds (pausing on hover), stack up to 3 (collapsing extras into `+N more`), and can be dismissed via the close button or `Escape`.
- **`live occupancy` / `liveOccupancy` (`LiveOccupancyEvent`):** `{ siteId, zoneId?, floorId?, occupancy, timestamp? }`. Filters to `selectedSite.id`, updates the `Live Occupancy` metric card in place with a short highlight pulse, and updates or appends the current-hour bucket in the `Overall Occupancy` chart without refetching.
- **Reconnect Behaviour:** A single `SocketProvider` above the router connects only when a token exists and disconnects on logout/unmount. On disconnect, Socket.IO reconnects with exponential backoff capped at 30 seconds with jitter, while `AppShell` displays a `"Live updates paused, reconnecting"` pill in the top bar. On reconnect, `Dashboard` refetches its four analytics endpoints once to catch up on missed data.

## 7. Mock Mode

Set `VITE_USE_MOCK=true` in `.env` (and restart `npm run dev` or rebuild) to run without backend connectivity.

- **What it simulates:** All 6 REST endpoints via static fixtures in `src/mocks/fixtures.ts`, plus a one-time simulated `alert` toast (at 1.5s) and `live occupancy` update (at 2.2s) after login.
- **What it does not simulate:** Real credential verification, multi-site server filtering, real-time disconnect/reconnect cycles, or live backend pagination data variations.

## 8. Known Gaps

- **Live Deployment & Browser Verification:** Neither `netlify` nor `vercel` CLI was installed locally, and Chrome DevTools remote debugging was unavailable in this session, so the production host deploy and live browser screenshots at 1024px–1920px were not executed automatically.
- **Site List:** `DEFAULT_SITES` currently holds a single configured site (`Avenue Mall`) because no `/api/sites` endpoint was provided.
- **Top Bar Controls:** The search, notifications bell, and language toggle in `AppShell` are presentational UI controls matching the design and are not wired to backend endpoints.
- **Date Range Picker:** The `"Today"` button refreshes the current site-local midnight-to-now window; a multi-day calendar popover is not implemented.

## 9. Screenshots

Capture screenshots of the three screens after running `VITE_USE_MOCK=true npm run dev` (or deploying `dist/`):

- **Login (`/login`):** `docs/screenshots/login.png` *(pending capture)*
- **Overview Dashboard (`/dashboard`):** `docs/screenshots/dashboard.png` *(pending capture)*
- **Crowd Entries (`/entries`):** `docs/screenshots/entries.png` *(pending capture)*
