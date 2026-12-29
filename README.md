# SkyTrack

Real-time flight tracking dashboard built with **Next.js 16**, **TypeScript**, **React-Leaflet**, and **Recharts**. Search any active flight by IATA or ICAO code to inspect its route, heading, coordinates, vertical speed phase, and live altitude telemetry on a dark interactive map.

<div align="center">
  <img src="public/demo.gif" alt="SkyTrack demo: searching TK1923 and exploring the live route map and altitude telemetry chart" width="85%" />
</div>

<div align="center">
  <br />
  <a href="https://flight-tracker-ebrar.vercel.app/">
    <img src="https://img.shields.io/badge/Live_Demo-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo" />
  </a>
  &nbsp;
  <img src="https://img.shields.io/badge/Next.js-16.0.7-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 16" />
  &nbsp;
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  &nbsp;
  <img src="https://img.shields.io/badge/Vitest-4-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest" />
</div>

---

## Why It's Built This Way

Flight data APIs are rate-limited and return coarse snapshots. SkyTrack addresses that with three focused engineering choices:

1. **Backend-for-Frontend (BFF) Proxy (`app/api/flights/route.ts`)**
   All AirLabs requests run server-side so API keys never reach the browser. Incoming flight codes are validated against `/^[A-Z0-9]{2,10}$/`, responses are projected down to required fields via `_fields`, and upstream calls revalidate every **30 seconds**. Airport metadata (`lib/airportApi.ts`) is cached for **24 hours** (`revalidate: 86400`).

2. **Client-Side Telemetry Simulation (`hooks/useTelemetry.ts`)**
   Between server fetches, a custom React hook projects altitude every **4 seconds** (`REFRESH_RATE_MS = 4000`) across a rolling **30-point** history window (`HISTORY_POINTS_COUNT = 30`). It derives per-tick climb/descent deltas from `v_speed` and adds bounded random jitter (tighter while cruising, wider while climbing or descending) so the chart stays responsive without hammering the upstream API.

3. **Dead Reckoning Algorithm (`hooks/useTelemetry.ts`)**
   Dead reckoning estimates the aircraft's next altitude from its last known state and rate of change instead of polling the API on every tick:
   - **Per-tick delta:** Converts vertical speed (`v_speed`, in m/s) into feet per 4-second interval:
     `vSpeedPerTick = v_speed × 3.28084 × (4000 / 1000)`
   - **History back-fill:** On mount, seeds a 30-point timeline backwards from the current altitude (`initialAlt - vSpeedPerTick × i + noise`) so the chart renders immediately with a realistic trajectory.
   - **Forward projection:** Every `4000 ms`, advances a mutable ref (`currentAlt.current += vSpeedPerTick + noise`), shifts the oldest point off the rolling window, and appends the new sample.
   - **Bounded noise & floor clamp:** Adds small random jitter (`±1 ft` while cruising when `|v_speed| < 100`, `±5 ft` while climbing or descending) and clamps values with `Math.max(0, Math.round(...))` so simulated altitude never drops below ground level.

---

## Architecture Overview

```text
Browser
  ├── /                       Cinematic midnight home, live sky arc, boarding-pass search
  └── /flight/[code]          Server Component fetches flight & airport data
        ├── GET /api/flights  BFF route (AirLabs v9 or MOCK_FLIGHTS fallback)
        ├── AirportDB API     Departure/arrival metadata (24h revalidation)
        └── FlightDashboard   Full-bleed map + boarding-pass telemetry card (ssr: false)
              ├── FlightMap        Leaflet + Esri Dark Gray Canvas + geodesic route
              └── TelemetryChart   Recharts area chart driven by useTelemetry()
```

---

## Tech Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js `16.0.7` (App Router, Server Components, Turbopack) |
| Language | TypeScript `5` |
| UI & Icons | Tailwind CSS `4`, `lucide-react` |
| Mapping | Leaflet `1.9.4`, React-Leaflet `5.0.0`, Esri Dark Gray Canvas |
| Charts | Recharts `3.5.1` |
| Testing | Vitest `4`, React Testing Library, jsdom |
| Data Sources | [AirLabs](https://airlabs.co/) (flight telemetry), [AirportDB](https://airportdb.io/) (airport details) |

---

## Getting Started

### Prerequisites

- Node.js 20+
- npm

### Local Setup

1. **Clone the repository**

   ```bash
   git clone https://github.com/ebrarhosgul/flight-tracker.git
   cd flight-tracker
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Configure environment variables**

   Create a `.env.local` file in the project root:

   ```env
   # Set to "true" to run locally with built-in mock flights and airports (no API keys required)
   NEXT_PUBLIC_USE_MOCK_DATA=true
   NEXT_PUBLIC_BASE_URL=http://localhost:3000

   # Required only when NEXT_PUBLIC_USE_MOCK_DATA is "false"
   AIRLABS_API_KEY=your_airlabs_api_key
   AIRPORTDB_TOKEN=your_airportdb_token
   ```

4. **Start the development server**

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000` and try one of the built-in mock flights:

   | Code | Route | Aircraft | Phase |
   | --- | --- | --- | --- |
   | `TK1923` | `IST` → `ESB` | `B738` | Climbing |
   | `JL6` | `HND` → `JFK` | `B77W` | Cruising (near antimeridian) |
   | `BA14` | `SIN` → `LHR` | `B789` | Descending |
   | `LH456` | `FRA` → `LAX` | `A346` | Cruising |

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build production bundle and run TypeScript checks |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run test` | Run Vitest unit and component tests |

---

## Project Structure

```text
.
├── app/
│   ├── api/flights/route.ts      # BFF endpoint (AirLabs proxy + mock fallback + validation)
│   ├── flight/[code]/
│   │   ├── page.tsx              # Dynamic server route for a single flight
│   │   └── not-found.tsx         # Flight-not-found UI
│   ├── globals.css               # Tailwind v4 theme and layout styles
│   ├── layout.tsx                # Root layout and metadata
│   ├── not-found.tsx             # Global 404 page
│   └── page.tsx                  # Landing page with search
├── components/
│   ├── flight/
│   │   ├── FlightDashboard.tsx   # Boarding-pass telemetry card, route header, dynamic map/chart
│   │   ├── TelemetryChart.tsx    # Recharts live altitude chart
│   │   └── TelemetryChart.test.tsx
│   ├── home/
│   │   ├── CinematicHome.tsx     # Midnight horizon landing screen and parallax stage
│   │   ├── FlightSkyArc.tsx      # Interactive flight arc and graticule backdrop
│   │   ├── MidnightHorizonCanvas.tsx # Animated canvas backdrop
│   │   └── RouteTimelineStrip.tsx    # Bottom corridor selector strip
│   ├── map/
│   │   └── FlightMap.tsx         # Leaflet map, Esri tiles, geodesic path, markers
│   └── ui/
│       ├── BackButton.tsx        # Navigation back to search
│       ├── SearchBar.tsx         # Boarding-pass search input and validation
│       ├── SearchBar.test.tsx
│       └── SiteFooter.tsx        # Quiet footer attribution
├── hooks/
│   └── useTelemetry.ts           # Dead reckoning altitude projection hook
├── lib/
│   ├── airportApi.ts             # AirportDB client with 24h cache and mock lookup
│   ├── api.ts                    # Flight API client helper
│   ├── constants.ts              # Conversion factors and simulation thresholds
│   └── featuredFlights.ts        # Featured corridor metadata derived from mocks
├── mocks/
│   ├── airports.ts               # Sample airport records
│   └── flights.ts                # Sample flights (TK1923, JL6, BA14, LH456)
├── public/
│   ├── demo.gif                  # Short walkthrough GIF used in this README
│   └── og-image.png              # Social preview image
├── types/
│   └── index.ts                  # Shared TypeScript interfaces
└── vitest.config.mts             # Vitest configuration
```

---

## Accessibility

- Semantic landmarks, `role="status"` live indicators, and `aria-label` descriptions on the route map, telemetry chart, and vertical speed indicators.
- Screen-reader-only (`sr-only`) labels for status text, units, and chart context.
- Keyboard navigation enabled on the Leaflet map container (`keyboard={true}`) and form controls.

---

## License

Licensed under the [MIT License](LICENSE).
