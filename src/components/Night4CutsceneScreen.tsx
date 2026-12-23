import React, { useEffect, useId, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { DEFAULT_CURVE_STRENGTH, DEFAULT_HORIZONTAL_FOV } from '../data/cameras';
import { drawCctvStaticFrame } from '../hooks/useCctvMovementStatic';
import { CylindricalStage } from './CylindricalStage';

interface Night4CutsceneScreenProps {
  onComplete: () => void;
}

type Night4CutscenePhase =
  | 'initial_black'
  | 'scene'
  | 'glitch'
  | 'post_static'
  | 'post_black'
  | 'error_code';

interface GlitchBar {
  topPct: number;
  heightPx: number;
  leftPct: number;
  widthPct: number;
  opacity: number;
  isDark?: boolean;
}

interface GlitchFrameState {
  flickerOpacity: number;
  invert: boolean;
  contrast: number;
  brightness: number;
  jitterX: number;
  jitterY: number;
  bars: GlitchBar[];
}

function easeInOutSine(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return -(Math.cos(Math.PI * c) - 1) / 2;
}

export const Night4CutsceneScreen: React.FC<Night4CutsceneScreenProps> = ({
  onComplete,
}) => {
  const uid = useId();
  const grainFilterId = `n4-cam-grain-${uid}`;
  const maskCutoutId = `n4-player-mask-${uid}`;

  const [phase, setPhase] = useState<Night4CutscenePhase>('initial_black');
  const [camSweep, setCamSweep] = useState(0);
  const [sceneElapsedSec, setSceneElapsedSec] = useState(0);
  const [errVisible, setErrVisible] = useState(true);
  const [glitchFrame, setGlitchFrame] = useState<GlitchFrameState | null>(null);

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const sceneStaticCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const postStaticCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const noiseSeedRef = useRef<number>(0x3a91e4f7);
  const phaseRef = useRef<Night4CutscenePhase>('initial_black');
  phaseRef.current = phase;

  const fnaf2AmbianceRef = useRef<HTMLAudioElement | null>(null);

  // Phase 0: 3-second initial black cut + preload all cutscene images & audio
  useEffect(() => {
    const cheongImg = new Image();
    cheongImg.src = '/assets/aistudio/cheong_dream_1_176ce1bc.png';
    const wynceImg = new Image();
    wynceImg.src = '/assets/aistudio/golden_wynce_dream_c58d6f68.png';

    const ambiance = new Audio('/assets/aistudio/Fnaf_2_ambiance_0d7d0be8.mp3');
    ambiance.preload = 'auto';
    ambiance.loop = true;
    ambiance.volume = soundEngine.getMuted() ? 0 : 0.9;
    fnaf2AmbianceRef.current = ambiance;

    const glitchPreload = new Audio(
      '/assets/aistudio/dragon-studio-glitch-effect-1-397982_760b72bd.mp3'
    );
    glitchPreload.preload = 'auto';

    const timerId = window.setTimeout(() => {
      setPhase('scene');
    }, 3000);

    return () => {
      window.clearTimeout(timerId);
      try {
        ambiance.pause();
        ambiance.currentTime = 0;
      } catch {
        // ignore
      }
      fnaf2AmbianceRef.current = null;
    };
  }, []);

  // Start FNaF 2 ambiance when cutscene begins ('scene') and keep playing until cutscene ends ('post_static')
  useEffect(() => {
    const ambiance = fnaf2AmbianceRef.current;
    if (!ambiance) return;

    if (phase === 'scene') {
      try {
        ambiance.currentTime = 0;
        ambiance.volume = soundEngine.getMuted() ? 0 : 0.9;
        void ambiance.play().catch(() => {});
      } catch {
        // ignore
      }
    } else if (phase === 'post_static' || phase === 'post_black' || phase === 'error_code') {
      try {
        ambiance.pause();
        ambiance.currentTime = 0;
      } catch {
        // ignore
      }
    }
  }, [phase]);

  // Cutscene timeline during 'scene':
  // 0-12s: empty hallway -> 12-16s: Cheong peeks from right -> 16-20s: Golden Wynce peeks from left -> 20-27s: hold -> 27s: glitch
  useEffect(() => {
    if (phase !== 'scene') return;

    setSceneElapsedSec(0);
    const startMs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = (now - startMs) / 1000;
      setSceneElapsedSec(elapsed);
      const raw = Math.sin(elapsed * 0.55);
      const shaped = Math.max(-1, Math.min(1, raw * 1.15));
      setCamSweep(shaped);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    const glitchTimerId = window.setTimeout(() => {
      setPhase('glitch');
    }, 27000);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(glitchTimerId);
    };
  }, [phase]);

  // Continue smooth panning & trigger dragon-studio-glitch sound + heavy white-bar flicker until audio ends
  useEffect(() => {
    if (phase !== 'glitch') {
      setGlitchFrame(null);
      return;
    }

    const panStartMs = performance.now();
    const baseElapsed = 27;
    let rafId = 0;
    const tickPan = (now: number) => {
      const elapsed = baseElapsed + (now - panStartMs) / 1000;
      const raw = Math.sin(elapsed * 0.55);
      const shaped = Math.max(-1, Math.min(1, raw * 1.15));
      setCamSweep(shaped);
      rafId = requestAnimationFrame(tickPan);
    };
    rafId = requestAnimationFrame(tickPan);

    const glitchIntervalId = window.setInterval(() => {
      const barCount = 7 + Math.floor(Math.random() * 9);
      const bars: GlitchBar[] = [];
      for (let i = 0; i < barCount; i++) {
        const fullWidth = Math.random() < 0.45;
        bars.push({
          topPct: Math.random() * 96,
          heightPx: 2 + Math.floor(Math.random() * 24),
          leftPct: fullWidth ? 0 : Math.random() * 65,
          widthPct: fullWidth ? 100 : 25 + Math.random() * 75,
          opacity: 0.45 + Math.random() * 0.55,
          isDark: Math.random() < 0.18,
        });
      }

      setGlitchFrame({
        flickerOpacity: Math.random() < 0.28 ? 0.18 + Math.random() * 0.35 : 0.72 + Math.random() * 0.28,
        invert: Math.random() < 0.26,
        contrast: Math.random() < 0.45 ? 1.85 : 1.15,
        brightness: Math.random() < 0.32 ? 1.7 : Math.random() < 0.28 ? 0.45 : 1.0,
        jitterX: Math.floor(Math.random() * 25) - 12,
        jitterY: Math.floor(Math.random() * 17) - 8,
        bars,
      });
    }, 45);

    const glitchAudio = new Audio(
      '/assets/aistudio/dragon-studio-glitch-effect-1-397982_760b72bd.mp3'
    );
    glitchAudio.preload = 'auto';
    glitchAudio.loop = false;
    glitchAudio.volume = soundEngine.getMuted() ? 0 : 0.95;

    let finished = false;
    let fallbackTimer = 0;

    const finishGlitch = () => {
      if (finished) return;
      finished = true;
      window.clearTimeout(fallbackTimer);
      setPhase('post_static');
    };

    const scheduleFallback = () => {
      if (finished) return;
      window.clearTimeout(fallbackTimer);
      const ms =
        Number.isFinite(glitchAudio.duration) && glitchAudio.duration > 0
          ? Math.ceil(glitchAudio.duration * 1000) + 120
          : 2700;
      fallbackTimer = window.setTimeout(finishGlitch, ms);
    };

    glitchAudio.addEventListener('ended', finishGlitch);
    glitchAudio.addEventListener('error', () => {
      window.clearTimeout(fallbackTimer);
      fallbackTimer = window.setTimeout(finishGlitch, 2650);
    });
    glitchAudio.addEventListener('loadedmetadata', scheduleFallback);
    scheduleFallback();

    glitchAudio.currentTime = 0;
    void glitchAudio.play().catch(() => {
      window.clearTimeout(fallbackTimer);
      fallbackTimer = window.setTimeout(finishGlitch, 2650);
    });

    return () => {
      finished = true;
      cancelAnimationFrame(rafId);
      window.clearInterval(glitchIntervalId);
      window.clearTimeout(fallbackTimer);
      glitchAudio.removeEventListener('ended', finishGlitch);
      glitchAudio.removeEventListener('loadedmetadata', scheduleFallback);
      try {
        glitchAudio.pause();
        glitchAudio.currentTime = 0;
      } catch {
        // ignore
      }
    };
  }, [phase]);

  // Live CCTV static canvas during 'scene' & 'glitch' (matching CameraMonitor)
  useEffect(() => {
    if (phase !== 'scene' && phase !== 'glitch') return;
    const canvas = sceneStaticCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const imgData = ctx.createImageData(canvas.width, canvas.height);
    let rafId = 0;
    let lastDraw = 0;

    const renderNoise = (now: number) => {
      if (now - lastDraw >= 32) {
        lastDraw = now;
        const isGlitch = phaseRef.current === 'glitch';
        drawCctvStaticFrame(ctx, imgData, noiseSeedRef, {
          baseGrainAlpha: 22,
          switchBurstAlpha: isGlitch ? 0.8 : 0,
          movementIntensity: isGlitch ? 0.72 : 0,
        });
      }
      rafId = requestAnimationFrame(renderNoise);
    };

    rafId = requestAnimationFrame(renderNoise);
    return () => cancelAnimationFrame(rafId);
  }, [phase === 'scene' || phase === 'glitch']);

  // Phase: 'post_static' (4s full-screen static + static burst audio) -> 'post_black' (3s) -> 'error_code' (4s) -> Night 4
  useEffect(() => {
    if (phase !== 'post_static') return;
    soundEngine.playStaticBurst(4.0);

    const canvas = postStaticCanvasRef.current;
    const ctx = canvas?.getContext('2d') ?? null;
    let rafId = 0;

    if (canvas && ctx) {
      const renderStatic = () => {
        const w = canvas.width;
        const h = canvas.height;
        const imgData = ctx.createImageData(w, h);
        const data = imgData.data;

        for (let i = 0; i < data.length; i += 4) {
          const r = Math.random();
          const shade = r < 0.35 ? 255 : r < 0.7 ? 0 : Math.floor(Math.random() * 255);
          data[i] = shade;
          data[i + 1] = shade;
          data[i + 2] = shade;
          data[i + 3] = 255;
        }
        ctx.putImageData(imgData, 0, 0);

        const tearCount = 2 + Math.floor(Math.random() * 4);
        for (let t = 0; t < tearCount; t++) {
          const bandY = Math.floor(Math.random() * h);
          const bandH = 3 + Math.floor(Math.random() * 14);
          ctx.fillStyle =
            Math.random() < 0.55 ? 'rgba(255, 255, 255, 0.55)' : 'rgba(0, 0, 0, 0.65)';
          ctx.fillRect(0, bandY, w, bandH);
        }

        rafId = requestAnimationFrame(renderStatic);
      };
      rafId = requestAnimationFrame(renderStatic);
    }

    const timerId = window.setTimeout(() => {
      setPhase('post_black');
    }, 4000);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
    };
  }, [phase]);

  // Phase: 'post_black' -> 3s pitch black -> 'error_code'
  useEffect(() => {
    if (phase !== 'post_black') return;
    const timerId = window.setTimeout(() => {
      setPhase('error_code');
    }, 3000);
    return () => window.clearTimeout(timerId);
  }, [phase]);

  // Phase: 'error_code' -> red ERR_0x4F top-left flashing every 0.5s for 4 seconds -> Night 4
  useEffect(() => {
    if (phase !== 'error_code') return;
    setErrVisible(true);

    const flashInterval = window.setInterval(() => {
      setErrVisible((prev) => !prev);
    }, 500);

    const doneTimer = window.setTimeout(() => {
      onCompleteRef.current();
    }, 4000);

    return () => {
      window.clearInterval(flashInterval);
      window.clearTimeout(doneTimer);
    };
  }, [phase]);

  if (phase === 'initial_black' || phase === 'post_black') {
    return <div className="absolute -inset-[2px] z-50 bg-black overflow-hidden select-none" />;
  }

  if (phase === 'post_static') {
    return (
      <div className="absolute -inset-[2px] z-50 bg-black overflow-hidden select-none">
        <canvas
          ref={postStaticCanvasRef}
          width={360}
          height={200}
          className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] pointer-events-none"
        />
        <div className="crt-scanlines absolute -inset-[2px] z-10 pointer-events-none opacity-85" />
      </div>
    );
  }

  if (phase === 'error_code') {
    return (
      <div className="absolute -inset-[2px] z-50 bg-black overflow-hidden select-none">
        {errVisible && (
          <div className="absolute top-6 left-8 font-mono-tabular font-bold text-red-600 text-5xl tracking-widest [text-shadow:0_0_12px_rgba(220,38,38,0.65)]">
            ERR_0x4F
          </div>
        )}
      </div>
    );
  }

  const isGlitch = phase === 'glitch';
  const effectiveElapsed = isGlitch ? 27 : sceneElapsedSec;

  const cheongVisible = effectiveElapsed >= 12;
  const cheongProgress = easeInOutSine((effectiveElapsed - 12) / 4);
  const cheongTranslateX = 64 * (1 - cheongProgress);

  const goldenWynceVisible = effectiveElapsed >= 16;
  const goldenWynceProgress = easeInOutSine((effectiveElapsed - 16) / 4);
  const goldenWynceTranslateX = -82 * (1 - goldenWynceProgress);

  const camTranslatePercent = -((camSweep + 1) / 2) * 15.25;

  return (
    <div
      className="absolute -inset-[2px] z-50 bg-black overflow-hidden select-none"
      style={
        isGlitch && glitchFrame
          ? {
              opacity: glitchFrame.flickerOpacity,
              filter: `${glitchFrame.invert ? 'invert(1) ' : ''}contrast(${glitchFrame.contrast}) brightness(${glitchFrame.brightness})`,
            }
          : undefined
      }
    >
      {/* Panning First-Person Long Narrow School Hallway inside Camera Cylindrical Projection */}
      <div
        className="relative w-full h-full overflow-hidden"
        style={
          isGlitch && glitchFrame
            ? {
                transform: `translate3d(${glitchFrame.jitterX}px, ${glitchFrame.jitterY}px, 0)`,
              }
            : undefined
        }
      >
        <CylindricalStage
          curveStrength={DEFAULT_CURVE_STRENGTH}
          horizontalFov={DEFAULT_HORIZONTAL_FOV}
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
            {/* Long, Narrow School Hallway Background (Camera Art Style) */}
            <svg
              viewBox="0 0 1200 675"
              preserveAspectRatio="none"
              className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)]"
              aria-hidden="true"
            >
              <defs>
                <pattern id="n4-cinder" width="64" height="32" patternUnits="userSpaceOnUse">
                  <path
                    d="M0 0 H64 M0 16 H64 M32 0 V16 M0 16 V32 M64 16 V32"
                    stroke="#080d0b"
                    strokeWidth="1.4"
                    opacity="0.58"
                  />
                  <path
                    d="M0 1.5 H64 M0 17.5 H64"
                    stroke="#ffffff"
                    strokeWidth="0.55"
                    opacity="0.04"
                  />
                </pattern>
                <pattern id="n4-checker" width="56" height="38" patternUnits="userSpaceOnUse">
                  <rect width="28" height="19" fill="#25303d" />
                  <rect x="28" y="0" width="28" height="19" fill="#151d26" />
                  <rect x="0" y="19" width="28" height="19" fill="#151d26" />
                  <rect x="28" y="19" width="28" height="19" fill="#25303d" />
                </pattern>
                <clipPath id="n4-floor-clip">
                  <polygon points="495,405 705,405 1200,675 0,675" />
                </clipPath>
                <linearGradient id="n4-stain" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#050908" stopOpacity="0.74" />
                  <stop offset="100%" stopColor="#050908" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="n4-pipe" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#292524" />
                  <stop offset="35%" stopColor="#a8a29e" />
                  <stop offset="70%" stopColor="#57534e" />
                  <stop offset="100%" stopColor="#1c1917" />
                </linearGradient>
                <radialGradient id="n4-hall-depth" cx="50%" cy="48%" r="52%">
                  <stop offset="0%" stopColor="#040807" stopOpacity="0.78" />
                  <stop offset="55%" stopColor="#08100e" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#08100e" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Base & Perspective Narrow Long Corridor Surfaces */}
              <rect width="1200" height="675" fill="#0e1614" />
              {/* Ceiling */}
              <polygon
                points="0,0 1200,0 705,235 495,235"
                fill="#0b1110"
                stroke="#060a09"
                strokeWidth="2.5"
              />
              {/* Left & Right Deep Perspective Side Walls */}
              <polygon
                points="0,0 495,235 495,405 0,675"
                fill="#192522"
                stroke="#080d0c"
                strokeWidth="3"
              />
              <polygon
                points="1200,0 705,235 705,405 1200,675"
                fill="#182320"
                stroke="#080d0c"
                strokeWidth="3"
              />
              {/* Far Narrow Back Wall */}
              <rect
                x="495"
                y="235"
                width="210"
                height="170"
                fill="#0a110f"
                stroke="#070c0b"
                strokeWidth="3"
              />
              <rect width="1200" height="440" fill="url(#n4-cinder)" opacity="0.88" />

              {/* Perspective Wainscoting Dado Rail Along Left & Right Walls */}
              <polygon points="0,468 495,358 495,365 0,482" fill="#2c3e38" />
              <polygon points="1200,468 705,358 705,365 1200,482" fill="#2c3e38" />
              <polygon points="0,482 495,365 495,405 0,675" fill="#121b18" opacity="0.75" />
              <polygon points="1200,482 705,365 705,405 1200,675" fill="#121b18" opacity="0.75" />

              {/* Wall Water Stains */}
              <path d="M350 165 Q355 245 348 345 H364 Q358 240 364 165 Z" fill="url(#n4-stain)" />
              <path d="M820 170 Q826 250 818 350 H836 Q828 245 834 170 Z" fill="url(#n4-stain)" />

              {/* Overhead Ceiling Pipes Running Down the Corridor */}
              <polygon points="340,0 538,235 544,235 370,0" fill="url(#n4-pipe)" opacity="0.78" />
              <polygon points="860,0 662,235 656,235 830,0" fill="url(#n4-pipe)" opacity="0.78" />

              {/* Receding Suspended Fluorescent Lights Along Ceiling */}
              <g>
                {/* Nearest ceiling fixture */}
                <polygon points="462,24 738,24 714,42 486,42" fill="#1e293b" stroke="#090d0c" strokeWidth="2" />
                <polygon points="478,30 722,30 708,39 492,39" fill="#d1fae5" opacity="0.78" />
                {/* Mid ceiling fixture */}
                <polygon points="525,112 675,112 664,124 536,124" fill="#1e293b" stroke="#090d0c" strokeWidth="1.5" />
                <polygon points="534,116 666,116 658,122 542,122" fill="#d1fae5" opacity="0.58" />
                {/* Distant ceiling fixture */}
                <polygon points="558,184 642,184 636,192 564,192" fill="#1e293b" stroke="#090d0c" strokeWidth="1.2" />
                <polygon points="564,186 636,186 632,190 568,190" fill="#a7f3d0" opacity="0.35" />
              </g>

              {/* Distant Double Hallway Doors & EXIT Sign at the Vanishing End */}
              <g>
                <rect
                  x="552"
                  y="272"
                  width="96"
                  height="133"
                  fill="#0d1412"
                  stroke="#283733"
                  strokeWidth="2.5"
                />
                <line x1="600" y1="272" x2="600" y2="405" stroke="#283733" strokeWidth="2" />
                <rect x="564" y="290" width="24" height="44" fill="#16221f" stroke="#334155" strokeWidth="1.2" />
                <rect x="612" y="290" width="24" height="44" fill="#16221f" stroke="#334155" strokeWidth="1.2" />
                <rect x="576" y="252" width="48" height="14" rx="1.5" fill="#090d0c" stroke="#dc2626" strokeWidth="1.2" />
                <text x="600" y="262" textAnchor="middle" fill="#ef4444" fontSize="9.5" fontWeight="800">
                  EXIT
                </text>
              </g>

              {/* Deep Left-Wall Receding School Lockers + Notice Board + Classroom Door */}
              <g>
                {/* Far classroom doorway on left wall */}
                <polygon
                  points="406,242 456,256 456,386 406,414"
                  fill="#161f1d"
                  stroke="#090e0c"
                  strokeWidth="2"
                />
                <polygon points="416,258 446,267 446,315 416,310" fill="#0d1413" stroke="#334155" strokeWidth="1.2" />

                {/* Left locker bank in steep corridor perspective */}
                <polygon
                  points="178,125 384,228 384,424 178,526"
                  fill="#253338"
                  stroke="#0b1214"
                  strokeWidth="2.8"
                />
                {[0, 1, 2, 3, 4, 5].map((idx) => {
                  const t1 = idx / 6;
                  const t2 = (idx + 1) / 6;
                  const lx1 = 182 + t1 * 198;
                  const lx2 = 182 + t2 * 198 - 2.5;
                  const top1 = 128 + t1 * 100;
                  const top2 = 128 + t2 * 100;
                  const bot1 = 522 - t1 * 98;
                  const bot2 = 522 - t2 * 98;
                  return (
                    <g key={`l-lock-${idx}`}>
                      <polygon
                        points={`${lx1},${top1} ${lx2},${top2} ${lx2},${bot2} ${lx1},${bot1}`}
                        fill={idx === 2 ? '#1e293b' : '#334155'}
                        stroke="#0f172a"
                        strokeWidth="1.6"
                      />
                      <line
                        x1={lx1 + 5}
                        y1={top1 + 12}
                        x2={lx2 - 5}
                        y2={top2 + 12}
                        stroke="#0f172a"
                        strokeWidth="1.6"
                      />
                      <line
                        x1={lx1 + 5}
                        y1={top1 + 19}
                        x2={lx2 - 5}
                        y2={top2 + 19}
                        stroke="#0f172a"
                        strokeWidth="1.6"
                      />
                      <circle cx={lx2 - 4.5} cy={(top2 + bot2) * 0.5} r="2" fill="#cbd5e1" />
                    </g>
                  );
                })}

                {/* Wall Fire Alarm / Notice Flyer on Left Wall */}
                <rect x="466" y="295" width="12" height="16" rx="1.5" fill="#991b1b" stroke="#450a0a" strokeWidth="1" />
              </g>

              {/* Deep Right-Wall Receding School Lockers + Classroom Door */}
              <g>
                {/* Far classroom doorway on right wall */}
                <polygon
                  points="794,242 744,256 744,386 794,414"
                  fill="#161f1d"
                  stroke="#090e0c"
                  strokeWidth="2"
                />
                <polygon points="784,258 754,267 754,315 784,310" fill="#0d1413" stroke="#334155" strokeWidth="1.2" />

                {/* Right locker bank in steep corridor perspective */}
                <polygon
                  points="1022,125 816,228 816,424 1022,526"
                  fill="#253338"
                  stroke="#0b1214"
                  strokeWidth="2.8"
                />
                {[0, 1, 2, 3, 4, 5].map((idx) => {
                  const t1 = idx / 6;
                  const t2 = (idx + 1) / 6;
                  const rx1 = 1018 - t1 * 198;
                  const rx2 = 1018 - t2 * 198 + 2.5;
                  const top1 = 128 + t1 * 100;
                  const top2 = 128 + t2 * 100;
                  const bot1 = 522 - t1 * 98;
                  const bot2 = 522 - t2 * 98;
                  return (
                    <g key={`r-lock-${idx}`}>
                      <polygon
                        points={`${rx1},${top1} ${rx2},${top2} ${rx2},${bot2} ${rx1},${bot1}`}
                        fill={idx === 3 ? '#1e293b' : '#334155'}
                        stroke="#0f172a"
                        strokeWidth="1.6"
                      />
                      <line
                        x1={rx2 + 5}
                        y1={top2 + 12}
                        x2={rx1 - 5}
                        y2={top1 + 12}
                        stroke="#0f172a"
                        strokeWidth="1.6"
                      />
                      <line
                        x1={rx2 + 5}
                        y1={top2 + 19}
                        x2={rx1 - 5}
                        y2={top1 + 19}
                        stroke="#0f172a"
                        strokeWidth="1.6"
                      />
                      <circle cx={rx2 + 4.5} cy={(top2 + bot2) * 0.5} r="2" fill="#cbd5e1" />
                    </g>
                  );
                })}

              </g>

              {/* Perspective Checkered School Hallway Floor */}
              <polygon points="495,405 705,405 1200,675 0,675" fill="url(#n4-checker)" />
              <g clipPath="url(#n4-floor-clip)" opacity="0.55">
                {[0, 1, 2, 3, 4, 5, 6].map((r) => (
                  <line
                    key={r}
                    x1="0"
                    y1={405 + r * 42}
                    x2="1200"
                    y2={405 + r * 42}
                    stroke="#090d12"
                    strokeWidth="2"
                  />
                ))}
                {[0, 1, 2, 3, 4, 5].map((c) => (
                  <line
                    key={c}
                    x1={495 + c * 42}
                    y1="405"
                    x2={c * 240}
                    y2="675"
                    stroke="#090d12"
                    strokeWidth="2"
                  />
                ))}
              </g>
              <ellipse
                cx="600"
                cy="555"
                rx="135"
                ry="26"
                fill="#67e8f9"
                opacity="0.16"
                stroke="#22d3ee"
                strokeWidth="1.2"
                strokeOpacity="0.28"
              />

              {/* Depth shadow down the narrow corridor */}
              <rect width="1200" height="675" fill="url(#n4-hall-depth)" />
            </svg>

            {/* Soft Camera Room Lighting Wash & Edge Ambient Occlusion */}
            <div
              className="pointer-events-none absolute -inset-[2px]"
              style={{
                background:
                  'radial-gradient(ellipse 72% 64% at 50% 42%, rgba(209, 250, 229, 0.18) 0%, rgba(16, 26, 24, 0.2) 58%, rgba(2, 6, 8, 0.65) 100%)',
              }}
            />
            <div
              className="pointer-events-none absolute -inset-[2px]"
              style={{
                boxShadow:
                  'inset 85px 0 90px -24px rgba(2,6,8,0.72), inset -85px 0 90px -24px rgba(2,6,8,0.72), inset 0 56px 68px -16px rgba(2,6,8,0.65), inset 0 -56px 68px -16px rgba(0,0,0,0.72)',
              }}
            />

            {/* Golden Wynce (Left Side, appears at 16s, peeks slowly from left for 4s, stays left) */}
            {goldenWynceVisible && (
              <div
                className="absolute left-[8%] -bottom-[16%] h-[106%] z-20 pointer-events-none will-change-transform"
                style={{
                  transform: `translate3d(${goldenWynceTranslateX}%, 0, 0)`,
                }}
              >
                <img
                  src="/assets/aistudio/golden_wynce_dream_c58d6f68.png"
                  alt="Golden Wynce"
                  className="h-full w-auto max-w-none object-contain pointer-events-none select-none"
                  style={{
                    filter:
                      'brightness(0.82) contrast(1.08) drop-shadow(0 8px 16px rgba(0, 0, 0, 0.8))',
                  }}
                />
              </div>
            )}

            {/* Cheong (Right Side, appears at 12s, peeks slowly from right for 4s with cutoff illusion, stays right) */}
            {cheongVisible && (
              <div
                className="absolute right-[11%] -bottom-[14%] h-[96%] z-20 pointer-events-none will-change-transform"
                style={{
                  transform: `translate3d(${cheongTranslateX}%, 0, 0)`,
                }}
              >
                <img
                  src="/assets/aistudio/cheong_dream_1_176ce1bc.png"
                  alt="Cheong"
                  className="h-full w-auto max-w-none object-contain pointer-events-none select-none"
                  style={{
                    filter:
                      'brightness(0.84) contrast(1.06) drop-shadow(0 8px 16px rgba(0, 0, 0, 0.78))',
                  }}
                />
              </div>
            )}

            {/* Near Foreground Left & Right Locker/Wall Columns (occluding characters as they peek out) */}
            <svg
              viewBox="0 0 1200 675"
              preserveAspectRatio="none"
              className="pointer-events-none absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] z-30"
              aria-hidden="true"
            >
              {/* Foreground left locker corner */}
              <polygon
                points="0,0 182,88 182,535 0,675"
                fill="#131c1a"
                stroke="#070c0b"
                strokeWidth="3"
              />
              <polygon
                points="12,56 172,126 172,526 12,608"
                fill="#27363b"
                stroke="#0b1214"
                strokeWidth="3"
              />
              <polygon
                points="22,68 94,98 94,562 22,598"
                fill="#334155"
                stroke="#0f172a"
                strokeWidth="2"
              />
              <polygon
                points="100,101 164,129 164,524 100,558"
                fill="#2d3b4e"
                stroke="#0f172a"
                strokeWidth="2"
              />
              <line x1="36" y1="92" x2="80" y2="110" stroke="#0f172a" strokeWidth="2.5" />
              <line x1="36" y1="102" x2="80" y2="120" stroke="#0f172a" strokeWidth="2.5" />
              <line x1="112" y1="123" x2="152" y2="140" stroke="#0f172a" strokeWidth="2.5" />
              <line x1="112" y1="133" x2="152" y2="150" stroke="#0f172a" strokeWidth="2.5" />
              <circle cx="84" cy="332" r="3" fill="#cbd5e1" />
              <circle cx="155" cy="330" r="2.8" fill="#cbd5e1" />

              {/* Foreground right locker corner */}
              <polygon
                points="1200,0 1018,88 1018,535 1200,675"
                fill="#131c1a"
                stroke="#070c0b"
                strokeWidth="3"
              />
              <polygon
                points="1188,56 1028,126 1028,526 1188,608"
                fill="#27363b"
                stroke="#0b1214"
                strokeWidth="3"
              />
              <polygon
                points="1178,68 1106,98 1106,562 1178,598"
                fill="#334155"
                stroke="#0f172a"
                strokeWidth="2"
              />
              <polygon
                points="1100,101 1036,129 1036,524 1100,558"
                fill="#2d3b4e"
                stroke="#0f172a"
                strokeWidth="2"
              />
              <line x1="1164" y1="92" x2="1120" y2="110" stroke="#0f172a" strokeWidth="2.5" />
              <line x1="1164" y1="102" x2="1120" y2="120" stroke="#0f172a" strokeWidth="2.5" />
              <line x1="1088" y1="123" x2="1048" y2="140" stroke="#0f172a" strokeWidth="2.5" />
              <line x1="1088" y1="133" x2="1048" y2="150" stroke="#0f172a" strokeWidth="2.5" />
              <circle cx="1116" cy="332" r="3" fill="#cbd5e1" />
              <circle cx="1045" cy="330" r="2.8" fill="#cbd5e1" />
            </svg>
          </div>
        </CylindricalStage>
      </div>

      {/* First-Person Mask Interior Overlay with Eyehole Cutouts */}
      <svg
        viewBox="0 0 1200 675"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] z-20"
        aria-hidden="true"
      >
        <defs>
          <mask id={maskCutoutId}>
            <rect width="1200" height="675" fill="white" />
            {/* Left Eyehole */}
            <path
              d="M 88,165 C 125,84 265,68 415,82 C 508,92 558,136 566,225 C 572,298 564,458 544,515 C 520,564 415,574 265,568 C 125,560 72,508 66,405 C 60,305 64,218 88,165 Z"
              fill="black"
            />
            {/* Right Eyehole */}
            <path
              d="M 1112,165 C 1075,84 935,68 785,82 C 692,92 642,136 634,225 C 628,298 636,458 656,515 C 680,564 785,574 935,568 C 1075,560 1128,508 1134,405 C 1140,305 1136,218 1112,165 Z"
              fill="black"
            />
          </mask>
          <radialGradient id={`${maskCutoutId}-grad`} cx="50%" cy="46%" r="65%">
            <stop offset="0%" stopColor="#141110" />
            <stop offset="55%" stopColor="#090808" />
            <stop offset="100%" stopColor="#000000" />
          </radialGradient>
        </defs>

        {/* Molded Mask Interior */}
        <rect
          width="1200"
          height="675"
          fill={`url(#${maskCutoutId}-grad)`}
          mask={`url(#${maskCutoutId})`}
        />

        {/* Subtle Inner Rim Highlight & Molded Contour Around Eyeholes */}
        <path
          d="M 88,165 C 125,84 265,68 415,82 C 508,92 558,136 566,225 C 572,298 564,458 544,515 C 520,564 415,574 265,568 C 125,560 72,508 66,405 C 60,305 64,218 88,165 Z"
          fill="none"
          stroke="#1f1b18"
          strokeWidth="12"
          opacity="0.85"
        />
        <path
          d="M 1112,165 C 1075,84 935,68 785,82 C 692,92 642,136 634,225 C 628,298 636,458 656,515 C 680,564 785,574 935,568 C 1075,560 1128,508 1134,405 C 1140,305 1136,218 1112,165 Z"
          fill="none"
          stroke="#1f1b18"
          strokeWidth="12"
          opacity="0.85"
        />
      </svg>

      {/* Camera Film Grain, Tint, Vignette, Scanlines & Live CCTV Static */}
      <svg
        className="pointer-events-none absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] z-30 opacity-[0.09] mix-blend-overlay"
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
      <div className="pointer-events-none absolute -inset-[2px] z-30 bg-emerald-950/15" />
      <div
        className="pointer-events-none absolute -inset-[2px] z-30"
        style={{
          background:
            'radial-gradient(ellipse 76% 74% at 50% 50%, transparent 40%, rgba(2, 6, 9, 0.48) 74%, rgba(0, 0, 0, 0.88) 100%)',
        }}
      />
      <div className="crt-scanlines absolute -inset-[2px] z-30 pointer-events-none" />
      <canvas
        ref={sceneStaticCanvasRef}
        width={320}
        height={180}
        className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] z-30 pointer-events-none"
      />

      {/* Glitch Bars & Screen Tear Overlay During dragon-studio-glitch-effect */}
      {isGlitch && glitchFrame && (
        <div className="absolute -inset-[2px] z-40 pointer-events-none overflow-hidden">
          {glitchFrame.bars.map((bar, idx) => (
            <div
              key={idx}
              className={bar.isDark ? 'absolute bg-black' : 'absolute bg-white'}
              style={{
                top: `${bar.topPct}%`,
                left: `${bar.leftPct}%`,
                width: `${bar.widthPct}%`,
                height: `${bar.heightPx}px`,
                opacity: bar.opacity,
                boxShadow: bar.isDark ? undefined : '0 0 12px rgba(255,255,255,0.85)',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};
