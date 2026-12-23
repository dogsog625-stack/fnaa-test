import React, { useEffect, useId, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { DEFAULT_CURVE_STRENGTH, DEFAULT_HORIZONTAL_FOV } from '../data/cameras';
import { drawCctvStaticFrame } from '../hooks/useCctvMovementStatic';
import { CylindricalStage } from './CylindricalStage';

interface Night2CutsceneScreenProps {
  onComplete: () => void;
}

type Night2CutscenePhase =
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

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

const LEFT_CORRIDOR_DOORS = [
  { t0: 0.08, t1: 0.25, label: '201' },
  { t0: 0.34, t1: 0.49, label: '203' },
  { t0: 0.57, t1: 0.70, label: '205' },
  { t0: 0.77, t1: 0.88, label: '207' },
] as const;

const RIGHT_CORRIDOR_DOORS = [
  { t0: 0.08, t1: 0.25, label: '202' },
  { t0: 0.34, t1: 0.49, label: '204' },
  { t0: 0.57, t1: 0.70, label: '206' },
  { t0: 0.77, t1: 0.88, label: '208' },
] as const;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export const Night2CutsceneScreen: React.FC<Night2CutsceneScreenProps> = ({
  onComplete,
}) => {
  const uid = useId();
  const grainFilterId = `n2-cam-grain-${uid}`;
  const maskCutoutId = `n2-player-mask-${uid}`;

  const [phase, setPhase] = useState<Night2CutscenePhase>('initial_black');
  const [camSweep, setCamSweep] = useState(0);
  const [sceneElapsedSec, setSceneElapsedSec] = useState(0);
  const [errVisible, setErrVisible] = useState(true);
  const [glitchFrame, setGlitchFrame] = useState<GlitchFrameState | null>(null);

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const sceneStaticCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const postStaticCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const noiseSeedRef = useRef<number>(0x6d2b79f5);
  const phaseRef = useRef<Night2CutscenePhase>('initial_black');
  phaseRef.current = phase;

  const fnaf2AmbianceRef = useRef<HTMLAudioElement | null>(null);

  // Phase 0: 3-second initial black cut + preload Mr. Keele cutscene sprite & audio
  useEffect(() => {
    const keeleImg = new Image();
    keeleImg.src = '/assets/aistudio/mr_keele_cutscene_a6930cec.webp';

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

  // Start FNaF 2 ambiance when cutscene begins ('scene') and keep playing until 'post_static'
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
  // 0-12s: empty white worn-down hallway -> 12-18s: Mr. Keele emerges from darkness & walks forward -> 18-25s: hold directly in front -> 25s: glitch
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
    }, 25000);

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
    const baseElapsed = 25;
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
        flickerOpacity:
          Math.random() < 0.28 ? 0.18 + Math.random() * 0.35 : 0.72 + Math.random() * 0.28,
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

  // Live CCTV static canvas during 'scene' & 'glitch'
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

  // Phase: 'post_static' (4s full-screen static + static burst audio) -> 'post_black' (3s) -> 'error_code' (4s) -> Night 2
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

  // Phase: 'error_code' -> red ERR_0x4F top-left flashing every 0.5s for 4 seconds -> Night 2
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
  const effectiveElapsed = isGlitch ? 25 : sceneElapsedSec;

  // 12s -> 18s (6s walk): Keele emerges from deep hallway darkness & walks straight toward the player's mask
  const keeleVisible = effectiveElapsed >= 12;
  const rawWalk = Math.max(0, Math.min(1, (effectiveElapsed - 12) / 6));
  const walkEase = lerp(rawWalk, easeInOutSine(rawWalk), 0.35);

  const keeleFarH = 22;
  const keeleNearH = 135;
  const invHeight = lerp(1 / keeleFarH, 1 / keeleNearH, walkEase);
  const keeleHeightPct = 1 / invHeight;
  const perspectiveProgress = (keeleHeightPct - keeleFarH) / (keeleNearH - keeleFarH);
  const keeleBottomPct = lerp(40, -52, perspectiveProgress);

  const isWalking = rawWalk > 0 && rawWalk < 1;
  const walkBobPct = isWalking
    ? Math.abs(Math.sin(rawWalk * Math.PI * 10)) * lerp(0.2, 1.05, perspectiveProgress)
    : 0;
  const walkSwayPx = isWalking
    ? Math.sin(rawWalk * Math.PI * 5) * lerp(1, 5, perspectiveProgress)
    : 0;
  const keeleBrightness = lerp(0.03, 0.56, easeOutCubic(Math.min(1, rawWalk * 1.1)));
  const keeleOpacity = Math.min(1, rawWalk * 4.5);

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
      {/* Panning First-Person Long Clinical White Worn-Down Hallway inside Cylindrical Projection */}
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
            {/* Long White Worn-Down Hallway (Keele's Room Style) */}
            <svg
              viewBox="0 0 1200 675"
              preserveAspectRatio="none"
              className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)]"
              aria-hidden="true"
            >
              <defs>
                <clipPath id="n2-left-wall">
                  <polygon points="0,0 505,245 505,405 0,675" />
                </clipPath>
                <clipPath id="n2-right-wall">
                  <polygon points="1200,0 695,245 695,405 1200,675" />
                </clipPath>
                <clipPath id="n2-ceiling">
                  <polygon points="0,0 1200,0 695,245 505,245" />
                </clipPath>
                <clipPath id="n2-floor">
                  <polygon points="505,405 695,405 1200,675 0,675" />
                </clipPath>

                {/* Chalky whitewashed cinderblock / plaster walls (matching Keele's Room) */}
                <pattern id="n2-cinder" width="68" height="34" patternUnits="userSpaceOnUse">
                  <path
                    d="M0 0 H68 M0 17 H68 M34 0 V17 M0 17 V34 M68 17 V34"
                    stroke="#64748b"
                    strokeWidth="1.3"
                    opacity="0.24"
                  />
                  <path
                    d="M0 1.5 H68 M0 18.5 H68"
                    stroke="#ffffff"
                    strokeWidth="0.7"
                    opacity="0.34"
                  />
                </pattern>

                <pattern id="n2-dither" width="4" height="4" patternUnits="userSpaceOnUse">
                  <rect x="0" y="0" width="2" height="2" fill="#0f172a" opacity="0.065" />
                  <rect x="2" y="2" width="2" height="2" fill="#0f172a" opacity="0.065" />
                  <rect x="2" y="0" width="2" height="2" fill="#ffffff" opacity="0.035" />
                </pattern>

                {/* Scuffed clinical checkered white/slate tile floor */}
                <pattern id="n2-checker" width="58" height="40" patternUnits="userSpaceOnUse">
                  <rect width="29" height="20" fill="#e2e8f0" />
                  <rect x="29" y="0" width="29" height="20" fill="#c7d0db" />
                  <rect x="0" y="20" width="29" height="20" fill="#c7d0db" />
                  <rect x="29" y="20" width="29" height="20" fill="#e2e8f0" />
                  <path
                    d="M0 0 H58 M0 20 H58 M29 0 V40 M0 0 V40"
                    stroke="#64748b"
                    strokeWidth="1"
                    opacity="0.3"
                  />
                </pattern>

                <linearGradient id="n2-wall-left-grad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#d8e0e8" />
                  <stop offset="56%" stopColor="#cfd8e2" />
                  <stop offset="82%" stopColor="#838e9a" />
                  <stop offset="100%" stopColor="#090c10" />
                </linearGradient>

                <linearGradient id="n2-wall-right-grad" x1="1" y1="0" x2="0" y2="0">
                  <stop offset="0%" stopColor="#d5dde6" />
                  <stop offset="56%" stopColor="#cad3dd" />
                  <stop offset="82%" stopColor="#7c8793" />
                  <stop offset="100%" stopColor="#090c10" />
                </linearGradient>

                <linearGradient id="n2-ceil-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#dce3eb" />
                  <stop offset="60%" stopColor="#b9c3ce" />
                  <stop offset="88%" stopColor="#434c57" />
                  <stop offset="100%" stopColor="#06080a" />
                </linearGradient>

                <linearGradient id="n2-floor-fade" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0%" stopColor="#000000" stopOpacity="0" />
                  <stop offset="55%" stopColor="#0f172a" stopOpacity="0.22" />
                  <stop offset="84%" stopColor="#040608" stopOpacity="0.72" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="1" />
                </linearGradient>

                <linearGradient id="n2-stain" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#475569" stopOpacity="0.46" />
                  <stop offset="48%" stopColor="#78716c" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#78716c" stopOpacity="0" />
                </linearGradient>

                <linearGradient id="n2-yellow-age" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#a16207" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#a16207" stopOpacity="0" />
                </linearGradient>

                <radialGradient id="n2-abyss-vignette" cx="50%" cy="48%" r="42%">
                  <stop offset="0%" stopColor="#000000" stopOpacity="1" />
                  <stop offset="22%" stopColor="#000000" stopOpacity="0.98" />
                  <stop offset="44%" stopColor="#050709" stopOpacity="0.82" />
                  <stop offset="72%" stopColor="#0a0f14" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#0a0f14" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Base Shell */}
              <rect width="1200" height="675" fill="#d4dce4" />

              {/* Perspective Ceiling & Walls fading into deep corridor darkness ahead */}
              <polygon
                points="0,0 1200,0 695,245 505,245"
                fill="url(#n2-ceil-grad)"
                stroke="#64748b"
                strokeWidth="2"
              />
              <polygon
                points="0,0 505,245 505,405 0,675"
                fill="url(#n2-wall-left-grad)"
                stroke="#64748b"
                strokeWidth="2"
              />
              <polygon
                points="1200,0 695,245 695,405 1200,675"
                fill="url(#n2-wall-right-grad)"
                stroke="#64748b"
                strokeWidth="2"
              />

              {/* Pure Black Darkness Opening Ahead (Illusion of Deeper Unlit Hallway) */}
              <rect x="505" y="245" width="190" height="160" fill="#000000" />

              {/* Cinderblock / Plaster Mortar Grid on Side Walls & Ceiling */}
              <g clipPath="url(#n2-left-wall)">
                <rect x="0" y="0" width="520" height="675" fill="url(#n2-cinder)" />
                <polygon points="0,0 505,245 505,290 0,72" fill="url(#n2-yellow-age)" />
              </g>
              <g clipPath="url(#n2-right-wall)">
                <rect x="680" y="0" width="520" height="675" fill="url(#n2-cinder)" />
                <polygon points="1200,0 695,245 695,290 1200,72" fill="url(#n2-yellow-age)" />
              </g>

              {/* Ceiling Acoustic Seams, Exposed Conduit & Flickering Clinical Light Troffers */}
              <g clipPath="url(#n2-ceiling)">
                <line x1="600" y1="0" x2="600" y2="245" stroke="#64748b" strokeWidth="1.2" opacity="0.32" />
                <line x1="300" y1="0" x2="552" y2="245" stroke="#64748b" strokeWidth="1.1" opacity="0.28" />
                <line x1="900" y1="0" x2="648" y2="245" stroke="#64748b" strokeWidth="1.1" opacity="0.28" />
                <line x1="160" y1="78" x2="1040" y2="78" stroke="#64748b" strokeWidth="1.2" opacity="0.35" />
                <line x1="320" y1="154" x2="880" y2="154" stroke="#475569" strokeWidth="1.2" opacity="0.32" />
                {/* Conduit pipe */}
                <polygon points="405,0 562,245 566,245 416,0" fill="#64748b" opacity="0.58" />
                {/* Foreground bright clinical fluorescent troffer */}
                <polygon points="442,20 758,20 726,56 474,56" fill="#ffffff" stroke="#64748b" strokeWidth="2.4" />
                <line x1="458" y1="32" x2="742" y2="32" stroke="#cbd5e1" strokeWidth="1.5" />
                <line x1="466" y1="44" x2="734" y2="44" stroke="#cbd5e1" strokeWidth="1.5" />
                {/* Dim mid fluorescent troffer */}
                <polygon points="518,104 682,104 668,122 532,122" fill="#e2e8f0" stroke="#475569" strokeWidth="1.8" opacity="0.72" />
                {/* Dead / burnt-out far fluorescent fixture approaching the dark */}
                <polygon points="556,176 644,176 638,186 562,186" fill="#334155" stroke="#1e293b" strokeWidth="1.2" opacity="0.6" />
              </g>

              {/* Water Stains Along Both Hallway Walls */}
              <path d="M128 72 Q135 215 125 365 H146 Q137 210 144 80 Z" fill="url(#n2-stain)" />
              <path d="M1055 78 Q1062 225 1052 380 H1072 Q1064 220 1070 72 Z" fill="url(#n2-stain)" />
              <path d="M364 176 Q369 258 362 340 H376 Q370 256 375 182 Z" fill="url(#n2-stain)" />

              {/* Left Wall: Series of Closed Doors Connected Flush to the Floor */}
              <g clipPath="url(#n2-left-wall)">
                {LEFT_CORRIDOR_DOORS.map(({ t0, t1, label }) => {
                  const x0 = lerp(0, 505, t0);
                  const x1 = lerp(0, 505, t1);
                  const ceil0 = lerp(0, 245, t0);
                  const ceil1 = lerp(0, 245, t1);
                  const floor0 = lerp(675, 405, t0);
                  const floor1 = lerp(675, 405, t1);
                  const top0 = lerp(ceil0, floor0, 0.23);
                  const top1 = lerp(ceil1, floor1, 0.23);
                  const bot0 = floor0;
                  const bot1 = floor1;

                  const winX0 = lerp(x0, x1, 0.28);
                  const winX1 = lerp(x0, x1, 0.72);
                  const winTop0 = lerp(top0, bot0, 0.14);
                  const winTop1 = lerp(top1, bot1, 0.14);
                  const winBot0 = lerp(top0, bot0, 0.42);
                  const winBot1 = lerp(top1, bot1, 0.42);
                  const handleX = lerp(x0, x1, 0.8);
                  const handleY = lerp(top1, bot1, 0.52);

                  return (
                    <g key={`ldoor-${label}`}>
                      {/* Door Frame Seated on the Floor */}
                      <polygon
                        points={`${x0 - 4},${top0 - 5} ${x1 + 3},${top1 - 4} ${x1 + 3},${bot1} ${x0 - 4},${bot0}`}
                        fill="#475569"
                        stroke="#1e293b"
                        strokeWidth="1.6"
                      />
                      {/* Closed Solid Institutional Door Extending Directly to Floor */}
                      <polygon
                        points={`${x0},${top0} ${x1},${top1} ${x1},${bot1} ${x0},${bot0}`}
                        fill="#b8c2cc"
                        stroke="#334155"
                        strokeWidth="1.6"
                      />
                      {/* Bottom Floor Threshold / Kickplate Seam */}
                      <polygon
                        points={`${x0},${lerp(top0, bot0, 0.91)} ${x1},${lerp(top1, bot1, 0.91)} ${x1},${bot1} ${x0},${bot0}`}
                        fill="#8b97a4"
                        stroke="#1e293b"
                        strokeWidth="1.4"
                      />
                      <line x1={x0 - 4} y1={bot0} x2={x1 + 3} y2={bot1} stroke="#0f172a" strokeWidth="2.4" />
                      {/* Opaque Dark Peep Window (Can't See Inside) */}
                      <polygon
                        points={`${winX0},${winTop0} ${winX1},${winTop1} ${winX1},${winBot1} ${winX0},${winBot0}`}
                        fill="#0f172a"
                        stroke="#334155"
                        strokeWidth="1.4"
                      />
                      <line
                        x1={(winX0 + winX1) * 0.5}
                        y1={(winTop0 + winTop1) * 0.5}
                        x2={(winX0 + winX1) * 0.5}
                        y2={(winBot0 + winBot1) * 0.5}
                        stroke="#334155"
                        strokeWidth="0.9"
                        opacity="0.6"
                      />
                      {/* Handle */}
                      <circle cx={handleX} cy={handleY} r={Math.max(1.8, (x1 - x0) * 0.055)} fill="#334155" />
                    </g>
                  );
                })}
              </g>

              {/* Right Wall: Series of Closed Doors Connected Flush to the Floor */}
              <g clipPath="url(#n2-right-wall)">
                {RIGHT_CORRIDOR_DOORS.map(({ t0, t1, label }) => {
                  const x0 = lerp(1200, 695, t0);
                  const x1 = lerp(1200, 695, t1);
                  const ceil0 = lerp(0, 245, t0);
                  const ceil1 = lerp(0, 245, t1);
                  const floor0 = lerp(675, 405, t0);
                  const floor1 = lerp(675, 405, t1);
                  const top0 = lerp(ceil0, floor0, 0.23);
                  const top1 = lerp(ceil1, floor1, 0.23);
                  const bot0 = floor0;
                  const bot1 = floor1;

                  const winX0 = lerp(x0, x1, 0.28);
                  const winX1 = lerp(x0, x1, 0.72);
                  const winTop0 = lerp(top0, bot0, 0.14);
                  const winTop1 = lerp(top1, bot1, 0.14);
                  const winBot0 = lerp(top0, bot0, 0.42);
                  const winBot1 = lerp(top1, bot1, 0.42);
                  const handleX = lerp(x0, x1, 0.8);
                  const handleY = lerp(top1, bot1, 0.52);

                  return (
                    <g key={`rdoor-${label}`}>
                      <polygon
                        points={`${x0 + 4},${top0 - 5} ${x1 - 3},${top1 - 4} ${x1 - 3},${bot1} ${x0 + 4},${bot0}`}
                        fill="#475569"
                        stroke="#1e293b"
                        strokeWidth="1.6"
                      />
                      <polygon
                        points={`${x0},${top0} ${x1},${top1} ${x1},${bot1} ${x0},${bot0}`}
                        fill="#b5bfc9"
                        stroke="#334155"
                        strokeWidth="1.6"
                      />
                      <polygon
                        points={`${x0},${lerp(top0, bot0, 0.91)} ${x1},${lerp(top1, bot1, 0.91)} ${x1},${bot1} ${x0},${bot0}`}
                        fill="#8894a1"
                        stroke="#1e293b"
                        strokeWidth="1.4"
                      />
                      <line x1={x0 + 4} y1={bot0} x2={x1 - 3} y2={bot1} stroke="#0f172a" strokeWidth="2.4" />
                      <polygon
                        points={`${winX0},${winTop0} ${winX1},${winTop1} ${winX1},${winBot1} ${winX0},${winBot0}`}
                        fill="#0f172a"
                        stroke="#334155"
                        strokeWidth="1.4"
                      />
                      <line
                        x1={(winX0 + winX1) * 0.5}
                        y1={(winTop0 + winTop1) * 0.5}
                        x2={(winX0 + winX1) * 0.5}
                        y2={(winBot0 + winBot1) * 0.5}
                        stroke="#334155"
                        strokeWidth="0.9"
                        opacity="0.6"
                      />
                      <circle cx={handleX} cy={handleY} r={Math.max(1.8, (x0 - x1) * 0.055)} fill="#334155" />
                    </g>
                  );
                })}
              </g>

              {/* Perspective Scuffed Clinical Checkered Floor */}
              <polygon
                points="505,405 695,405 1200,675 0,675"
                fill="url(#n2-checker)"
                stroke="#64748b"
                strokeWidth="2"
              />
              <g clipPath="url(#n2-floor)" opacity="0.52">
                {[0, 1, 2, 3, 4, 5, 6].map((r) => (
                  <line
                    key={`n2-fr-${r}`}
                    x1="0"
                    y1={405 + r * 42}
                    x2="1200"
                    y2={405 + r * 42}
                    stroke="#475569"
                    strokeWidth="1.8"
                  />
                ))}
                {[0, 1, 2, 3, 4, 5].map((c) => (
                  <line
                    key={`n2-fc-${c}`}
                    x1={505 + c * 38}
                    y1="405"
                    x2={c * 240}
                    y2="675"
                    stroke="#475569"
                    strokeWidth="1.8"
                  />
                ))}
                <path
                  d="M220,565 Q300,552 375,570 M760,592 Q850,580 940,602"
                  fill="none"
                  stroke="#475569"
                  strokeWidth="4"
                  strokeLinecap="round"
                  opacity="0.32"
                />
              </g>

              {/* Subtle Floor Depth Fade into Darkness */}
              <g clipPath="url(#n2-floor)" pointerEvents="none">
                <rect x="0" y="405" width="1200" height="270" fill="url(#n2-floor-fade)" />
              </g>

              {/* Worn-Down Wall & Corner Cracks + Chipped Plaster */}
              <g pointerEvents="none">
                {/* Left wall-ceiling & doorway corner cracks */}
                <path
                  d="M24,14 L46,38 L39,61 L64,88 L56,114 M46,38 L69,43"
                  fill="none"
                  stroke="#334155"
                  strokeWidth="2"
                  opacity="0.72"
                />
                <path
                  d="M158,76 L171,116 L160,152 L175,186 L168,214 M171,116 L186,124"
                  fill="none"
                  stroke="#334155"
                  strokeWidth="1.7"
                  opacity="0.65"
                />
                <path
                  d="M148,554 L164,532 L159,511 L177,492"
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="1.8"
                  opacity="0.65"
                />
                {/* Right wall-ceiling & floor corner cracks */}
                <path
                  d="M1164,22 L1138,52 L1146,84 L1122,115 M1138,52 L1116,60"
                  fill="none"
                  stroke="#334155"
                  strokeWidth="2"
                  opacity="0.7"
                />
                <path
                  d="M1018,88 L1004,132 L1015,172 L998,204 M1004,132 L989,144"
                  fill="none"
                  stroke="#334155"
                  strokeWidth="1.7"
                  opacity="0.62"
                />
                <path
                  d="M1034,548 L1014,522 L1022,498 L1002,478"
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="1.8"
                  opacity="0.65"
                />
                {/* Floor corner crack near foreground */}
                <path
                  d="M84,655 L146,612 L192,620 L236,592 M146,612 L162,588"
                  fill="none"
                  stroke="#334155"
                  strokeWidth="1.9"
                  opacity="0.58"
                />
                {/* Chipped plaster / exposed dark concrete near corners */}
                <polygon points="150,552 178,539 166,574 142,570" fill="#64748b" opacity="0.55" />
                <polygon points="1030,536 1054,552 1038,566 1018,550" fill="#64748b" opacity="0.5" />
                <ellipse cx="290" cy="494" rx="22" ry="12" fill="#475569" opacity="0.22" />
              </g>

              {/* Heavy Abyssal Darkness & Surrounding Light Vignette Ahead */}
              <rect width="1200" height="675" fill="url(#n2-abyss-vignette)" pointerEvents="none" />
              {/* Distant Floor/Wall Cutoff Into Pure Black */}
              <rect x="495" y="238" width="210" height="174" fill="#000000" opacity="0.92" pointerEvents="none" />

              {/* Dither overlay matching Keele's Room */}
              <rect width="1200" height="675" fill="url(#n2-dither)" pointerEvents="none" />
            </svg>

            {/* Clinical Lighting Wash & Heavy Edge Shadows */}
            <div
              className="pointer-events-none absolute -inset-[2px]"
              style={{
                background:
                  'radial-gradient(ellipse 68% 60% at 50% 42%, rgba(241, 245, 249, 0.08) 0%, rgba(15, 23, 42, 0.28) 62%, rgba(0, 0, 0, 0.78) 100%)',
              }}
            />
            <div
              className="pointer-events-none absolute -inset-[2px]"
              style={{
                boxShadow:
                  'inset 95px 0 95px -24px rgba(2,6,10,0.78), inset -95px 0 95px -24px rgba(2,6,10,0.78), inset 0 60px 72px -16px rgba(2,6,10,0.72), inset 0 -64px 72px -16px rgba(0,0,0,0.82)',
              }}
            />

            {/* Mr. Keele Cutscene Sprite: Emerges from hallway darkness ahead and walks directly up to the player's mask */}
            {keeleVisible && (
              <div
                className="absolute left-1/2 pointer-events-none z-20 will-change-transform"
                style={{
                  height: `${keeleHeightPct}%`,
                  bottom: `${keeleBottomPct + walkBobPct}%`,
                  transform: `translate3d(calc(-50% + ${walkSwayPx}px), 0, 0)`,
                  opacity: keeleOpacity,
                }}
              >
                <img
                  src="/assets/aistudio/mr_keele_cutscene_a6930cec.webp"
                  alt="Mr. Keele"
                  className="h-full w-auto max-w-none object-contain pointer-events-none select-none"
                  style={{
                    filter: `brightness(${keeleBrightness}) contrast(0.92) saturate(0.64) drop-shadow(0 12px 24px rgba(0, 0, 0, 0.9))`,
                  }}
                />
              </div>
            )}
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

      {/* Camera Film Grain, Vignette, Scanlines & Live CCTV Static */}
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
      <div className="pointer-events-none absolute -inset-[2px] z-30 bg-slate-950/10" />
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
