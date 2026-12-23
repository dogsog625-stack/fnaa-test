import React, { useEffect, useId, useRef, useState } from 'react';
import { CAMERAS } from '../data/cameras';
import {
  computeMovementStaticIntensity,
  drawCctvStaticFrame,
} from '../hooks/useCctvMovementStatic';
import type { AnimatronicState, CameraId } from '../types/game';
import { CameraRoomScene } from './CameraRoomScene';
import { CylindricalStage } from './CylindricalStage';

interface CameraMonitorProps {
  night: number;
  activeCamera: CameraId;
  onSelectCamera: (cam: CameraId) => void;
  animatronics: AnimatronicState[];
  curveStrength: number;
  horizontalFov: number;
  movementStaticUntilByCameraRef?: React.MutableRefObject<Record<string, number>>;
  cheongCamera?: CameraId | null;
  showFuntimeNg?: boolean;
  showCam9?: boolean;
}

export const CameraMonitor: React.FC<CameraMonitorProps> = ({
  night,
  activeCamera,
  onSelectCamera,
  animatronics,
  curveStrength,
  horizontalFov,
  movementStaticUntilByCameraRef,
  cheongCamera = null,
  showFuntimeNg = true,
  showCam9 = false,
}) => {
  const uid = useId();
  const grainFilterId = `cam-film-grain-${uid}`;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeCameraRef = useRef<CameraId>(activeCamera);
  const staticBurstRef = useRef<boolean>(true);
  const movementStaticRef = useRef(movementStaticUntilByCameraRef);
  const noiseSeedRef = useRef<number>(0x51a7c3d1);

  activeCameraRef.current = activeCamera;
  movementStaticRef.current = movementStaticUntilByCameraRef;

  const [staticBurst, setStaticBurst] = useState(true);
  const [camSweep, setCamSweep] = useState(0); // -1 .. +1 automatic CCTV pan sweep
  const visibleCameras = CAMERAS.filter(
    (c) => (c.minNight ?? 1) <= night && (c.id !== 'CAM_9' || showCam9)
  );
  const currentCam = visibleCameras.find((c) => c.id === activeCamera) ?? visibleCameras[0];
  const presentAnimatronics = animatronics.filter((a) => a.location === activeCamera);

  staticBurstRef.current = staticBurst;

  // Brief CRT static surge when switching cameras
  useEffect(() => {
    setStaticBurst(true);
    const t = window.setTimeout(() => setStaticBurst(false), 180);
    return () => window.clearTimeout(t);
  }, [activeCamera]);

  // Single persistent CCTV static canvas (idle grain, switch burst, and 1000ms movement static)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const imgData = ctx.createImageData(canvas.width, canvas.height);
    let rafId = 0;
    let lastDraw = 0;

    const renderNoise = (now: number) => {
      if (now - lastDraw >= 32) {
        lastDraw = now;
        const staticUntil =
          movementStaticRef.current?.current[activeCameraRef.current];
        const movementIntensity = computeMovementStaticIntensity(staticUntil, now);

        drawCctvStaticFrame(ctx, imgData, noiseSeedRef, {
          baseGrainAlpha: 18,
          switchBurstAlpha: staticBurstRef.current ? 0.85 : 0,
          movementIntensity,
        });
      }
      rafId = requestAnimationFrame(renderNoise);
    };
    rafId = requestAnimationFrame(renderNoise);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Smooth FNAF-style automated horizontal CCTV pan sweep across all 7 cameras
  useEffect(() => {
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      // Smooth sine wave with slight dwell near extremes
      const raw = Math.sin(t * 0.55);
      const shaped = Math.max(-1, Math.min(1, raw * 1.15));
      setCamSweep(shaped);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const camTranslatePercent = -((camSweep + 1) / 2) * 15.25; // maps 118% stage across viewport
  const isCam9 = activeCamera === 'CAM_9';

  return (
    <div className="relative w-full h-full bg-black overflow-hidden select-none border-8 border-slate-900">
      {/* Live Camera Room Scene with Cylindrical 2.5D Perspective Projection */}
      <div className="relative w-full h-full overflow-hidden">
        <CylindricalStage
          curveStrength={curveStrength}
          horizontalFov={horizontalFov}
          interactive={false}
        >
          <div
            className="relative -top-[2px] h-[calc(100%+4px)] will-change-transform"
            style={{
              left: '-2px',
              width: 'calc(118% + 6px)',
              transform: `translate3d(${camTranslatePercent}%, 0, 0)`,
            }}
          >
            <CameraRoomScene
              cameraId={activeCamera}
              animatronics={presentAnimatronics}
              showCheong={cheongCamera === activeCamera}
              showFuntimeNg={showFuntimeNg}
              night={night}
            />
          </div>
        </CylindricalStage>

        {/* Subtle Damp Lens Condensation Droplets */}
        {!isCam9 && (
          <div className="absolute -inset-[2px] pointer-events-none opacity-45">
            <span className="absolute top-[12%] right-[14%] w-2.5 h-3.5 rounded-full bg-cyan-100/20 border border-cyan-100/30" />
            <span className="absolute top-[18%] right-[11%] w-1.5 h-2 rounded-full bg-cyan-100/20 border border-cyan-100/25" />
            <span className="absolute bottom-[28%] left-[9%] w-2 h-3 rounded-full bg-cyan-100/20 border border-cyan-100/25" />
          </div>
        )}

        {/* Pre-Rendered Security Camera Film Grain Overlay */}
        <svg
          className="pointer-events-none absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] opacity-[0.09] mix-blend-overlay"
          aria-hidden="true"
        >
          <filter id={grainFilterId}>
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.86"
              numOctaves="2"
              stitchTiles="stitch"
            />
          </filter>
          <rect width="100%" height="100%" filter={`url(#${grainFilterId})`} />
        </svg>

        {/* CRT Camera Tint, Deep Edge Vignette & Scanlines */}
        {!isCam9 && (
          <>
            <div className="absolute -inset-[2px] bg-emerald-950/15 pointer-events-none" />
            <div
              className="absolute -inset-[2px] pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse 76% 74% at 50% 50%, transparent 40%, rgba(2, 6, 9, 0.48) 74%, rgba(0, 0, 0, 0.88) 100%)',
              }}
            />
          </>
        )}
        <div className="crt-scanlines absolute -inset-[2px] pointer-events-none" />
        <canvas
          ref={canvasRef}
          width={320}
          height={180}
          className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] pointer-events-none"
        />
      </div>

      {/* Top-Left Live Recording Telemetry */}
      <div className="absolute top-3 left-3 px-2 py-1 z-20 flex flex-col gap-1 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
        <div className="flex items-center gap-2.5">
          <span className="w-3.5 h-3.5 rounded-full bg-red-600 animate-pulse" />
          <span className="font-mono-tabular text-[28px] leading-none font-bold text-white tracking-wider">
            REC · {currentCam.code}
          </span>
        </div>
        <span className="font-display text-4xl text-emerald-200 tracking-wide leading-tight">
          {currentCam.name}
        </span>
      </div>

      {/* Bottom-Right Interactive 7-Camera Facility Map */}
      <div className="absolute bottom-16 right-6 z-30 w-[435px] bg-transparent p-3.5">
        <div className="relative w-full h-[272px] bg-transparent overflow-hidden">
          {/* Facility Blueprint Lines */}
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 w-full h-full stroke-slate-200/75 fill-none"
            strokeWidth="1.15"
          >
            {/* Main Stage + Island Hall */}
            <rect x="30" y="5" width="40" height="16" />
            <rect x="26" y="25" width="48" height="26" />
            {/* CAM 9 (???) branching out to the right of CAM 1B (1/10 flip-up chance) */}
            {showCam9 && <rect x="77" y="23" width="18" height="18" />}
            {/* Utility Closet */}
            <rect x="5" y="45" width="18" height="22" />
            {/* Keele's Room (Night 2+, directly horizontally opposite CAM 3) */}
            {night >= 2 && <rect x="77" y="45" width="18" height="22" />}
            {/* West Hall */}
            <rect x="20" y="56" width="16" height="36" />
            {/* East Hall */}
            <rect x="64" y="56" width="16" height="36" />
            {/* Security Office */}
            <rect x="40" y="76" width="20" height="18" stroke="#10b981" strokeWidth="1.4" />
            {/* Connectors */}
            <line x1="50" y1="21" x2="50" y2="25" />
            {showCam9 && <line x1="74" y1="32" x2="77" y2="32" />}
            <line x1="23" y1="56" x2="26" y2="56" />
            {night >= 2 && <line x1="74" y1="56" x2="77" y2="56" />}
            <line x1="36" y1="84" x2="40" y2="84" />
            <line x1="60" y1="84" x2="64" y2="84" />
          </svg>

          {/* YOU (Office Marker) */}
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 bg-transparent border border-emerald-400 rounded-xs text-sm font-mono-tabular font-bold text-emerald-300"
            style={{ left: '50%', top: '85%' }}
          >
            YOU
          </div>

          {/* Clickable Camera Buttons */}
          {visibleCameras.map((cam, idx) => {
            const isSelected = cam.id === activeCamera;
            return (
              <button
                key={cam.id}
                type="button"
                onClick={() => onSelectCamera(cam.id)}
                style={{ left: `${cam.mapX}%`, top: `${cam.mapY}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-0.5 rounded-xs border text-base font-mono-tabular font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-500 border-white text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.75)] z-10'
                    : 'bg-slate-950/35 border-slate-300/60 text-slate-100 hover:bg-slate-800/60'
                }`}
                title={`${cam.code}: ${cam.name}`}
              >
                {idx + 1}. {cam.code.replace('CAM ', '')}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
