import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { preloadImage, TITLE_BG_SRC } from '../assets/spritePreloader';
import { getTitleAudio } from '../audio/titleAudio';

interface TitleScreenProps {
  currentNight: number;
  earnedStars?: number;
  onStartGame: () => void;
  onNewGame: () => void;
}

type HeadId = 'left' | 'middle' | 'right';

interface HeadRegion {
  id: HeadId;
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
}

const HEAD_REGIONS: HeadRegion[] = [
  { id: 'left', leftPct: 61.5, topPct: 23, widthPct: 10.5, heightPct: 23 },
  { id: 'middle', leftPct: 73, topPct: 23, widthPct: 10, heightPct: 22.5 },
  { id: 'right', leftPct: 84.5, topPct: 19, widthPct: 13.5, heightPct: 27.5 },
];

const EXTREME_SNAP_ANGLES = [-110, 135, 180] as const;

let cachedHeadCrops: Record<HeadId, string> | null = null;
let headCropsPromise: Promise<Record<HeadId, string> | null> | null = null;

export function prewarmTitleHeadCrops(): Promise<Record<HeadId, string> | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  if (cachedHeadCrops) {
    return Promise.resolve(cachedHeadCrops);
  }
  if (headCropsPromise) {
    return headCropsPromise;
  }

  headCropsPromise = preloadImage(TITLE_BG_SRC).then((srcImg) => {
    if (!srcImg) {
      headCropsPromise = null;
      return null;
    }

    const w = srcImg.naturalWidth || srcImg.width;
    const h = srcImg.naturalHeight || srcImg.height;
    if (w <= 0 || h <= 0) {
      headCropsPromise = null;
      return null;
    }

    const fullCanvas = document.createElement('canvas');
    fullCanvas.width = w;
    fullCanvas.height = h;
    const fullCtx = fullCanvas.getContext('2d');
    if (!fullCtx) {
      headCropsPromise = null;
      return null;
    }

    fullCtx.drawImage(srcImg, 0, 0);
    const fullData = fullCtx.getImageData(0, 0, w, h);
    const px = fullData.data;

    for (let i = 0; i < px.length; i += 4) {
      const luma = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
      if (luma < 96) {
        px[i + 3] = 0;
      }
    }
    fullCtx.putImageData(fullData, 0, 0);

    const crops = {} as Record<HeadId, string>;
    for (const region of HEAD_REGIONS) {
      const sx = Math.round((region.leftPct / 100) * w);
      const sy = Math.round((region.topPct / 100) * h);
      const sw = Math.max(1, Math.round((region.widthPct / 100) * w));
      const sh = Math.max(1, Math.round((region.heightPct / 100) * h));

      const headCanvas = document.createElement('canvas');
      headCanvas.width = sw;
      headCanvas.height = sh;
      const headCtx = headCanvas.getContext('2d');
      if (!headCtx) continue;

      headCtx.drawImage(fullCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
      const headImg = headCtx.getImageData(0, 0, sw, sh);
      const hd = headImg.data;
      const rx = sw / 2;
      const ry = sh / 2;

      // Soft elliptical edge trim so no corner sky/foliage stipples rotate with the head
      for (let y = 0; y < sh; y++) {
        for (let x = 0; x < sw; x++) {
          const nx = (x - rx) / rx;
          const ny = (y - ry) / ry;
          const dist = Math.sqrt(nx * nx + ny * ny);
          const idx = (y * sw + x) * 4;
          if (dist >= 1.0) {
            hd[idx + 3] = 0;
          } else if (dist > 0.84) {
            const fade = 1 - (dist - 0.84) / 0.16;
            hd[idx + 3] = Math.round(hd[idx + 3] * fade);
          }
        }
      }

      headCtx.putImageData(headImg, 0, 0);
      crops[region.id] = headCanvas.toDataURL('image/png');
    }

    cachedHeadCrops = crops;
    return crops;
  });

  return headCropsPromise;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  currentNight,
  earnedStars = 0,
  onStartGame,
  onNewGame,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [titleMuted, setTitleMuted] = useState(false);
  const [titleVolume, setTitleVolume] = useState<number>(() => {
    if (typeof window === 'undefined') return 0.75;
    try {
      const saved = window.localStorage.getItem('wynce_island_title_volume');
      if (saved !== null) {
        const parsed = Number(saved);
        if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    return 0.75;
  });
  const [volumeControlHovered, setVolumeControlHovered] = useState(false);
  const [isDraggingVolume, setIsDraggingVolume] = useState(false);
  const [headCrops, setHeadCrops] = useState<Record<HeadId, string> | null>(() => cachedHeadCrops);
  const [microOffset, setMicroOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [glitchBurst, setGlitchBurst] = useState<{
    angles: Partial<Record<HeadId, number>>;
    invertActive: boolean;
    tearTop: number;
    tearHeight: number;
    secondTearTop: number;
  } | null>(null);
  const staticCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const titleAudioRef = useRef<HTMLAudioElement | null>(null);
  const muteButtonRef = useRef<HTMLButtonElement | null>(null);
  const titleMutedRef = useRef(false);
  const titleVolumeRef = useRef(titleVolume);
  const lastNonZeroVolumeRef = useRef(titleVolume > 0 ? titleVolume : 0.75);

  titleVolumeRef.current = titleVolume;

  // Key out near-black background pixels and slice 3 separate neck-pivoted head sprites via offscreen canvas
  useEffect(() => {
    if (cachedHeadCrops) {
      setHeadCrops(cachedHeadCrops);
      return;
    }

    let active = true;
    void prewarmTitleHeadCrops().then((crops) => {
      if (active && crops) {
        setHeadCrops(crops);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  // Exclusive looping audio for the title screen only
  useEffect(() => {
    const audio = getTitleAudio();
    if (!audio) return;

    audio.loop = true;
    audio.currentTime = 0;
    audio.volume = titleVolumeRef.current;
    audio.muted = titleMutedRef.current || titleVolumeRef.current === 0;
    titleAudioRef.current = audio;

    let active = true;

    const removeUnlockListeners = () => {
      window.removeEventListener('pointerdown', handleGestureUnlock, true);
      window.removeEventListener('pointerup', handleGestureUnlock, true);
      window.removeEventListener('mousedown', handleGestureUnlock, true);
      window.removeEventListener('touchstart', handleGestureUnlock, true);
      window.removeEventListener('keydown', handleGestureUnlock, true);
      audio.removeEventListener('canplay', handleMediaReady);
      audio.removeEventListener('canplaythrough', handleMediaReady);
    };

    const tryPlay = () => {
      if (!active) return;
      audio.volume = titleVolumeRef.current;
      audio.muted = titleMutedRef.current || titleVolumeRef.current === 0;
      const playPromise = audio.play();
      if (playPromise) {
        playPromise
          .then(() => {
            if (!active) {
              audio.pause();
              audio.currentTime = 0;
              return;
            }
            removeUnlockListeners();
          })
          .catch(() => {
            // Browser blocked autoplay before user gesture; listeners remain armed
          });
      }
    };

    const handleMediaReady = () => {
      if (!active || !audio.paused) return;
      tryPlay();
    };

    const handleGestureUnlock = (e: Event) => {
      if (!active) return;
      // If clicking directly on the mute button while audio is still paused from autoplay block,
      // let handleToggleTitleMute start playback unmuted without double-toggling into mute.
      if (
        e.type !== 'keydown' &&
        muteButtonRef.current &&
        e.target instanceof Node &&
        muteButtonRef.current.contains(e.target)
      ) {
        return;
      }
      tryPlay();
    };

    window.addEventListener('pointerdown', handleGestureUnlock, { capture: true, passive: true });
    window.addEventListener('pointerup', handleGestureUnlock, { capture: true, passive: true });
    window.addEventListener('mousedown', handleGestureUnlock, { capture: true, passive: true });
    window.addEventListener('touchstart', handleGestureUnlock, { capture: true, passive: true });
    window.addEventListener('keydown', handleGestureUnlock, { capture: true, passive: true });
    audio.addEventListener('canplay', handleMediaReady);
    audio.addEventListener('canplaythrough', handleMediaReady);
    tryPlay();

    return () => {
      active = false;
      removeUnlockListeners();
      audio.pause();
      audio.currentTime = 0;
      titleAudioRef.current = null;
    };
  }, []);

  // Constant Micro-Twitch: every 60ms offset clipped head regions (-2..+2px), snapping back to (0, 0) on next tick
  useEffect(() => {
    let shouldOffset = true;
    const intervalId = window.setInterval(() => {
      if (shouldOffset) {
        const dx = Math.floor(Math.random() * 5) - 2; // -2 to +2 px
        const dy = Math.floor(Math.random() * 5) - 2; // -2 to +2 px
        setMicroOffset({ x: dx, y: dy });
      } else {
        setMicroOffset({ x: 0, y: 0 });
      }
      shouldOffset = !shouldOffset;
    }, 60);

    return () => window.clearInterval(intervalId);
  }, []);

  // Random Extreme Neck-Snap Glitch Bursts: every 1.5-3.5s pick 1 or all 3 heads, snap to -110deg/+135deg/180deg for 90-140ms
  useEffect(() => {
    let scheduleTimer = 0;
    let invertTimer = 0;
    let resetTimer = 0;
    let active = true;

    const queueNextBurst = () => {
      if (!active) return;
      const delayMs = 1500 + Math.random() * 2000; // 1.5s to 3.5s
      scheduleTimer = window.setTimeout(() => {
        if (!active) return;
        const snapAll = Math.random() < 0.35;
        const selectedHeads: HeadId[] = snapAll
          ? ['left', 'middle', 'right']
          : [HEAD_REGIONS[Math.floor(Math.random() * HEAD_REGIONS.length)].id];

        const angles: Partial<Record<HeadId, number>> = {};
        for (const id of selectedHeads) {
          angles[id] =
            EXTREME_SNAP_ANGLES[Math.floor(Math.random() * EXTREME_SNAP_ANGLES.length)];
        }

        const holdDurationMs = 90 + Math.floor(Math.random() * 51); // 90ms to 140ms
        const tearTop = 14 + Math.random() * 68;
        const tearHeight = 10 + Math.random() * 22;
        const secondTearTop = (tearTop + 28) % 85;

        setGlitchBurst({
          angles,
          invertActive: true,
          tearTop,
          tearHeight,
          secondTearTop,
        });

        // Brief invert(1) flash at impact while keeping the snapped neck legible for the full 90-140ms hold
        invertTimer = window.setTimeout(() => {
          if (!active) return;
          setGlitchBurst((prev) => (prev ? { ...prev, invertActive: false } : null));
        }, 45);

        resetTimer = window.setTimeout(() => {
          if (!active) return;
          setGlitchBurst(null);
          queueNextBurst();
        }, holdDurationMs);
      }, delayMs);
    };

    queueNextBurst();

    return () => {
      active = false;
      window.clearTimeout(scheduleTimer);
      window.clearTimeout(invertTimer);
      window.clearTimeout(resetTimer);
    };
  }, []);

  useEffect(() => {
    if (!isDraggingVolume) return;
    const stopDrag = () => setIsDraggingVolume(false);
    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointercancel', stopDrag);
    return () => {
      window.removeEventListener('pointerup', stopDrag);
      window.removeEventListener('pointercancel', stopDrag);
    };
  }, [isDraggingVolume]);

  const handleToggleTitleMute = () => {
    const audio = titleAudioRef.current;
    const currentlyEffectiveMuted = titleMuted || titleVolume === 0;

    // If audio hasn't started playing yet because browser autoplay blocked it,
    // clicking the unmuted icon should start playback unmuted rather than muting it.
    if (audio && audio.paused && !currentlyEffectiveMuted) {
      audio.volume = titleVolume;
      audio.muted = false;
      void audio.play().catch(() => {});
      return;
    }

    const nextMuted = !currentlyEffectiveMuted;
    let nextVolume = titleVolume;

    if (!nextMuted && nextVolume === 0) {
      nextVolume = lastNonZeroVolumeRef.current > 0 ? lastNonZeroVolumeRef.current : 0.75;
      titleVolumeRef.current = nextVolume;
      setTitleVolume(nextVolume);
      try {
        window.localStorage.setItem('wynce_island_title_volume', String(nextVolume));
      } catch {
        // ignore storage errors
      }
    }

    titleMutedRef.current = nextMuted;
    setTitleMuted(nextMuted);

    if (audio) {
      audio.volume = nextVolume;
      audio.muted = nextMuted;
      if (!nextMuted && audio.paused) {
        void audio.play().catch(() => {});
      }
    }
  };

  const handleTitleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextVolume = Math.max(0, Math.min(1, Number(e.target.value)));
    if (nextVolume > 0) {
      lastNonZeroVolumeRef.current = nextVolume;
    }
    const nextMuted = nextVolume === 0;

    titleVolumeRef.current = nextVolume;
    titleMutedRef.current = nextMuted;
    setTitleVolume(nextVolume);
    setTitleMuted(nextMuted);

    try {
      window.localStorage.setItem('wynce_island_title_volume', String(nextVolume));
    } catch {
      // ignore storage errors
    }

    const audio = titleAudioRef.current;
    if (audio) {
      audio.volume = nextVolume;
      audio.muted = nextMuted;
      if (!nextMuted && audio.paused) {
        void audio.play().catch(() => {});
      }
    }
  };

  const handleStartClick = () => {
    if (titleAudioRef.current) {
      titleAudioRef.current.pause();
      titleAudioRef.current.currentTime = 0;
    }
    onStartGame();
  };

  const handleNewGameClick = () => {
    if (titleAudioRef.current) {
      titleAudioRef.current.pause();
      titleAudioRef.current.currentTime = 0;
    }
    onNewGame();
  };

  // Live CRT static noise overlay over the entire start page
  useEffect(() => {
    const canvas = staticCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const renderStatic = () => {
      const w = canvas.width;
      const h = canvas.height;
      const imgData = ctx.createImageData(w, h);
      const data = imgData.data;

      for (let i = 0; i < data.length; i += 4) {
        const shade = Math.random() < 0.28 ? (Math.random() < 0.5 ? 255 : 0) : Math.random() * 255;
        data[i] = shade;
        data[i + 1] = shade;
        data[i + 2] = shade;
        data[i + 3] = 68;
      }
      ctx.putImageData(imgData, 0, 0);

      // Frequent harsh horizontal VHS static tear lines
      if (Math.random() < 0.55) {
        const bandY = Math.floor(Math.random() * h);
        const bandH = 2 + Math.floor(Math.random() * 8);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
        ctx.fillRect(0, bandY, w, bandH);
      }
      if (Math.random() < 0.25) {
        const bandY = Math.floor(Math.random() * h);
        const bandH = 1 + Math.floor(Math.random() * 4);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
        ctx.fillRect(0, bandY, w, bandH);
      }

      rafId = requestAnimationFrame(renderStatic);
    };

    rafId = requestAnimationFrame(renderStatic);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="relative w-full h-full bg-black text-slate-100 overflow-hidden flex items-center p-14 select-none">
      {/* Base Layer & Separate Neck-Pivoted Head Layers locked 100% x 100% inside 1280x720 stage */}
      {!imgFailed ? (
        <div className="absolute -inset-[2px] pointer-events-none overflow-hidden">
          <div className="relative w-full h-full">
            {/* Base Stationary Layer */}
            <img
              src={TITLE_BG_SRC}
              alt="Five Nights at Axcel"
              loading="eager"
              decoding="sync"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-fill block select-none"
            />

            {/* Soft-Edged Black Ovals (#000000) Hiding Original Upright Heads During Glitch Burst */}
            {glitchBurst &&
              HEAD_REGIONS.map((region) =>
                glitchBurst.angles[region.id] !== undefined ? (
                  <div
                    key={`oval-${region.id}`}
                    className="absolute pointer-events-none"
                    style={{
                      left: `${region.leftPct - 0.5}%`,
                      top: `${region.topPct - 0.5}%`,
                      width: `${region.widthPct + 1}%`,
                      height: `${region.heightPct + 1}%`,
                      background:
                        'radial-gradient(ellipse at center, #000000 66%, rgba(0,0,0,0.9) 82%, transparent 100%)',
                    }}
                  />
                ) : null
              )}

            {/* Three Separate Masked Head Layers with Individual Neck Pivots (transform-origin: 50% 85%) */}
            {headCrops &&
              HEAD_REGIONS.map((region) => {
                const snapAngle = glitchBurst?.angles[region.id];
                const isGlitching = snapAngle !== undefined;
                return (
                  <div
                    key={region.id}
                    className="absolute pointer-events-none"
                    style={{
                      left: `${region.leftPct}%`,
                      top: `${region.topPct}%`,
                      width: `${region.widthPct}%`,
                      height: `${region.heightPct}%`,
                      transformOrigin: '50% 85%',
                      transform: isGlitching
                        ? `rotate(${snapAngle}deg)`
                        : `translate3d(${microOffset.x}px, ${microOffset.y}px, 0)`,
                      filter: isGlitching && glitchBurst?.invertActive ? 'invert(1)' : 'none',
                      mixBlendMode:
                        isGlitching && glitchBurst?.invertActive ? 'normal' : 'lighten',
                    }}
                  >
                    <img
                      src={headCrops[region.id]}
                      alt=""
                      aria-hidden="true"
                      loading="eager"
                      decoding="sync"
                      className="w-full h-full block select-none"
                    />
                  </div>
                );
              })}
          </div>
        </div>
      ) : (
        <div
          className="absolute -inset-[2px] pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 25%, rgba(45, 20, 20, 0.7), rgba(2, 6, 23, 0.96) 75%)',
          }}
        />
      )}

      {/* Left-biased contrast scrim so menu text stays sharp over the building without dimming the three figures on the right */}
      <div
        className="absolute -inset-[2px] pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.62) 38%, rgba(0,0,0,0.12) 56%, rgba(0,0,0,0.04) 100%)',
        }}
      />

      {/* Random 80ms Glitch Horizontal Scanline / Static Tear Overlay */}
      {glitchBurst && (
        <div className="absolute -inset-[2px] z-[25] pointer-events-none overflow-hidden">
          <div
            className="absolute inset-x-0 bg-white/75 mix-blend-difference"
            style={{
              top: `${glitchBurst.tearTop}%`,
              height: `${glitchBurst.tearHeight}px`,
              boxShadow: '0 0 18px rgba(255,255,255,0.85)',
            }}
          />
          <div
            className="absolute inset-x-0 bg-slate-200/55"
            style={{
              top: `${glitchBurst.secondTearTop}%`,
              height: '4px',
            }}
          />
          <div
            className="absolute inset-x-0 h-full opacity-35"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(255,255,255,0.45) 0 2px, transparent 2px 6px)',
            }}
          />
        </div>
      )}

      {/* LEFT SIDE ONLY (Over Dark Building Area): Stationary Title Text & Menu Buttons */}
      <main className="relative z-40 w-full max-w-[46%] min-w-[270px] flex flex-col items-start gap-5 pr-4">
        <h1 className="font-display text-7xl font-bold text-white tracking-tight leading-[0.95] text-left drop-shadow-[0_6px_24px_rgba(0,0,0,0.98)]">
          Five Nights
          <br />
          at Axcel
        </h1>

        {earnedStars > 0 && (
          <div
            className="flex items-center gap-3"
            aria-label={`${earnedStars} completion ${earnedStars === 1 ? 'star' : 'stars'}`}
          >
            {Array.from({ length: earnedStars }).map((_, idx) => (
              <svg
                key={idx}
                viewBox="0 0 24 24"
                className="w-9 h-9 drop-shadow-[0_0_12px_rgba(250,204,21,0.65)]"
                aria-hidden="true"
              >
                <polygon
                  points="12,2 14.9,8.6 22,9.3 16.6,14 18.2,21 12,17.3 5.8,21 7.4,14 2,9.3 9.1,8.6"
                  fill="#facc15"
                  stroke="#854d0e"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
              </svg>
            ))}
          </div>
        )}

        <div className="flex flex-col items-start gap-2.5">
          <button
            type="button"
            onClick={handleStartClick}
            className="group relative py-1.5 pl-0 pr-4 bg-transparent border-0 text-white hover:text-red-300 font-display text-4xl font-bold tracking-wider flex items-center transition-colors active:scale-95 cursor-pointer whitespace-nowrap focus:outline-none [text-shadow:0_4px_14px_rgba(0,0,0,0.95)]"
          >
            <span
              aria-hidden="true"
              className="absolute right-full pr-2.5 inline-block text-right opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity pointer-events-none"
            >
              &gt;&gt;
            </span>
            <span>{currentNight > 1 ? `Continue · Night ${currentNight}` : 'Play'}</span>
          </button>

          {currentNight > 1 && (
            <button
              type="button"
              onClick={handleNewGameClick}
              className="group relative py-1.5 pl-0 pr-4 bg-transparent border-0 text-slate-200 hover:text-white font-display text-3xl font-semibold tracking-wider flex items-center transition-colors active:scale-95 cursor-pointer whitespace-nowrap focus:outline-none [text-shadow:0_4px_14px_rgba(0,0,0,0.95)]"
            >
              <span
                aria-hidden="true"
                className="absolute right-full pr-2.5 inline-block text-right opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity pointer-events-none"
              >
                &gt;&gt;
              </span>
              <span>New Game</span>
            </button>
          )}
        </div>
      </main>

      {/* Bottom-Right Title Screen Audio Mute Toggle + Hover Volume Slider */}
      <div
        onMouseEnter={() => setVolumeControlHovered(true)}
        onMouseLeave={() => setVolumeControlHovered(false)}
        className="absolute bottom-6 right-6 z-40 flex items-center gap-2.5"
      >
        {(volumeControlHovered || isDraggingVolume) && (
          <div className="flex items-center gap-2.5 px-3 py-1.5 bg-black/80 border border-slate-600/70 rounded-xs shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={titleMuted ? 0 : titleVolume}
              onPointerDown={() => setIsDraggingVolume(true)}
              onChange={handleTitleVolumeChange}
              aria-label="Title Audio Volume"
              className={`w-28 h-1.5 cursor-pointer bg-slate-700 rounded-xs ${
                titleMuted || titleVolume === 0 ? 'accent-red-400' : 'accent-emerald-400'
              }`}
            />
            <span className="font-mono-tabular text-sm text-slate-200 w-9 text-right leading-none">
              {Math.round((titleMuted ? 0 : titleVolume) * 100)}%
            </span>
          </div>
        )}
        <button
          ref={muteButtonRef}
          type="button"
          onClick={handleToggleTitleMute}
          aria-label={titleMuted || titleVolume === 0 ? 'Unmute Title Audio' : 'Mute Title Audio'}
          title={titleMuted || titleVolume === 0 ? 'Unmute Title Audio' : 'Mute Title Audio'}
          className="p-2 bg-transparent border-0 text-slate-200 hover:text-white flex items-center justify-center transition-transform hover:scale-110 active:scale-95 cursor-pointer focus:outline-none drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]"
        >
          {titleMuted || titleVolume === 0 ? (
            <VolumeX className="w-7 h-7 text-red-400" />
          ) : (
            <Volume2 className="w-7 h-7 text-emerald-400" />
          )}
        </button>
      </div>

      {/* CRT Static Noises & Scanlines Over Entire First Page */}
      <div className="crt-scanlines absolute -inset-[2px] z-20 pointer-events-none opacity-80" />
      <canvas
        ref={staticCanvasRef}
        width={360}
        height={200}
        className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] z-30 pointer-events-none mix-blend-screen opacity-75"
      />
    </div>
  );
};
