'use client';

import React from 'react';

export default function ThousandthsGrid({ data }) {
  if (!data) return null;

  const model = typeof data === 'string' ? JSON.parse(data) : data;
  const wholeCount = Math.max(0, Math.min(3, Number(model.wholeCount ?? 0)));
  const shadedTenths = Math.max(0, Math.min(9, Number(model.shadedTenths ?? 0)));
  const shadedHundredths = Math.max(0, Math.min(9, Number(model.shadedHundredths ?? 0)));
  const shadedThousandths = Math.max(0, Math.min(9, Number(model.shadedThousandths ?? 0)));
  const showPartGrid = shadedTenths > 0 || shadedHundredths > 0 || shadedThousandths > 0 || wholeCount === 0;

  const totalHundredths = shadedTenths * 10 + shadedHundredths;

  return (
    <div className="my-6 w-full max-w-2xl mx-auto p-5 bg-white rounded-3xl border-2 border-slate-200 shadow-sm select-none">
      {model.title && (
        <div className="text-xs font-black uppercase tracking-wider text-slate-500 mb-4 text-center">
          {model.title}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-4">
        {/* Whole 10x10 Grids */}
        {Array.from({ length: wholeCount }).map((_, wIdx) => (
          <div key={`whole-${wIdx}`} className="flex flex-col items-center gap-1.5">
            <div className="w-28 h-28 sm:w-32 sm:h-32 grid grid-cols-10 grid-rows-10 border-2 border-slate-800 rounded-md overflow-hidden bg-blue-500">
              {Array.from({ length: 100 }).map((__, cIdx) => (
                <div key={cIdx} className="border-[0.5px] border-blue-300/40" />
              ))}
            </div>
            <span className="text-[11px] font-black text-slate-600 uppercase tracking-wider">1 Whole</span>
          </div>
        ))}

        {/* Fractional 10x10 Grid */}
        {showPartGrid && (
          <div className="flex flex-col items-center gap-1.5">
            <div className="w-36 h-36 sm:w-40 sm:h-40 grid grid-flow-col grid-rows-10 grid-cols-10 border-2 border-slate-800 rounded-md overflow-hidden bg-slate-50">
              {Array.from({ length: 100 }).map((_, idx) => {
                const isTenthCol = idx < shadedTenths * 10;
                const isHundredthCell = idx >= shadedTenths * 10 && idx < totalHundredths;
                const isThousandthCell = idx === totalHundredths && shadedThousandths > 0;

                if (isThousandthCell) {
                  return (
                    <div key={idx} className="border-[0.5px] border-slate-300 relative flex flex-col">
                      <div
                        className="w-full bg-teal-500"
                        style={{ height: `${shadedThousandths * 10}%` }}
                      />
                    </div>
                  );
                }

                return (
                  <div
                    key={idx}
                    className={`border-[0.5px] ${
                      isTenthCol
                        ? 'bg-blue-500 border-blue-300/40'
                        : isHundredthCell
                        ? 'bg-cyan-400 border-cyan-200/50'
                        : 'bg-white border-slate-300'
                    }`}
                  />
                );
              })}
            </div>
            <span className="text-[11px] font-black text-slate-600 uppercase tracking-wider">Fractional Part</span>
          </div>
        )}

        {/* Zoomed-in 1 Hundredth = 10 Thousandths callout */}
        {shadedThousandths > 0 && (
          <div className="flex flex-col items-center gap-1.5 p-3 bg-teal-50 rounded-2xl border border-teal-200">
            <span className="text-[10px] font-black text-teal-800 uppercase tracking-wider">
              Zoom: 1 Hundredth (10 Thousandths)
            </span>
            <div className="w-20 h-20 grid grid-rows-10 border-2 border-teal-800 rounded overflow-hidden bg-white">
              {Array.from({ length: 10 }).map((_, tIdx) => (
                <div
                  key={tIdx}
                  className={`border-b-[0.5px] last:border-b-0 border-teal-300 ${
                    tIdx < shadedThousandths ? 'bg-teal-500' : 'bg-white'
                  }`}
                />
              ))}
            </div>
            <span className="text-[11px] font-black text-teal-700">
              {shadedThousandths} / 1000
            </span>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap justify-center gap-4 text-[11px] font-bold text-slate-600">
        {wholeCount > 0 && (
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-blue-500 inline-block border border-slate-400" /> Whole / Tenth (0.1)
          </span>
        )}
        {wholeCount === 0 && (
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-blue-500 inline-block border border-slate-400" /> 1 Column = 0.1
          </span>
        )}
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-cyan-400 inline-block border border-slate-400" /> 1 Square = 0.01
        </span>
        {shadedThousandths > 0 && (
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-teal-500 inline-block border border-slate-400" /> 1 Strip = 0.001
          </span>
        )}
      </div>
    </div>
  );
}
