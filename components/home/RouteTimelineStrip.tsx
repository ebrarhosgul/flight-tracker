'use client';

import Link from 'next/link';
import { ArrowUpRight, Plane } from 'lucide-react';
import type { FeaturedFlight } from '@/lib/featuredFlights';

interface RouteTimelineStripProps {
  flights: FeaturedFlight[];
  activeCode: string;
  onSelect: (code: string) => void;
}

export default function RouteTimelineStrip({
  flights,
  activeCode,
  onSelect,
}: RouteTimelineStripProps) {
  return (
    <section className="route-strip-shell" aria-label="Featured sample flight routes">
      <div className="route-strip-track" role="list">
        {flights.map((flight) => {
          const isActive = flight.flightIata === activeCode;
          const progressPct = Math.round(flight.progress * 100);

          return (
            <div
              key={flight.flightIata}
              role="listitem"
              className={`route-card ${isActive ? 'is-active' : ''}`}
              onMouseEnter={() => onSelect(flight.flightIata)}
              onFocus={() => onSelect(flight.flightIata)}
            >
              <Link
                href={`/flight/${flight.flightIata}`}
                className="route-card-link"
                onFocus={() => onSelect(flight.flightIata)}
                aria-label={`Track flight ${flight.flightIata} from ${flight.depCity} to ${flight.arrCity}, ${flight.statusLabel}`}
              >
                <div className="route-card-top">
                  <span className="route-card-code">{flight.flightIata}</span>
                  <span className="route-card-status">
                    {flight.statusLabel}
                    <ArrowUpRight className="route-card-arrow" aria-hidden="true" />
                  </span>
                </div>

                <div className="route-card-airports">
                  <span className="route-card-iata">{flight.depIata}</span>
                  <div className="route-card-line" aria-hidden="true">
                    <span className="route-card-line-base" />
                    <span
                      className="route-card-line-fill"
                      style={{ width: `${progressPct}%` }}
                    />
                    <span
                      className="route-card-plane-dot"
                      style={{ left: `${progressPct}%` }}
                    >
                      <Plane className="w-2.5 h-2.5 rotate-45" />
                    </span>
                  </div>
                  <span className="route-card-iata">{flight.arrIata}</span>
                </div>

                <div className="route-card-meta">
                  <span className="route-card-cities">
                    {flight.depCity} → {flight.arrCity}
                  </span>
                  <span className="route-card-alt">
                    {flight.aircraftIcao} · {flight.speedKmh} km/h
                  </span>
                </div>
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}
