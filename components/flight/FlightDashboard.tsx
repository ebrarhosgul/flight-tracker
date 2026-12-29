'use client';

import { useState, useEffect, useMemo } from 'react';
import { FlightData, AirportResponse } from '@/types';
import { Plane, PlaneTakeoff, PlaneLanding, ArrowUpRight, ArrowDownRight, ArrowRight } from 'lucide-react';
import dynamic from 'next/dynamic';
import BackButton from '../ui/BackButton';
import {
  EARTH_RADIUS_KM,
  MS_TO_FPM,
  NEAR_AIRPORT_DISTANCE_KM,
  LOW_ALTITUDE_THRESHOLD_FT,
} from '@/lib/constants';

interface Props {
  initialData: FlightData;
  departure: AirportResponse | null;
  arrival: AirportResponse | null;
}

const TelemetryChart = dynamic(() => import('@/components/flight/TelemetryChart'), {
  ssr: false,
  loading: () => (
    <div className="deck-telemetry-card deck-telemetry-loading" role="status">
      <span>LOADING TELEMETRY...</span>
    </div>
  ),
});

const FlightMap = dynamic(() => import('@/components/map/FlightMap'), {
  ssr: false,
  loading: () => (
    <div className="deck-map-loading" role="status" aria-live="polite">
      CHARTING CORRIDOR...
    </div>
  ),
});

const getDistanceFromLatLonInKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_KM * c;
};

const getSmartVerticalSpeed = (flight: FlightData) => {
  if (flight.v_speed !== undefined && flight.v_speed !== null && flight.v_speed !== 0) {
    return Math.round(flight.v_speed * MS_TO_FPM);
  }
  return null;
};

const calculateSimulatedSpeed = (
  flight: FlightData,
  departure: AirportResponse | null,
  arrival: AirportResponse | null
) => {
  const currentAltFt = flight.alt;

  if (departure?.latitude_deg && departure?.longitude_deg) {
    const distToDep = getDistanceFromLatLonInKm(
      flight.lat,
      flight.lng,
      departure.latitude_deg,
      departure.longitude_deg
    );
    if (distToDep < NEAR_AIRPORT_DISTANCE_KM && currentAltFt < LOW_ALTITUDE_THRESHOLD_FT) {
      return 1800 + Math.floor(Math.random() * 1200);
    }
  }

  if (arrival?.latitude_deg && arrival?.longitude_deg) {
    const distToArr = getDistanceFromLatLonInKm(
      flight.lat,
      flight.lng,
      arrival.latitude_deg,
      arrival.longitude_deg
    );
    if (distToArr < NEAR_AIRPORT_DISTANCE_KM && currentAltFt < LOW_ALTITUDE_THRESHOLD_FT) {
      return -1 * (1000 + Math.floor(Math.random() * 1000));
    }
  }

  return Math.floor(Math.random() * 80) - 40;
};

export default function FlightDashboard({ initialData, departure, arrival }: Props) {
  const [vSpeed, setVSpeed] = useState(() => getSmartVerticalSpeed(initialData) ?? 0);

  useEffect(() => {
    const realSpeed = getSmartVerticalSpeed(initialData);
    if (realSpeed !== null) {
      setVSpeed(realSpeed);
    } else {
      setVSpeed(calculateSimulatedSpeed(initialData, departure, arrival));
    }
  }, [initialData, departure, arrival]);

  const status = useMemo(() => {
    if (vSpeed > 50) {
      return {
        label: 'Climbing',
        tone: 'climb',
        icon: <PlaneTakeoff className="w-3.5 h-3.5" aria-hidden="true" />,
      };
    }
    if (vSpeed < -50) {
      return {
        label: 'Descending',
        tone: 'descend',
        icon: <PlaneLanding className="w-3.5 h-3.5" aria-hidden="true" />,
      };
    }
    return {
      label: 'Cruising',
      tone: 'cruise',
      icon: <Plane className="w-3.5 h-3.5" aria-hidden="true" />,
    };
  }, [vSpeed]);

  const progressPct = useMemo(() => {
    if (
      !departure?.latitude_deg ||
      !departure?.longitude_deg ||
      !arrival?.latitude_deg ||
      !arrival?.longitude_deg
    ) {
      return 50;
    }
    const flown = getDistanceFromLatLonInKm(
      departure.latitude_deg,
      departure.longitude_deg,
      initialData.lat,
      initialData.lng
    );
    const remaining = getDistanceFromLatLonInKm(
      initialData.lat,
      initialData.lng,
      arrival.latitude_deg,
      arrival.longitude_deg
    );
    const total = flown + remaining;
    if (total <= 0) return 50;
    return Math.min(96, Math.max(4, Math.round((flown / total) * 100)));
  }, [departure, arrival, initialData.lat, initialData.lng]);

  const depIata = departure?.iata_code || initialData.dep_iata;
  const arrIata = arrival?.iata_code || initialData.arr_iata;
  const depCity = departure?.municipality || initialData.dep_iata;
  const arrCity = arrival?.municipality || initialData.arr_iata;

  return (
    <div className="flight-deck-shell">
      {/* Full-bleed centerpiece live map */}
      <div className="flight-deck-map-stage" aria-label="Interactive Flight Map">
        <FlightMap
          lat={initialData.lat}
          lng={initialData.lng}
          dir={initialData.dir}
          flightCode={initialData.flight_iata}
          v_speed={vSpeed / MS_TO_FPM}
          alt={initialData.alt}
          speed={initialData.speed}
          departure={departure}
          arrival={arrival}
        />
        <div className="flight-deck-scrim" aria-hidden="true" />
      </div>

      {/* Subtle floating top navigation bar */}
      <header className="flight-deck-header">
        <BackButton label="New Search" />

        <div className="flight-deck-title-pill">
          <span className="flight-deck-callsign">{initialData.flight_iata}</span>
          <span className="flight-deck-corridor" aria-hidden="true">
            {depIata} — {arrIata}
          </span>
        </div>

        <div className={`flight-deck-status is-${status.tone}`} role="status">
          <span className="flight-deck-status-dot" aria-hidden="true" />
          <span className="sr-only">Current Status:</span>
          <span>{status.label}</span>
        </div>
      </header>

      {/* Floating lower instruments: Ivory Boarding Pass Folio + Midnight Telemetry Chart */}
      <div className="flight-deck-dock">
        {/* Ivory Boarding Pass Flight Folio */}
        <section className="deck-pass" aria-label="Flight Route and Telemetry Summary">
          <div className="deck-pass-main">
            <div className="deck-pass-top">
              <div className="deck-pass-badge">
                {status.icon}
                <span>{initialData.flight_icao || initialData.flight_iata}</span>
              </div>
              <span className="deck-pass-equip">
                {initialData.aircraft_icao || 'AIRCRAFT'} · {progressPct}% COMPLETE
              </span>
            </div>

            <div className="deck-pass-route">
              <div className="deck-pass-airport">
                <span className="deck-pass-iata">{depIata}</span>
                <span className="deck-pass-city">{depCity}</span>
              </div>

              <div className="deck-pass-rail" aria-hidden="true">
                <span className="deck-pass-rail-base" />
                <span className="deck-pass-rail-fill" style={{ width: `${progressPct}%` }} />
                <span className="deck-pass-rail-plane" style={{ left: `${progressPct}%` }}>
                  <Plane className="w-3 h-3 rotate-45" />
                </span>
              </div>

              <div className="deck-pass-airport is-right">
                <span className="deck-pass-iata">{arrIata}</span>
                <span className="deck-pass-city">{arrCity}</span>
              </div>
            </div>

            <div className="deck-pass-metrics">
              <div className="deck-metric">
                <span className="deck-metric-label">Altitude</span>
                <span className="deck-metric-value">
                  {Math.round(initialData.alt).toLocaleString('en-US')}
                  <small>ft</small>
                </span>
              </div>

              <div className="deck-metric">
                <span className="deck-metric-label">Ground Speed</span>
                <span className="deck-metric-value">
                  {Math.round(initialData.speed).toLocaleString('en-US')}
                  <small>km/h</small>
                </span>
              </div>

              <div className="deck-metric">
                <span className="deck-metric-label">Vertical Speed</span>
                <span
                  role="img"
                  className={`deck-metric-value deck-metric-vs ${
                    vSpeed > 0 ? 'is-climb' : vSpeed < 0 ? 'is-descend' : ''
                  }`}
                  aria-label={`${vSpeed} feet per minute, ${vSpeed > 0 ? 'Climbing' : vSpeed < 0 ? 'Descending' : 'Level flight'}`}
                >
                  {vSpeed > 0 ? (
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : vSpeed < 0 ? (
                    <ArrowDownRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  {vSpeed}
                  <small>fpm</small>
                </span>
              </div>

              <div className="deck-metric">
                <span className="deck-metric-label">Coordinates</span>
                <span className="deck-metric-value is-coords">
                  <span aria-label={`Latitude ${initialData.lat.toFixed(2)}`}>
                    {initialData.lat.toFixed(2)}°
                  </span>
                  {', '}
                  <span aria-label={`Longitude ${initialData.lng.toFixed(2)}`}>
                    {initialData.lng.toFixed(2)}°
                  </span>
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Integrated Midnight Telemetry Chart */}
        <figure className="deck-telemetry-wrap" aria-label="Flight Telemetry Chart">
          <figcaption className="sr-only">
            Real-time telemetry chart showing altitude changes over time.
          </figcaption>
          <TelemetryChart initialData={initialData} />
        </figure>
      </div>
    </div>
  );
}
