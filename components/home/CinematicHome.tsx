'use client';

import { useEffect, useMemo, useState } from 'react';
import { Compass } from 'lucide-react';
import SearchBar from '@/components/ui/SearchBar';
import FlightSkyArc, { SkyGraticuleBackdrop } from '@/components/home/FlightSkyArc';
import MidnightHorizonCanvas from '@/components/home/MidnightHorizonCanvas';
import RouteTimelineStrip from '@/components/home/RouteTimelineStrip';
import { FEATURED_FLIGHTS } from '@/lib/featuredFlights';

export default function CinematicHome() {
  const [selectedCode, setSelectedCode] = useState<string>(
    FEATURED_FLIGHTS[1]?.flightIata ?? 'JL6'
  );
  const [utcClock, setUtcClock] = useState<string>('--:-- UTC');
  const [parallax, setParallax] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const hh = String(now.getUTCHours()).padStart(2, '0');
      const mm = String(now.getUTCMinutes()).padStart(2, '0');
      setUtcClock(`${hh}:${mm} UTC`);
    };
    updateClock();
    const id = window.setInterval(updateClock, 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (reduced || !fineHover) return;

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const x = (e.clientX / window.innerWidth - 0.5) * 2;
      const y = (e.clientY / window.innerHeight - 0.5) * 2;
      setParallax({ x, y });
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, []);

  const activeFlight = useMemo(
    () => FEATURED_FLIGHTS.find((f) => f.flightIata === selectedCode) ?? FEATURED_FLIGHTS[0],
    [selectedCode]
  );

  const handleQueryChange = (code: string) => {
    const match = FEATURED_FLIGHTS.find(
      (f) => f.flightIata === code || f.flightIcao === code
    );
    if (match) {
      setSelectedCode(match.flightIata);
    }
  };

  return (
    <main className="horizon-stage">
      {/* Full-bleed atmospheric midnight horizon backdrop */}
      <div
        className="horizon-backdrop"
        aria-hidden="true"
        style={{
          transform: `translate3d(${parallax.x * -8}px, ${parallax.y * -6}px, 0) scale(1.03)`,
        }}
      >
        <MidnightHorizonCanvas />
      </div>

      {/* Subtle photographic film grain + vignette depth */}
      <div className="horizon-grain" aria-hidden="true" />
      <div className="horizon-vignette" aria-hidden="true" />

      {/* Subtle celestial graticule curves */}
      <div
        className="horizon-arc-wrap"
        aria-hidden="true"
        style={{
          transform: `translate3d(${parallax.x * 5}px, ${parallax.y * 4}px, 0)`,
        }}
      >
        <SkyGraticuleBackdrop />
      </div>

      {/* Minimal editorial header */}
      <header className="horizon-header">
        <div className="horizon-brand">
          <Compass className="w-4 h-4 text-[#f4c38e]" aria-hidden="true" />
          <span className="horizon-wordmark">SKYTRACK</span>
        </div>

        <div className="horizon-utc" aria-label="Current coordinated universal time and active corridor">
          <span>{utcClock}</span>
          <span className="horizon-utc-sep" aria-hidden="true">
            ·
          </span>
          <span>
            {activeFlight.depIata} — {activeFlight.arrIata}
          </span>
        </div>
      </header>

      {/* Center editorial composition */}
      <div className="horizon-content">
        <div
          className="horizon-sky-arc-slot"
          style={{
            transform: `translate3d(${parallax.x * 4}px, ${parallax.y * 2}px, 0)`,
          }}
        >
          <FlightSkyArc flights={FEATURED_FLIGHTS} activeCode={activeFlight.flightIata} />
        </div>

        <div className="horizon-copy">
          <h1 className="horizon-headline">
            Above the weather,
            <br />
            <em>every flight leaves a line.</em>
          </h1>
          <p className="horizon-lead">
            Enter a callsign to open its boarding pass, or choose an airborne route along
            the horizon below.
          </p>
        </div>

        <SearchBar previewFlight={activeFlight} onQueryChange={handleQueryChange} />
      </div>

      {/* Bottom horizontal timeline route strip + quiet credit */}
      <div className="horizon-bottom">
        <RouteTimelineStrip
          flights={FEATURED_FLIGHTS}
          activeCode={activeFlight.flightIata}
          onSelect={setSelectedCode}
        />
        <p className="horizon-credit">
          DESIGNED &amp; DEVELOPED BY <span>EBRAR HOSGUL</span>
        </p>
      </div>
    </main>
  );
}
