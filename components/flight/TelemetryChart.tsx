'use client';

import { memo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { FlightData } from '@/types';
import { useTelemetry } from '@/hooks/useTelemetry';

interface Props {
  initialData: FlightData;
}

const TelemetryChart = ({ initialData }: Props) => {
  const { history, isCruising } = useTelemetry(initialData);

  const values = history.map((d) => d.alt);
  const minAlt = values.length > 0 ? Math.min(...values) : 0;
  const maxAlt = values.length > 0 ? Math.max(...values) : 1000;
  const padding = isCruising ? 50 : 200;

  return (
    <div className="deck-telemetry-card">
      <div className="deck-telemetry-header">
        <div className="deck-telemetry-title-group">
          <span className="deck-telemetry-dot" aria-hidden="true" />
          <span className="deck-telemetry-title">Live Telemetry</span>
        </div>

        <div className="deck-telemetry-legend">
          <span className="deck-telemetry-swatch" aria-hidden="true" />
          <span className="deck-telemetry-label">Altitude (ft)</span>
        </div>
      </div>

      <div className="deck-telemetry-plot">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={history} margin={{ top: 8, right: 26, left: -12, bottom: 2 }}>
            <defs>
              <linearGradient id="horizonAltFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f4c38e" stopOpacity={0.28} />
                <stop offset="65%" stopColor="#e8a86b" stopOpacity={0.07} />
                <stop offset="100%" stopColor="#07111e" stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="2 6"
              stroke="rgba(220, 232, 246, 0.1)"
              vertical={false}
            />

            <XAxis
              dataKey="time"
              stroke="transparent"
              tick={{
                fill: 'rgba(220, 232, 246, 0.64)',
                fontSize: 10,
                fontFamily: 'var(--font-mono), monospace',
              }}
              tickLine={false}
              axisLine={false}
              minTickGap={56}
              padding={{ left: 0, right: 12 }}
            />

            <YAxis
              stroke="transparent"
              tick={{
                fill: 'rgba(220, 232, 246, 0.64)',
                fontSize: 10,
                fontFamily: 'var(--font-mono), monospace',
              }}
              tickLine={false}
              axisLine={false}
              domain={[minAlt - padding, maxAlt + padding]}
              width={56}
            />

            <Tooltip
              contentStyle={{
                backgroundColor: 'rgba(7, 17, 30, 0.94)',
                borderColor: 'rgba(244, 195, 142, 0.34)',
                borderRadius: '10px',
                fontSize: '12px',
                fontFamily: 'var(--font-mono), monospace',
                color: '#f6f1e7',
                boxShadow: '0 14px 28px rgba(2, 7, 14, 0.55)',
              }}
              itemStyle={{ color: '#f4c38e' }}
              labelStyle={{ color: 'rgba(220, 232, 246, 0.64)', marginBottom: '4px' }}
              separator=""
              formatter={(value: number) => [`${value.toLocaleString('en-US')} ft`, '']}
            />

            <Area
              type="monotone"
              dataKey="alt"
              stroke="#f4c38e"
              strokeWidth={1.8}
              fillOpacity={1}
              fill="url(#horizonAltFill)"
              isAnimationActive={false}
              animationDuration={0}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default memo(TelemetryChart);
