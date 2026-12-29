'use client';

import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { FlightMapProps } from '@/types';
import { MS_TO_FPM } from '@/lib/constants';

const VSPEED_PHASE_THRESHOLD_MS = 50 / MS_TO_FPM;

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (ch) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] ?? ch
  );

const createAirportBeacon = (iata: string | undefined, role: 'dep' | 'arr') => {
  const core = role === 'dep' ? '#f4c38e' : '#ffe8c8';
  const ring = role === 'dep' ? 'rgba(244, 195, 142, 0.42)' : 'rgba(255, 232, 200, 0.5)';
  const label = escapeHtml(iata || (role === 'dep' ? 'DEP' : 'ARR'));

  return L.divIcon({
    className: 'deck-airport-beacon',
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;gap:5px;transform:translate(-50%,-72%);">
        <span style="
          font-family:var(--font-mono),monospace;
          font-size:9.5px;
          font-weight:700;
          letter-spacing:0.14em;
          color:#f6f1e7;
          background:rgba(4,11,22,0.84);
          border:1px solid rgba(244,195,142,0.28);
          border-radius:9999px;
          padding:2px 6px;
          line-height:1.1;
          box-shadow:0 4px 12px rgba(2,7,14,0.65);
          white-space:nowrap;
        ">${label}</span>
        <div style="
          width:16px;height:16px;border-radius:9999px;
          border:1.5px ${role === 'arr' ? 'dashed' : 'solid'} ${ring};
          display:flex;align-items:center;justify-content:center;
          background:rgba(4,11,22,0.78);
          box-shadow:0 0 12px rgba(244,195,142,0.24);
        ">
          <div style="width:5px;height:5px;border-radius:9999px;background:${core};"></div>
        </div>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    popupAnchor: [0, -14],
  });
};

// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const getGeodesicPath = (start: { lat: number; lng: number }, end: { lat: number; lng: number }) => {
  const points: [number, number][] = [];
  const numPoints = 90;

  const lat1 = (start.lat * Math.PI) / 180;
  const lon1 = (start.lng * Math.PI) / 180;
  const lat2 = (end.lat * Math.PI) / 180;
  const lon2 = (end.lng * Math.PI) / 180;

  const d =
    2 *
    Math.asin(
      Math.sqrt(
        Math.pow(Math.sin((lat1 - lat2) / 2), 2) +
          Math.cos(lat1) * Math.cos(lat2) * Math.pow(Math.sin((lon1 - lon2) / 2), 2)
      )
    );

  if (d === 0 || Number.isNaN(d)) {
    return [
      [start.lat, start.lng],
      [end.lat, end.lng],
    ] as [number, number][];
  }

  for (let i = 0; i <= numPoints; i++) {
    const f = i / numPoints;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);

    const x = A * Math.cos(lat1) * Math.cos(lon1) + B * Math.cos(lat2) * Math.cos(lon2);
    const y = A * Math.cos(lat1) * Math.sin(lon1) + B * Math.cos(lat2) * Math.sin(lon2);
    const z = A * Math.sin(lat1) + B * Math.sin(lat2);

    const lat = Math.atan2(z, Math.sqrt(Math.pow(x, 2) + Math.pow(y, 2)));
    const lon = Math.atan2(y, x);

    const latDeg = (lat * 180) / Math.PI;
    let lonDeg = (lon * 180) / Math.PI;

    if (points.length > 0) {
      const prevLon = points[points.length - 1][1];
      if (lonDeg - prevLon > 180) lonDeg -= 360;
      else if (prevLon - lonDeg > 180) lonDeg += 360;
    }

    points.push([latDeg, lonDeg]);
  }
  return points;
};

const MapController = ({ lat, lng }: { lat: number; lng: number }) => {
  const map = useMap();

  useEffect(() => {
    const updateView = (animate: boolean) => {
      const isDesktop = window.innerWidth >= 1024;
      const point = map.project([lat, lng], map.getZoom());
      // Shift aircraft slightly upward on desktop so it sits cleanly above the bottom dock
      const verticalOffset = isDesktop ? Math.min(90, Math.round(window.innerHeight * 0.12)) : 0;
      const offsetPoint = isDesktop ? L.point(point.x, point.y + verticalOffset) : point;
      const target = map.unproject(offsetPoint, map.getZoom());
      map.setView(target, map.getZoom(), { animate });
    };

    updateView(true);

    const handleResize = () => {
      map.invalidateSize();
      updateView(false);
    };

    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, [lat, lng, map]);

  return null;
};

export default function FlightMap({
  lat,
  lng,
  dir,
  flightCode,
  v_speed,
  alt,
  speed,
  departure,
  arrival,
}: FlightMapProps) {
  const isClimbing = v_speed > VSPEED_PHASE_THRESHOLD_MS;
  const isDescending = v_speed < -VSPEED_PHASE_THRESHOLD_MS;
  const accentColor = isClimbing ? '#6ee7b7' : isDescending ? '#f59e63' : '#f4c38e';

  const planeIcon = useMemo(
    () =>
      L.divIcon({
        className: 'deck-plane-icon',
        html: `
          <div style="
            position: relative;
            width: 58px;
            height: 58px;
            display: flex;
            align-items: center;
            justify-content: center;
          ">
            <div style="
              position: absolute;
              inset: 6px;
              border-radius: 9999px;
              background: radial-gradient(circle, rgba(244, 195, 142, 0.34) 0%, rgba(244, 195, 142, 0) 70%);
            "></div>
            <div style="
              transform: rotate(${dir}deg);
              width: 34px;
              height: 34px;
              display: flex;
              align-items: center;
              justify-content: center;
              filter: drop-shadow(0 0 12px rgba(244, 195, 142, 0.65));
              transition: transform 0.9s linear;
            ">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#fff6e8" width="100%" height="100%" aria-hidden="true" focusable="false">
                <path d="M21,16v-2l-8-5V3.5c0-0.83-0.67-1.5-1.5-1.5S10,2.67,10,3.5V9l-8,5v2l8-2.5V19l-2,1.5V22l3.5-1l3.5,1v-1.5L13,19v-5.5L21,16z"/>
              </svg>
            </div>
          </div>
        `,
        iconSize: [58, 58],
        iconAnchor: [29, 29],
      }),
    [dir]
  );

  const depIcon = useMemo(
    () => createAirportBeacon(departure?.iata_code, 'dep'),
    [departure?.iata_code]
  );

  const arrIcon = useMemo(
    () => createAirportBeacon(arrival?.iata_code, 'arr'),
    [arrival?.iata_code]
  );

  const completedPath: L.LatLngExpression[] = useMemo(() => {
    if (!departure?.latitude_deg || !departure?.longitude_deg) return [];
    return getGeodesicPath({ lat: departure.latitude_deg, lng: departure.longitude_deg }, { lat, lng });
  }, [departure, lat, lng]);

  const remainingPath: L.LatLngExpression[] = useMemo(() => {
    if (!arrival?.latitude_deg || !arrival?.longitude_deg) return [];
    return getGeodesicPath({ lat, lng }, { lat: arrival.latitude_deg, lng: arrival.longitude_deg });
  }, [arrival, lat, lng]);

  return (
    <div className="flight-map-canvas" role="region" aria-label="Flight Tracking Map">
      <MapContainer
        preferCanvas={true}
        center={[lat, lng]}
        zoom={5}
        style={{ height: '100%', width: '100%', background: '#050d19' }}
        zoomControl={false}
        attributionControl={false}
        keyboard={true}
        worldCopyJump={true}
      >
        <MapController lat={lat} lng={lng} />

        <TileLayer
          url="https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
          noWrap={false}
          maxNativeZoom={16}
          maxZoom={18}
          zIndex={1}
          className="horizon-map-tiles"
        />
        <TileLayer
          url="https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}"
          noWrap={false}
          maxNativeZoom={16}
          maxZoom={18}
          zIndex={2}
          className="horizon-map-labels"
        />

        {/* Soft glow beneath completed route */}
        {completedPath.length > 1 && (
          <Polyline
            positions={completedPath}
            color="#f4c38e"
            weight={7}
            opacity={0.16}
            interactive={false}
          />
        )}

        {/* Solid horizon-amber flown trajectory */}
        {completedPath.length > 1 && (
          <Polyline
            positions={completedPath}
            color={accentColor}
            weight={2}
            opacity={0.92}
            interactive={false}
          />
        )}

        {/* Delicate dashed remaining great-circle path */}
        {remainingPath.length > 1 && (
          <Polyline
            positions={remainingPath}
            color="#f6f1e7"
            weight={1.5}
            opacity={0.48}
            dashArray="5, 9"
            interactive={false}
          />
        )}

        {departure?.latitude_deg && departure?.longitude_deg && (
          <Marker
            position={[departure.latitude_deg, departure.longitude_deg]}
            icon={depIcon}
            title={`Departure Airport: ${departure.name}`}
          >
            <Popup className="deck-leaflet-popup">
              <strong className="deck-popup-eyebrow">DEPARTURE · {departure.iata_code}</strong>
              <span className="deck-popup-name">{departure.name}</span>
            </Popup>
          </Marker>
        )}

        {arrival?.latitude_deg && arrival?.longitude_deg && (
          <Marker
            position={[arrival.latitude_deg, arrival.longitude_deg]}
            icon={arrIcon}
            title={`Arrival Airport: ${arrival.name}`}
          >
            <Popup className="deck-leaflet-popup">
              <strong className="deck-popup-eyebrow">ARRIVAL · {arrival.iata_code}</strong>
              <span className="deck-popup-name">{arrival.name}</span>
            </Popup>
          </Marker>
        )}

        <Marker position={[lat, lng]} icon={planeIcon} zIndexOffset={1000}>
          <Popup className="deck-leaflet-popup">
            <strong className="deck-popup-title">{flightCode}</strong>
            <span className="deck-popup-meta">Alt: {Math.round(alt).toLocaleString('en-US')} ft</span>
            <span className="deck-popup-meta">Spd: {Math.round(speed).toLocaleString('en-US')} km/h</span>
          </Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}
