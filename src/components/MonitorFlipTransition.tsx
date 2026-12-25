import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

export type MonitorFlipPhase = 'idle' | 'opening' | 'closing';

export const MONITOR_FLIP_UP_MS = 220;
export const MONITOR_FLIP_DOWN_MS = 180;

interface MonitorFlipState {
  phase: MonitorFlipPhase;
  runId: number;
  showCameraFeed: boolean;
}

/**
 * Drives the FNaF 1-style 3D tablet flip-up (0.22s) / flip-down (0.18s) transition
 * purely visually without pausing game clocks, power drain, or animatronic AI timers.
 */
export function useMonitorFlipTransition(
  cameraOpen: boolean,
  active: boolean
): MonitorFlipState {
  const prevOpenRef = useRef(cameraOpen);
  const timerRef = useRef<number | null>(null);
  const [phase, setPhase] = useState<MonitorFlipPhase>('idle');
  const [settledOpen, setSettledOpen] = useState(cameraOpen);
  const [runId, setRunId] = useState(0);

  useLayoutEffect(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (!active) {
      prevOpenRef.current = cameraOpen;
      setPhase('idle');
      setSettledOpen(cameraOpen);
      return;
    }

    const wasOpen = prevOpenRef.current;
    prevOpenRef.current = cameraOpen;

    if (cameraOpen && !wasOpen) {
      // Flip-up: keep feed hidden until tablet finishes locking into place at 220ms
      setSettledOpen(false);
      setPhase('opening');
      setRunId((id) => id + 1);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setSettledOpen(true);
        setPhase('idle');
      }, MONITOR_FLIP_UP_MS);
    } else if (!cameraOpen && wasOpen) {
      // Flip-down: hide feed immediately and animate tablet back past bottom edge over 180ms
      setSettledOpen(false);
      setPhase('closing');
      setRunId((id) => id + 1);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setPhase('idle');
      }, MONITOR_FLIP_DOWN_MS);
    }
  }, [cameraOpen, active]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const showCameraFeed = active && cameraOpen && settledOpen && phase === 'idle';
  const effectivePhase: MonitorFlipPhase = !active
    ? 'idle'
    : cameraOpen && !settledOpen
      ? 'opening'
      : phase;

  return {
    phase: effectivePhase,
    runId,
    showCameraFeed,
  };
}

interface MonitorFlipOverlayProps {
  phase: MonitorFlipPhase;
  runId: number;
}

/**
 * Dark metallic handheld camera tablet animated via CSS 3D transforms from the bottom edge,
 * featuring thick dark gray bezels, rounded inner screen corners, faint glass reflection,
 * and a brief white/gray static flash right as it locks open or snaps closed.
 */
export const MonitorFlipOverlay: React.FC<MonitorFlipOverlayProps> = ({
  phase,
  runId,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (phase === 'idle') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const imgData = ctx.createImageData(w, h);
    let seed = ((Math.floor(Math.random() * 0xffffffff) || 0x85ebca6b) ^ (runId * 2654435761)) >>> 0;

    const drawNoise = () => {
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        seed ^= seed << 13;
        seed ^= seed >>> 17;
        seed ^= seed << 5;
        const v = 135 + ((seed >>> 24) & 120); // bright white/gray CRT burst
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = v;
        data[i + 3] = 255;
      }
      ctx.putImageData(imgData, 0, 0);

      // Horizontal CRT static tear bars
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      const barY = ((seed >>> 10) % h);
      ctx.fillRect(0, barY, w, 3);
      ctx.fillStyle = 'rgba(215,220,230,0.45)';
      ctx.fillRect(0, (barY + 26) % h, w, 2);
    };

    drawNoise();
    const id = window.setInterval(drawNoise, 36);
    return () => window.clearInterval(id);
  }, [phase, runId]);

  if (phase === 'idle') return null;

  const isOpening = phase === 'opening';

  return (
    <div
      key={`${phase}-${runId}`}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[35] overflow-hidden select-none"
    >
      <div
        className={`w-full h-full will-change-transform ${
          isOpening ? 'animate-monitor-flip-up' : 'animate-monitor-flip-down'
        }`}
        style={{
          transformOrigin: 'bottom center',
        }}
      >
        {/* Outer Thick Dark Metallic Tablet Chassis & Bezel */}
        <div
          className="relative w-full h-full p-[22px] sm:p-[28px] md:p-[34px] flex flex-col shadow-[0_-18px_48px_rgba(0,0,0,0.95)]"
          style={{
            background:
              'linear-gradient(155deg, #3a3f46 0%, #23272d 28%, #15181c 62%, #24282f 100%)',
            borderTop: '3px solid #59606b',
            borderLeft: '2px solid #404650',
            borderRight: '2px solid #101215',
            boxShadow:
              'inset 0 2px 3px rgba(255,255,255,0.16), inset 0 -6px 14px rgba(0,0,0,0.82), 0 -10px 42px rgba(0,0,0,0.92)',
          }}
        >
          {/* Corner Metallic Screws / Rivets */}
          <span className="absolute top-3 left-3 w-2.5 h-2.5 rounded-full bg-[#101216] border border-slate-500/45 shadow-inner" />
          <span className="absolute top-3 right-3 w-2.5 h-2.5 rounded-full bg-[#101216] border border-slate-500/45 shadow-inner" />
          <span className="absolute bottom-3 left-3 w-2.5 h-2.5 rounded-full bg-[#101216] border border-slate-500/45 shadow-inner" />
          <span className="absolute bottom-3 right-3 w-2.5 h-2.5 rounded-full bg-[#101216] border border-slate-500/45 shadow-inner" />

          {/* Top Bezel Camera Sensor / Speaker Slot + Power LED */}
          <div className="absolute top-[10px] left-1/2 -translate-x-1/2 flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-red-500/80 shadow-[0_0_6px_rgba(239,68,68,0.8)]" />
            <span className="w-16 h-1.5 rounded-full bg-[#0b0d10] border border-slate-600/35" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#0a0c0f] border border-slate-500/40" />
          </div>

          {/* Inner Recessed Screen with Rounded Corners */}
          <div
            className="relative flex-1 rounded-2xl overflow-hidden bg-[#060709]"
            style={{
              border: '3px solid #0b0d10',
              boxShadow:
                'inset 0 0 28px rgba(0,0,0,0.95), 0 0 0 1px rgba(148,163,184,0.18)',
            }}
          >
            {/* Dark Standby Screen Base Tint */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 75% 70% at 50% 45%, #191d23 0%, #090b0e 65%, #020304 100%)',
              }}
            />

            {/* White/Gray CRT Static Flash Burst */}
            <div
              className={`absolute inset-0 ${
                isOpening
                  ? 'animate-monitor-static-lock'
                  : 'animate-monitor-static-exit'
              }`}
            >
              <canvas
                ref={canvasRef}
                width={160}
                height={90}
                className="w-full h-full object-cover"
                style={{ imageRendering: 'pixelated' }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(255,255,255,0.28) 0%, rgba(226,232,240,0.18) 50%, rgba(255,255,255,0.28) 100%)',
                }}
              />
            </div>

            {/* Subtle CRT Scanlines on Tablet Glass */}
            <div
              className="absolute inset-0 opacity-45"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(to bottom, rgba(0,0,0,0.5) 0px, rgba(0,0,0,0.5) 1px, transparent 1px, transparent 3px)',
              }}
            />

            {/* Faint Angled Glass Reflection */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(122deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.03) 22%, transparent 40%, transparent 68%, rgba(255,255,255,0.035) 86%, transparent 100%)',
              }}
            />

            {/* Inner Corner Glass Vignette */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 84% 80% at 50% 50%, transparent 52%, rgba(0,0,0,0.72) 100%)',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
