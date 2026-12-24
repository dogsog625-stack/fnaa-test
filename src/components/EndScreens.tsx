import React, { useEffect, useRef, useState } from 'react';
import { Phone, PhoneOff } from 'lucide-react';
import type { JumpscareId } from '../types/game';
import { soundEngine } from '../audio/soundEngine';

interface JumpscareOverlayProps {
  attacker: JumpscareId;
  isPowerOut?: boolean;
  isWitheredNight6?: boolean;
  onOfficeShakeChange?: (offset: { x: number; y: number } | null) => void;
  subscribeAudioEnd?: (onEnded: () => void) => () => void;
  onStaticPhaseStart?: () => void;
  onComplete?: () => void;
}

const LIVE_OFFICE_SPRITES: Record<
  JumpscareId,
  { src: string; topPct: number; label: string; rSlope: number; gSlope: number; bSlope: number; cssFilter: string }
> = {
  mr_ng: {
    src: '/assets/aistudio/ng_jumpscare_1_e2e390fb.png',
    topPct: -1,
    label: 'Mr. Ng',
    rSlope: 0.85,
    gSlope: 0.91,
    bSlope: 0.89,
    cssFilter: 'contrast(1.10) saturate(0.84)',
  },
  mr_wynce: {
    src: '/assets/aistudio/wynce_jumpscare_1_b706b9ef.png',
    topPct: -3,
    label: 'Mr. Wynce',
    rSlope: 0.82,
    gSlope: 0.89,
    bSlope: 0.87,
    cssFilter: 'contrast(1.12) saturate(0.80)',
  },
  mr_tai: {
    src: '/assets/aistudio/tai_jumpscare_1_29f643b9.png',
    topPct: -5,
    label: 'Mr. Tai',
    rSlope: 0.81,
    gSlope: 0.89,
    bSlope: 0.88,
    cssFilter: 'contrast(1.12) saturate(0.74)',
  },
  keele: {
    src: '/assets/aistudio/keele_jumpscare_1_f291e8c2.png',
    topPct: -9,
    label: 'Keele',
    rSlope: 0.84,
    gSlope: 0.90,
    bSlope: 0.89,
    cssFilter: 'contrast(1.10) saturate(0.82)',
  },
  golden_wynce: {
    src: '/assets/aistudio/golden_wynce_jumpscare_1_c9a85d8e.png',
    topPct: -2,
    label: 'Golden Wynce',
    rSlope: 0.88,
    gSlope: 0.89,
    bSlope: 0.80,
    cssFilter: 'contrast(1.14) saturate(0.86)',
  },
  white_tai: {
    src: '/assets/aistudio/white_tai_fr_jumpscare_95145971.jpg',
    topPct: 0,
    label: 'White Tai',
    rSlope: 1,
    gSlope: 1,
    bSlope: 1,
    cssFilter: '',
  },
  funtime_ng: {
    src: '/assets/aistudio/funtime_ng_jumpscare_f61b6381.png',
    topPct: -4,
    label: 'Funtime Ng',
    rSlope: 0.85,
    gSlope: 0.90,
    bSlope: 0.89,
    cssFilter: 'contrast(1.12) saturate(0.84)',
  },
};

type Night6WitheredAttacker = 'mr_wynce' | 'mr_ng' | 'mr_tai' | 'keele';

const NIGHT6_WITHERED_SPRITES: Record<
  Night6WitheredAttacker,
  { src: string; topPct: number; scaleMult: number; label: string }
> = {
  mr_wynce: {
    src: '/assets/aistudio/withered_wynce_jumpscare_8ee5321b.webp',
    topPct: 2,
    scaleMult: 1.0,
    label: 'Withered Mr. Wynce',
  },
  mr_ng: {
    src: '/assets/aistudio/withered_ng_jumpscare_9f24e69b.webp',
    topPct: -2,
    scaleMult: 1.08,
    label: 'Withered Mr. Ng',
  },
  mr_tai: {
    src: '/assets/aistudio/withered_tai_jumpscare_f9a85644.webp',
    topPct: -8,
    scaleMult: 1.15,
    label: 'Withered Mr. Tai',
  },
  keele: {
    src: '/assets/aistudio/withered_keele_jumpscare_eb85a4f4.webp',
    topPct: 2,
    scaleMult: 1.02,
    label: 'Withered Keele',
  },
};

export const JumpscareOverlay: React.FC<JumpscareOverlayProps> = ({
  attacker,
  isPowerOut = false,
  isWitheredNight6 = false,
  onOfficeShakeChange,
  subscribeAudioEnd,
  onStaticPhaseStart,
  onComplete,
}) => {
  const [phase, setPhase] = useState<'thrash' | 'static'>('thrash');
  const [lungeScale, setLungeScale] = useState(0.7);
  const [thrash, setThrash] = useState<{ x: number; y: number; rot: number }>({
    x: 0,
    y: 0,
    rot: 0,
  });
  const staticCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const callbacksRef = useRef({
    onOfficeShakeChange,
    subscribeAudioEnd,
    onStaticPhaseStart,
    onComplete,
  });
  callbacksRef.current = {
    onOfficeShakeChange,
    subscribeAudioEnd,
    onStaticPhaseStart,
    onComplete,
  };

  const witheredSprite =
    isWitheredNight6 &&
    (attacker === 'mr_wynce' ||
      attacker === 'mr_ng' ||
      attacker === 'mr_tai' ||
      attacker === 'keele')
      ? NIGHT6_WITHERED_SPRITES[attacker]
      : null;

  useEffect(() => {
    setPhase('thrash');
    const targetScale = witheredSprite ? 1.44 : 1.75;
    setLungeScale(attacker === 'white_tai' ? 1 : 0.7);

    // Rapidly lunge-scale over 120ms starting on the very first frame (skipped for White Tai special jumpscare)
    const rafId =
      attacker === 'white_tai'
        ? 0
        : window.requestAnimationFrame(() => {
            setLungeScale(targetScale);
          });

    // Violent FNaF-style 35ms thrashing & ±6px office shake for standard jumpscares
    const thrashInterval =
      attacker === 'white_tai'
        ? 0
        : window.setInterval(() => {
            setThrash({
              x: Math.floor(Math.random() * 41) - 20, // -20px to +20px
              y: Math.floor(Math.random() * 29) - 14, // -14px to +14px
              rot: Math.floor(Math.random() * 19) - 9, // -9deg to +9deg
            });
            callbacksRef.current.onOfficeShakeChange?.({
              x: Math.floor(Math.random() * 13) - 6, // -6px to +6px
              y: Math.floor(Math.random() * 13) - 6, // -6px to +6px
            });
          }, 35);

    let enteredStatic = false;
    let completeTimer = 0;

    const enterStaticPhase = () => {
      if (enteredStatic) return;
      enteredStatic = true;
      window.clearInterval(thrashInterval);
      callbacksRef.current.onOfficeShakeChange?.(null);
      callbacksRef.current.onStaticPhaseStart?.();
      setPhase('static');

      // Transition to Game Over after 2.8s of full-screen VHS static
      completeTimer = window.setTimeout(() => {
        callbacksRef.current.onComplete?.();
      }, 2800);
    };

    const unsubscribeAudioEnd = callbacksRef.current.subscribeAudioEnd
      ? callbacksRef.current.subscribeAudioEnd(enterStaticPhase)
      : (() => {
          const fallbackMs = witheredSprite
            ? 1863
            : attacker === 'white_tai'
              ? 4137
              : attacker === 'funtime_ng'
                ? 5281
                : attacker === 'mr_ng' || attacker === 'keele'
                  ? 1080
                  : 1180;
          const fallbackTimer = window.setTimeout(enterStaticPhase, fallbackMs);
          return () => window.clearTimeout(fallbackTimer);
        })();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(thrashInterval);
      window.clearTimeout(completeTimer);
      unsubscribeAudioEnd();
      callbacksRef.current.onOfficeShakeChange?.(null);
    };
  }, [attacker, witheredSprite]);

  // Animated VHS static canvas during the 2.8s post-jumpscare cutoff
  useEffect(() => {
    if (phase !== 'static') return;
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
        const r = Math.random();
        const shade = r < 0.35 ? 255 : r < 0.7 ? 0 : Math.floor(Math.random() * 255);
        data[i] = shade;
        data[i + 1] = shade;
        data[i + 2] = shade;
        data[i + 3] = 255;
      }
      ctx.putImageData(imgData, 0, 0);

      // Harsh horizontal VHS static tear bands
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
    return () => cancelAnimationFrame(rafId);
  }, [phase]);

  if (phase === 'static') {
    return (
      <div className="absolute -inset-[2px] z-50 bg-black overflow-hidden select-none">
        <canvas
          ref={staticCanvasRef}
          width={360}
          height={200}
          className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] pointer-events-none"
        />
        <div className="crt-scanlines absolute -inset-[2px] z-10 pointer-events-none opacity-85" />
      </div>
    );
  }

  if (attacker === 'white_tai') {
    return (
      <div className="absolute -inset-[2px] z-50 bg-black overflow-hidden pointer-events-none select-none">
        <img
          src="/assets/aistudio/white_tai_fr_jumpscare_95145971.jpg"
          alt="White Tai"
          className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] object-fill pointer-events-none select-none"
        />
      </div>
    );
  }

  if (witheredSprite) {
    const gradeFilterId = `jumpscare-n6-withered-grade-${attacker}`;
    return (
      <div className="absolute inset-0 z-40 pointer-events-none overflow-hidden select-none">
        <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
          <defs>
            <filter id={gradeFilterId} colorInterpolationFilters="sRGB">
              <feComponentTransfer>
                <feFuncR type="linear" slope={0.78} intercept={0.01} />
                <feFuncG type="linear" slope={0.82} intercept={0.012} />
                <feFuncB type="linear" slope={0.84} intercept={0.015} />
              </feComponentTransfer>
            </filter>
          </defs>
        </svg>

        <div
          className="absolute inset-0 flex items-center justify-center overflow-hidden"
          style={{
            transformOrigin: '50% 38%',
            transform: `scale(${lungeScale * witheredSprite.scaleMult})`,
            transition: 'transform 120ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <div
            className="relative w-[680px] h-[680px] flex items-center justify-center"
            style={{
              transform: `translate3d(${thrash.x}px, ${thrash.y}px, 0) rotate(${thrash.rot}deg)`,
            }}
          >
            <img
              src={witheredSprite.src}
              alt={witheredSprite.label}
              className="w-full h-full max-w-none object-contain pointer-events-none select-none"
              style={{
                transform: `translateY(${witheredSprite.topPct}%)`,
                filter: `url(#${gradeFilterId}) contrast(1.18) saturate(0.76) brightness(0.92)`,
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  const sprite = LIVE_OFFICE_SPRITES[attacker];
  const gradeFilterId = `jumpscare-room-grade-${attacker}`;

  return (
    <div className="absolute inset-0 z-40 pointer-events-none overflow-hidden select-none">
      {/* Alpha-preserving office color grade filter (zero edge halo/outline) */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <filter id={gradeFilterId} colorInterpolationFilters="sRGB">
            <feComponentTransfer>
              <feFuncR type="linear" slope={sprite.rSlope} intercept={0.01} />
              <feFuncG type="linear" slope={sprite.gSlope} intercept={0.018} />
              <feFuncB type="linear" slope={sprite.bSlope} intercept={0.015} />
            </feComponentTransfer>
          </filter>
        </defs>
      </svg>

      {/* Chest-up sprite anchored behind/above the office desk, color-graded to match the normal office lighting */}
      <div
        className="absolute bottom-[21%] left-1/2 -translate-x-1/2 w-[749px] h-[389px] overflow-hidden"
        style={{
          transformOrigin: '50% 42%',
          transform: `scale(${lungeScale})`,
          transition: 'transform 120ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <div
          className="relative w-full h-full"
          style={{
            transform: `translate3d(${thrash.x}px, ${thrash.y}px, 0) rotate(${thrash.rot}deg)`,
          }}
        >
          <img
            src={sprite.src}
            alt={sprite.label}
            className="absolute left-1/2 -translate-x-1/2 w-[634px] h-[634px] max-w-none object-contain pointer-events-none select-none"
            style={{
              top: `${sprite.topPct}%`,
              filter: `url(#${gradeFilterId}) ${sprite.cssFilter}${
                isPowerOut ? ' brightness(0.48) contrast(1.26) saturate(0.72)' : ''
              }`,
            }}
          />
        </div>
      </div>
    </div>
  );
};

interface GameOverCutsceneProps {
  onComplete: () => void;
}

export const GameOverCutscene: React.FC<GameOverCutsceneProps> = ({
  onComplete,
}) => {
  const [phase, setPhase] = useState<1 | 2>(1);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    setPhase(1);
    soundEngine.playGameOverBreathing();

    const phaseTimer = window.setTimeout(() => {
      setPhase(2);
    }, 4000);

    const endTimer = window.setTimeout(() => {
      onCompleteRef.current();
    }, 8000);

    return () => {
      window.clearTimeout(phaseTimer);
      window.clearTimeout(endTimer);
      soundEngine.stopGameOverBreathing();
    };
  }, []);

  return (
    <div className="absolute inset-0 z-50 bg-black overflow-hidden select-none">
      <img
        src="/assets/aistudio/game_over_ng_6680353e.jpg"
        alt=""
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover select-none"
        style={{ visibility: phase === 1 ? 'visible' : 'hidden' }}
      />
      <img
        src="/assets/aistudio/game_over_ng_2_6c883f29.jpg"
        alt=""
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover select-none"
        style={{ visibility: phase === 2 ? 'visible' : 'hidden' }}
      />
    </div>
  );
};

interface GameOverScreenProps {
  onRetry: () => void;
  onMenu: () => void;
}

export const GameOverScreen: React.FC<GameOverScreenProps> = ({
  onRetry,
  onMenu,
}) => {
  const staticCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [showTitle, setShowTitle] = useState(false);
  const [showActions, setShowActions] = useState(false);

  // Live TV/CRT static noise overlay visible across both light and dark image areas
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
        const shade = Math.random() * 255;
        data[i] = shade;
        data[i + 1] = shade;
        data[i + 2] = shade;
        data[i + 3] = 74;
      }
      ctx.putImageData(imgData, 0, 0);

      // Occasional horizontal CRT static tear bands
      if (Math.random() < 0.42) {
        const bandY = Math.floor(Math.random() * h);
        const bandH = 2 + Math.floor(Math.random() * 6);
        ctx.fillStyle =
          Math.random() < 0.5
            ? 'rgba(255, 255, 255, 0.28)'
            : 'rgba(0, 0, 0, 0.28)';
        ctx.fillRect(0, bandY, w, bandH);
      }

      rafId = requestAnimationFrame(renderStatic);
    };

    rafId = requestAnimationFrame(renderStatic);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Cue looping Game Over music while on the Game Over screen
  useEffect(() => {
    soundEngine.playGameOverMusic();
    return () => {
      soundEngine.stopGameOverMusic();
    };
  }, []);

  // 2s: fade in red GAME OVER text; +1s later (3s total): show Play Again & Title Menu
  useEffect(() => {
    setShowTitle(false);
    setShowActions(false);

    const titleTimerId = window.setTimeout(() => {
      setShowTitle(true);
    }, 2000);

    const actionsTimerId = window.setTimeout(() => {
      setShowActions(true);
    }, 3000);

    return () => {
      window.clearTimeout(titleTimerId);
      window.clearTimeout(actionsTimerId);
    };
  }, []);

  return (
    <div className="absolute -inset-[2px] z-50 bg-black flex items-center justify-center overflow-hidden select-none">
      {/* Fullscreen background image overshooting 1280x720 clipped stage to eliminate sub-pixel seams */}
      <img
        src="/assets/aistudio/New_Project__81__7dc99092.jpg"
        alt="Game Over"
        className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] object-fill pointer-events-none"
      />

      {/* Static noise + CRT scanline overlay */}
      <canvas
        ref={staticCanvasRef}
        width={360}
        height={200}
        className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] z-10 pointer-events-none opacity-85"
      />
      <div className="crt-scanlines absolute -inset-[2px] z-20 pointer-events-none opacity-75" />

      {/* Centered GAME OVER text & delayed borderless >> action buttons */}
      <div className="relative z-30 flex flex-col items-center justify-center px-6 text-center">
        <h2
          className={`font-display font-bold uppercase tracking-widest leading-none text-red-600 text-[176px] transition-opacity duration-1000 ease-out [text-shadow:0_6px_0_#000,0_0_28px_rgba(0,0,0,0.95),0_0_16px_rgba(220,38,38,0.6)] ${
            showTitle ? 'opacity-100' : 'opacity-0'
          }`}
        >
          GAME OVER
        </h2>

        <div
          className={`mt-8 flex flex-wrap items-center justify-center gap-8 transition-opacity duration-300 ${
            showActions ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              soundEngine.playCameraSwitch();
              onRetry();
            }}
            disabled={!showActions}
            className="group py-2 px-3 bg-transparent border-0 text-white hover:text-red-300 font-display text-3xl font-bold tracking-wider flex items-center gap-3 transition-colors active:scale-95 cursor-pointer whitespace-nowrap focus:outline-none [text-shadow:0_4px_14px_rgba(0,0,0,0.95)]"
          >
            <span
              aria-hidden="true"
              className="w-7 inline-block text-left opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity"
            >
              &gt;&gt;
            </span>
            <span>Play Again</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playCameraSwitch();
              onMenu();
            }}
            disabled={!showActions}
            className="group py-2 px-3 bg-transparent border-0 text-white hover:text-red-300 font-display text-3xl font-bold tracking-wider flex items-center gap-3 transition-colors active:scale-95 cursor-pointer whitespace-nowrap focus:outline-none [text-shadow:0_4px_14px_rgba(0,0,0,0.95)]"
          >
            <span
              aria-hidden="true"
              className="w-7 inline-block text-left opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity"
            >
              &gt;&gt;
            </span>
            <span>Title Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface NightCompleteScreenProps {
  night: number;
  onNextNight: () => void;
  onMenu: () => void;
}

export const NightCompleteScreen: React.FC<NightCompleteScreenProps> = ({
  night,
  onNextNight,
  onMenu,
}) => {
  const hasNextNight = night < 6;
  const [showActions, setShowActions] = React.useState(false);

  React.useEffect(() => {
    setShowActions(false);
    const timerId = window.setTimeout(() => {
      setShowActions(true);
    }, 10000);
    return () => window.clearTimeout(timerId);
  }, [night]);

  return (
    <div className="absolute -inset-[2px] z-50 bg-black overflow-hidden select-none">
      {/* Gigantic 6:00 AM text descending from top to exact middle over 10 seconds */}
      <h2 className="animate-six-am-descend absolute left-1/2 font-display font-bold text-white tracking-wider leading-none whitespace-nowrap text-[192px]">
        6:00 AM
      </h2>

      {/* Revealed strictly after 10 seconds */}
      {showActions && (
        <div className="absolute left-1/2 top-[66%] -translate-x-1/2 flex flex-wrap items-center justify-center gap-4 px-6">
          {night === 6 ? (
            <button
              type="button"
              onClick={() => {
                soundEngine.playCameraSwitch();
                onNextNight();
              }}
              aria-label="Proceed to ending"
              className="py-2 px-4 bg-transparent border-0 text-white hover:text-emerald-300 font-display text-5xl font-bold tracking-widest transition-colors active:scale-95 cursor-pointer whitespace-nowrap focus:outline-none"
            >
              &gt;&gt;
            </button>
          ) : (
            <>
              {hasNextNight && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playCameraSwitch();
                    onNextNight();
                  }}
                  className="group py-2 px-3 bg-transparent border-0 text-white hover:text-emerald-300 font-display text-3xl font-bold tracking-wider flex items-center gap-3 transition-colors active:scale-95 cursor-pointer whitespace-nowrap focus:outline-none"
                >
                  <span
                    aria-hidden="true"
                    className="w-7 inline-block text-left opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity"
                  >
                    &gt;&gt;
                  </span>
                  <span>Continue to Night {night + 1}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  soundEngine.playCameraSwitch();
                  onMenu();
                }}
                className="group py-2 px-3 bg-transparent border-0 text-white hover:text-emerald-300 font-display text-3xl font-bold tracking-wider flex items-center gap-3 transition-colors active:scale-95 cursor-pointer whitespace-nowrap focus:outline-none"
              >
                <span
                  aria-hidden="true"
                  className="w-7 inline-block text-left opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity"
                >
                  &gt;&gt;
                </span>
                <span>Title Menu</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};

interface NightIntroScreenProps {
  night: number;
}

export const NightIntroScreen: React.FC<NightIntroScreenProps> = ({ night }) => {
  return (
    <div className="absolute -inset-[2px] z-50 bg-black flex items-center justify-center overflow-hidden select-none">
      <div className="font-display text-white text-center font-bold tracking-widest leading-tight text-7xl">
        <div>12:00 AM</div>
        <div>NIGHT {night}</div>
      </div>
    </div>
  );
};

interface GoldenWynceWarningScreenProps {
  onComplete: () => void;
}

export const GoldenWynceWarningScreen: React.FC<GoldenWynceWarningScreenProps> = ({
  onComplete,
}) => {
  const [showText, setShowText] = useState(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    setShowText(false);
    const showTextTimerId = window.setTimeout(() => {
      setShowText(true);
    }, 2000);

    const ambienceAudio = new Audio(
      '/assets/aistudio/Five_Nights_at_Freddy_s__Ambience__-_Sound_Effect__HD__dd719775.mp3'
    );
    ambienceAudio.preload = 'auto';
    ambienceAudio.loop = false;
    ambienceAudio.volume = soundEngine.getMuted() ? 0 : 0.9;

    let finished = false;
    let fallbackTimerId = 0;

    const finish = () => {
      if (finished) return;
      finished = true;
      window.clearTimeout(fallbackTimerId);
      onCompleteRef.current();
    };

    const scheduleFallback = () => {
      if (finished) return;
      window.clearTimeout(fallbackTimerId);
      const ms =
        Number.isFinite(ambienceAudio.duration) && ambienceAudio.duration > 0
          ? Math.ceil(ambienceAudio.duration * 1000) + 450
          : 9500;
      fallbackTimerId = window.setTimeout(finish, ms);
    };

    ambienceAudio.addEventListener('ended', finish);
    ambienceAudio.addEventListener('error', () => {
      window.clearTimeout(fallbackTimerId);
      fallbackTimerId = window.setTimeout(finish, 7000);
    });
    ambienceAudio.addEventListener('loadedmetadata', scheduleFallback);
    scheduleFallback();

    void ambienceAudio.play().catch(() => {
      window.clearTimeout(fallbackTimerId);
      fallbackTimerId = window.setTimeout(finish, 7000);
    });

    return () => {
      finished = true;
      window.clearTimeout(showTextTimerId);
      window.clearTimeout(fallbackTimerId);
      ambienceAudio.removeEventListener('ended', finish);
      ambienceAudio.removeEventListener('loadedmetadata', scheduleFallback);
      try {
        ambienceAudio.pause();
        ambienceAudio.currentTime = 0;
      } catch {
        // ignore
      }
    };
  }, []);

  return (
    <div className="absolute -inset-[2px] z-50 bg-white flex items-center justify-center overflow-hidden select-none px-6">
      <h2
        className={`font-display font-bold uppercase tracking-widest text-center leading-tight text-amber-500 text-[102px] transition-opacity duration-500 [text-shadow:0_2px_0_#92400e,0_6px_18px_rgba(217,119,6,0.4)] ${
          showText ? 'opacity-100' : 'opacity-0'
        }`}
      >
        GOLDEN WYNCE IS COMING
      </h2>
    </div>
  );
};

interface Night5CutsceneScreenProps {
  onComplete: () => void;
}

type Night5CutscenePhase = 'white' | 'wynce' | 'project_83' | 'withered_wynce';

export const Night5CutsceneScreen: React.FC<Night5CutsceneScreenProps> = ({
  onComplete,
}) => {
  const [phase, setPhase] = useState<Night5CutscenePhase>('white');
  const [dialogText, setDialogText] = useState<string | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    // Preload cutscene images during the initial 1.5s white background
    const preloadUrls = [
      '/assets/aistudio/wyncewynce_37f1cfe2.webp',
      '/assets/aistudio/New_Project__83__f87ea530.jpg',
      '/assets/aistudio/withered_wynce_d9ea7997.jpg',
    ];
    preloadUrls.forEach((src) => {
      const img = new Image();
      img.src = src;
    });

    const happyBeeAudio = new Audio('/assets/aistudio/Happy_Bee_302aa8ce.mp3');
    happyBeeAudio.preload = 'auto';
    happyBeeAudio.loop = true;
    happyBeeAudio.volume = 0.85;

    const wynceSfxAudio = new Audio(
      '/assets/aistudio/wynce_sound_effect_-_SAVE_THEM_Sound_Effect_FNAF_2.mp3_67338346.wav'
    );
    wynceSfxAudio.preload = 'auto';
    wynceSfxAudio.loop = false;
    wynceSfxAudio.volume = 0.9;

    const timers: number[] = [];
    let sfxFallbackTimer = 0;
    let settled = false;

    const finishCutscene = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(sfxFallbackTimer);
      wynceSfxAudio.removeEventListener('ended', finishCutscene);
      wynceSfxAudio.removeEventListener('error', onSfxError);
      onCompleteRef.current();
    };

    const onSfxError = () => {
      window.clearTimeout(sfxFallbackTimer);
      sfxFallbackTimer = window.setTimeout(finishCutscene, 3500);
    };

    const schedule = (ms: number, fn: () => void) => {
      const id = window.setTimeout(fn, ms);
      timers.push(id);
    };

    // 0.0s -> 1.5s: White background
    // 1.5s: Wynce sprite stretched fullscreen + Happy Bee music starts
    schedule(1500, () => {
      setPhase('wynce');
      happyBeeAudio.currentTime = 0;
      void happyBeeAudio.play().catch(() => {});
    });

    // +1.0s (2.5s): Dialog 1 appears for 4s
    schedule(2500, () => {
      setDialogText('How do you feel? Do you feel great?');
    });

    // +4.0s (6.5s): Dialog 1 disappears for 1s
    schedule(6500, () => {
      setDialogText(null);
    });

    // +1.0s (7.5s): Dialog 2 appears for 4s
    schedule(7500, () => {
      setDialogText("You've almost made it to night 5. Good job.");
    });

    // +4.0s (11.5s): Dialog 2 disappears for 1s
    schedule(11500, () => {
      setDialogText(null);
    });

    // +1.0s (12.5s): Dialog 3 appears for 5s
    schedule(12500, () => {
      setDialogText("The thing is, you're not supposed to be here.");
    });

    // +5.0s (17.5s): Dialog 3 disappears for 2s
    schedule(17500, () => {
      setDialogText(null);
    });

    // +2.0s (19.5s): Display New Project (83) stretched fullscreen & cut off Happy Bee music entirely
    schedule(19500, () => {
      try {
        happyBeeAudio.pause();
        happyBeeAudio.currentTime = 0;
      } catch {
        // ignore
      }
      setPhase('project_83');
    });

    // +4.0s (23.5s): Display withered wynce.jpg stretched fullscreen & immediately play wynce sound effect
    schedule(23500, () => {
      setPhase('withered_wynce');
      wynceSfxAudio.addEventListener('ended', finishCutscene);
      wynceSfxAudio.addEventListener('error', onSfxError);

      wynceSfxAudio.currentTime = 0;
      const playPromise = wynceSfxAudio.play();
      if (playPromise) {
        playPromise.catch(() => {
          onSfxError();
        });
      }

      const fallbackMs =
        Number.isFinite(wynceSfxAudio.duration) && wynceSfxAudio.duration > 0
          ? Math.ceil(wynceSfxAudio.duration * 1000) + 1000
          : 15000;
      sfxFallbackTimer = window.setTimeout(finishCutscene, fallbackMs);
    });

    return () => {
      settled = true;
      timers.forEach((id) => window.clearTimeout(id));
      window.clearTimeout(sfxFallbackTimer);
      wynceSfxAudio.removeEventListener('ended', finishCutscene);
      wynceSfxAudio.removeEventListener('error', onSfxError);
      try {
        happyBeeAudio.pause();
        happyBeeAudio.currentTime = 0;
        wynceSfxAudio.pause();
        wynceSfxAudio.currentTime = 0;
      } catch {
        // ignore
      }
    };
  }, []);

  return (
    <div
      className={`absolute -inset-[2px] z-50 overflow-hidden select-none ${
        phase === 'white' || phase === 'wynce' ? 'bg-white' : 'bg-black'
      }`}
    >
      {phase === 'wynce' && (
        <img
          src="/assets/aistudio/wyncewynce_37f1cfe2.webp"
          alt="Mr. Wynce"
          className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] object-fill pointer-events-none"
        />
      )}

      {phase === 'project_83' && (
        <img
          src="/assets/aistudio/New_Project__83__f87ea530.jpg"
          alt="Mr. Wynce"
          className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] object-fill pointer-events-none"
        />
      )}

      {phase === 'withered_wynce' && (
        <img
          src="/assets/aistudio/withered_wynce_d9ea7997.jpg"
          alt="Withered Wynce"
          className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] object-fill pointer-events-none"
        />
      )}

      {phase === 'wynce' && dialogText && (
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-20 w-[90%] max-w-3xl bg-black/88 border-2 border-white px-8 py-5 text-center shadow-[0_12px_36px_rgba(0,0,0,0.85)]">
          <p className="font-display text-white text-4xl tracking-wide leading-snug">
            {dialogText}
          </p>
        </div>
      )}
    </div>
  );
};

interface Night6CutsceneScreenProps {
  onComplete: () => void;
}

type Night6CutscenePhase =
  | 'initial_black'
  | 'call'
  | 'post_call_black'
  | 'chat'
  | 'post_chat_black';

interface ChatMessage {
  id: number;
  sender: '17BP001' | 'You';
  text: string;
}

const CALL_DOT_FRAMES = ['...', '.', '..'] as const;

export const Night6CutsceneScreen: React.FC<Night6CutsceneScreenProps> = ({
  onComplete,
}) => {
  const [phase, setPhase] = useState<Night6CutscenePhase>('initial_black');
  const [callDotStep, setCallDotStep] = useState(0);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [awaitingUserInput, setAwaitingUserInput] = useState(false);
  const [userDraft, setUserDraft] = useState('');
  const [userSubmitted, setUserSubmitted] = useState(false);

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const msgAudioRef = useRef<HTMLAudioElement | null>(null);
  const nextMsgIdRef = useRef(1);

  useEffect(() => {
    const audio = new Audio('/assets/aistudio/universfield-incoming-message-132126__1__e6630188.mp3');
    audio.preload = 'auto';
    audio.volume = soundEngine.getMuted() ? 0 : 0.9;
    msgAudioRef.current = audio;
    return () => {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // ignore
      }
      msgAudioRef.current = null;
    };
  }, []);

  const playMessageSound = () => {
    const audio = msgAudioRef.current;
    if (!audio) return;
    try {
      audio.volume = soundEngine.getMuted() ? 0 : 0.9;
      audio.currentTime = 0;
      void audio.play().catch(() => {});
    } catch {
      // ignore
    }
  };

  const appendMessage = (sender: '17BP001' | 'You', text: string) => {
    const id = nextMsgIdRef.current++;
    setMessages((prev) => [...prev, { id, sender, text }]);
    playMessageSound();
  };

  // Phase 0: Instant cut to pure black for 2 seconds, then show Unknown caller
  useEffect(() => {
    if (phase !== 'initial_black') return;
    const img = new Image();
    img.src = '/assets/aistudio/default_pfp_1_675bc057.jpg';

    const timerId = window.setTimeout(() => {
      setPhase('call');
    }, 2000);
    return () => window.clearTimeout(timerId);
  }, [phase]);

  // Animate "is calling..." dots every 0.5s: ... -> . -> .. -> ...
  useEffect(() => {
    if (phase !== 'call') return;
    setCallDotStep(0);
    const intervalId = window.setInterval(() => {
      setCallDotStep((prev) => (prev + 1) % CALL_DOT_FRAMES.length);
    }, 500);
    return () => window.clearInterval(intervalId);
  }, [phase]);

  // Phase 1: Show Unknown incoming call + play Skype call sound until it ends, then instant cut to black
  useEffect(() => {
    if (phase !== 'call') return;

    const skypeAudio = new Audio('/assets/aistudio/__SKYPE_CALL_SOUND_26c265b8.mp3');
    skypeAudio.preload = 'auto';
    skypeAudio.loop = false;
    skypeAudio.volume = soundEngine.getMuted() ? 0 : 0.9;

    let finished = false;
    let fallbackTimer = 0;

    const handleAudioEnded = () => {
      if (finished) return;
      finished = true;
      window.clearTimeout(fallbackTimer);
      setPhase('post_call_black');
    };

    const scheduleFallback = () => {
      if (finished) return;
      window.clearTimeout(fallbackTimer);
      const ms =
        Number.isFinite(skypeAudio.duration) && skypeAudio.duration > 0
          ? Math.ceil(skypeAudio.duration * 1000) + 250
          : 12000;
      fallbackTimer = window.setTimeout(handleAudioEnded, ms);
    };

    skypeAudio.addEventListener('ended', handleAudioEnded);
    skypeAudio.addEventListener('error', () => {
      window.clearTimeout(fallbackTimer);
      fallbackTimer = window.setTimeout(handleAudioEnded, 4500);
    });
    skypeAudio.addEventListener('loadedmetadata', scheduleFallback);
    scheduleFallback();

    skypeAudio.currentTime = 0;
    void skypeAudio.play().catch(() => {
      window.clearTimeout(fallbackTimer);
      fallbackTimer = window.setTimeout(handleAudioEnded, 5500);
    });

    return () => {
      finished = true;
      window.clearTimeout(fallbackTimer);
      skypeAudio.removeEventListener('ended', handleAudioEnded);
      skypeAudio.removeEventListener('loadedmetadata', scheduleFallback);
      try {
        skypeAudio.pause();
        skypeAudio.currentTime = 0;
      } catch {
        // ignore
      }
    };
  }, [phase]);

  // Phase 2: Pure black screen for 3 seconds after the call ends + cue hangup audio, then start convo
  useEffect(() => {
    if (phase !== 'post_call_black') return;
    const endCallAudio = new Audio(
      '/assets/aistudio/New_Project_-_correct_phone_1c5fb5d2.wav'
    );
    endCallAudio.preload = 'auto';
    endCallAudio.loop = false;
    endCallAudio.volume = soundEngine.getMuted() ? 0 : 0.9;
    endCallAudio.currentTime = 0;
    void endCallAudio.play().catch(() => {});

    const timerId = window.setTimeout(() => {
      setPhase('chat');
    }, 3000);
    return () => {
      window.clearTimeout(timerId);
      try {
        endCallAudio.pause();
        endCallAudio.currentTime = 0;
      } catch {
        // ignore
      }
    };
  }, [phase]);

  // Phase 3a: Opening chat sequence (4-second gap between messages)
  useEffect(() => {
    if (phase !== 'chat') return;
    setMessages([{ id: nextMsgIdRef.current++, sender: '17BP001', text: 'yo' }]);
    playMessageSound();
    setAwaitingUserInput(false);
    setUserDraft('');
    setUserSubmitted(false);

    const timers = [
      window.setTimeout(() => {
        appendMessage('17BP001', 'is that true?');
      }, 4000),
      window.setTimeout(() => {
        appendMessage('17BP001', 'did u genuinely js beat night 5?');
      }, 8000),
      window.setTimeout(() => {
        appendMessage('You', 'yeah i js did');
      }, 12000),
      window.setTimeout(() => {
        setAwaitingUserInput(true);
      }, 16000),
    ];

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [phase]);

  // Focus text box as soon as the user prompt unlocks
  useEffect(() => {
    if (awaitingUserInput && inputRef.current) {
      inputRef.current.focus();
    }
  }, [awaitingUserInput]);

  // Phase 3b: Closing sequence after player submits their message (4-second gaps)
  useEffect(() => {
    if (!userSubmitted) return;

    const timers = [
      window.setTimeout(() => {
        appendMessage('17BP001', 'ure crazy');
      }, 4000),
      window.setTimeout(() => {
        appendMessage('17BP001', 'do u know what u js did');
      }, 8000),
      window.setTimeout(() => {
        appendMessage('You', 'no?');
      }, 12000),
      window.setTimeout(() => {
        appendMessage('17BP001', 'lol');
      }, 16000),
      window.setTimeout(() => {
        appendMessage('17BP001', 'do u think this is over?');
      }, 20000),
      window.setTimeout(() => {
        appendMessage('You', '???');
      }, 24000),
      window.setTimeout(() => {
        appendMessage('You', 'who am i even talking to');
      }, 28000),
      window.setTimeout(() => {
        appendMessage('17BP001', "you'll see");
      }, 32000),
      window.setTimeout(() => {
        setPhase('post_chat_black');
      }, 36000),
    ];

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [userSubmitted]);

  // Phase 4: Cut to black screen for 3s, playing hangup audio immediately inside those 3s, then start Night 6
  useEffect(() => {
    if (phase !== 'post_chat_black') return;
    const hangupAudio = new Audio('/assets/aistudio/New_Project_-_hangup_5f24896e.wav');
    hangupAudio.preload = 'auto';
    hangupAudio.loop = false;
    hangupAudio.volume = soundEngine.getMuted() ? 0 : 0.9;
    hangupAudio.currentTime = 0;
    void hangupAudio.play().catch(() => {});

    const startNight6TimerId = window.setTimeout(() => {
      onCompleteRef.current();
    }, 3000);

    return () => {
      window.clearTimeout(startNight6TimerId);
      try {
        hangupAudio.pause();
        hangupAudio.currentTime = 0;
      } catch {
        // ignore
      }
    };
  }, [phase]);

  const handleSubmitReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!awaitingUserInput || userSubmitted) return;
    const trimmed = userDraft.trim();
    if (!trimmed) return;
    setAwaitingUserInput(false);
    appendMessage('You', trimmed);
    setUserDraft('');
    setUserSubmitted(true);
  };

  return (
    <div className="absolute -inset-[2px] z-50 bg-black overflow-hidden select-none">
      {/* Phase 1: Unknown Skype Incoming Call Screen */}
      {phase === 'call' && (
        <div className="absolute inset-0 flex flex-col items-center justify-start pt-[101px] px-6">
          <img
            src="/assets/aistudio/default_pfp_1_675bc057.jpg"
            alt="Unknown"
            className="w-44 h-44 object-fill rounded-sm border border-white/15 shadow-[0_0_28px_rgba(255,255,255,0.08)] pointer-events-none"
          />

          <div className="mt-6 text-center">
            <div className="text-4xl font-semibold text-white tracking-wide">
              Unknown
            </div>
            <div className="mt-1 text-base text-slate-300 tracking-normal">
              is calling
              <span className="inline-block w-4 text-left">
                {CALL_DOT_FRAMES[callDotStep]}
              </span>
            </div>
          </div>

          <div className="mt-14 flex items-center justify-center gap-24 pointer-events-none">
            <div className="flex flex-col items-center gap-2.5">
              <div className="w-14 h-14 rounded-full bg-emerald-600/90 border border-emerald-400/50 flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.45)]">
                <Phone className="w-6 h-6 text-white" />
              </div>
              <span className="text-base font-medium text-emerald-300 tracking-wide">
                Accept
              </span>
            </div>

            <div className="flex flex-col items-center gap-2.5">
              <div className="w-14 h-14 rounded-full bg-red-600/90 border border-red-400/50 flex items-center justify-center shadow-[0_0_20px_rgba(239,68,68,0.45)]">
                <PhoneOff className="w-6 h-6 text-white" />
              </div>
              <span className="text-base font-medium text-red-300 tracking-wide">
                Decline
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Phase 3: Full-Width Continuous Stacked Bottom-Anchored Text Convo (All White Text) */}
      {phase === 'chat' && (
        <div className="absolute inset-0 overflow-hidden px-10 py-8 flex flex-col justify-end">
          <div className="w-full flex flex-col justify-end gap-4 font-mono-tabular text-[42px] leading-[1.3] text-white select-text">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`w-full break-words text-white ${
                  msg.sender === 'You' ? 'text-right' : 'text-left'
                }`}
              >
                <span className="font-semibold text-white">&lt;{msg.sender}&gt;</span>{' '}
                <span className="text-white">{msg.text}</span>
              </div>
            ))}

            {awaitingUserInput && !userSubmitted && (
              <form
                onSubmit={handleSubmitReply}
                className="w-full flex items-center justify-end gap-3 mt-1 text-white"
              >
                <span className="font-semibold text-white shrink-0">&lt;You&gt;</span>
                <input
                  ref={inputRef}
                  type="text"
                  value={userDraft}
                  onChange={(e) => setUserDraft(e.target.value)}
                  placeholder="Type a reply..."
                  maxLength={160}
                  className="w-[589px] bg-transparent border-b-2 border-white/55 focus:border-white text-white placeholder:text-white/50 outline-none py-1 text-[42px] leading-[1.3] font-mono-tabular"
                />
                <button
                  type="submit"
                  disabled={!userDraft.trim()}
                  className="px-4 py-1 text-xl border-2 border-white/60 text-white hover:border-white disabled:opacity-35 disabled:cursor-default cursor-pointer transition-colors shrink-0"
                >
                  Send
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

