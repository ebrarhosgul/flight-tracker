'use client';

import { Plane } from 'lucide-react';
import type { FeaturedFlight } from '@/lib/featuredFlights';
import { formatCoord } from '@/lib/featuredFlights';

interface FlightSkyArcProps {
  flights: FeaturedFlight[];
  activeCode: string;
}

const ARC_VIEW_W = 1000;
const ARC_VIEW_H = 160;

function getQuadraticPoint(
  t: number,
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number
) {
  const mt = 1 - t;
  const x = mt * mt * x1 + 2 * mt * t * cx + t * t * x2;
  const y = mt * mt * y1 + 2 * mt * t * cy + t * t * y2;
  const dx = 2 * mt * (cx - x1) + 2 * t * (x2 - cx);
  const dy = 2 * mt * (cy - y1) + 2 * t * (y2 - cy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return { x, y, angle };
}

function toPercentX(x: number) {
  return `${(x / ARC_VIEW_W) * 100}%`;
}

function toPercentY(y: number) {
  return `${(y / ARC_VIEW_H) * 100}%`;
}

/**
 * Subtle full-bleed celestial graticule curves rendered behind the hero stage.
 */
export function SkyGraticuleBackdrop() {
  return (
    <div className="sky-graticule-layer" aria-hidden="true">
      <svg
        viewBox="0 0 1440 820"
        preserveAspectRatio="xMidYMid slice"
        className="sky-arc-svg"
        fill="none"
      >
        <g stroke="rgba(196, 217, 240, 0.06)" strokeWidth="1">
          <path d="M -80 420 Q 720 190 1520 420" />
          <path d="M -80 510 Q 720 275 1520 510" />
          <path d="M 320 -40 Q 220 340 90 660" />
          <path d="M 720 -40 L 720 620" strokeDasharray="3 9" />
          <path d="M 1120 -40 Q 1220 340 1350 660" />
        </g>
      </svg>
    </div>
  );
}

/**
 * Responsive great-circle flight arc band placed in document flow above the headline.
 * Uses vector-effect="non-scaling-stroke" for the SVG curves and percentage-positioned
 * HTML markers/labels so endpoints and aircraft stay crisp and unclipped at every viewport.
 */
export default function FlightSkyArc({ flights, activeCode }: FlightSkyArcProps) {
  const active = flights.find((f) => f.flightIata === activeCode) ?? flights[0];
  const { x1, y1, cx, cy, x2, y2 } = active.arc;
  const activePath = `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
  const pos = getQuadraticPoint(active.progress, x1, y1, cx, cy, x2, y2);
  const headingCssDeg = pos.angle + 45;

  return (
    <div className="sky-arc-band" aria-hidden="true">
      <div className="sky-arc-frame">
        <svg
          viewBox={`0 0 ${ARC_VIEW_W} ${ARC_VIEW_H}`}
          preserveAspectRatio="none"
          className="sky-arc-responsive-svg"
          fill="none"
        >
          <defs>
            <linearGradient id="activeArcGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(244, 195, 142, 0.16)" />
              <stop offset="48%" stopColor="rgba(244, 195, 142, 0.94)" />
              <stop offset="100%" stopColor="rgba(255, 232, 200, 0.5)" />
            </linearGradient>

            <linearGradient id="ambientArcGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(186, 212, 238, 0.04)" />
              <stop offset="50%" stopColor="rgba(186, 212, 238, 0.24)" />
              <stop offset="100%" stopColor="rgba(186, 212, 238, 0.04)" />
            </linearGradient>
          </defs>

          {/* Ambient inactive background route arcs */}
          {flights.map((flight) => {
            if (flight.flightIata === active.flightIata) return null;
            const a = flight.arc;
            return (
              <path
                key={flight.flightIata}
                d={`M ${a.x1} ${a.y1} Q ${a.cx} ${a.cy} ${a.x2} ${a.y2}`}
                stroke="url(#ambientArcGradient)"
                strokeWidth="1"
                strokeDasharray="4 6"
                vectorEffect="non-scaling-stroke"
              />
            );
          })}

          {/* Active illuminated great-circle arc */}
          <g key={active.flightIata}>
            <path
              d={activePath}
              stroke="rgba(244, 195, 142, 0.14)"
              strokeWidth="8"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className="active-arc-glow"
            />
            <path
              d={activePath}
              stroke="url(#activeArcGradient)"
              strokeWidth="1.75"
              strokeLinecap="round"
              pathLength="100"
              vectorEffect="non-scaling-stroke"
              className="active-arc-line"
            />
          </g>
        </svg>

        {/* Responsive HTML departure node */}
        <div
          className="arc-node arc-node-dep"
          style={{ left: toPercentX(x1), top: toPercentY(y1) }}
        >
          <span className="arc-node-halo" />
          <span className="arc-node-dot" />
          <span className="arc-node-label">{active.depIata}</span>
        </div>

        {/* Responsive HTML arrival node */}
        <div
          className="arc-node arc-node-arr"
          style={{ left: toPercentX(x2), top: toPercentY(y2) }}
        >
          <span className="arc-node-ring" />
          <span className="arc-node-dot arc-node-dot-arr" />
          <span className="arc-node-label">{active.arrIata}</span>
        </div>

        {/* Responsive HTML gliding aircraft beacon */}
        <div
          key={`plane-${active.flightIata}`}
          className="arc-plane-marker"
          style={{ left: toPercentX(pos.x), top: toPercentY(pos.y) }}
        >
          <span className="arc-plane-glow" />
          <Plane
            className="arc-plane-icon"
            style={{ transform: `rotate(${headingCssDeg}deg)` }}
            strokeWidth={1.7}
            fill="currentColor"
          />
          <div className="arc-plane-meta">
            <span className="arc-plane-callsign">
              {active.flightIata} · {active.altFeet.toLocaleString('en-US')} FT
            </span>
            <span className="arc-plane-coords">
              {formatCoord(active.lat, 'N', 'S')} {formatCoord(active.lng, 'E', 'W')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
