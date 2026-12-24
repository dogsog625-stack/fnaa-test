import React, { useEffect, useId, useRef, useState } from 'react';
import { CylindricalStage } from '../components/CylindricalStage';
import {
  DEFAULT_CURVE_STRENGTH,
  DEFAULT_HORIZONTAL_FOV,
} from '../data/cameras';
import {
  computeMovementStaticIntensity,
  drawCctvStaticFrame,
} from '../hooks/useCctvMovementStatic';
import { night6Audio } from './night6Audio';
import { Night6CameraRoomScene } from './Night6CameraRoomScene';
import {
  NIGHT6_CAMERAS,
  PHONE_REPAIR_SECONDS,
  WITHERED_CHEONG_CAM_SRC,
  type Night6CameraId,
  type Night6CheongState,
  type Night6KeeleState,
  type Night6PhoneState,
  type Night6ThreatState,
} from './types';

interface Night6CctvOverlayProps {
  activeCamera: Night6CameraId;
  phones: Record<Night6CameraId, Night6PhoneState>;
  threats: Night6ThreatState[];
  keele: Night6KeeleState;
  cheong: Night6CheongState;
  onSelectCamera: (id: Night6CameraId) => void;
  onRingPhone: (id: Night6CameraId) => void;
  onRepairPhone: (id: Night6CameraId) => void;
  staticBurstAlpha: number;
  movementStaticUntilByCameraRef?: React.MutableRefObject<Record<string, number>>;
  shadowWynceVariant?: 0 | 1 | null;
  onShadowWyncePosterClick?: () => void;
}

export const Night6CctvOverlay: React.FC<Night6CctvOverlayProps> = ({
  activeCamera,
  phones,
  threats,
  keele,
  cheong,
  onSelectCamera,
  onRingPhone,
  onRepairPhone,
  staticBurstAlpha,
  movementStaticUntilByCameraRef,
  shadowWynceVariant = null,
  onShadowWyncePosterClick,
}) => {
  const uid = useId();
  const grainFilterId = `n6-cam-film-grain-${uid}`;
  const staticCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cheongFeedCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const glitchOverlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cheongImgRef = useRef<HTMLImageElement | null>(null);
  const activeCameraRef = useRef<Night6CameraId>(activeCamera);
  const cheongRef = useRef<Night6CheongState>(cheong);
  const staticBurstAlphaRef = useRef<number>(staticBurstAlpha);
  const movementStaticRef = useRef(movementStaticUntilByCameraRef);
  const noiseSeedRef = useRef<number>(0x7f4a7c15);

  activeCameraRef.current = activeCamera;
  cheongRef.current = cheong;
  staticBurstAlphaRef.current = staticBurstAlpha;
  movementStaticRef.current = movementStaticUntilByCameraRef;

  const [camSweep, setCamSweep] = useState(0);
  const [rebootDots, setRebootDots] = useState<1 | 2 | 3>(1);

  const activeMeta =
    NIGHT6_CAMERAS.find((c) => c.id === activeCamera) ?? NIGHT6_CAMERAS[0];
  const activePhone = phones[activeCamera];
  const presentThreats = threats.filter((t) => t.node === activeCamera);
  const isAnyPhoneCueing = NIGHT6_CAMERAS.some((c) => phones[c.id].cueing);
  const isLockedOut = cheong.phase === 'LOCKED_OUT';
  const isGlitching = isLockedOut && cheong.glitchActive;
  const isRebooting = isLockedOut && !cheong.glitchActive;
  const isCheongVisible =
    (cheong.phase === 'SPOTTED' && cheong.room === activeCamera) ||
    (isGlitching && cheong.room === activeCamera);

  // Animate ellipsis ("." -> ".." -> "...") while system is rebooting
  useEffect(() => {
    if (!isRebooting) {
      setRebootDots(1);
      return;
    }
    const id = window.setInterval(() => {
      setRebootDots((prev) => (prev === 1 ? 2 : prev === 2 ? 3 : 1));
    }, 360);
    return () => window.clearInterval(id);
  }, [isRebooting]);

  // Smooth FNaF/FNaC-style automated horizontal CCTV pan sweep
  useEffect(() => {
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const raw = Math.sin(t * 0.55);
      const shaped = Math.max(-1, Math.min(1, raw * 1.15));
      setCamSweep(shaped);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Single persistent CCTV static canvas (idle grain, switch burst, and 1000ms movement static)
  useEffect(() => {
    const canvas = staticCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const imgData = ctx.createImageData(canvas.width, canvas.height);
    let rafId = 0;
    let lastDraw = 0;
    let staticSfxOn = false;
    let clearedForReboot = false;

    const renderGrain = (now: number) => {
      const cheongState = cheongRef.current;
      const lockedOut = cheongState.phase === 'LOCKED_OUT';
      const rebooting = lockedOut && !cheongState.glitchActive;
      const staticUntil =
        movementStaticRef.current?.current[activeCameraRef.current];
      const movementIntensity = lockedOut
        ? 0
        : computeMovementStaticIntensity(staticUntil, now);
      const shouldPlayStaticSfx = lockedOut ? false : movementIntensity > 0.01;
      if (shouldPlayStaticSfx !== staticSfxOn) {
        staticSfxOn = shouldPlayStaticSfx;
        night6Audio.setMovementStaticActive(shouldPlayStaticSfx);
      }

      if (rebooting) {
        if (!clearedForReboot) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          clearedForReboot = true;
        }
      } else {
        clearedForReboot = false;
        if (now - lastDraw >= 32) {
          lastDraw = now;

          drawCctvStaticFrame(ctx, imgData, noiseSeedRef, {
            baseGrainAlpha: 20,
            switchBurstAlpha: staticBurstAlphaRef.current,
            movementIntensity,
          });
        }
      }
      rafId = requestAnimationFrame(renderGrain);
    };

    rafId = requestAnimationFrame(renderGrain);
    return () => {
      cancelAnimationFrame(rafId);
      if (staticSfxOn) {
        night6Audio.setMovementStaticActive(false);
      }
    };
  }, []);

  // Preload Cheong camera asset for instant torn-frame canvas slicing during glitch
  useEffect(() => {
    if (typeof Image === 'undefined') return;
    const img = new Image();
    img.src = WITHERED_CHEONG_CAM_SRC;
    cheongImgRef.current = img;
  }, []);

  // Abrasive Withered Cheong corruption pass: sheared RGB face slices + vertical purple bars (no error popup)
  useEffect(() => {
    if (!isGlitching) return;
    const feedCanvas = cheongFeedCanvasRef.current;
    const barCanvas = glitchOverlayCanvasRef.current;
    const feedCtx = feedCanvas?.getContext('2d') ?? null;
    const barCtx = barCanvas?.getContext('2d') ?? null;
    if (!feedCanvas || !barCanvas || !feedCtx || !barCtx) return;

    let rafId = 0;
    let lastStep = 0;

    const drawGlitchFrame = (now: number) => {
      if (now - lastStep >= 34) {
        lastStep = now;
        const fw = feedCanvas.width;
        const fh = feedCanvas.height;
        const img = cheongImgRef.current;

        // 1) Shredded, over-driven Cheong face with horizontal block tears & green/cyan RGB split
        feedCtx.clearRect(0, 0, fw, fh);
        feedCtx.fillStyle = '#040206';
        feedCtx.fillRect(0, 0, fw, fh);

        if (img && img.complete && img.naturalWidth > 0) {
          const iw = img.naturalWidth;
          const ih = img.naturalHeight;

          // Base blown-out contrast pass in horizontal torn bands
          let y = 0;
          while (y < fh) {
            const bandH = 3 + Math.floor(Math.random() * 11);
            const sliceH = Math.min(bandH, fh - y);
            const sy = Math.max(
              0,
              Math.min(ih - 4, Math.floor((y / fh) * ih + (Math.random() - 0.5) * 26))
            );
            const sh = Math.max(2, Math.min(ih - sy, Math.floor((sliceH / fh) * ih)));
            const heavyTear = Math.random() < 0.42;
            const dx = heavyTear
              ? (Math.random() - 0.5) * 58
              : (Math.random() - 0.5) * 14;

            feedCtx.save();
            feedCtx.filter =
              Math.random() < 0.55
                ? 'brightness(2.35) contrast(1.9) saturate(0.45)'
                : 'brightness(1.55) contrast(2.1) saturate(0.6)';
            feedCtx.drawImage(img, 0, sy, iw, sh, dx, y, fw, sliceH);
            feedCtx.restore();

            // Toxic green & cyan chromatic edge tears along displaced blocks
            if (heavyTear || Math.random() < 0.35) {
              const splitDx = dx + (Math.random() < 0.5 ? -10 : 12);
              feedCtx.save();
              feedCtx.globalCompositeOperation = 'screen';
              feedCtx.globalAlpha = 0.52;
              feedCtx.filter = 'brightness(2.1) contrast(2.2) hue-rotate(85deg) saturate(3)';
              feedCtx.drawImage(img, 0, sy, iw, sh, splitDx, y, fw, sliceH);
              feedCtx.restore();
            }

            // Icy pale cyan highlight wash across mid/upper mask rips
            if (Math.random() < 0.24) {
              feedCtx.fillStyle = `rgba(175, 228, 255, ${(0.12 + Math.random() * 0.22).toFixed(2)})`;
              feedCtx.fillRect(
                Math.max(0, dx + Math.random() * 60),
                y,
                32 + Math.random() * 130,
                sliceH
              );
            }

            y += sliceH;
          }
        }

        // 2) Full-screen vertical purple corrupted bars + green/cyan blocks + static snow over feed & mini-map
        const bw = barCanvas.width;
        const bh = barCanvas.height;
        barCtx.clearRect(0, 0, bw, bh);

        const palette = [
          'rgba(255, 42, 238, 0.72)',
          'rgba(217, 46, 224, 0.64)',
          'rgba(178, 24, 210, 0.56)',
          'rgba(116, 20, 162, 0.52)',
          'rgba(255, 110, 248, 0.68)',
          'rgba(78, 12, 114, 0.46)',
        ];

        let x = 0;
        while (x < bw) {
          const colW = 5 + Math.floor(Math.random() * 11);
          const drawCol = Math.random() < 0.62;
          if (drawCol) {
            let cy = 0;
            while (cy < bh) {
              const segH = 4 + Math.floor(Math.random() * 13);
              if (Math.random() < 0.78) {
                const segX = x + Math.round((Math.random() - 0.5) * 3);
                barCtx.fillStyle = palette[Math.floor(Math.random() * palette.length)];
                barCtx.fillRect(segX, cy, colW, segH);
              } else if (Math.random() < 0.35) {
                barCtx.fillStyle = 'rgba(0, 0, 0, 0.42)';
                barCtx.fillRect(x, cy, colW, segH);
              }
              cy += segH;
            }
          }
          x += colW + (Math.random() < 0.45 ? 3 + Math.floor(Math.random() * 7) : 0);
        }

        // Green, cyan & magenta horizontal chromatic artifact chunks (including over mini-map)
        const blockCount = 24 + Math.floor(Math.random() * 16);
        for (let i = 0; i < blockCount; i++) {
          const gx = Math.floor(Math.random() * bw);
          const gy = Math.floor(Math.random() * bh);
          const gw = 6 + Math.floor(Math.random() * 34);
          const gh = 2 + Math.floor(Math.random() * 7);
          const roll = Math.random();
          if (roll < 0.52) {
            barCtx.fillStyle = `rgba(38, 232, 86, ${(0.35 + Math.random() * 0.4).toFixed(2)})`;
          } else if (roll < 0.78) {
            barCtx.fillStyle = `rgba(56, 210, 248, ${(0.3 + Math.random() * 0.35).toFixed(2)})`;
          } else {
            barCtx.fillStyle = `rgba(248, 250, 252, ${(0.28 + Math.random() * 0.35).toFixed(2)})`;
          }
          barCtx.fillRect(gx, gy, gw, gh);
        }

        // Crisp white/grey static speckles & thin horizontal tear streaks
        barCtx.fillStyle = 'rgba(248, 250, 252, 0.72)';
        for (let s = 0; s < 110; s++) {
          barCtx.fillRect(
            Math.floor(Math.random() * bw),
            Math.floor(Math.random() * bh),
            1 + (Math.random() < 0.25 ? 1 : 0),
            1
          );
        }
        for (let t = 0; t < 6; t++) {
          const ty = Math.floor(Math.random() * bh);
          barCtx.fillStyle =
            Math.random() < 0.5
              ? 'rgba(255, 85, 245, 0.48)'
              : 'rgba(226, 232, 240, 0.45)';
          barCtx.fillRect(0, ty, bw, 1 + Math.floor(Math.random() * 2));
        }
      }
      rafId = requestAnimationFrame(drawGlitchFrame);
    };

    rafId = requestAnimationFrame(drawGlitchFrame);
    return () => cancelAnimationFrame(rafId);
  }, [isGlitching]);

  const camTranslatePercent = -((camSweep + 1) / 2) * 15.25; // maps 118% stage across viewport

  return (
    <div className="absolute -inset-[2px] z-20 bg-black select-none overflow-hidden border-8 border-slate-900">
      {/* 2D Vector Geometry Camera Room Feed Wrapped in Cylindrical 2.5D Projection */}
      <div className="relative w-full h-full overflow-hidden bg-black">
        {!isRebooting && (
          <>
            <div
              className={`relative w-full h-full ${
                isGlitching ? 'animate-n6-cheong-glitch' : ''
              }`}
            >
              {isCheongVisible ? (
                /* Withered Cheong Hijacks the Entire Camera Feed with the JPG (and torn canvas while glitching) */
                <div className="relative w-full h-full bg-black pointer-events-none select-none overflow-hidden">
                  <img
                    src={WITHERED_CHEONG_CAM_SRC}
                    alt="Withered Cheong"
                    draggable={false}
                    className="w-full h-full object-fill pointer-events-none select-none"
                  />
                  {isGlitching && (
                    <canvas
                      ref={cheongFeedCanvasRef}
                      width={320}
                      height={180}
                      style={{ imageRendering: 'pixelated' }}
                      className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] pointer-events-none"
                    />
                  )}
                </div>
              ) : (
                <CylindricalStage
                  curveStrength={DEFAULT_CURVE_STRENGTH}
                  horizontalFov={DEFAULT_HORIZONTAL_FOV}
                  interactive={activeCamera === 'CAM_014' && !isLockedOut}
                >
                  <div
                    className="relative -top-[2px] h-[calc(100%+4px)] will-change-transform"
                    style={{
                      left: '-2px',
                      width: 'calc(118% + 6px)',
                      transform: `translate3d(${camTranslatePercent}%, 0, 0)`,
                      filter: 'saturate(0.25) contrast(1.14) brightness(1.16)',
                    }}
                  >
                    <Night6CameraRoomScene
                      cameraId={activeCamera}
                      threats={presentThreats}
                      keele={keele}
                      phoneRinging={activePhone.cueing || activePhone.ringFlashRemaining > 0}
                      shadowWynceVariant={shadowWynceVariant}
                      onShadowWyncePosterClick={
                        !isLockedOut ? onShadowWyncePosterClick : undefined
                      }
                    />
                  </div>
                </CylindricalStage>
              )}
            </div>

            {/* Subtle Film Grain Filter */}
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

            {/* Vignette & CRT Scanlines */}
            <div
              className="absolute -inset-[2px] pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse 76% 74% at 50% 50%, transparent 42%, rgba(2, 4, 8, 0.44) 76%, rgba(0, 0, 0, 0.86) 100%)',
              }}
            />
            <div className="crt-scanlines absolute -inset-[2px] pointer-events-none" />
          </>
        )}

        {/* Live HTML5 Canvas Static Overlay (hidden and cleared during reboot so zero edge bleed occurs) */}
        <canvas
          ref={staticCanvasRef}
          width={320}
          height={180}
          className={
            isRebooting
              ? 'hidden'
              : 'absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] pointer-events-none'
          }
        />

        {!isRebooting && (
          <>
            {/* Camera Switch Static Flash */}
            {staticBurstAlpha > 0.02 && (
              <div
                className="absolute -inset-[2px] bg-slate-200 pointer-events-none"
                style={{ opacity: staticBurstAlpha * 0.48 }}
              />
            )}

            {/* Cracked Monitor Glass Overlay (bottom-left fracture) */}
            <svg
              viewBox="0 0 1280 720"
              preserveAspectRatio="none"
              className={`absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] pointer-events-none ${
                isGlitching ? 'animate-n6-cheong-glitch' : ''
              }`}
              aria-hidden="true"
            >
              <g
                fill="none"
                stroke="rgba(226, 232, 240, 0.58)"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {/* Central crater ring */}
                <polygon
                  points="154,578 164,571 178,571 184,578 176,586 160,586"
                  strokeWidth="1.25"
                />
                <polygon
                  points="145,578 161,563 185,563 195,576 184,594 155,594"
                  strokeWidth="1.15"
                />
                <line x1="164" y1="571" x2="161" y2="563" strokeWidth="1.05" />
                <line x1="178" y1="571" x2="185" y2="563" strokeWidth="1.05" />
                <line x1="184" y1="578" x2="195" y2="576" strokeWidth="1.05" />
                <line x1="176" y1="586" x2="184" y2="594" strokeWidth="1.05" />
                <line x1="160" y1="586" x2="155" y2="594" strokeWidth="1.05" />
                <line x1="154" y1="578" x2="145" y2="578" strokeWidth="1.05" />

                {/* Clean radial fractures */}
                <polyline points="145,578 98,556 0,504" strokeWidth="1.25" />
                <polyline points="161,563 148,538 139,518" strokeWidth="1.05" />
                <polyline points="185,563 211,546 250,532" strokeWidth="1.15" />
                <polyline points="195,576 232,606 270,664 268,720" strokeWidth="1.2" />
                <polyline points="184,594 191,636 205,720" strokeWidth="1.3" />
                <polyline points="155,594 128,638 98,720" strokeWidth="1.25" />
              </g>
            </svg>
          </>
        )}

        {/* Complete Black Reboot Screen covering full -inset-[2px] bounds (zero static or edge bleed) */}
        {isRebooting && (
          <div className="absolute -inset-[2px] z-40 bg-black flex flex-col items-center justify-center gap-6 pointer-events-none select-none">
            <div className="font-mono text-3xl sm:text-4xl font-bold tracking-[0.22em] text-red-500">
              SYSTEM ERROR
            </div>
            <div className="font-mono text-lg sm:text-xl font-bold tracking-[0.2em] text-slate-200">
              REBOOTING
              <span className="inline-block w-[3ch] text-left">
                {'.'.repeat(rebootDots)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Top-Left Live Feed Header */}
      {!isRebooting && (
        <div className="absolute top-4 left-4 z-30 pointer-events-none flex flex-col gap-1">
          <div className="flex items-center gap-3">
            <span className="inline-block w-3.5 h-3.5 rounded-full bg-red-500 animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.85)]" />
            <span className="font-mono text-[28px] leading-none font-bold tracking-widest text-slate-100 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
              {activeMeta.code.toUpperCase()} — {activeMeta.name.toUpperCase()}
            </span>
          </div>
        </div>
      )}

      {/* Bottom-Right FNaC 2 Wireframe Mini-Map (Transparent Background) */}
      {!isRebooting && (
      <div
        className={`absolute bottom-16 right-4 z-30 pointer-events-auto w-[460px] aspect-[10/8] p-2 ${
          isGlitching ? 'animate-n6-cheong-glitch' : ''
        }`}
      >
        <svg
          viewBox="0 0 400 320"
          className="w-full h-full"
          aria-label="Night 6 Archive Floorplan"
        >
          {/* Rooms & Corridors Wireframe Geometry */}
          <g fill="none" stroke="#f1f5f9" strokeWidth="2">
            <rect x="78" y="18" width="112" height="44" />
            <rect x="206" y="18" width="134" height="44" />
            <rect x="190" y="34" width="16" height="12" />

            <polygon points="78,76 154,76 154,96 108,96 108,128 78,128" />
            <rect x="122" y="106" width="32" height="58" />
            <rect x="44" y="144" width="70" height="48" />
            <rect x="44" y="210" width="112" height="86" />

            <polygon points="172,76 292,76 292,248 264,248 264,296 200,296 200,248 172,248" />

            <rect x="308" y="76" width="54" height="24" />
            <rect x="308" y="114" width="76" height="58" />
            <rect x="308" y="196" width="28" height="68" />
            <polygon points="348,192 384,192 384,234 374,234 374,292 348,292" />

            <rect x="86" y="62" width="14" height="14" />
            <rect x="322" y="62" width="14" height="14" />
            <rect x="154" y="82" width="18" height="10" />
            <rect x="292" y="82" width="16" height="10" />
            <rect x="108" y="118" width="14" height="10" />
            <rect x="154" y="138" width="18" height="10" />
            <rect x="292" y="138" width="16" height="10" />
            <rect x="342" y="100" width="12" height="14" />
            <rect x="64" y="192" width="14" height="18" />
            <rect x="156" y="226" width="16" height="12" />
            <rect x="292" y="216" width="16" height="12" />
            <rect x="336" y="246" width="12" height="10" />
            <rect x="358" y="172" width="12" height="20" />
          </g>

          {/* "You" Marker */}
          <text
            x="232"
            y="273"
            textAnchor="middle"
            fill="#f8fafc"
            fontSize="13"
            fontFamily="monospace"
            fontWeight="bold"
          >
            You
          </text>
          <polygon points="227,281 237,281 232,288" fill="#f8fafc" />
        </svg>

        {/* Interactive Camera Buttons & Clickable Phone Buttons */}
        {NIGHT6_CAMERAS.map((cam) => {
          const isActive = cam.id === activeCamera;
          const phone = phones[cam.id];
          const isBrokenWaitingDelay = phone.broken && !phone.repairing;
          const phoneDisabled =
            isLockedOut ||
            phone.broken ||
            isAnyPhoneCueing ||
            phone.cueing ||
            phone.breaking;
          const repairPercent = phone.repairing
            ? Math.min(
                100,
                Math.max(
                  0,
                  ((PHONE_REPAIR_SECONDS - phone.repairRemaining) / PHONE_REPAIR_SECONDS) * 100
                )
              )
            : 0;

          return (
            <React.Fragment key={cam.id}>
              <button
                type="button"
                disabled={isLockedOut}
                onClick={() => onSelectCamera(cam.id)}
                style={{
                  left: `${cam.labelX}%`,
                  top: `${cam.labelY}%`,
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 text-xs leading-tight font-mono font-bold border transition-colors ${
                  isLockedOut
                    ? 'bg-slate-800/80 text-slate-400 border-slate-600 opacity-40 cursor-not-allowed'
                    : isActive
                      ? 'bg-[#7aa2ff] text-slate-950 border-white shadow-[0_0_8px_rgba(122,162,255,0.8)] cursor-pointer'
                      : 'bg-slate-300/90 hover:bg-white text-slate-950 border-slate-500 cursor-pointer'
                }`}
              >
                <div>Cam</div>
                <div>{cam.code.replace('Cam ', '')}</div>
              </button>

              <button
                type="button"
                disabled={phoneDisabled}
                onClick={() =>
                  isBrokenWaitingDelay ? onRepairPhone(cam.id) : onRingPhone(cam.id)
                }
                aria-label={
                  isLockedOut
                    ? `${cam.code} Phone Offline`
                    : phone.repairing
                      ? `Repairing ${cam.code} Phone`
                      : isBrokenWaitingDelay
                        ? `${cam.code} Phone Broken`
                        : `Ring ${cam.code} Phone`
                }
                title={
                  isLockedOut
                    ? `${cam.code} Phone Offline`
                    : phone.repairing
                      ? `Repairing ${cam.code} Phone`
                      : isBrokenWaitingDelay
                        ? `${cam.code} Phone Broken`
                        : `Ring ${cam.code} Phone`
                }
                style={{
                  left: `${cam.phoneX}%`,
                  top: `${cam.phoneY}%`,
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 border flex items-center justify-center overflow-hidden transition-all ${
                  isLockedOut
                    ? 'bg-slate-800/80 border-slate-600 opacity-40 cursor-not-allowed'
                    : phone.repairing
                      ? 'bg-slate-950/95 border-yellow-400 cursor-not-allowed shadow-[0_0_10px_rgba(250,204,21,0.55)]'
                      : isBrokenWaitingDelay
                        ? 'bg-yellow-400 border-yellow-100 cursor-not-allowed shadow-[0_0_12px_rgba(250,204,21,0.9)]'
                        : phone.breaking
                          ? 'bg-slate-700/90 border-slate-500 cursor-not-allowed'
                          : phone.cueing
                            ? 'bg-sky-400 border-white animate-pulse cursor-not-allowed shadow-[0_0_12px_rgba(56,189,248,0.9)]'
                            : isAnyPhoneCueing
                              ? 'bg-slate-400/75 border-slate-500 opacity-70 cursor-not-allowed'
                              : 'bg-slate-300/95 hover:bg-white border-slate-500 cursor-pointer active:scale-95'
                }`}
              >
                {phone.repairing && (
                  <div className="absolute inset-[2px] pointer-events-none overflow-hidden">
                    <div
                      className="absolute bottom-0 inset-x-0 bg-yellow-400 transition-[height] duration-75 ease-linear"
                      style={{ height: `${repairPercent}%` }}
                    />
                  </div>
                )}
                <svg
                  viewBox="0 0 24 24"
                  style={
                    phone.repairing
                      ? {
                          paintOrder: 'stroke',
                          stroke: '#020617',
                          strokeWidth: 2,
                        }
                      : undefined
                  }
                  className={`relative z-10 w-4 h-4 ${
                    isLockedOut
                      ? 'fill-slate-400'
                      : phone.repairing
                        ? 'fill-white'
                        : isBrokenWaitingDelay
                          ? 'fill-slate-950'
                          : phone.breaking
                            ? 'fill-slate-300'
                            : phone.cueing
                              ? 'fill-slate-950'
                              : 'fill-emerald-600'
                  }`}
                  aria-hidden="true"
                >
                  <path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1C10.07 21 3 13.93 3 5a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.46.57 3.58a1 1 0 01-.25 1.01l-2.2 2.2z" />
                </svg>
              </button>
            </React.Fragment>
          );
        })}
      </div>
      )}

      {/* Full-Monitor Vertical Purple Corruption Bars & Chromatic Noise During Cheong Glitch (no error dialog) */}
      {isGlitching && (
        <canvas
          ref={glitchOverlayCanvasRef}
          width={320}
          height={180}
          style={{ imageRendering: 'pixelated' }}
          className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] z-[35] pointer-events-none mix-blend-screen"
        />
      )}
    </div>
  );
};
