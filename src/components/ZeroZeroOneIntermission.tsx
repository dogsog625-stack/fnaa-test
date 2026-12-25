import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';

const CUTSCENE_AUDIO_SRC = '/assets/aistudio/001_cutscene_3d18289b.wav';
const CRIME_SCENE_IMAGE_SRC = '/assets/aistudio/crimescene_fce23de5.jpg';

// Exact cue timestamps (seconds)
const WHITE_PEAK_SEC = 0.4;
const BLACK_FADE_START_SEC = 1.4;
const BLACK_FADE_DURATION_SEC = 0.75;
const IMAGE_FADE_START_SEC = 1.8;
const GLITCH_START_SEC = 30.0;
const FALLBACK_AUDIO_DURATION_SEC = 34.0;
const RECONNECTING_DURATION_MS = 3000;

// Overscan scale guarantees image edges never appear during the rightward pan.
// With scale(1.26) around center: max safe translateX is +/- 13% of container width.
const IMAGE_SCALE = 1.26;
const PAN_START_PCT = -10.5;
const PAN_END_PCT = 10.5;

interface GlitchBar {
  topPct: number;
  leftPct: number;
  widthPct: number;
  heightPx: number;
  opacity: number;
  color: string;
}

interface ZeroZeroOneIntermissionProps {
  onComplete: () => void;
}

function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

export function ZeroZeroOneIntermission({ onComplete }: ZeroZeroOneIntermissionProps) {
  const [phase, setPhase] = useState<'cutscene' | 'reconnecting'>('cutscene');
  const [ellipsisCount, setEllipsisCount] = useState<number>(1);
  const [glitchBars, setGlitchBars] = useState<GlitchBar[]>([]);

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const whiteLayerRef = useRef<HTMLDivElement | null>(null);
  const blackLayerRef = useRef<HTMLDivElement | null>(null);
  const imageWrapRef = useRef<HTMLDivElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const atmosphereRef = useRef<HTMLDivElement | null>(null);
  const glitchOverlayRef = useRef<HTMLDivElement | null>(null);
  const fadeOutLayerRef = useRef<HTMLDivElement | null>(null);
  const staticCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Main cutscene audio + RAF timeline controller
  useEffect(() => {
    let rafId = 0;
    let reconnectingTimerId: number | null = null;
    let ended = false;
    let unmounted = false;
    let lastGlitchFrameMs = 0;

    const audio = new Audio(CUTSCENE_AUDIO_SRC);
    audio.preload = 'auto';
    audio.loop = false;
    audio.volume = soundEngine.getMuted() ? 0 : 0.95;

    let audioFailed = false;
    let audioHasStarted = false;
    let knownDuration = FALLBACK_AUDIO_DURATION_SEC;
    const wallStartMs = performance.now();

    const finishCutscene = () => {
      if (ended || unmounted) return;
      ended = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      try {
        audio.pause();
      } catch {
        // ignore
      }
      setGlitchBars([]);
      setPhase('reconnecting');
      reconnectingTimerId = window.setTimeout(() => {
        if (!unmounted) {
          onCompleteRef.current();
        }
      }, RECONNECTING_DURATION_MS);
    };

    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        knownDuration = audio.duration;
      }
    };

    const handlePlaying = () => {
      audioHasStarted = true;
    };

    const handleEnded = () => {
      finishCutscene();
    };

    const handleError = () => {
      audioFailed = true;
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('playing', handlePlaying);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    try {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        void playPromise.catch(() => {
          // If autoplay is blocked or fails, use wall-clock fallback to advance visuals
          audioFailed = true;
        });
      }
    } catch {
      audioFailed = true;
    }

    const drawStaticFrame = (intensity: number) => {
      const canvas = staticCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      const img = ctx.createImageData(w, h);
      const data = img.data;
      const alphaMax = Math.round(clamp01(intensity) * 190);
      for (let i = 0; i < data.length; i += 4) {
        const v = Math.random() * 255;
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = v;
        data[i + 3] = Math.random() < 0.65 ? alphaMax : Math.round(alphaMax * 0.25);
      }
      ctx.putImageData(img, 0, 0);
    };

    const step = (nowMs: number) => {
      if (ended || unmounted) return;

      const wallElapsedSec = (nowMs - wallStartMs) / 1000;
      const t =
        audioHasStarted && !audioFailed && Number.isFinite(audio.currentTime)
          ? audio.currentTime
          : wallElapsedSec;

      if (audioFailed && t >= knownDuration) {
        finishCutscene();
        return;
      }

      // 1. White fade-in peaking at 0.4s
      const whiteOpacity = clamp01(t / WHITE_PEAK_SEC);
      if (whiteLayerRef.current) {
        whiteLayerRef.current.style.opacity = whiteOpacity.toFixed(4);
      }

      // 2. Black fade-in starting at 1.4s (1 second after 0.4s)
      const blackOpacity = clamp01((t - BLACK_FADE_START_SEC) / BLACK_FADE_DURATION_SEC);
      if (blackLayerRef.current) {
        blackLayerRef.current.style.opacity = blackOpacity.toFixed(4);
      }

      // 3. Crime scene image subtle gradual fade-in & constant slow rightward pan
      const panDuration = Math.max(knownDuration, 35.0);
      const panProgress = clamp01(t / panDuration);
      const translateXPct = PAN_START_PCT + (PAN_END_PCT - PAN_START_PCT) * panProgress;

      const fadeProgress = clamp01(
        (t - IMAGE_FADE_START_SEC) / (GLITCH_START_SEC - IMAGE_FADE_START_SEC)
      );
      const imageOpacity = Math.pow(fadeProgress, 1.35) * 0.82;
      if (atmosphereRef.current) {
        atmosphereRef.current.style.opacity = clamp01(fadeProgress * 2.5).toFixed(4);
      }

      // 4. At exactly 30.0s: glitch out & fade to black until audio ends
      if (t >= GLITCH_START_SEC) {
        const tailSpan = Math.max(1.5, knownDuration - GLITCH_START_SEC);
        const glitchProgress = clamp01((t - GLITCH_START_SEC) / tailSpan);
        const glitchIntensity = 0.45 + 0.55 * (1 - glitchProgress * 0.35);

        if (fadeOutLayerRef.current) {
          fadeOutLayerRef.current.style.opacity = Math.pow(glitchProgress, 0.9).toFixed(4);
        }

        if (glitchOverlayRef.current) {
          glitchOverlayRef.current.style.opacity = (
            clamp01(glitchIntensity) * (1 - glitchProgress * 0.72)
          ).toFixed(4);
        }

        if (nowMs - lastGlitchFrameMs >= 42) {
          lastGlitchFrameMs = nowMs;
          drawStaticFrame(glitchIntensity);

          const jitterX = (Math.random() - 0.5) * 34 * glitchIntensity;
          const jitterY = (Math.random() - 0.5) * 18 * glitchIntensity;
          const invert = Math.random() < 0.24;
          const contrast = 1.15 + Math.random() * 1.15;
          const brightness = Math.random() < 0.28 ? 1.55 : Math.random() < 0.24 ? 0.55 : 1.05;
          const rgbSplit = (Math.random() - 0.5) * 14 * glitchIntensity;

          if (imageRef.current) {
            imageRef.current.style.opacity = (imageOpacity * (Math.random() < 0.22 ? 0.35 : 1)).toFixed(4);
            imageRef.current.style.transform = `translate3d(${translateXPct.toFixed(4)}%, 0, 0) scale(${IMAGE_SCALE})`;
            imageRef.current.style.filter = `contrast(${contrast.toFixed(2)}) brightness(${brightness.toFixed(2)})${invert ? ' invert(1)' : ''} drop-shadow(${rgbSplit.toFixed(1)}px 0 0 rgba(255,30,30,0.45))`;
          }
          if (imageWrapRef.current) {
            imageWrapRef.current.style.transform = `translate3d(${jitterX.toFixed(1)}px, ${jitterY.toFixed(1)}px, 0)`;
          }

          const barCount = 8 + Math.floor(Math.random() * 10);
          const nextBars: GlitchBar[] = [];
          for (let i = 0; i < barCount; i++) {
            const fullWidth = Math.random() < 0.45;
            const roll = Math.random();
            const color =
              roll < 0.48
                ? '#ffffff'
                : roll < 0.78
                  ? '#000000'
                  : roll < 0.89
                    ? 'rgba(255, 25, 25, 0.85)'
                    : 'rgba(110, 235, 255, 0.75)';
            nextBars.push({
              topPct: Math.random() * 96,
              leftPct: fullWidth ? 0 : Math.random() * 62,
              widthPct: fullWidth ? 100 : 22 + Math.random() * 78,
              heightPx: 2 + Math.floor(Math.random() * 26),
              opacity: 0.35 + Math.random() * 0.65,
              color,
            });
          }
          setGlitchBars(nextBars);
        }
      } else {
        if (imageRef.current) {
          imageRef.current.style.opacity = imageOpacity.toFixed(4);
          imageRef.current.style.transform = `translate3d(${translateXPct.toFixed(4)}%, 0, 0) scale(${IMAGE_SCALE})`;
          imageRef.current.style.filter = 'contrast(1.06) brightness(0.95)';
        }
        if (imageWrapRef.current) {
          imageWrapRef.current.style.transform = 'translate3d(0px, 0px, 0)';
        }
        if (glitchOverlayRef.current) {
          glitchOverlayRef.current.style.opacity = '0';
        }
        if (fadeOutLayerRef.current) {
          fadeOutLayerRef.current.style.opacity = '0';
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      unmounted = true;
      ended = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      if (reconnectingTimerId !== null) {
        window.clearTimeout(reconnectingTimerId);
      }
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('playing', handlePlaying);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // ignore
      }
    };
  }, []);

  // Animate ellipsis during the 3-second Reconnecting phase
  useEffect(() => {
    if (phase !== 'reconnecting') return;
    setEllipsisCount(1);
    const id = window.setInterval(() => {
      setEllipsisCount((prev) => (prev >= 3 ? 1 : prev + 1));
    }, 450);
    return () => window.clearInterval(id);
  }, [phase]);

  return (
    <div
      className="absolute inset-0 z-[105] bg-black overflow-hidden select-none pointer-events-auto"
      aria-live="polite"
    >
      {phase === 'cutscene' ? (
        <>
          {/* White fade layer (0.0s -> 0.4s) */}
          <div
            ref={whiteLayerRef}
            className="absolute inset-0 bg-white pointer-events-none"
            style={{ opacity: 0 }}
          />

          {/* Black fade layer (1.4s -> 2.15s) */}
          <div
            ref={blackLayerRef}
            className="absolute inset-0 bg-black pointer-events-none"
            style={{ opacity: 0 }}
          />

          {/* Crime scene image slowly fading in and drifting right */}
          <div
            ref={imageWrapRef}
            className="absolute inset-0 overflow-hidden pointer-events-none"
          >
            <img
              ref={imageRef}
              src={CRIME_SCENE_IMAGE_SRC}
              alt=""
              draggable={false}
              className="absolute inset-0 w-full h-full object-cover select-none will-change-transform"
              style={{
                opacity: 0,
                transform: `translate3d(${PAN_START_PCT}%, 0, 0) scale(${IMAGE_SCALE})`,
                transformOrigin: 'center center',
              }}
            />
          </div>

          {/* Subtle analog vignette & scanlines (fade in with crime scene so white flash stays pure) */}
          <div
            ref={atmosphereRef}
            className="absolute inset-0 pointer-events-none"
            style={{ opacity: 0 }}
          >
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(0,0,0,0) 42%, rgba(0,0,0,0.78) 100%)',
              }}
            />
            <div
              className="absolute inset-0 pointer-events-none opacity-20"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(to bottom, rgba(255,255,255,0.08) 0px, rgba(255,255,255,0.08) 1px, transparent 1px, transparent 3px)',
              }}
            />
          </div>

          {/* 30s Glitch Layer */}
          <div
            ref={glitchOverlayRef}
            className="absolute inset-0 pointer-events-none overflow-hidden"
            style={{ opacity: 0 }}
          >
            <canvas
              ref={staticCanvasRef}
              width={320}
              height={180}
              className="absolute inset-0 w-full h-full mix-blend-screen"
              style={{ imageRendering: 'pixelated' }}
            />
            {glitchBars.map((bar, idx) => (
              <div
                key={idx}
                className="absolute"
                style={{
                  top: `${bar.topPct}%`,
                  left: `${bar.leftPct}%`,
                  width: `${bar.widthPct}%`,
                  height: `${bar.heightPx}px`,
                  opacity: bar.opacity,
                  backgroundColor: bar.color,
                }}
              />
            ))}
          </div>

          {/* Final fade-out to pure black from 30s to audio end */}
          <div
            ref={fadeOutLayerRef}
            className="absolute inset-0 bg-black pointer-events-none"
            style={{ opacity: 0 }}
          />
        </>
      ) : (
        <div className="absolute inset-0 bg-black flex items-center justify-center">
          <div className="font-fnaf text-white text-[42px] tracking-[0.14em] uppercase flex items-baseline">
            <span>Reconnecting</span>
            <span className="inline-block w-[3ch] text-left">
              {'.'.repeat(ellipsisCount)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
