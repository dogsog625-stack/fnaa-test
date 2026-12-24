import React from 'react';
import { getKeeleHeatConfig, ROOM_TEMP_MIN } from '../data/cameras';

interface GameHudProps {
  night: number;
  hourLabel: string;
  battery: number;
  usageBars: number; // 1..5
  temperature: number;
  demerits: number; // 0..3 (Night 5 / custom Golden Wynce)
  showTemperature?: boolean;
  showDemerits?: boolean;
  cameraOpen: boolean;
  powerOut: boolean;
  onToggleCamera: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  night,
  hourLabel,
  battery,
  usageBars,
  temperature,
  demerits,
  showTemperature,
  showDemerits,
  cameraOpen,
  powerOut,
  onToggleCamera,
}) => {
  const displayTemperatureHud = showTemperature ?? night >= 2;
  const displayDemeritsHud = showDemerits ?? night === 5;
  const roundedBattery = Math.max(0, Math.ceil(battery));
  const heatCfg = getKeeleHeatConfig(night);
  const displayTemp = Math.min(
    heatCfg.maxTemp,
    Math.max(ROOM_TEMP_MIN, Math.floor(temperature))
  );
  const isCriticalTemp = displayTemp >= heatCfg.maxTemp;
  const usageLabel =
    usageBars <= 1
      ? 'Low'
      : usageBars === 2
      ? 'Moderate'
      : usageBars === 3
      ? 'High'
      : 'Critical';

  return (
    <>
      {/* Top-Right Shift Clock & Night Info */}
      <div className="absolute top-4 right-4 z-40 pointer-events-none">
        <div className="bg-transparent px-2 py-1 text-right">
          <div className="font-display text-3xl leading-none text-white tracking-wide drop-shadow">
            {hourLabel}
          </div>
          <div className="font-mono-tabular text-base text-slate-200 mt-0.5 drop-shadow">
            Night {night}
          </div>
        </div>
      </div>

      {/* Bottom-Left Battery Life & Power Usage Meter */}
      <div className="absolute bottom-4 left-4 z-40 bg-transparent px-2 py-1 min-w-[230px] pointer-events-none">
        <div className="flex items-baseline justify-between gap-4">
          <span className="text-base font-medium text-slate-100 drop-shadow">Battery Life</span>
          <span
            className={`font-mono-tabular text-2xl font-bold drop-shadow ${
              roundedBattery <= 15
                ? 'text-red-400'
                : roundedBattery <= 35
                ? 'text-amber-300'
                : 'text-emerald-300'
            }`}
          >
            {roundedBattery}%
          </span>
        </div>

        {/* Battery progress bar */}
        <div className="w-full h-2 bg-slate-950/35 border border-slate-300/25 rounded-xs overflow-hidden mt-1.5 mb-2.5">
          <div
            className={`h-full transition-all duration-200 ${
              roundedBattery <= 15
                ? 'bg-red-500'
                : roundedBattery <= 35
                ? 'bg-amber-400'
                : 'bg-emerald-500'
            }`}
            style={{ width: `${Math.max(0, Math.min(100, battery))}%` }}
          />
        </div>

        {/* Usage Bars + Text Status */}
        <div className="flex items-center justify-between gap-3">
          <span className="text-base text-slate-100 drop-shadow">
            Usage: <strong className="text-white">{usageLabel}</strong>
          </span>
          <div className="flex items-center gap-1" aria-label={`Power usage ${usageBars} of 5`}>
            {[1, 2, 3, 4, 5].map((bar) => {
              const active = !powerOut && bar <= usageBars;
              const barColor =
                bar <= 2
                  ? 'bg-emerald-400'
                  : bar === 3
                  ? 'bg-amber-400'
                  : 'bg-red-500';
              return (
                <span
                  key={bar}
                  className={`w-3 h-4 rounded-xs border ${
                    active ? `${barColor} border-slate-300/60` : 'bg-transparent border-slate-300/40'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Night 2+ / Custom Keele Room Temperature (°C) */}
        {displayTemperatureHud && (
          <div className="flex items-baseline justify-between gap-4 mt-1.5">
            <span className="text-base text-slate-100 drop-shadow">Temperature</span>
            <span
              className={`font-mono-tabular text-2xl font-bold drop-shadow ${
                isCriticalTemp
                  ? 'animate-temp-flash text-red-500'
                  : displayTemp >= heatCfg.warnTemp
                  ? 'text-amber-300'
                  : 'text-emerald-300'
              }`}
            >
              {displayTemp}°C
            </span>
          </div>
        )}
      </div>

      {/* Bottom-Center Camera Monitor Flip Bar */}
      {!powerOut && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-40">
          <button
            type="button"
            onClick={onToggleCamera}
            aria-label={cameraOpen ? 'Close Cameras (Space)' : 'Open Cameras (Space)'}
            title={cameraOpen ? 'Close Cameras (Space)' : 'Open Cameras (Space)'}
            className="w-[472px] h-10 px-4 rounded-[2px] border-2 border-white/85 bg-transparent hover:bg-white/10 active:scale-[0.99] flex items-center justify-center transition-all cursor-pointer shadow-[0_0_12px_rgba(0,0,0,0.65)]"
          >
            <svg
              viewBox="0 0 220 28"
              className="w-60 h-5 pointer-events-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
              aria-hidden="true"
            >
              <polygon
                points="10,2 110,9 210,2 210,7.5 110,14.5 10,7.5"
                fill="rgba(255,255,255,0.92)"
              />
              <polygon
                points="10,13.5 110,20.5 210,13.5 210,19 110,26 10,19"
                fill="rgba(255,255,255,0.92)"
              />
            </svg>
          </button>
        </div>
      )}

      {/* Bottom-Right Night 5 / Custom Golden Wynce Demerits HUD */}
      {displayDemeritsHud && (
        <div className="absolute bottom-4 right-4 z-40 flex items-center gap-2.5 px-1 py-0.5 pointer-events-none">
          <span className="text-base text-slate-100 drop-shadow">
            <strong className="text-white tracking-wider">DEMERITS:</strong>
          </span>
          <div className="flex items-center gap-1" aria-label={`Demerits ${demerits} of 3`}>
            {[1, 2, 3].map((bar) => {
              const active = bar <= demerits;
              const barColor =
                bar === 1
                  ? 'bg-yellow-400'
                  : bar === 2
                  ? 'bg-orange-500'
                  : 'bg-red-500';
              return (
                <span
                  key={bar}
                  className={`w-3 h-4 rounded-xs border ${
                    active ? `${barColor} border-slate-300/60` : 'bg-transparent border-slate-300/40'
                  }`}
                />
              );
            })}
          </div>
        </div>
      )}
    </>
  );
};
