import { MOCK_AIRPORTS } from '@/mocks/airports';
import { MOCK_FLIGHTS } from '@/mocks/flights';

export type FlightPhase = 'climbing' | 'cruising' | 'descending';

export interface FeaturedFlight {
  flightIata: string;
  flightIcao: string;
  airlineName: string;
  airlineIata: string;
  aircraftIcao: string;
  regNumber: string;
  depIata: string;
  depIcao: string;
  depCity: string;
  depAirport: string;
  arrIata: string;
  arrIcao: string;
  arrCity: string;
  arrAirport: string;
  altMeters: number;
  altFeet: number;
  speedKmh: number;
  headingDeg: number;
  vSpeed: number;
  squawk: string;
  status: FlightPhase;
  statusLabel: string;
  progress: number;
  gate: string;
  seat: string;
  lat: number;
  lng: number;
  /** Normalized SVG arc endpoints in 1000x160 responsive band viewBox */
  arc: {
    x1: number;
    y1: number;
    cx: number;
    cy: number;
    x2: number;
    y2: number;
  };
}

const AIRLINE_NAMES: Record<string, string> = {
  TK: 'Turkish Airlines',
  JL: 'Japan Airlines',
  BA: 'British Airways',
  LH: 'Lufthansa',
};

const ROUTE_VISUALS: Record<
  string,
  {
    gate: string;
    seat: string;
    progress: number;
    arc: FeaturedFlight['arc'];
  }
> = {
  TK1923: {
    gate: 'B08',
    seat: '12A',
    progress: 0.3,
    arc: { x1: 72, y1: 126, cx: 500, cy: 14, x2: 928, y2: 118 },
  },
  JL6: {
    gate: '112',
    seat: '04K',
    progress: 0.5,
    arc: { x1: 42, y1: 122, cx: 500, cy: 6, x2: 958, y2: 118 },
  },
  BA14: {
    gate: 'A17',
    seat: '07F',
    progress: 0.72,
    arc: { x1: 938, y1: 128, cx: 500, cy: 12, x2: 62, y2: 120 },
  },
  LH456: {
    gate: 'Z22',
    seat: '09D',
    progress: 0.48,
    arc: { x1: 904, y1: 116, cx: 500, cy: 8, x2: 88, y2: 128 },
  },
};

const STATUS_LABELS: Record<FlightPhase, string> = {
  climbing: 'Climbing',
  cruising: 'Cruising',
  descending: 'Descending',
};

export const FEATURED_FLIGHTS: FeaturedFlight[] = MOCK_FLIGHTS.map((flight) => {
  const dep = MOCK_AIRPORTS[flight.dep_icao];
  const arr = MOCK_AIRPORTS[flight.arr_icao];
  const status = (flight.status as FlightPhase) || 'cruising';
  const visual = ROUTE_VISUALS[flight.flight_iata] ?? {
    gate: 'A04',
    seat: '14A',
    progress: 0.5,
    arc: { x1: 64, y1: 124, cx: 500, cy: 10, x2: 936, y2: 124 },
  };

  return {
    flightIata: flight.flight_iata,
    flightIcao: flight.flight_icao,
    airlineName: AIRLINE_NAMES[flight.airline_iata] ?? flight.airline_icao,
    airlineIata: flight.airline_iata,
    aircraftIcao: flight.aircraft_icao,
    regNumber: flight.reg_number,
    depIata: flight.dep_iata,
    depIcao: flight.dep_icao,
    depCity: dep?.municipality ?? flight.dep_iata,
    depAirport: dep?.name ?? flight.dep_icao,
    arrIata: flight.arr_iata,
    arrIcao: flight.arr_icao,
    arrCity: arr?.municipality ?? flight.arr_iata,
    arrAirport: arr?.name ?? flight.arr_icao,
    altMeters: flight.alt,
    altFeet: Math.round(flight.alt * 3.28084),
    speedKmh: flight.speed,
    headingDeg: flight.dir,
    vSpeed: flight.v_speed,
    squawk: flight.squawk,
    status,
    statusLabel: STATUS_LABELS[status] ?? 'In Flight',
    progress: visual.progress,
    gate: visual.gate,
    seat: visual.seat,
    lat: flight.lat,
    lng: flight.lng,
    arc: visual.arc,
  };
});

export function formatCoord(value: number, positive: string, negative: string): string {
  const dir = value >= 0 ? positive : negative;
  return `${Math.abs(value).toFixed(2)}°${dir}`;
}
