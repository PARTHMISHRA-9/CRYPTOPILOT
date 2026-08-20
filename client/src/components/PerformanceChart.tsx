import React, { useState } from 'react';
import { useCurrency } from '../context/CurrencyContext';

interface DataPoint {
  date: string;
  value: number;
}

interface PerformanceChartProps {
  data: DataPoint[];
}

export const PerformanceChart: React.FC<PerformanceChartProps> = ({ data }) => {
  const { format } = useCurrency();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-text-muted text-xs">
        No performance history points available.
      </div>
    );
  }

  const values = data.map((d) => d.value);
  const minVal = Math.min(...values) * 0.98;
  const maxVal = Math.max(...values) * 1.02;
  const range = maxVal - minVal || 1;

  const width = 800;
  const height = 260;
  const padding = 20;

  const points = data.map((d, idx) => {
    const x = padding + (idx / (data.length - 1)) * (width - 2 * padding);
    const y = height - padding - ((d.value - minVal) / range) * (height - 2 * padding);
    return { x, y, date: d.date, value: d.value };
  });

  // Construct SVG Path d string
  const lineD = points.reduce((acc, pt, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`, '');
  const areaD = `${lineD} L ${points[points.length - 1].x} ${height} L ${points[0].x} ${height} Z`;

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];

  return (
    <div className="space-y-4">
      {/* Top Value Display */}
      <div className="flex items-baseline justify-between border-b border-border/40 pb-3">
        <div>
          <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider block">
            {hoveredIdx !== null ? `Valuation on ${activePoint.date}` : 'Current Net Worth Trajectory'}
          </span>
          <span className="text-2xl font-black text-text-primary tracking-tight">
            {format(activePoint.value)}
          </span>
        </div>
        <span className="text-xs font-semibold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-full">
          30-Day Curve
        </span>
      </div>

      {/* SVG Chart */}
      <div className="relative w-full overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
          <defs>
            <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal grid lines */}
          <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="rgba(255,255,255,0.05)" strokeDasharray="4 4" />
          <line x1={padding} y1={height / 2} x2={width - padding} y2={height / 2} stroke="rgba(255,255,255,0.05)" strokeDasharray="4 4" />
          <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="rgba(255,255,255,0.05)" />

          {/* Area Fill */}
          <path d={areaD} fill="url(#chartGradient)" />

          {/* Line Path */}
          <path d={lineD} fill="none" stroke="#6366f1" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

          {/* Points & Interactive circles */}
          {points.map((pt, idx) => (
            <g key={idx} onMouseEnter={() => setHoveredIdx(idx)} onMouseLeave={() => setHoveredIdx(null)}>
              {/* Hit area */}
              <circle cx={pt.x} cy={pt.y} r="12" fill="transparent" className="cursor-pointer" />
              {hoveredIdx === idx && (
                <>
                  <line x1={pt.x} y1={padding} x2={pt.x} y2={height - padding} stroke="rgba(99,102,241,0.4)" strokeDasharray="3 3" />
                  <circle cx={pt.x} cy={pt.y} r="6" fill="#6366f1" stroke="#ffffff" strokeWidth="2" />
                </>
              )}
            </g>
          ))}
        </svg>
      </div>

      {/* X Axis dates */}
      <div className="flex justify-between text-[10px] font-semibold text-text-muted px-1">
        <span>{data[0]?.date}</span>
        <span>{data[Math.floor(data.length / 2)]?.date}</span>
        <span>{data[data.length - 1]?.date}</span>
      </div>
    </div>
  );
};
