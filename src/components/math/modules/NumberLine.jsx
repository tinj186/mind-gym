'use client';

import React from 'react';

export default function NumberLine({ data }) {
  if (!data) return null;

  const min = Number(data.min ?? data.startValue ?? data.startVal ?? 0);
  const max = Number(data.max ?? data.endValue ?? data.endVal ?? 100);
  const range = max - min;
  if (range <= 0) return null;

  const tickCount = Number(data.numIntervals ?? data.divisions ?? 10);
  const step = range / tickCount;
  const fmtNum = (n) => Number(n.toFixed(6)).toLocaleString(undefined, { maximumFractionDigits: 4 });

  // Determine target / marked value
  const rawTarget = data.targetPoint !== undefined ? data.targetPoint : data.targetIndex;
  let markedValue = null;
  if (rawTarget !== undefined && rawTarget !== null) {
    if (typeof rawTarget === 'number' && rawTarget <= tickCount) {
      markedValue = min + rawTarget * step;
    } else {
      markedValue = Number(rawTarget);
    }
  } else if (data.markedValue !== undefined && data.markedValue !== null) {
    markedValue = Number(data.markedValue);
  }

  const markedLabel = data.markedLabel ?? (rawTarget !== undefined && rawTarget !== null ? "?" : (markedValue !== null ? fmtNum(markedValue) : ''));
  const markedPct = markedValue !== null ? Math.min(100, Math.max(0, ((markedValue - min) / range) * 100)) : null;

  // Build ticks and labels
  const ticks = [];
  for (let i = 0; i <= tickCount; i++) {
    const val = Number((min + i * step).toFixed(6));
    const pct = (i / tickCount) * 100;
    
    let label = null;
    if (data.labeledPoints && Array.isArray(data.labeledPoints)) {
      const match = data.labeledPoints.find(lp => {
        if (typeof lp === 'number') return lp === i || Math.abs(lp - val) < 1e-6;
        if (typeof lp === 'object' && lp !== null) {
          return lp.index === i || (lp.value !== undefined && Math.abs(lp.value - val) < 1e-6);
        }
        return false;
      });
      if (match !== undefined) {
        label = typeof match === 'object' && match?.label ? match.label : fmtNum(val);
      }
    } else {
      if (i === 0) label = data.minLabel ?? fmtNum(min);
      else if (i === tickCount) label = data.maxLabel ?? fmtNum(max);
      else if (tickCount % 2 === 0 && i === tickCount / 2 && data.midLabel) label = data.midLabel;
    }

    ticks.push({ index: i, pct, value: val, label });
  }

  return (
    <div className="my-8 w-full max-w-2xl mx-auto p-6 sm:p-8 bg-slate-50 rounded-[2.5rem] border-2 border-slate-200 select-none shadow-sm">
      <div className="relative pt-16 pb-8 px-6 sm:px-10">
        {/* The Number Line Track */}
        <div className="relative w-full h-3 bg-slate-300 rounded-full flex items-center">
          {/* Active Highlight Fill to marked point */}
          {markedPct !== null && (
            <div
              className="absolute left-0 h-full bg-blue-200 rounded-full pointer-events-none"
              style={{ width: `${markedPct}%` }}
            />
          )}

          {/* Optional Shaded Range between two bounds */}
          {data.highlightRange && data.highlightRange.start !== undefined && data.highlightRange.end !== undefined && (() => {
            const rStart = Math.min(100, Math.max(0, ((Number(data.highlightRange.start) - min) / range) * 100));
            const rEnd = Math.min(100, Math.max(0, ((Number(data.highlightRange.end) - min) / range) * 100));
            const left = Math.min(rStart, rEnd);
            const width = Math.max(0, Math.abs(rEnd - rStart));
            return (
              <div
                className="absolute h-full bg-emerald-300/80 rounded-full pointer-events-none z-10"
                style={{ left: `${left}%`, width: `${width}%` }}
              />
            );
          })()}

          {/* Multiple Lettered Markers (e.g. A, B, C) */}
          {Array.isArray(data.markers) && data.markers.map((m, mIdx) => {
            const mVal = Number(m.value);
            if (isNaN(mVal)) return null;
            const mPct = Math.min(100, Math.max(0, ((mVal - min) / range) * 100));
            const pinColors = ['bg-blue-500 text-white', 'bg-emerald-500 text-white', 'bg-rose-500 text-white', 'bg-purple-500 text-white'];
            const pinClass = pinColors[mIdx % pinColors.length];
            return (
              <div
                key={`marker-${mIdx}`}
                className="absolute -translate-x-1/2 flex flex-col items-center pointer-events-none z-30"
                style={{ left: `${mPct}%`, bottom: 'calc(50% - 7px)' }}
              >
                <div className={`px-2.5 py-0.5 ${pinClass} border-2 border-slate-900 font-black text-xs sm:text-sm rounded-full shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] whitespace-nowrap`}>
                  {m.isHidden ? `${m.label}: ?` : m.label}
                </div>
                <div className="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[7px] border-t-slate-900 -mt-[1px]" />
                <div className="w-3 h-3 bg-white border-2 border-slate-900 rounded-full mt-0.5" />
              </div>
            );
          })}

          {/* Floating Marker for Target Value (positioned relative to the track) */}
          {markedPct !== null && (
            <div
              className="absolute -translate-x-1/2 flex flex-col items-center pointer-events-none z-30 transition-all duration-300"
              style={{ left: `${markedPct}%`, bottom: 'calc(50% - 7px)' }}
            >
              <div className="px-3 py-1 bg-amber-400 text-slate-900 border-2 border-slate-900 font-black text-sm sm:text-base rounded-full shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] whitespace-nowrap animate-bounce pointer-events-auto">
                {markedLabel}
              </div>
              {/* Arrow pointing down */}
              <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[8px] border-t-slate-900 -mt-[1px]" />
              {/* Pin dot centered directly on the line */}
              <div className="w-3.5 h-3.5 bg-amber-400 border-2 border-slate-900 rounded-full mt-0.5" />
            </div>
          )}

          {/* Subdivision Ticks */}
          {ticks.map((t) => {
            const isEndpoint = t.index === 0 || t.index === tickCount;
            const isMid = tickCount % 2 === 0 && t.index === tickCount / 2;
            const height = isEndpoint ? 'h-6 sm:h-7' : isMid ? 'h-5 sm:h-6' : 'h-3';
            const width = isEndpoint ? 'w-1 sm:w-1.5' : isMid ? 'w-1' : 'w-0.5';
            const bg = isEndpoint ? 'bg-slate-900' : isMid ? 'bg-blue-600' : 'bg-slate-400';

            return (
              <div
                key={t.index}
                className={`absolute ${width} ${height} ${bg} rounded-full -translate-x-1/2`}
                style={{ left: `${t.pct}%` }}
              />
            );
          })}
        </div>

        {/* Labels below the line */}
        <div className="relative w-full mt-4 h-6">
          {ticks.filter(t => t.label).map((t) => {
            const isEndpoint = t.index === 0 || t.index === tickCount;
            const isMid = tickCount % 2 === 0 && t.index === tickCount / 2;

            return (
              <div
                key={t.index}
                className="absolute -translate-x-1/2 text-center"
                style={{ left: `${t.pct}%` }}
              >
                <span className={`${
                  isEndpoint 
                    ? 'text-xs sm:text-sm font-black text-slate-800' 
                    : isMid 
                    ? 'text-[11px] sm:text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200' 
                    : 'text-[11px] sm:text-xs font-bold text-slate-700 bg-white/80 px-1.5 py-0.5 rounded shadow-sm'
                } whitespace-nowrap`}>
                  {t.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
