'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, AlertCircle, ArrowRight, Plane } from 'lucide-react';
import type { FeaturedFlight } from '@/lib/featuredFlights';

interface SearchBarProps {
  previewFlight?: FeaturedFlight;
  onQueryChange?: (code: string) => void;
}

const BARCODE_WIDTHS = [
  2, 1, 3, 1, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 2, 1, 3, 1, 2, 1, 1, 2,
];

export default function SearchBar({ previewFlight, onQueryChange }: SearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const code = query.trim().toUpperCase();

    setError('');

    if (!code) {
      setError('Please enter a flight code.');
      return;
    }

    const flightCodeRegex = /^[A-Z]{2,3}[0-9]{1,4}$/;

    if (!flightCodeRegex.test(code)) {
      setError('Invalid format. Use Airline Code + Number (e.g., TK1923, BA14)');
      return;
    }

    setIsLoading(true);
    router.push(`/flight/${code}`);
  };

  const inputId = 'flight-code-input';
  const errorId = 'flight-code-error';

  const displayDep = previewFlight?.depIata ?? 'IST';
  const displayArr = previewFlight?.arrIata ?? 'ESB';
  const displayDepCity = previewFlight?.depCity ?? 'Istanbul';
  const displayArrCity = previewFlight?.arrCity ?? 'Ankara';
  const displayAirline = previewFlight?.airlineName ?? 'SkyTrack Dispatch';
  const displayAircraft = previewFlight?.aircraftIcao ?? 'B738';
  const displayGate = previewFlight?.gate ?? 'B08';
  const displaySeat = previewFlight?.seat ?? '12A';
  const displayCode = query.trim() || previewFlight?.flightIata || 'TK1923';

  return (
    <div className="boarding-pass-wrapper" role="search">
      <form onSubmit={handleSearch} className="boarding-pass" noValidate>
        {/* Main Boarding Pass Body */}
        <div className="bp-main">
          <div className="bp-header">
            <div className="bp-carrier">
              <Plane className="bp-carrier-icon" aria-hidden="true" />
              <span>{displayAirline}</span>
            </div>
            <span className="bp-class">BOARDING PASS</span>
          </div>

          <div className="bp-route-row" aria-hidden="true">
            <div className="bp-airport">
              <span className="bp-iata">{displayDep}</span>
              <span className="bp-city">{displayDepCity}</span>
            </div>

            <div className="bp-route-connector">
              <span className="bp-connector-line" />
              <Plane className="bp-connector-plane" />
              <span className="bp-connector-line" />
            </div>

            <div className="bp-airport bp-airport-right">
              <span className="bp-iata">{displayArr}</span>
              <span className="bp-city">{displayArrCity}</span>
            </div>
          </div>

          <div className="bp-field-row">
            <label htmlFor={inputId} className="bp-field-label">
              Enter Flight Code
            </label>

            <div className="bp-input-group">
              <input
                id={inputId}
                type="text"
                name="flightCode"
                value={query}
                onChange={(e) => {
                  const next = e.target.value.toUpperCase();
                  setQuery(next);
                  onQueryChange?.(next);
                  if (error) {
                    setError('');
                  }
                }}
                placeholder="Flight Code (e.g., TK1923)"
                className={`bp-input ${error ? 'has-error' : ''}`}
                maxLength={8}
                autoComplete="off"
                spellCheck="false"
                aria-invalid={!!error}
                aria-describedby={error ? errorId : undefined}
                aria-required="true"
              />

              <button
                type="submit"
                disabled={isLoading}
                className="bp-submit-btn"
                aria-label={isLoading ? 'Searching flight...' : 'Search Flight'}
              >
                <span>{isLoading ? 'TRACKING' : 'TRACK'}</span>
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div id={errorId} className="bp-error" role="alert" aria-live="assertive">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Perforated tear-off divider */}
        <div className="bp-divider" aria-hidden="true">
          <span className="bp-notch bp-notch-top" />
          <span className="bp-perforation" />
          <span className="bp-notch bp-notch-bottom" />
        </div>

        {/* Stub */}
        <div className="bp-stub" aria-hidden="true">
          <div className="bp-stub-top">
            <span className="bp-stub-label">FLIGHT</span>
            <span className="bp-stub-code">{displayCode}</span>
          </div>

          <div className="bp-stub-grid">
            <div>
              <span className="bp-stub-label">GATE</span>
              <span className="bp-stub-val">{displayGate}</span>
            </div>
            <div>
              <span className="bp-stub-label">SEAT</span>
              <span className="bp-stub-val">{displaySeat}</span>
            </div>
            <div>
              <span className="bp-stub-label">EQUIP</span>
              <span className="bp-stub-val">{displayAircraft}</span>
            </div>
          </div>

          <div className="bp-barcode">
            {BARCODE_WIDTHS.map((width, index) => (
              <span
                key={index}
                className="bp-barcode-bar"
                style={{ width: `${width}px`, opacity: index % 4 === 0 ? 0.92 : 0.72 }}
              />
            ))}
          </div>
        </div>
      </form>
    </div>
  );
}
