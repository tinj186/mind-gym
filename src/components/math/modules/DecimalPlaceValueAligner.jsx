'use client';

import React from 'react';

export default function DecimalPlaceValueAligner({ data }) {
  if (!data) return null;

  const model = typeof data === 'string' ? JSON.parse(data) : data;
  const decimals = Array.isArray(model.decimals) ? model.decimals : [];
  if (decimals.length === 0) return null;

  const highlightColumn = model.highlightColumn ? String(model.highlightColumn).toLowerCase() : null;
  const padZeros = model.padZeros === true;
  const hiddenCells = Array.isArray(model.hiddenCells) ? model.hiddenCells : [];

  const isCellHidden = (rowIdx, colKey) =>
    hiddenCells.some((c) => {
      if (Array.isArray(c)) return c[0] === rowIdx && String(c[1]).toLowerCase() === colKey;
      if (c && typeof c === 'object') return c.row === rowIdx && String(c.col).toLowerCase() === colKey;
      return false;
    });

  const parseDecimalRow = (raw) => {
    const str = String(raw);
    const [wholePart = '0', fracPart = ''] = str.split('.');
    const paddedFrac = padZeros ? fracPart.padEnd(3, '0') : fracPart;
    return {
      raw: str,
      ones: wholePart,
      tenths: paddedFrac[0] ?? '',
      hundredths: paddedFrac[1] ?? '',
      thousandths: paddedFrac[2] ?? ''
    };
  };

  const rows = decimals.map(parseDecimalRow);

  const cols = [
    { key: 'ones', label: 'Ones', short: 'O' },
    { key: 'dot', label: '.', short: '.' },
    { key: 'tenths', label: 'Tenths', short: '0.1' },
    { key: 'hundredths', label: 'Hundredths', short: '0.01' },
    { key: 'thousandths', label: 'Thousandths', short: '0.001' }
  ];

  const gridStyle = { gridTemplateColumns: '1.1fr 0.45fr 1fr 1fr 1fr' };

  return (
    <div className="my-6 w-full max-w-xl mx-auto overflow-hidden rounded-3xl border-4 border-slate-900 bg-white shadow-[6px_6px_0px_0px_rgba(15,23,42,1)] select-none">
      {/* Header Row */}
      <div style={gridStyle} className="grid bg-slate-100 border-b-4 border-slate-900 divide-x-2 divide-slate-300">
        {cols.map((col) => {
          const isHl = highlightColumn && col.key === highlightColumn;
          return (
            <div
              key={col.key}
              className={`py-2.5 px-1 text-center font-black uppercase tracking-wider text-[10px] sm:text-xs ${
                col.key === 'dot'
                  ? 'bg-amber-100 text-amber-900'
                  : isHl
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-700'
              }`}
            >
              <span className="hidden sm:inline">{col.label}</span>
              <span className="inline sm:hidden">{col.short}</span>
            </div>
          );
        })}
      </div>

      {/* Stacked Decimal Rows */}
      <div className="divide-y-2 divide-slate-200">
        {rows.map((row, rIdx) => (
          <div key={rIdx} style={gridStyle} className="grid divide-x-2 divide-slate-200 items-center">
            {cols.map((col) => {
              if (col.key === 'dot') {
                return (
                  <div key={col.key} className="py-3 text-center text-2xl font-black text-amber-600 bg-amber-50/70">
                    .
                  </div>
                );
              }
              const isHl = highlightColumn && col.key === highlightColumn;
              const hidden = isCellHidden(rIdx, col.key);
              const val = hidden ? '?' : row[col.key];
              return (
                <div
                  key={col.key}
                  className={`py-3 text-center text-xl sm:text-2xl font-black tabular-nums ${
                    isHl ? 'bg-indigo-50 text-indigo-800' : 'text-slate-900'
                  }`}
                >
                  {val === '?' ? (
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-amber-100 border-2 border-dashed border-amber-500 text-amber-700">
                      ?
                    </span>
                  ) : val !== '' ? (
                    val
                  ) : (
                    <span className="text-slate-200">·</span>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Footer Caption */}
      <div className="py-2 px-4 bg-slate-900 text-center">
        <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">
          Align the decimal points and compare from left to right
        </p>
      </div>
    </div>
  );
}
