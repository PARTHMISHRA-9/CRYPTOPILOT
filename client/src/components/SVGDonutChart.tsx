import React, { useState } from 'react';

interface DonutSegment {
  name: string;
  symbol: string;
  value: number; // Value in USD
  percentage: number;
  color: string;
}

interface SVGDonutChartProps {
  data: {
    name: string;
    symbol: string;
    value: number;
  }[];
}

export const SVGDonutChart: React.FC<SVGDonutChartProps> = ({ data }) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  // Generate nice dark-theme matching colors for segments
  const colors = [
    '#6366f1', // Indigo
    '#10b981', // Emerald
    '#f59e0b', // Amber
    '#ec4899', // Pink
    '#3b82f6', // Blue
    '#a855f7', // Purple
  ];

  // Filter out zero value holdings
  const validData = data.filter((item) => item.value > 0);
  const totalValue = validData.reduce((sum, item) => sum + item.value, 0);

  if (totalValue === 0) {
    return (
      <div className="flex h-60 w-full items-center justify-center text-xs text-text-muted">
        No active asset holdings to analyze.
      </div>
    );
  }

  // Map data to segment objects
  const segments: DonutSegment[] = validData.map((item, idx) => ({
    name: item.name,
    symbol: item.symbol,
    value: item.value,
    percentage: (item.value / totalValue) * 100,
    color: colors[idx % colors.length],
  }));

  // Circle attributes
  const radius = 50;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius; // Approx 314.159
  
  let accumulatedPercentage = 0;

  return (
    <div className="flex flex-col md:flex-row items-center justify-around gap-6 py-4">
      {/* SVG CIRCLE VIEW */}
      <div className="relative w-48 h-48 shrink-0">
        <svg viewBox="0 0 120 120" className="w-full h-full transform -rotate-90">
          {/* Base empty ring */}
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="transparent"
            stroke="rgba(255, 255, 255, 0.04)"
            strokeWidth={strokeWidth}
          />
          {segments.map((seg, idx) => {
            const strokeLength = (seg.percentage / 100) * circumference;
            const strokeOffset = circumference - strokeLength;
            const rotationAngle = (accumulatedPercentage / 100) * 360;
            accumulatedPercentage += seg.percentage;

            const isHovered = activeIndex === idx;

            return (
              <circle
                key={idx}
                cx="60"
                cy="60"
                r={radius}
                fill="transparent"
                stroke={seg.color}
                strokeWidth={isHovered ? strokeWidth + 3 : strokeWidth}
                strokeDasharray={`${strokeLength} ${circumference}`}
                strokeDashoffset={strokeOffset}
                transform={`rotate(${rotationAngle} 60 60)`}
                className="transition-all duration-300 cursor-pointer"
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseLeave={() => setActiveIndex(null)}
              />
            );
          })}
        </svg>

        {/* Dynamic center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          {activeIndex !== null ? (
            <>
              <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider truncate max-w-[100px]">
                {segments[activeIndex].symbol} Weight
              </span>
              <span className="text-xl font-extrabold text-text-primary mt-0.5">
                {segments[activeIndex].percentage.toFixed(1)}%
              </span>
              <span className="text-[10px] text-text-secondary mt-0.5">
                ${segments[activeIndex].value.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </span>
            </>
          ) : (
            <>
              <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider">
                Total Value
              </span>
              <span className="text-lg font-extrabold text-text-primary mt-0.5">
                ${totalValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </span>
              <span className="text-[9px] text-indigo-400 font-semibold mt-0.5">
                {segments.length} Assets
              </span>
            </>
          )}
        </div>
      </div>

      {/* Legend list */}
      <div className="flex-1 space-y-3.5 w-full max-w-[200px]">
        {segments.map((seg, idx) => {
          const isHovered = activeIndex === idx;
          return (
            <div
              key={idx}
              className={`flex items-center justify-between p-2 rounded-xl transition-all duration-200 cursor-pointer border ${
                isHovered ? 'bg-white/5 border-border' : 'border-transparent'
              }`}
              onMouseEnter={() => setActiveIndex(idx)}
              onMouseLeave={() => setActiveIndex(null)}
            >
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: seg.color }}></span>
                <div>
                  <span className="text-xs font-semibold text-text-primary block">{seg.name}</span>
                  <span className="text-[10px] uppercase font-bold text-text-muted">{seg.symbol}</span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold text-text-primary block">{seg.percentage.toFixed(1)}%</span>
                <span className="text-[10px] text-text-secondary">${seg.value.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
