import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import archiveHallwayImg from '../assets/images/archive_hallway_clean_1796811338091.jpg';
import { soundEngine } from '../audio/soundEngine';
import {
  DEFAULT_CURVE_STRENGTH,
  DEFAULT_HORIZONTAL_FOV,
} from '../data/cameras';
import { Night6CameraRoomScene } from '../night6/Night6CameraRoomScene';
import {
  SHADOW_WYNCE_HALL_SRC,
  WITHERED_CHEONG_CAM_SRC,
  type Night6KeeleState,
  type Night6ThreatId,
  type Night6ThreatState,
} from '../night6/types';
import {
  gameplayReplayStore,
  REPLAY_CAPTURE_INTERVAL_MS,
  type Cam8ReplayFrame,
  type Night15ReplayFrame,
  type Night6ReplayFrame,
} from '../replay/gameplayReplayStore';
import type { AnimatronicId, AnimatronicState } from '../types/game';
import { CameraRoomScene } from './CameraRoomScene';
import { CylindricalStage } from './CylindricalStage';
import {
  MonitorFlipOverlay,
  useMonitorFlipTransition,
} from './MonitorFlipTransition';
import { OfficeView } from './OfficeView';

const SECRET_ENDING_AUDIO_SRC =
  '/assets/aistudio/Ultimate_custom_night_-_Golden_Freddy_cutscene_music_24d484e1.mp3';
const NEUTRAL_POPCORN_SRC = '/assets/aistudio/popcorn_9eb9d47d.webp';
const NEUTRAL_TV_VIDEO_SRC =
  '/assets/aistudio/Tom_and_Jerry__Full_Episode_Mega_Compilation__Vol._50__Warner_Classics__1__eeb62910.mp4';
const STANDING_17BP001_SRC = '/assets/aistudio/17bp001_standing_cb7fb1c6.webp';
const FALLBACK_AUDIO_DURATION_MS = 48000;
const BLACK_SCREEN_DELAY_MS = 3000;

const NIGHT6_HALLWAY_SPRITE_SRC: Record<Night6ThreatId, string> = {
  mr_wynce: '/assets/aistudio/withered_wynce_hallway_56cd25f8.webp',
  mr_ng: '/assets/aistudio/withered_ng_hallway_3028a121.png',
  mr_tai: '/assets/aistudio/withered_tai_hallway_d6f4fb30.png',
};

const NOOP = () => {};

const KEELE_PREVIEW_ANIMATRONICS: AnimatronicState[] = [
  {
    id: 'keele',
    name: 'Mr. Keele',
    role: 'Discipline Master',
    location: 'CAM_5',
    baseLevel: 10,
    doorSide: 'right',
    doorPatience: 5,
    spottedAtDoor: false,
    heatStage: 0,
  },
];

const BBS_USER_COLORS: Record<string, string> = {
  '<17bp008>': 'text-orange-400',
  '<17bp017>': 'text-sky-400',
  '<17bp029>': 'text-violet-400',
  '<18bp112>': 'text-amber-300',
  '### BBS_daemon': 'text-red-400',
  '<17bp022>': 'text-pink-400',
  '<17bp081>': 'text-cyan-300',
  '<17bp050>': 'text-teal-300',
  '<17bp041>': 'text-indigo-300',
};

const BBS_CHAT_LINES: ReadonlyArray<{ user: string; text: string; tone?: 'alert' | 'muted' | 'normal' }> = [
  { user: '<17bp008>', text: 'is he not dead yet' },
  { user: '<17bp017>', text: 'Idt so' },
  { user: '<17bp029>', text: '#SHOW CAM_08' },
  { user: '<18bp112>', text: 'how is test subject num4 going' },
  { user: '### BBS_daemon', text: 'SIGNAL LOCKED [CAM_OFFICE]', tone: 'alert' },
  { user: '<18bp112>', text: 'im surprised hes still going wtf' },
  { user: '### BBS_daemon', text: 'AUTH_TOKEN: 17bp001', tone: 'alert' },
  { user: '<17bp022>', text: 'Bro is still going' },
  { user: '<17bp081>', text: 'SUBEJCT 4 IS LIVE RN' },
  { user: '<17bp050>', text: 'can someone standby his house rq?' },
  { user: '<17bp041>', text: 'nice the factory cam is alr setup' },
  { user: '<17bp017>', text: 'all feeds recorded. nice. lets see when he dies' },
];

const TALLY_TARGETS: ReadonlyArray<{ label: string; value: string }> = [
  { label: 'OFFICE N1-5', value: 'LIVE' },
  { label: 'CAM 08', value: 'LIVE' },
  { label: 'ARCHIVE N6', value: 'LIVE' },
  { label: 'RESIDENCE', value: 'LIVE' },
  { label: '17BP001', value: 'WAIT' },
  { label: 'MATIAS', value: '06:00' },
];

type EndingStage = 'PLAYING' | 'BLACK_WAIT' | 'RETURN_READY';

interface MonitorStaticOverlayProps {
  intensity?: number;
  className?: string;
}

const MonitorStaticOverlay: React.FC<MonitorStaticOverlayProps> = ({
  intensity = 0.24,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const imgData = ctx.createImageData(w, h);
    let seed = (Math.floor(Math.random() * 0xffffffff) || 0x9e3779b9) >>> 0;

    const draw = () => {
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        seed ^= seed << 13;
        seed ^= seed >>> 17;
        seed ^= seed << 5;
        const v = (seed >>> 24) & 255;
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = v;
        data[i + 3] = 255;
      }
      ctx.putImageData(imgData, 0, 0);

      // Occasional thin horizontal CRT sync tear bar
      if (((seed >>> 8) & 15) === 0) {
        const ty = ((seed >>> 12) % h);
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.fillRect(0, ty, w, 2);
      }
    };

    draw();
    const timer = window.setInterval(draw, 70);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <canvas
        ref={canvasRef}
        width={128}
        height={72}
        className="w-full h-full mix-blend-screen"
        style={{ imageRendering: 'pixelated', opacity: intensity }}
      />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            'repeating-linear-gradient(to bottom, rgba(0,0,0,0.34) 0px, rgba(0,0,0,0.34) 1px, transparent 1px, transparent 3px)',
        }}
      />
    </div>
  );
};

type MonitorTvStage = 'static_initial' | 'video' | 'static_after';

interface NeutralLivingRoomTvMonitorProps {
  active: boolean;
}

const NeutralLivingRoomTvMonitor: React.FC<NeutralLivingRoomTvMonitorProps> = ({ active }) => {
  const uid = useId().replace(/:/g, '');
  const [tvStage, setTvStage] = useState<MonitorTvStage>('static_initial');
  const tvCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const isTvStatic = tvStage === 'static_initial' || tvStage === 'static_after';
  const isTvVideo = tvStage === 'video';

  // Follow the normal Neutral Ending TV sequence: 3s static -> Tom & Jerry reel -> static after
  useEffect(() => {
    if (!active) return;
    if (tvStage === 'static_initial') {
      const t = window.setTimeout(() => {
        setTvStage('video');
      }, 3000);
      return () => window.clearTimeout(t);
    }

    if (tvStage === 'video') {
      const video = videoRef.current;
      if (!video) return;
      video.currentTime = 0;
      video.muted = true; // Keep muted so Secret Ending music stays clean
      void video.play().catch(() => {
        // Stay gracefully on fallback if playback is blocked
      });
    }
  }, [active, tvStage]);

  // Pause & clean up video when leaving the playing stage or unmounting
  useEffect(() => {
    const video = videoRef.current;
    if (!active && video) {
      try {
        video.pause();
      } catch {
        // ignore
      }
    }
    return () => {
      if (video) {
        try {
          video.pause();
        } catch {
          // ignore
        }
      }
    };
  }, [active]);

  // Animated CRT static snow inside the TV screen when in static_initial or static_after
  useEffect(() => {
    if (!isTvStatic || !active) return;
    const canvas = tvCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const imgData = ctx.createImageData(w, h);
    let seed = (Math.floor(Math.random() * 0xffffffff) || 0x13579bdf) >>> 0;

    const draw = () => {
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        seed ^= seed << 13;
        seed ^= seed >>> 17;
        seed ^= seed << 5;
        const v = (seed >>> 24) & 255;
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = v;
        data[i + 3] = 255;
      }
      ctx.putImageData(imgData, 0, 0);
    };

    draw();
    const id = window.setInterval(draw, 75);
    return () => window.clearInterval(id);
  }, [isTvStatic, active]);

  return (
    <div className="relative w-full h-full bg-black overflow-hidden pointer-events-none select-none">
      <CylindricalStage
        curveStrength={DEFAULT_CURVE_STRENGTH}
        horizontalFov={DEFAULT_HORIZONTAL_FOV}
        enabled={true}
        interactive={false}
      >
        <div
          className="relative -top-[2px] h-[calc(100%+4px)]"
          style={{
            left: '-2px',
            width: 'calc(126% + 6px)',
            transform: 'translate3d(-10.3%, 0, 0)',
          }}
        >
          {/* Exact Living Room Architecture from Night6NeutralEndingScreen */}
          <svg
            viewBox="0 0 1612 720"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <defs>
              <pattern id={`sl-wp-${uid}`} width="44" height="720" patternUnits="userSpaceOnUse">
                <rect x="0" y="0" width="22" height="720" fill="#0d2326" />
                <rect x="22" y="0" width="22" height="720" fill="#08171a" />
                <rect x="21" y="0" width="2" height="720" fill="#133136" opacity="0.45" />
              </pattern>
              <pattern id={`sl-ws-${uid}`} width="28" height="280" patternUnits="userSpaceOnUse">
                <rect x="0" y="0" width="28" height="280" fill="#120c08" />
                <rect x="2" y="0" width="9" height="280" fill="#1d140d" opacity="0.65" />
                <rect x="25" y="0" width="3" height="280" fill="#060403" opacity="0.9" />
              </pattern>
              <radialGradient id={`sl-tv-amb-${uid}`} cx="50%" cy="48%" r="48%">
                <stop
                  offset="0%"
                  stopColor={isTvVideo ? '#d8e8ff' : '#9fb8c2'}
                  stopOpacity={isTvStatic || isTvVideo ? '0.24' : '0.04'}
                />
                <stop offset="65%" stopColor="#1b2b30" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={`sl-lamp-wg-${uid}`} cx="50%" cy="52%" r="50%">
                <stop offset="0%" stopColor="#fb923c" stopOpacity="0.58" />
                <stop offset="35%" stopColor="#d97706" stopOpacity="0.28" />
                <stop offset="75%" stopColor="#92400e" stopOpacity="0.09" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={`sl-lamp-sh-${uid}`} cx="50%" cy="45%" r="65%">
                <stop offset="0%" stopColor="#fcd34d" />
                <stop offset="52%" stopColor="#b45309" />
                <stop offset="100%" stopColor="#451a03" />
              </radialGradient>
              <radialGradient id={`sl-lamp-bs-${uid}`} cx="42%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#fde68a" />
                <stop offset="32%" stopColor="#d97706" />
                <stop offset="72%" stopColor="#78350f" />
                <stop offset="100%" stopColor="#261105" />
              </radialGradient>
              <linearGradient id={`sl-sv-${uid}`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#010203" stopOpacity="0.92" />
                <stop offset="18%" stopColor="#020506" stopOpacity="0.6" />
                <stop offset="50%" stopColor="#000000" stopOpacity="0.04" />
                <stop offset="86%" stopColor="#020405" stopOpacity="0.38" />
                <stop offset="100%" stopColor="#010203" stopOpacity="0.82" />
              </linearGradient>
              <linearGradient id={`sl-tv-cab-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#4b5659" />
                <stop offset="55%" stopColor="#31393b" />
                <stop offset="100%" stopColor="#1a2022" />
              </linearGradient>
              <linearGradient id={`sl-wt-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3a2f1d" />
                <stop offset="38%" stopColor="#1f180e" />
                <stop offset="100%" stopColor="#0a0704" />
              </linearGradient>
            </defs>

            <rect x="0" y="0" width="1612" height="462" fill={`url(#sl-wp-${uid})`} />
            <rect x="0" y="462" width="1612" height="258" fill={`url(#sl-ws-${uid})`} />
            <rect x="0" y="454" width="1612" height="12" fill="#1a130b" />
            <line x1="0" y1="455" x2="1612" y2="455" stroke="#4d3d28" strokeWidth="2" opacity="0.65" />

            {/* Left Wall Recessed Shadow & Framed Poster */}
            <rect x="0" y="0" width="465" height="720" fill="#030708" opacity="0.58" />
            <g opacity="0.72">
              <rect x="255" y="45" width="114" height="156" fill="#080e12" stroke="#182228" strokeWidth="5" />
              <rect x="266" y="56" width="92" height="134" fill="#0f1d2c" />
              <circle cx="312" cy="108" r="24" fill="#334c66" opacity="0.45" />
              <path d="M278,175 Q312,115 346,175 Z" fill="#23374d" opacity="0.65" />
            </g>

            {/* TV & Lamp Ambient Glow */}
            <ellipse cx="810" cy="340" rx="420" ry="300" fill={`url(#sl-tv-amb-${uid})`} />
            <ellipse cx="1390" cy="400" rx="340" ry="300" fill={`url(#sl-lamp-wg-${uid})`} />

            {/* Gold Starburst Mirror */}
            <g transform="translate(1235, 36)">
              {Array.from({ length: 18 }).map((_, idx) => {
                const angle = (idx * 20 * Math.PI) / 180;
                const rOuter = idx % 2 === 0 ? 150 : 108;
                const x2 = Math.cos(angle) * rOuter;
                const y2 = Math.sin(angle) * rOuter;
                const x1 = Math.cos(angle - 0.04) * 34;
                const y1 = Math.sin(angle - 0.04) * 34;
                const x3 = Math.cos(angle + 0.04) * 34;
                const y3 = Math.sin(angle + 0.04) * 34;
                return (
                  <polygon
                    key={idx}
                    points={`${x1},${y1} ${x2},${y2} ${x3},${y3}`}
                    fill="#916823"
                    opacity={y2 > -10 ? 0.85 : 0.45}
                  />
                );
              })}
              <circle cx="0" cy="0" r="44" fill="#3b2c12" stroke="#9e762d" strokeWidth="6" />
              <circle cx="0" cy="0" r="32" fill="#181c1e" opacity="0.85" />
            </g>

            {/* Wooden TV Stand */}
            <ellipse cx="806" cy="548" rx="285" ry="26" fill={`url(#sl-wt-${uid})`} />
            <path d="M521,548 L536,574 C600,590 1012,590 1076,574 L1091,548 Z" fill="#140f09" />
            <rect x="575" y="572" width="462" height="148" fill="#070503" />

            {/* TV Shadow & Antennas */}
            <rect x="562" y="198" width="445" height="338" rx="6" fill="#030607" opacity="0.88" />
            <ellipse cx="732" cy="196" rx="28" ry="6" fill="#171d1f" />
            <line x1="726" y1="194" x2="625" y2="2" stroke="#64748b" strokeWidth="3.2" />
            <line x1="740" y1="194" x2="740" y2="2" stroke="#788896" strokeWidth="3.2" />

            {/* Exotic Butters Basket with Red Ribbon */}
            <g transform="translate(808, 42)">
              <g transform="rotate(-12 62 45)">
                <rect x="34" y="18" width="38" height="62" rx="3" fill="#84a93c" />
                <polygon points="34,18 46,8 84,8 72,18" fill="#b4d465" />
              </g>
              <g transform="rotate(4 96 42)">
                <rect x="74" y="6" width="42" height="72" rx="3" fill="#9bc248" />
                <polygon points="74,6 88,-5 130,-5 116,6" fill="#c7e47d" />
              </g>
              <g transform="rotate(14 140 50)">
                <rect x="116" y="16" width="38" height="62" rx="3" fill="#89aa4e" />
              </g>
              <path
                d="M12,68 C16,125 36,154 114,154 C192,154 212,125 216,68 Z"
                fill="#64748b"
                stroke="#334155"
                strokeWidth="2"
              />
              <ellipse cx="114" cy="68" rx="103" ry="12" fill="#94a3b8" stroke="#475569" strokeWidth="3" />
              <path d="M14,82 Q114,96 214,82 L212,95 Q114,109 16,95 Z" fill="#991b1b" />
              <g transform="translate(154, 92)">
                <path d="M0,0 L-36,-18 L-28,16 Z" fill="#dc2626" />
                <path d="M0,0 L42,-22 L38,14 Z" fill="#ef4444" />
                <circle cx="2" cy="1" r="9" fill="#b91c1c" />
              </g>
            </g>

            {/* Vintage Box CRT TV Housing */}
            <rect x="618" y="196" width="446" height="316" rx="4" fill={`url(#sl-tv-cab-${uid})`} stroke="#1e2526" strokeWidth="4" />
            <rect x="625" y="512" width="432" height="22" fill="#171d1f" />
            <rect x="638" y="216" width="318" height="278" rx="6" fill="#0d1213" stroke="#222a2c" strokeWidth="3" />

            {/* Right Control Panel & Speaker */}
            <rect x="968" y="216" width="80" height="170" rx="2" fill="#1e272a" stroke="#536267" strokeWidth="2.5" />
            <circle cx="1008" cy="252" r="24" fill="#64748b" stroke="#0f172a" strokeWidth="3" />
            <circle cx="1008" cy="316" r="24" fill="#64748b" stroke="#0f172a" strokeWidth="3" />
            <circle cx="990" cy="364" r="9" fill="#64748b" />
            <circle cx="1026" cy="364" r="9" fill="#64748b" />
            <rect x="968" y="394" width="80" height="100" rx="2" fill="#141a1c" stroke="#475569" strokeWidth="2" />
            {Array.from({ length: 8 }).map((_, i) => (
              <rect key={i} x="976" y={403 + i * 11} width="64" height="5" rx="1.5" fill="#070a0b" />
            ))}

            {/* Right Side Table + Warm Glowing Orange Lamp */}
            <g transform="translate(1225, 200)">
              <ellipse cx="182" cy="378" rx="165" ry="26" fill="#2c2419" stroke="#4a3c29" strokeWidth="2" />
              <path d="M22,380 L40,404 C115,420 250,420 324,404 L342,380 Z" fill="#17120c" />
              <rect x="155" y="405" width="55" height="120" fill="#110c07" />
              <path
                d="M114,322 C104,358 134,376 176,376 C218,376 248,358 238,322 C232,294 214,258 196,246 L156,246 C138,258 120,294 114,322 Z"
                fill={`url(#sl-lamp-bs-${uid})`}
              />
              <polygon
                points="86,18 266,18 296,214 56,214"
                fill={`url(#sl-lamp-sh-${uid})`}
                stroke="#3b1d06"
                strokeWidth="3"
              />
              <ellipse cx="176" cy="214" rx="115" ry="12" fill="#f59e0b" opacity="0.28" />
            </g>

            <rect x="0" y="0" width="1612" height="720" fill={`url(#sl-sv-${uid})`} />
          </svg>

          {/* CRT Screen Viewport playing static -> Tom & Jerry reel -> static */}
          <div
            className="absolute overflow-hidden rounded-[6px] bg-[#06090a]"
            style={{
              left: `${(646 / 1612) * 100}%`,
              top: `${(224 / 720) * 100}%`,
              width: `${(302 / 1612) * 100}%`,
              height: `${(262 / 720) * 100}%`,
              boxShadow: 'inset 0 0 22px rgba(0,0,0,0.9)',
            }}
          >
            {isTvStatic && (
              <canvas
                ref={tvCanvasRef}
                width={180}
                height={135}
                className="w-full h-full object-cover"
              />
            )}

            <video
              ref={videoRef}
              src={NEUTRAL_TV_VIDEO_SRC}
              muted
              loop
              playsInline
              controls={false}
              disablePictureInPicture
              disableRemotePlayback
              controlsList="nodownload nofullscreen noremoteplayback"
              tabIndex={-1}
              aria-hidden="true"
              preload="auto"
              onEnded={(e) => {
                const vid = e.currentTarget;
                vid.currentTime = 0;
                void vid.play().catch(() => {});
              }}
              onError={() => setTvStage('static_after')}
              className={`w-full h-full object-cover ${isTvVideo ? 'block' : 'hidden'}`}
            />

            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 90% 85% at 50% 50%, transparent 55%, rgba(0,0,0,0.68) 100%)',
              }}
            />
          </div>
        </div>
      </CylindricalStage>

      {/* Foreground Popcorn Bucket Bottom-Center */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 z-30 w-[350px] h-[160px] overflow-hidden">
        <img
          src={NEUTRAL_POPCORN_SRC}
          alt="Popcorn"
          draggable={false}
          className="w-[350px] h-[350px] object-contain"
          style={{
            marginTop: '-10px',
            filter: 'brightness(0.86) contrast(1.06)',
          }}
        />
      </div>
    </div>
  );
};

const ANIMATRONIC_BASE_META: Record<
  AnimatronicId,
  Pick<AnimatronicState, 'name' | 'role' | 'doorSide'>
> = {
  mr_wynce: { name: 'Mr. Wynce', role: 'Principal', doorSide: 'left' },
  mr_tai: { name: 'Mr. Tai', role: 'Math Teacher', doorSide: 'right' },
  mr_ng: { name: 'Mr. Ng', role: 'Science Teacher', doorSide: 'left' },
  keele: { name: 'Mr. Keele', role: 'Discipline Master', doorSide: 'right' },
};

const NIGHT6_THREAT_NAMES: Record<Night6ThreatId, string> = {
  mr_wynce: 'Withered Wynce',
  mr_ng: 'Withered Ng',
  mr_tai: 'Withered Tai',
};

function useCctvPanSweep(active: boolean): number {
  const [camSweep, setCamSweep] = useState(0);

  useEffect(() => {
    if (!active) return;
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
  }, [active]);

  return -((camSweep + 1) / 2) * 15.25;
}

const KeeleMoveStaticBurst: React.FC<{ active: boolean }> = ({ active }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const imgData = ctx.createImageData(w, h);
    let seed = (Math.floor(Math.random() * 0xffffffff) || 0x45d9f3b) >>> 0;

    const draw = () => {
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        seed ^= seed << 13;
        seed ^= seed >>> 17;
        seed ^= seed << 5;
        const v = 100 + ((seed >>> 24) & 155);
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = v;
        data[i + 3] = 255;
      }
      ctx.putImageData(imgData, 0, 0);
      const ty = (seed >>> 10) % h;
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillRect(0, ty, w, 4);
      ctx.fillStyle = 'rgba(200,220,235,0.5)';
      ctx.fillRect(0, (ty + 22) % h, w, 2);
    };

    draw();
    const id = window.setInterval(draw, 32);
    return () => window.clearInterval(id);
  }, [active]);

  if (!active) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      <canvas
        ref={canvasRef}
        width={128}
        height={72}
        className="w-full h-full opacity-85"
        style={{ imageRendering: 'pixelated' }}
      />
    </div>
  );
};

interface N15CameraFeedOnlySceneProps {
  frame: Night15ReplayFrame;
}

const N15CameraFeedOnlyScene: React.FC<N15CameraFeedOnlySceneProps> = ({ frame }) => {
  const camTranslatePercent = useCctvPanSweep(true);
  const isCam9 = frame.activeCamera === 'CAM_9';

  const presentAnimatronics: AnimatronicState[] = useMemo(() => {
    const snaps = frame.animatronics ?? [];
    return snaps
      .filter((a) => a.location === frame.activeCamera)
      .map((a) => {
        const meta = ANIMATRONIC_BASE_META[a.id];
        return {
          id: a.id,
          name: meta.name,
          role: meta.role,
          location: a.location,
          baseLevel: 10,
          doorSide: meta.doorSide,
          doorPatience: 5,
          spottedAtDoor: false,
          heatStage: a.heatStage,
        };
      });
  }, [frame.activeCamera, frame.animatronics]);

  return (
    <div className="relative w-full h-full bg-black overflow-hidden pointer-events-none select-none">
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
          <CameraRoomScene
            cameraId={frame.activeCamera}
            animatronics={presentAnimatronics}
            showCheong={frame.cheongCamera === frame.activeCamera}
            showFuntimeNg={frame.showFuntimeNg}
            night={frame.night}
          />
        </div>
      </CylindricalStage>

      {!isCam9 && (
        <>
          <div className="absolute -inset-[2px] pointer-events-none opacity-45">
            <span className="absolute top-[12%] right-[14%] w-2.5 h-3.5 rounded-full bg-cyan-100/20 border border-cyan-100/30" />
            <span className="absolute top-[18%] right-[11%] w-1.5 h-2 rounded-full bg-cyan-100/20 border border-cyan-100/25" />
            <span className="absolute bottom-[28%] left-[9%] w-2 h-3 rounded-full bg-cyan-100/20 border border-cyan-100/25" />
          </div>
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
    </div>
  );
};

interface Night6CameraFeedOnlySceneProps {
  frame: Night6ReplayFrame;
}

const Night6CameraFeedOnlyScene: React.FC<Night6CameraFeedOnlySceneProps> = ({ frame }) => {
  const camTranslatePercent = useCctvPanSweep(!frame.cheongVisibleInCam);

  const presentThreats: Night6ThreatState[] = useMemo(() => {
    const snaps = frame.camThreats ?? [];
    return snaps
      .filter((t) => t.node === frame.activeCamera)
      .map((t) => ({
        id: t.id,
        name: NIGHT6_THREAT_NAMES[t.id],
        node: t.node,
        aggression: 10,
        patrolTimer: 0,
        breachTimer: 0,
        stunTimer: 0,
      }));
  }, [frame.activeCamera, frame.camThreats]);

  const keeleState: Night6KeeleState = useMemo(
    () => ({
      phase: frame.keele?.phase ?? 'IDLE',
      room: frame.keele?.room ?? null,
      spawnTimer: 0,
      bangTimer: 0,
      animTimer: 0,
      frame: frame.keele?.frame ?? 0,
      lastBangIndex: -1,
      repelDelayTimer: 0,
      fleeTimer: 0,
      ventAttackTimer: 0,
    }),
    [frame.keele]
  );

  return (
    <div className="relative w-full h-full bg-black overflow-hidden pointer-events-none select-none">
      {frame.cheongVisibleInCam ? (
        <img
          src={WITHERED_CHEONG_CAM_SRC}
          alt="Withered Cheong"
          draggable={false}
          className="w-full h-full object-fill pointer-events-none select-none"
        />
      ) : (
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
              filter: 'saturate(0.25) contrast(1.14) brightness(1.16)',
            }}
          >
            <Night6CameraRoomScene
              cameraId={frame.activeCamera}
              threats={presentThreats}
              keele={keeleState}
              phoneRinging={frame.phoneRinging ?? false}
              shadowWynceVariant={frame.shadowWynceVariant ?? null}
            />
          </div>
        </CylindricalStage>
      )}
      <div className="absolute -inset-[2px] bg-emerald-950/12 pointer-events-none" />
      <div
        className="absolute -inset-[2px] pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 76% 74% at 50% 50%, transparent 40%, rgba(2, 6, 9, 0.48) 74%, rgba(0, 0, 0, 0.88) 100%)',
        }}
      />
      <div className="crt-scanlines absolute -inset-[2px] pointer-events-none" />
    </div>
  );
};

interface Night6OfficeMonitorSceneProps {
  frame: Night6ReplayFrame | null;
}

const Night6OfficeMonitorScene: React.FC<Night6OfficeMonitorSceneProps> = ({ frame }) => {
  const pan = frame?.pan ?? 0;
  const flashGlow = frame?.flashGlow ?? 0;
  const translatePercent = -((pan + 1) / 2) * 28;
  const threats = frame?.hallThreats ?? [];
  const hallFarThreats = threats.filter((t) => t.node === 'HALL_FAR');
  const hallMidThreats = threats.filter((t) => t.node === 'HALL_MID');
  const hallNearThreats = threats.filter((t) => t.node === 'HALL_NEAR');
  const showShadowWynce = frame?.shadowWynceSeenInHall ?? false;
  // Match Night6HellView exact darkness mask: hallway stays dark until [Z] flash lifts it
  const darknessOpacity = Math.max(0.05, 1 - flashGlow * 0.94);

  return (
    <div className="relative w-full h-full bg-black overflow-hidden pointer-events-none select-none">
      <CylindricalStage
        curveStrength={DEFAULT_CURVE_STRENGTH}
        horizontalFov={DEFAULT_HORIZONTAL_FOV}
        enabled={true}
      >
        <div
          className="relative -top-[2px] h-[calc(100%+4px)] transition-transform duration-150 ease-linear"
          style={{
            left: '-2px',
            width: 'calc(139% + 6px)',
            transform: `translate3d(${translatePercent}%, 0, 0)`,
            filter: 'saturate(0.24) contrast(1.08)',
          }}
        >
          {/* Base Concrete Basement Walls & Cinderblock Texture */}
          <div
            className="absolute -inset-[2px]"
            style={{
              background:
                'radial-gradient(ellipse 46% 52% at 50% 35%, #232a32 0%, #14191f 48%, #07090d 100%)',
            }}
          >
            <div
              className="absolute -inset-[2px] opacity-30"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(4,6,8,0.88) 1px, rgba(255,255,255,0.04) 2px, transparent 3px), linear-gradient(to bottom, rgba(4,6,8,0.88) 1px, rgba(255,255,255,0.03) 2px, transparent 3px)',
                backgroundSize: '78px 38px',
              }}
            />
          </div>

          {/* Overhead Industrial Steel Conduit Pipes */}
          <div
            className="absolute top-6 inset-x-0 h-4 border-y border-black/85"
            style={{
              background:
                'linear-gradient(to bottom, #1e252e 0%, #64748b 30%, #334155 62%, #0f141a 100%)',
              boxShadow: '0 8px 16px rgba(0,0,0,0.8)',
            }}
          />
          <div
            className="absolute top-12 inset-x-0 h-2.5 border-y border-black/85"
            style={{
              background:
                'linear-gradient(to bottom, #1f242b 0%, #475569 35%, #1e293b 80%, #090d12 100%)',
            }}
          />

          {/* Left & Right Archive Wall Wings */}
          <div className="absolute inset-y-0 left-0 w-[14%] overflow-hidden">
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 80% 70% at 65% 48%, rgba(148, 163, 184, 0.12) 0%, rgba(15, 23, 42, 0.4) 55%, rgba(2, 3, 5, 0.9) 100%)',
              }}
            />
            <div
              className="absolute bottom-0 inset-x-0 h-[18%] border-t-2 border-black"
              style={{ background: 'linear-gradient(to bottom, #161b22 0%, #07090d 100%)' }}
            />
          </div>
          <div className="absolute inset-y-0 right-0 w-[14%] overflow-hidden">
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 80% 70% at 35% 48%, rgba(148, 163, 184, 0.12) 0%, rgba(15, 23, 42, 0.4) 55%, rgba(2, 3, 5, 0.9) 100%)',
              }}
            />
            <div
              className="absolute bottom-0 inset-x-0 h-[18%] border-t-2 border-black"
              style={{ background: 'linear-gradient(to bottom, #161b22 0%, #07090d 100%)' }}
            />
          </div>

          {/* Center Archive Hallway Bay (matches Night6HellView brightness & layout) */}
          <div className="absolute inset-y-0 left-[14%] right-[14%] overflow-hidden border-x-4 border-stone-950 z-10">
            <div className="absolute inset-0 bottom-[21%] overflow-hidden z-10">
              <img
                src={archiveHallwayImg}
                alt="Night 6 Archive Office"
                draggable={false}
                className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] object-fill select-none"
                style={{ filter: 'brightness(1.32) contrast(1.12)' }}
              />

              {/* Broomstick & Janitor Bucket */}
              <div className="absolute bottom-[8%] right-[9%] flex items-end gap-2">
                <div className="relative w-10 h-28 flex items-end justify-center">
                  <div className="w-1.5 h-24 bg-[#6f4a27] border border-black/70 rotate-[9deg] origin-bottom" />
                  <div className="absolute bottom-0 left-1.5 w-7 h-5 bg-stone-400 border border-stone-900 rounded-xs" />
                </div>
                <div className="w-9 h-8 bg-slate-600 border-2 border-stone-950 rounded-b-sm" />
              </div>

              {/* Scattered Papers */}
              <div className="absolute bottom-[3%] left-[39%] w-10 h-6 bg-slate-200/70 border border-slate-500 rotate-12" />
              <div className="absolute bottom-[5%] left-[54%] w-9 h-5 bg-amber-100/65 border border-stone-600 -rotate-12" />

              {/* HALL_FAR Stage 1 Threats */}
              {hallFarThreats.map((threat, idx) => {
                const isWynceBehindPillar =
                  hallFarThreats.length === 3 && threat.id === 'mr_wynce';
                const leftPct = isWynceBehindPillar
                  ? 38.2
                  : 50 + (idx - (hallFarThreats.length - 1) / 2) * 12;
                return (
                  <img
                    key={`far-${threat.id}`}
                    src={NIGHT6_HALLWAY_SPRITE_SRC[threat.id]}
                    alt=""
                    draggable={false}
                    className="absolute -translate-x-1/2 h-[38%] w-auto max-w-none object-contain z-10"
                    style={{
                      left: `${leftPct}%`,
                      bottom: isWynceBehindPillar ? '35%' : '34%',
                      filter: 'brightness(0.42) contrast(1.42) saturate(0.68)',
                    }}
                  />
                );
              })}

              {/* Pillar & Rolling Drawer Occlusion Layers */}
              <img
                src={archiveHallwayImg}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] object-fill select-none z-[15]"
                style={{
                  filter: 'brightness(1.32) contrast(1.12)',
                  clipPath: 'polygon(34.5% 15.0%, 39.3% 15.0%, 39.4% 65.4%, 34.6% 65.4%)',
                }}
              />
              <img
                src={archiveHallwayImg}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] object-fill select-none z-[15]"
                style={{
                  filter: 'brightness(1.32) contrast(1.12)',
                  clipPath:
                    'polygon(62.5% 54.8%, 72.4% 55.2%, 72.4% 70.6%, 69.2% 73.7%, 61.4% 71.0%, 60.7% 66.5%, 60.7% 62.0%, 62.5% 61.4%)',
                }}
              />

              {/* HALL_MID Stage 2 Threats */}
              {hallMidThreats.map((threat, idx) => (
                <img
                  key={`mid-${threat.id}`}
                  src={NIGHT6_HALLWAY_SPRITE_SRC[threat.id]}
                  alt=""
                  draggable={false}
                  className="absolute bottom-[16%] -translate-x-1/2 h-[62%] w-auto max-w-none object-contain z-20"
                  style={{
                    left: `${51 + (idx - (hallMidThreats.length - 1) / 2) * 16}%`,
                    filter: 'brightness(0.48) contrast(1.38) saturate(0.74)',
                  }}
                />
              ))}

              {/* Shadow Wynce Easter Egg (if seen during session) */}
              {showShadowWynce && (
                <img
                  src={SHADOW_WYNCE_HALL_SRC}
                  alt=""
                  draggable={false}
                  className="absolute bottom-[-56%] -translate-x-1/2 h-[158%] w-auto max-w-none object-contain z-[29]"
                  style={{
                    left: hallNearThreats.length > 0 ? '36%' : '50%',
                    filter: 'brightness(0.58) contrast(1.34) saturate(0.82)',
                  }}
                />
              )}

              {/* HALL_NEAR Stage 3 Threats */}
              {hallNearThreats.map((threat, idx) => (
                <img
                  key={`near-${threat.id}`}
                  src={NIGHT6_HALLWAY_SPRITE_SRC[threat.id]}
                  alt=""
                  draggable={false}
                  className="absolute bottom-[-56%] -translate-x-1/2 h-[158%] w-auto max-w-none object-contain z-30"
                  style={{
                    left: `${50 + (idx - (hallNearThreats.length - 1) / 2) * 24}%`,
                    filter: 'brightness(0.54) contrast(1.34) saturate(0.78)',
                  }}
                />
              ))}

              {/* Exact Night6HellView Radial Depth Darkness Mask */}
              <div
                className="absolute -inset-[2px] z-40"
                style={{
                  backgroundImage:
                    'radial-gradient(ellipse 44% 58% at 50% 44%, rgba(0, 0, 0, 0.94) 0%, rgba(0, 0, 0, 0.94) 34%, rgba(0, 0, 0, 0.82) 52%, rgba(0, 0, 0, 0.66) 69%, rgba(0, 0, 0, 0.57) 85%, rgba(0, 0, 0, 0.50) 100%)',
                  opacity: darknessOpacity,
                }}
              />

              {/* Z-Key Strobe Beam Bloom */}
              {flashGlow > 0.01 && (
                <div
                  className="absolute -inset-[2px] z-40"
                  style={{
                    background:
                      'radial-gradient(ellipse 68% 66% at 50% 46%, rgba(241, 245, 249, 0.34) 0%, rgba(226, 232, 240, 0.12) 45%, transparent 78%)',
                    opacity: flashGlow,
                  }}
                />
              )}
            </div>
          </div>

          {/* Foreground Archive Desk & Recognizable Night 6 Props */}
          <div className="absolute bottom-0 inset-x-0 h-[31%] z-20">
            <div
              className="absolute -top-12 inset-x-[12%] h-28"
              style={{
                background:
                  'radial-gradient(ellipse 56% 72% at 50% 78%, rgba(203, 213, 225, 0.24) 0%, rgba(148, 163, 184, 0.08) 48%, transparent 78%)',
              }}
            />
            <div
              className="absolute bottom-0 inset-x-0 h-[55%] border-t border-black"
              style={{
                background:
                  'radial-gradient(ellipse 68% 90% at 50% 15%, #19202a 0%, #0d1117 58%, #040508 100%)',
              }}
            />

            <div className="relative mx-auto w-[74%] h-full flex flex-col justify-end pb-2">
              <div className="relative z-20 flex items-end justify-between px-10 -mb-1">
                {/* Power Strip */}
                <div
                  className="flex items-center gap-2 px-3 py-2 border-2 border-stone-950 rounded-xs"
                  style={{ background: 'linear-gradient(174deg, #4b5564 0%, #2f3845 44%, #1b222c 84%, #0f141a 100%)' }}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                  <span className="w-2.5 h-2.5 bg-stone-950 border border-slate-500/45" />
                  <span className="w-2.5 h-2.5 bg-stone-950 border border-slate-500/45" />
                  <span className="w-2.5 h-2.5 bg-stone-950 border border-slate-500/45" />
                </div>

                {/* Crumpled Demerit Slips */}
                <div className="flex items-end gap-1.5 p-1">
                  <span className="w-5 h-5 rounded-full border border-stone-950 bg-slate-300/80" />
                  <span className="w-6 h-5 rounded-full border border-stone-950 bg-amber-100/80" />
                  <span className="w-4 h-4 rounded-full border border-stone-950 bg-slate-400/80" />
                </div>

                {/* #06 Cassette Recorder */}
                <div
                  className="w-24 h-12 border-2 border-stone-950 rounded-xs p-1.5 flex flex-col justify-between"
                  style={{ background: 'linear-gradient(176deg, #3c4554 0%, #242b36 42%, #141921 86%, #0b0f14 100%)' }}
                >
                  <div className="flex items-center justify-between px-1 bg-black/50 py-0.5">
                    <span className="w-4 h-4 rounded-full border-2 border-slate-400 bg-stone-950" />
                    <span className="text-[7px] font-fnaf text-amber-200/90 tracking-widest">#06</span>
                    <span className="w-4 h-4 rounded-full border-2 border-slate-400 bg-stone-950" />
                  </div>
                  <div className="flex gap-1">
                    <span className="flex-1 h-2 bg-stone-950" />
                    <span className="w-3 h-2 bg-red-600" />
                    <span className="w-3 h-2 bg-slate-500" />
                  </div>
                </div>

                {/* Coke Can + Maneki-Neko silhouette */}
                <div className="flex items-end gap-1.5 -ml-6">
                  <div className="w-6 h-9 border border-stone-950 bg-red-800/90 rounded-t-xs" />
                  <div className="w-9 h-12 border border-stone-950 bg-[#cfc9ba]/85 rounded-t-full" />
                </div>

                {/* Disciplinary Case Files */}
                <div className="w-28 h-10 flex flex-col justify-end">
                  <span className="w-24 h-3 border border-stone-950 bg-[#cbb996] -rotate-2 translate-x-2" />
                  <span className="w-26 h-3.5 border border-stone-950 bg-[#9a6024] rotate-1" />
                  <span className="w-28 h-4 border-2 border-stone-950 bg-[#3a414b] px-1.5 flex items-center">
                    <span className="text-[7px] font-fnaf font-bold text-slate-200 tracking-wider">
                      FILES 011-016
                    </span>
                  </span>
                </div>

                {/* Paper Shredder */}
                <div
                  className="w-16 h-16 border-2 border-stone-950 rounded-xs flex flex-col items-center pt-1.5"
                  style={{ background: 'linear-gradient(162deg, #3c4553 0%, #242b36 45%, #12171f 85%, #090c11 100%)' }}
                >
                  <span className="w-8 h-4 -mt-3.5 bg-slate-200 border border-stone-700" />
                  <span className="w-11 h-1.5 bg-black mt-1" />
                  <span className="mt-2 w-11 h-6 bg-stone-950 flex items-center justify-center">
                    <span className="w-7 h-[2px] bg-red-500/85" />
                  </span>
                </div>
              </div>

              {/* Tabletop Slab */}
              <div
                className="relative h-7 w-full border-2 border-stone-950 rounded-xs shadow-[0_14px_28px_rgba(0,0,0,0.98)]"
                style={{
                  background:
                    'linear-gradient(180deg, #434d5d 0%, #2e3744 26%, #1e252f 68%, #12171f 100%)',
                }}
              />

              {/* Drawer Pedestals & Kneehole */}
              <div className="relative flex justify-between px-4 h-[52%]">
                <div
                  className="w-[24%] h-full border-x-2 border-b-2 border-stone-950 p-1.5 flex flex-col justify-between"
                  style={{ background: 'linear-gradient(112deg, #0b0f15 0%, #171e28 52%, #26303d 100%)' }}
                >
                  <div className="h-5 border border-stone-950 bg-[#1b222c] flex items-center justify-center">
                    <span className="w-5 h-1 rounded-full bg-slate-400/70" />
                  </div>
                  <div className="h-5 border border-stone-950 bg-[#181f28] flex items-center justify-center">
                    <span className="w-5 h-1 rounded-full bg-slate-400/70" />
                  </div>
                </div>
                <div className="flex-1 border-t-4 border-stone-950 bg-[#04060a]" />
                <div
                  className="w-[24%] h-full border-x-2 border-b-2 border-stone-950 p-1.5 flex flex-col justify-between"
                  style={{ background: 'linear-gradient(248deg, #0b0f15 0%, #171e28 52%, #26303d 100%)' }}
                >
                  <div className="h-5 border border-stone-950 bg-[#1b222c] flex items-center justify-center">
                    <span className="w-5 h-1 rounded-full bg-slate-400/70" />
                  </div>
                  <div className="h-5 border border-stone-950 bg-[#181f28] flex items-center justify-center">
                    <span className="w-5 h-1 rounded-full bg-slate-400/70" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CylindricalStage>
      <div
        className="pointer-events-none absolute -inset-[2px] z-10"
        style={{
          background:
            'radial-gradient(ellipse 78% 72% at 50% 48%, transparent 50%, rgba(2, 4, 7, 0.56) 80%, rgba(0, 0, 0, 0.88) 100%)',
        }}
      />
    </div>
  );
};

interface SecretEndingScreenProps {
  onReturnToTitle: () => void;
}

export const SecretEndingScreen: React.FC<SecretEndingScreenProps> = ({
  onReturnToTitle,
}) => {
  const [stage, setStage] = useState<EndingStage>('PLAYING');
  const [zoomStarted, setZoomStarted] = useState(false);
  const [zoomDurationMs, setZoomDurationMs] = useState<number>(FALLBACK_AUDIO_DURATION_MS);
  const [elapsedSec, setElapsedSec] = useState<number>(5471); // starts at 01:31:11 like reference
  const [returnVisible, setReturnVisible] = useState(false);
  const [needsGesture, setNeedsGesture] = useState(false);
  const [replayTick, setReplayTick] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blackTimerRef = useRef<number | null>(null);
  const fallbackEndTimerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  // Pull bounded gameplay replay buffers once on mount (safe fallback if empty or forceFallback is ON)
  const replayData = useMemo(() => {
    try {
      return {
        night1_5: gameplayReplayStore.getFrames('night1_5') as readonly Night15ReplayFrame[],
        night6: gameplayReplayStore.getFrames('night6') as readonly Night6ReplayFrame[],
        cam8: gameplayReplayStore.getFrames('cam8') as readonly Cam8ReplayFrame[],
      };
    } catch {
      return {
        night1_5: [] as readonly Night15ReplayFrame[],
        night6: [] as readonly Night6ReplayFrame[],
        cam8: [] as readonly Cam8ReplayFrame[],
      };
    }
  }, []);

  const activeN15Frame: Night15ReplayFrame | null =
    replayData.night1_5.length > 0
      ? replayData.night1_5[replayTick % replayData.night1_5.length]
      : null;

  const activeN6Frame: Night6ReplayFrame | null =
    replayData.night6.length > 0
      ? replayData.night6[replayTick % replayData.night6.length]
      : null;

  const activeCam8Frame: Cam8ReplayFrame | null =
    replayData.cam8.length > 0
      ? replayData.cam8[replayTick % replayData.cam8.length]
      : null;

  const n15MonitorFlip = useMonitorFlipTransition(
    Boolean(activeN15Frame?.cameraOpen),
    stage === 'PLAYING'
  );
  const n6MonitorFlip = useMonitorFlipTransition(
    Boolean(activeN6Frame?.cameraOpen),
    stage === 'PLAYING'
  );

  // Brief CRT static burst whenever Keele moves (changes heatStage) in CAM 08
  const prevCam8HeatStageRef = useRef<number | null>(null);
  const [cam8MoveStatic, setCam8MoveStatic] = useState(false);

  useEffect(() => {
    if (stage !== 'PLAYING' || !activeCam8Frame) {
      prevCam8HeatStageRef.current = activeCam8Frame?.heatStage ?? null;
      return;
    }
    const prevStage = prevCam8HeatStageRef.current;
    prevCam8HeatStageRef.current = activeCam8Frame.heatStage;
    if (prevStage !== null && prevStage !== activeCam8Frame.heatStage) {
      setCam8MoveStatic(true);
      const id = window.setTimeout(() => setCam8MoveStatic(false), 220);
      return () => window.clearTimeout(id);
    }
  }, [activeCam8Frame?.heatStage, stage]);

  const cam8Animatronics: AnimatronicState[] = useMemo(() => {
    if (!activeCam8Frame) return KEELE_PREVIEW_ANIMATRONICS;
    return [
      {
        ...KEELE_PREVIEW_ANIMATRONICS[0],
        heatStage: activeCam8Frame.heatStage,
      },
    ];
  }, [activeCam8Frame]);

  useEffect(() => {
    if (
      stage !== 'PLAYING' ||
      (replayData.night1_5.length === 0 &&
        replayData.night6.length === 0 &&
        replayData.cam8.length === 0)
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setReplayTick((prev) => prev + 1);
    }, REPLAY_CAPTURE_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [replayData, stage]);

  const triggerCutToBlack = useMemo(
    () => () => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      if (fallbackEndTimerRef.current !== null) {
        window.clearTimeout(fallbackEndTimerRef.current);
        fallbackEndTimerRef.current = null;
      }
      setStage('BLACK_WAIT');
      blackTimerRef.current = window.setTimeout(() => {
        blackTimerRef.current = null;
        setStage('RETURN_READY');
        window.requestAnimationFrame(() => setReturnVisible(true));
      }, BLACK_SCREEN_DELAY_MS);
    },
    []
  );

  // Elapsed timer ticking in the center "Ultra Remote Viewer" bar
  useEffect(() => {
    if (stage !== 'PLAYING') return;
    const t = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(t);
  }, [stage]);

  // Play cutscene music for full duration, drive zoom-out to match exact audio length
  useEffect(() => {
    finishedRef.current = false;
    const audio = new Audio(SECRET_ENDING_AUDIO_SRC);
    audio.preload = 'auto';
    audio.loop = false;
    audio.volume = soundEngine.getMuted() ? 0 : 0.92;
    audioRef.current = audio;

    const handleMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 1) {
        const ms = Math.ceil(audio.duration * 1000);
        setZoomDurationMs(ms);
        if (fallbackEndTimerRef.current !== null) {
          window.clearTimeout(fallbackEndTimerRef.current);
        }
        fallbackEndTimerRef.current = window.setTimeout(triggerCutToBlack, ms + 800);
      }
    };

    const handleEnded = () => {
      triggerCutToBlack();
    };

    const handleError = () => {
      if (fallbackEndTimerRef.current !== null) {
        window.clearTimeout(fallbackEndTimerRef.current);
      }
      fallbackEndTimerRef.current = window.setTimeout(
        triggerCutToBlack,
        FALLBACK_AUDIO_DURATION_MS
      );
    };

    audio.addEventListener('loadedmetadata', handleMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    fallbackEndTimerRef.current = window.setTimeout(
      triggerCutToBlack,
      FALLBACK_AUDIO_DURATION_MS + 1500
    );

    const startZoomRaf = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setZoomStarted(true));
    });

    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        setNeedsGesture(true);
      });
    }

    return () => {
      window.cancelAnimationFrame(startZoomRaf);
      if (fallbackEndTimerRef.current !== null) {
        window.clearTimeout(fallbackEndTimerRef.current);
        fallbackEndTimerRef.current = null;
      }
      if (blackTimerRef.current !== null) {
        window.clearTimeout(blackTimerRef.current);
        blackTimerRef.current = null;
      }
      audio.removeEventListener('loadedmetadata', handleMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // ignore
      }
      audioRef.current = null;
    };
  }, [triggerCutToBlack]);

  const formatElapsed = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}:09`;
  };

  if (stage === 'BLACK_WAIT' || stage === 'RETURN_READY') {
    return (
      <div className="absolute -inset-[2px] z-50 bg-black flex items-center justify-center select-none">
        {stage === 'RETURN_READY' && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playCameraSwitch();
              onReturnToTitle();
            }}
            className={`px-7 py-3 bg-transparent border border-slate-500/70 hover:border-white text-slate-200 hover:text-white font-fnaf text-2xl tracking-[0.16em] uppercase transition-all duration-700 cursor-pointer focus:outline-none ${
              returnVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
            }`}
          >
            Return to Title Screen
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className="relative w-full h-full bg-[#020305] overflow-hidden select-none"
      onClick={() => {
        if (needsGesture && audioRef.current) {
          audioRef.current
            .play()
            .then(() => setNeedsGesture(false))
            .catch(() => {});
        }
      }}
    >
      {/* Zooming Surveillance Lab Stage (starts zoomed tightly on center desktop, pulls out to reveal all 5 monitors & lab desk) */}
      <div
        className="relative w-full h-full will-change-transform"
        style={{
          transformOrigin: '51% 41.5%',
          transform: zoomStarted
            ? 'scale(1) translate3d(0%, 0%, 0)'
            : 'scale(2.42) translate3d(0%, 1%, 0)',
          transition: zoomStarted
            ? `transform ${zoomDurationMs}ms cubic-bezier(0.32, 0.04, 0.24, 1)`
            : 'none',
        }}
      >
        {/* === 1. DIM SINISTER ORDINARY LAB ROOM BACKGROUND === */}
        <svg
          viewBox="0 0 1280 720"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="se-wall-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#090a0d" />
              <stop offset="52%" stopColor="#121418" />
              <stop offset="100%" stopColor="#060709" />
            </linearGradient>
            <linearGradient id="se-desk-top" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#191b20" />
              <stop offset="18%" stopColor="#0f1115" />
              <stop offset="100%" stopColor="#040507" />
            </linearGradient>
            <radialGradient id="se-overhead-glow" cx="50%" cy="0%" r="72%">
              <stop offset="0%" stopColor="#cbd5e1" stopOpacity="0.16" />
              <stop offset="45%" stopColor="#64748b" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="se-center-spill" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#c2410c" stopOpacity="0.18" />
              <stop offset="55%" stopColor="#581c87" stopOpacity="0.09" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="se-left-spill" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#22c55e" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Back wall */}
          <rect x="0" y="0" width="1280" height="515" fill="url(#se-wall-bg)" />

          {/* Vertical Lab Wainscoting / Panel Moldings (echoing reference image 2) */}
          {Array.from({ length: 12 }).map((_, i) => (
            <g key={i}>
              <rect
                x={i * 110 + 8}
                y="48"
                width="94"
                height="430"
                fill="#0d0f13"
                stroke="#1d2128"
                strokeWidth="2"
                opacity="0.7"
              />
              <rect
                x={i * 110 + 18}
                y="62"
                width="74"
                height="402"
                fill="#0a0c10"
                stroke="#15181e"
                strokeWidth="1.2"
                opacity="0.7"
              />
            </g>
          ))}

          {/* Upper Crown Molding / Conduit Pipe Track */}
          <rect x="0" y="0" width="1280" height="44" fill="#07080b" />
          <rect x="0" y="42" width="1280" height="6" fill="#1b1f27" />
          <rect x="0" y="54" width="1280" height="4" fill="#12161c" />

          {/* Overhead Fluorescent Fixture Housing */}
          <rect x="440" y="8" width="400" height="14" rx="2" fill="#1f2937" stroke="#0b0f14" strokeWidth="2" />
          <rect x="456" y="16" width="368" height="5" fill="#cbd5e1" opacity="0.28" />
          <polygon points="440,21 840,21 1080,490 200,490" fill="url(#se-overhead-glow)" />

          {/* Wall Vent on Upper Left */}
          <g transform="translate(80, 68)">
            <rect x="0" y="0" width="108" height="62" fill="#151920" stroke="#07090c" strokeWidth="2" />
            {[10, 20, 30, 40, 50].map((vy) => (
              <line key={vy} x1="8" y1={vy} x2="100" y2={vy} stroke="#2a313d" strokeWidth="2.5" />
            ))}
          </g>

          {/* Pinned Surveillance Schematic Sheets on Upper Right Wall */}
          <g transform="translate(1035, 62)" opacity="0.62">
            <rect x="0" y="0" width="150" height="92" fill="#1c1917" stroke="#292524" strokeWidth="3" />
            <rect x="12" y="10" width="46" height="32" fill="#cbd5e1" opacity="0.28" />
            <rect x="66" y="12" width="34" height="44" fill="#e2e8f0" opacity="0.24" />
            <rect x="108" y="10" width="30" height="28" fill="#fca5a5" opacity="0.22" />
            <rect x="18" y="50" width="52" height="30" fill="#94a3b8" opacity="0.22" />
            <line x1="35" y1="26" x2="82" y2="34" stroke="#ef4444" strokeWidth="1" opacity="0.6" />
            <line x1="82" y1="34" x2="122" y2="24" stroke="#ef4444" strokeWidth="1" opacity="0.6" />
            <line x1="44" y1="64" x2="82" y2="34" stroke="#ef4444" strokeWidth="1" opacity="0.55" />
          </g>

          {/* Hanging Monitor Cables & Power Conduit Behind Desk */}
          <path d="M265 445 C265 490 295 495 310 530" fill="none" stroke="#080a0e" strokeWidth="4" />
          <path d="M620 445 C625 490 595 495 580 535" fill="none" stroke="#080a0e" strokeWidth="5" />
          <path d="M980 440 C985 490 950 500 940 535" fill="none" stroke="#080a0e" strokeWidth="4" />
          <path d="M350 450 C340 505 405 510 430 545" fill="none" stroke="#7f1d1d" strokeWidth="2.5" opacity="0.7" />

          {/* Heavy Lab Desk Surface */}
          <rect x="0" y="482" width="1280" height="14" fill="#232730" />
          <rect x="0" y="496" width="1280" height="224" fill="url(#se-desk-top)" />

          {/* Ambient Monitor Light Spills on Desk */}
          <ellipse cx="640" cy="510" rx="340" ry="70" fill="url(#se-center-spill)" />
          <ellipse cx="115" cy="515" rx="140" ry="45" fill="url(#se-left-spill)" />

          {/* === DESK HARDWARE & SINISTER ORDINARY LAB PROPS === */}

          {/* Monitor Stands */}
          <rect x="612" y="446" width="76" height="44" fill="#181b22" stroke="#090b0f" strokeWidth="2" />
          <rect x="572" y="486" width="156" height="12" rx="2" fill="#12141a" stroke="#262b35" strokeWidth="1" />
          <rect x="282" y="438" width="28" height="52" fill="#15181e" />
          <rect x="256" y="486" width="80" height="10" rx="2" fill="#101217" />
          <rect x="990" y="438" width="28" height="52" fill="#15181e" />
          <rect x="964" y="486" width="80" height="10" rx="2" fill="#101217" />
          <rect x="1170" y="434" width="22" height="54" fill="#13161c" />
          <rect x="1146" y="486" width="70" height="10" rx="2" fill="#0e1014" />
          <rect x="86" y="410" width="20" height="78" fill="#13161c" />
          <rect x="64" y="486" width="64" height="9" rx="2" fill="#0e1014" />

          {/* Center Audio Mixer / Patch Control Box under Main Monitor */}
          <g transform="translate(548, 456)">
            <rect x="0" y="0" width="194" height="42" rx="3" fill="#0e1116" stroke="#232833" strokeWidth="1.8" />
            <rect x="14" y="10" width="12" height="10" rx="1" fill="#1f2937" />
            <rect x="34" y="10" width="12" height="10" rx="1" fill="#1f2937" />
            <rect x="54" y="10" width="12" height="10" rx="1" fill="#1f2937" />
            <rect x="74" y="10" width="12" height="10" rx="1" fill="#1f2937" />
            <circle cx="114" cy="14" r="2.6" fill="#ef4444" opacity="0.9" />
            <circle cx="128" cy="14" r="2.6" fill="#22c55e" opacity="0.75" />
            <circle cx="142" cy="14" r="2.6" fill="#f59e0b" opacity="0.85" />
            <rect x="158" y="8" width="22" height="24" rx="2" fill="#181d25" />
          </g>

          {/* Red Diagnostics Meter / Patch Unit with Red Cable (echoing image 2) */}
          <g transform="translate(392, 466)">
            <rect x="0" y="0" width="76" height="32" rx="3" fill="#5c171b" stroke="#270a0c" strokeWidth="1.5" />
            <rect x="8" y="6" width="28" height="14" fill="#18201d" />
            <circle cx="52" cy="16" r="6" fill="#27272a" />
            <path d="M18 32 C-10 46 28 72 68 88" fill="none" stroke="#dc2626" strokeWidth="2.8" opacity="0.85" />
          </g>

          {/* Center Dark Mouse Pad + Mechanical Keyboard + Wired Mouse */}
          <polygon points="390,520 885,520 925,650 350,650" fill="#090b0f" stroke="#1e222b" strokeWidth="1.5" opacity="0.92" />
          {/* Mechanical Keyboard */}
          <g transform="translate(465, 536)">
            <polygon points="10,0 290,0 304,58 -4,58" fill="#161920" stroke="#2b313d" strokeWidth="2" />
            {Array.from({ length: 4 }).map((_, row) =>
              Array.from({ length: 14 }).map((__, col) => (
                <rect
                  key={`${row}-${col}`}
                  x={12 + col * 19.5 - row * 1.4}
                  y={6 + row * 12}
                  width={15.5}
                  height={9}
                  rx="1.5"
                  fill="#232833"
                  stroke="#0e1015"
                  strokeWidth="1"
                />
              ))
            )}
            {/* Faint backlight glow under keys */}
            <rect x="10" y="5" width="276" height="46" fill="#38bdf8" opacity="0.045" />
          </g>
          {/* Wired Mouse */}
          <g transform="translate(808, 548)">
            <path d="M16 -28 C16 -10 26 -8 24 4" fill="none" stroke="#0c0e13" strokeWidth="2.5" />
            <ellipse cx="22" cy="24" rx="20" ry="30" fill="#161a22" stroke="#2b313d" strokeWidth="1.8" />
            <line x1="22" y1="-4" x2="22" y2="18" stroke="#0b0d11" strokeWidth="2" />
            <rect x="20" y="6" width="4" height="8" rx="1.5" fill="#38bdf8" opacity="0.6" />
          </g>

          {/* Secondary Compact Keyboard & Mouse (right workstation) */}
          <g transform="translate(972, 534) rotate(-4)">
            <polygon points="6,0 164,0 174,38 -4,38" fill="#14171d" stroke="#252a34" strokeWidth="1.5" />
            {Array.from({ length: 3 }).map((_, row) =>
              Array.from({ length: 9 }).map((__, col) => (
                <rect
                  key={`r-${row}-${col}`}
                  x={8 + col * 17}
                  y={5 + row * 10}
                  width={13.5}
                  height={7.5}
                  rx="1"
                  fill="#1f242e"
                />
              ))
            )}
          </g>
          <ellipse cx="1172" cy="548" rx="14" ry="22" fill="#14171d" stroke="#252a34" strokeWidth="1.5" />

          {/* Dark Coffee Mug */}
          <g transform="translate(332, 502)">
            <ellipse cx="18" cy="40" rx="18" ry="6" fill="#000000" opacity="0.65" />
            <rect x="2" y="4" width="32" height="36" rx="4" fill="#1f2937" stroke="#0c1015" strokeWidth="1.5" />
            <ellipse cx="18" cy="5" rx="16" ry="5" fill="#111827" stroke="#374151" strokeWidth="1" />
            <path d="M34 12 C44 12 44 28 34 28" fill="none" stroke="#1f2937" strokeWidth="4" />
          </g>

          {/* Clear Plastic Water Bottle (bottom-right, echoing reference image 2) */}
          <g transform="translate(1042, 488)" opacity="0.72">
            <rect x="10" y="-12" width="14" height="10" rx="2" fill="#1e40af" />
            <path d="M6 0 L28 0 L32 16 L32 76 L2 76 L2 16 Z" fill="#94a3b8" opacity="0.32" stroke="#cbd5e1" strokeWidth="1.2" />
            <rect x="3" y="34" width="28" height="22" fill="#1e3a8a" opacity="0.55" />
            <rect x="3" y="56" width="28" height="19" fill="#cbd5e1" opacity="0.22" />
          </g>

          {/* Coiled Desk USB Hub & Hard Drive Tower */}
          <g transform="translate(888, 468)">
            <rect x="0" y="0" width="44" height="32" rx="2" fill="#11141a" stroke="#262c37" strokeWidth="1.5" />
            <circle cx="10" cy="10" r="2.2" fill="#38bdf8" opacity="0.85" />
            <circle cx="18" cy="10" r="2.2" fill="#ef4444" opacity="0.7" />
            <line x1="6" y1="22" x2="38" y2="22" stroke="#1e242e" strokeWidth="3" />
          </g>
        </svg>

        {/* === 2. DESKTOP 5 (FAR-LEFT): 17bp001 LOGIN TERMINAL === */}
        <div
          className="absolute bg-[#090b0f] border-[5px] border-[#111318] rounded-[2px] shadow-[0_12px_36px_rgba(0,0,0,0.95)] overflow-hidden"
          style={{
            left: '1.6%',
            top: '27.5%',
            width: '13.4%',
            height: '29.5%',
          }}
        >
          <div className="relative w-full h-full bg-[#040807] flex flex-col justify-between p-2.5 font-fnaf text-emerald-300/95">
            <div className="flex items-center justify-between border-b border-emerald-500/25 pb-1 text-[7px] tracking-widest text-emerald-400/70">
              <span>AUTH_GATE</span>
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            </div>

            <div className="my-auto flex flex-col gap-1.5 text-[10px] leading-snug tracking-wide drop-shadow-[0_0_6px_rgba(52,211,153,0.45)]">
              <div className="whitespace-nowrap">
                <span className="text-emerald-500/80">User: </span>
                <span className="text-white font-bold">17bp001</span>
              </div>
              <div className="whitespace-nowrap">
                <span className="text-emerald-500/80">Password: </span>
                <span className="text-slate-100">*********</span>
              </div>
              <div className="mt-1.5 text-emerald-200 font-bold flex items-center gap-1">
                <span>Login now?</span>
                <span className="inline-block w-1.5 h-2.5 bg-emerald-300 animate-pulse" />
              </div>
            </div>

            <div className="text-[6px] text-emerald-500/50 border-t border-emerald-500/15 pt-1 flex justify-between">
              <span>NODE: 01</span>
              <span>READY</span>
            </div>
            <MonitorStaticOverlay intensity={0.22} />
          </div>
          {/* Monitor Power LED */}
          <span className="absolute bottom-0.5 right-2 w-1 h-1 rounded-full bg-emerald-400/70" />
        </div>

        {/* === 3. DESKTOP 2 (LEFT): CAM 08 KEELE'S ROOM === */}
        <div
          className="absolute bg-[#090b0f] border-[5px] border-[#111318] rounded-[2px] shadow-[0_12px_36px_rgba(0,0,0,0.95)] overflow-hidden"
          style={{
            left: '16.2%',
            top: '22.5%',
            width: '13.9%',
            height: '39.5%',
          }}
        >
          <div className="relative w-full h-full bg-[#070a0d] flex flex-col">
            {/* Window Title Bar */}
            <div className="h-4 bg-[#171c22] border-b border-slate-700/60 px-1.5 flex items-center justify-between text-[7px] font-fnaf text-slate-200 shrink-0">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                CAM 08 — KEELE
              </span>
              <span className="text-slate-400">REC</span>
            </div>

            {/* Live Keele's Room Feed (unstretched 16:9 frame inside portrait surveillance monitor) */}
            <div className="flex-1 flex flex-col bg-[#06090c] p-1.5 gap-1.5 overflow-hidden">
              <div className="text-[5.5px] font-fnaf text-slate-400 flex justify-between border-b border-slate-700/60 pb-0.5">
                <span>NODE: AXCEL-C08</span>
                <span className="text-emerald-400">SIGNAL 94%</span>
              </div>

              <div className="relative w-full aspect-video overflow-hidden bg-black border border-slate-700/70 shrink-0">
                <div
                  className="absolute top-0 left-0 pointer-events-none"
                  style={{
                    width: '1280px',
                    height: '720px',
                    transformOrigin: 'top left',
                    transform: 'scale(0.123)',
                    filter: 'saturate(0.6) contrast(1.12) brightness(1.0)',
                  }}
                >
                  <CameraRoomScene
                    cameraId="CAM_5"
                    animatronics={cam8Animatronics}
                    showCheong={activeCam8Frame?.showCheong ?? false}
                    night={activeCam8Frame?.night ?? 2}
                  />
                </div>
                <MonitorStaticOverlay intensity={0.22} />
                <KeeleMoveStaticBurst active={cam8MoveStatic} />
              </div>

              {/* Lower Surveillance Readout Bars */}
              <div className="flex-1 bg-[#080c10] border border-slate-800/80 p-1 flex flex-col justify-between text-[5px] font-fnaf text-slate-300/85 overflow-hidden">
                <div className="flex flex-col gap-0.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">SECTOR</span>
                    <span>WING-B / 08</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">SUBJECT</span>
                    <span className="text-amber-300">KEELE</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">TEMP</span>
                    <span className="text-red-300">68.4 C</span>
                  </div>
                </div>
                <div className="flex items-end gap-[2px] h-6 pt-1 border-t border-slate-800">
                  {[42, 68, 55, 82, 61, 48, 76, 90, 58, 72, 44, 65, 80].map((pct, idx) => (
                    <span
                      key={idx}
                      className="flex-1 bg-cyan-500/45"
                      style={{ height: `${pct}%` }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Minimal Monitor Status Footer */}
            <div className="h-4 bg-[#0d1116] border-t border-slate-800 px-1.5 flex items-center justify-between text-[6px] font-fnaf text-slate-400 shrink-0">
              <span>KEELE&apos;S ROOM</span>
              <span>LIVE</span>
            </div>
          </div>
          <span className="absolute bottom-0.5 right-2 w-1 h-1 rounded-full bg-sky-300/60" />
        </div>

        {/* === 4. DESKTOP 1 (CENTER ULTRAWIDE): NIGHT 1-5 OFFICE (Unfriended Dark Web Layout) === */}
        <div
          className="absolute bg-[#07080a] border-[7px] border-[#0f1115] rounded-[3px] shadow-[0_18px_50px_rgba(0,0,0,0.98)] overflow-hidden"
          style={{
            left: '31.2%',
            top: '20.5%',
            width: '39.6%',
            height: '41.5%',
          }}
        >
          {/* BYOD Desktop Wallpaper (Warm Orange/Purple Glow matching reference image 1) */}
          <div
            className="relative w-full h-full overflow-hidden"
            style={{
              background:
                'radial-gradient(ellipse 90% 80% at 32% 44%, #c25b2d 0%, #8f3444 42%, #4a1c4f 78%, #210e2d 100%)',
            }}
          >
            {/* Top Desktop Panel */}
            <div className="h-[14px] w-full bg-[#120d14]/95 border-b border-black/80 px-2 flex items-center justify-between text-[6px] font-fnaf text-slate-200 relative z-20">
              <span className="font-bold tracking-wider text-slate-100">BYOD Desktop</span>
              <div className="flex items-center gap-1.5 text-slate-300">
                <span>17bp001</span>
                <span>06:00 AM</span>
              </div>
            </div>

            {/* Slim Left App Dock */}
            <div className="absolute top-[14px] bottom-0 left-0 w-[13px] bg-black/55 border-r border-white/10 flex flex-col items-center py-1.5 gap-1.5 z-20">
              {['#ea580c', '#3b82f6', '#22c55e', '#a855f7', '#eab308', '#ef4444'].map(
                (color, idx) => (
                  <span
                    key={idx}
                    className="w-[7px] h-[7px] rounded-[1.5px] opacity-80"
                    style={{ backgroundColor: color }}
                  />
                )
              )}
            </div>

            {/* Left Overlapping BBS / IRC Chat Terminal (enlarged for readability) */}
            <div
              className="absolute bg-[#070709] border border-slate-400/75 shadow-[0_6px_18px_rgba(0,0,0,0.9)] overflow-hidden z-20 flex flex-col"
              style={{
                left: '3.2%',
                top: '8%',
                width: '26.8%',
                height: '86%',
              }}
            >
              <div className="h-[12px] bg-[#2a2730] px-1.5 flex items-center justify-between text-[6px] font-fnaf text-slate-200 shrink-0">
                <span>BYOD</span>
                <span>_ □ ×</span>
              </div>
              <div className="h-[10px] bg-[#1e1b78] px-1.5 flex items-center justify-between text-[5px] font-fnaf text-white shrink-0">
                <span>Active Users 606</span>
                <span>BBS v8</span>
              </div>
              <div className="flex-1 px-1.5 py-1 overflow-hidden flex flex-col justify-between gap-[1.5px] text-[5.7px] leading-[1.18] font-fnaf">
                {BBS_CHAT_LINES.map((line, i) => (
                  <div key={i} className="break-words">
                    <span className={`${BBS_USER_COLORS[line.user] ?? 'text-slate-300'} mr-1`}>
                      {line.user}
                    </span>
                    <span
                      className={
                        line.tone === 'alert' ? 'text-lime-300' : 'text-lime-400/95'
                      }
                    >
                      {line.text}
                    </span>
                  </div>
                ))}
              </div>
              <div className="h-[7px] bg-[#1e1b78] text-[4.5px] font-fnaf text-cyan-200 px-1.5 truncate shrink-0">
                23:59:59 UTC · Thu OP-AXCEL
              </div>
            </div>

            {/* Right Overlapping Super Tally & Surveillance Metrics Window */}
            <div
              className="absolute bg-[#0a0814] border border-slate-400/70 shadow-[0_6px_18px_rgba(0,0,0,0.9)] overflow-hidden z-10 flex flex-col"
              style={{
                left: '70%',
                top: '11%',
                width: '24%',
                height: '44%',
              }}
            >
              <div className="h-[10px] bg-[#2a2730] px-1 flex items-center justify-between text-[5px] font-fnaf text-slate-200 shrink-0">
                <span>Super Tally</span>
                <span>×</span>
              </div>
              <div className="h-[9px] bg-[#312e81] px-1 flex items-center text-[4.5px] font-fnaf text-yellow-200 font-bold tracking-wider shrink-0">
                FEED STATUS · LIVE
              </div>
              <div className="flex-1 p-1 flex flex-col gap-[2px] text-[4.8px] font-fnaf">
                {TALLY_TARGETS.map((row) => (
                  <div key={row.label} className="flex justify-between">
                    <span className="text-yellow-300/90">{row.label}</span>
                    <span className="text-slate-100">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Lower-Right Odds / Telemetry Board */}
            <div
              className="absolute bg-[#0c0814] border border-slate-500/70 shadow-[0_6px_16px_rgba(0,0,0,0.9)] overflow-hidden z-20 flex flex-col"
              style={{
                left: '64%',
                top: '57%',
                width: '32%',
                height: '34%',
              }}
            >
              <div className="h-[8px] bg-[#1f1c2e] px-1 text-[4.5px] font-fnaf text-slate-300 flex justify-between">
                <span>&lt;op board&gt;</span>
                <span>OP_AXCEL</span>
              </div>
              <div className="flex-1 p-1 grid grid-cols-2 gap-x-1 gap-y-[2px] text-[4.3px] font-fnaf leading-tight">
                <div className="text-yellow-300">TIME TO BREACH</div>
                <div className="text-right text-cyan-200">+230</div>
                <div className="text-yellow-300">MATIAS ALERT</div>
                <div className="text-right text-red-300">-300</div>
                <div className="text-yellow-300">NIGHT 6 CLEAR</div>
                <div className="text-right text-lime-300">YES</div>
                <div className="text-yellow-300">DOOR CHECK</div>
                <div className="text-right text-cyan-200">100%</div>
                <div className="text-yellow-300">17BP001 READY</div>
                <div className="text-right text-red-400">ARMED</div>
              </div>
            </div>

            {/* === CENTER RED-BORDERED "Ultra Remote Viewer" WITH LIVE NIGHT 1-5 OFFICE === */}
            <div
              className="absolute bg-[#050507] border-[1.5px] border-red-500 shadow-[0_10px_28px_rgba(0,0,0,0.95)] overflow-hidden z-30 flex flex-col"
              style={{
                left: '29.5%',
                top: '13%',
                width: '44%',
                height: '71%',
              }}
            >
              {/* Title Bar */}
              <div className="h-[11px] bg-[#2a2730] px-1.5 flex items-center justify-between text-[5.2px] font-fnaf text-slate-100 shrink-0">
                <span>Ultra Remote Viewer</span>
                <span>_ □ ×</span>
              </div>

              {/* Main Feed: Real Night 1-5 Office or Camera Feed (no map layout) + Monitor Flip Animation */}
              <div className="relative flex-1 bg-black overflow-hidden">
                <div
                  className="absolute top-0 left-0 pointer-events-none overflow-hidden bg-black"
                  style={{
                    width: '1280px',
                    height: '720px',
                    transformOrigin: 'top left',
                    transform: 'scale(0.175)',
                  }}
                >
                  <div className={n15MonitorFlip.showCameraFeed ? 'hidden' : 'relative w-full h-full'}>
                    <OfficeView
                      pan={activeN15Frame?.pan ?? 0}
                      onPanChange={NOOP}
                      leftDoorClosed={activeN15Frame?.leftDoorClosed ?? false}
                      rightDoorClosed={activeN15Frame?.rightDoorClosed ?? false}
                      leftLightOn={activeN15Frame?.leftLightOn ?? false}
                      rightLightOn={activeN15Frame?.rightLightOn ?? false}
                      fanOn={activeN15Frame?.fanOn ?? true}
                      powerOut={activeN15Frame?.powerOut ?? false}
                      leftDoorAnimatronic={activeN15Frame?.leftDoorAnimatronic ?? null}
                      rightDoorAnimatronic={activeN15Frame?.rightDoorAnimatronic ?? null}
                      onToggleLeftDoor={NOOP}
                      onToggleRightDoor={NOOP}
                      onToggleLeftLight={NOOP}
                      onToggleRightLight={NOOP}
                      onToggleFan={NOOP}
                      onPosterHonk={NOOP}
                      hourLabel={activeN15Frame?.hourLabel ?? '06:00 AM'}
                      night={activeN15Frame?.night ?? 1}
                      goldenWynceActive={activeN15Frame?.goldenWynceActive ?? false}
                      whiteTaiActive={activeN15Frame?.whiteTaiActive ?? false}
                      funtimeNgArmedActive={activeN15Frame?.funtimeNgArmedActive ?? false}
                      curveStrength={DEFAULT_CURVE_STRENGTH}
                      horizontalFov={DEFAULT_HORIZONTAL_FOV}
                      projectionEnabled={!n15MonitorFlip.showCameraFeed}
                    />
                  </div>
                  {n15MonitorFlip.showCameraFeed && activeN15Frame && (
                    <N15CameraFeedOnlyScene frame={activeN15Frame} />
                  )}
                  <MonitorFlipOverlay
                    phase={n15MonitorFlip.phase}
                    runId={n15MonitorFlip.runId}
                  />
                </div>

                {/* Translucent Overlay Stamp matching reference */}
                <div className="absolute top-1 inset-x-0 text-center text-[6px] font-fnaf font-bold tracking-[0.22em] text-slate-200/45 pointer-events-none">
                  {activeN15Frame ? 'REPLAY FEED ACTIVE' : 'REMOTE DESKTOP ENABLED'}
                </div>
                <MonitorStaticOverlay intensity={0.2} />
              </div>

              {/* Bottom Mini Thumbnail Strip + REMOTE USER Stamp */}
              <div className="h-[18px] bg-[#0a0c10] border-t border-slate-700/80 px-2 flex items-center justify-center gap-1 relative shrink-0">
                <div className="w-[24px] h-[12px] bg-[#1a2422] border border-slate-600/60 overflow-hidden" />
                <div className="w-[24px] h-[12px] bg-[#171c22] border border-slate-600/60 overflow-hidden" />
                <div className="w-[24px] h-[12px] bg-[#2a1f16] border border-slate-600/60 overflow-hidden" />
                <span className="absolute inset-0 flex items-center justify-center text-[5.2px] font-fnaf font-bold tracking-[0.18em] text-white/60 pointer-events-none">
                  REMOTE USER: 17BP001
                </span>
              </div>

              {/* White/Red Banner: LIVE BROADCAST TEST SUBJECT #4 */}
              <div className="h-[12px] bg-black border-y border-white/80 flex items-center justify-center gap-2 text-[6.8px] font-fnaf font-extrabold tracking-[0.12em] shrink-0">
                <span className="text-slate-100">LIVE BROADCAST</span>
                <span className="text-lime-400">TEST SUBJECT #4</span>
              </div>

              {/* Bottom Control Bar */}
              <div className="h-[22px] bg-[#11131a] px-1.5 py-0.5 flex items-center justify-between gap-1 text-[4.2px] font-fnaf text-slate-300 shrink-0">
                <div className="flex flex-col leading-[1.25] min-w-0">
                  <span>Elapsed: {formatElapsed(elapsedSec)}</span>
                  <span className="truncate text-slate-400">video_source=OfficeCamN1</span>
                  <span className="text-lime-400">SIMULTANEOUS STREAMS 26,690</span>
                </div>
                <div className="flex flex-col gap-[1px] shrink-0">
                  <span className="px-1.5 py-[1px] bg-slate-700/80 text-white text-center rounded-[1px]">
                    Stop Broadcast
                  </span>
                  <span className="px-1.5 py-[1px] bg-slate-800 text-slate-200 text-center rounded-[1px]">
                    Quality
                  </span>
                </div>
              </div>
            </div>

            {/* Subtle global static glaze over center desktop */}
            <MonitorStaticOverlay intensity={0.08} className="z-40" />
          </div>
          <span className="absolute bottom-0.5 right-3 w-1 h-1 rounded-full bg-white/80" />
        </div>

        {/* === 5. DESKTOP 3 (RIGHT-INNER): NIGHT 6 OFFICE === */}
        <div
          className="absolute bg-[#090b0f] border-[5px] border-[#111318] rounded-[2px] shadow-[0_12px_36px_rgba(0,0,0,0.95)] overflow-hidden"
          style={{
            left: '72%',
            top: '22.5%',
            width: '13.2%',
            height: '39.5%',
          }}
        >
          <div className="relative w-full h-full bg-[#05070a] flex flex-col">
            <div className="h-4 bg-[#171c22] border-b border-slate-700/60 px-1.5 flex items-center justify-between text-[7px] font-fnaf text-slate-200 shrink-0">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                ARCHIVE N6
              </span>
              <span className={activeN6Frame ? 'text-emerald-400' : 'text-slate-400'}>
                {activeN6Frame ? 'REC' : 'LIVE'}
              </span>
            </div>

            <div className="flex-1 flex flex-col bg-[#06090c] p-1.5 gap-1.5 overflow-hidden">
              <div className="text-[5.5px] font-fnaf text-slate-400 flex justify-between border-b border-slate-700/60 pb-0.5">
                <span>NODE: AXCEL-N6</span>
                <span className="text-amber-300">
                  {activeN6Frame ? 'REPLAY 91%' : 'SIGNAL 88%'}
                </span>
              </div>

              {/* Unstretched 16:9 Native-Scaled Night 6 Archive Office or Camera Feed (no map layout) + Flip Animation */}
              <div className="relative w-full aspect-video overflow-hidden bg-black border border-slate-700/70 shrink-0">
                <div
                  className="absolute top-0 left-0 pointer-events-none overflow-hidden bg-black"
                  style={{
                    width: '1280px',
                    height: '720px',
                    transformOrigin: 'top left',
                    transform: 'scale(0.116)',
                  }}
                >
                  <div className={n6MonitorFlip.showCameraFeed ? 'hidden' : 'relative w-full h-full'}>
                    <Night6OfficeMonitorScene frame={activeN6Frame} />
                  </div>
                  {n6MonitorFlip.showCameraFeed && activeN6Frame && (
                    <Night6CameraFeedOnlyScene frame={activeN6Frame} />
                  )}
                  <MonitorFlipOverlay
                    phase={n6MonitorFlip.phase}
                    runId={n6MonitorFlip.runId}
                  />
                </div>
                <MonitorStaticOverlay intensity={0.2} />
              </div>

              {/* Lower Archive Surveillance Readout Bars */}
              <div className="flex-1 bg-[#080c10] border border-slate-800/80 p-1 flex flex-col justify-between text-[5px] font-fnaf text-slate-300/85 overflow-hidden">
                <div className="flex flex-col gap-0.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">SECTOR</span>
                    <span>ARCHIVE / B1</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">HALLWAY</span>
                    <span className={activeN6Frame && activeN6Frame.hallThreats.length > 0 ? 'text-red-400' : 'text-emerald-300'}>
                      {activeN6Frame && activeN6Frame.hallThreats.length > 0
                        ? `${activeN6Frame.hallThreats.length} ACTIVE`
                        : 'CLEAR'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">LIGHT</span>
                    <span className="text-amber-200">
                      {(activeN6Frame?.flashGlow ?? 0) > 0.1 ? 'STROBE ON' : 'STANDBY'}
                    </span>
                  </div>
                </div>
                <div className="flex items-end gap-[2px] h-6 pt-1 border-t border-slate-800">
                  {[36, 52, 74, 44, 88, 62, 40, 78, 56, 84, 48, 68, 60].map((pct, idx) => (
                    <span
                      key={idx}
                      className="flex-1 bg-amber-400/45"
                      style={{ height: `${pct}%` }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="h-4 bg-[#0d1116] border-t border-slate-800 px-1.5 flex items-center justify-between text-[6px] font-fnaf text-slate-400 shrink-0">
              <span>{activeN6Frame ? activeN6Frame.hourLabel : 'ARCHIVE OFFICE'}</span>
              <span>{(activeN6Frame?.flashGlow ?? 0) > 0.1 ? '[Z] ON' : '[Z] OFF'}</span>
            </div>
          </div>
          <span className="absolute bottom-0.5 right-2 w-1 h-1 rounded-full bg-amber-300/60" />
        </div>

        {/* === 6. DESKTOP 4 (FAR-RIGHT): NEUTRAL ENDING HOUSE VIEW === */}
        <div
          className="absolute bg-[#090b0f] border-[5px] border-[#111318] rounded-[2px] shadow-[0_12px_36px_rgba(0,0,0,0.95)] overflow-hidden"
          style={{
            left: '86.4%',
            top: '25%',
            width: '12.2%',
            height: '35.5%',
          }}
        >
          <div className="relative w-full h-full bg-[#05070a] flex flex-col">
            <div className="h-4 bg-[#171c22] border-b border-slate-700/60 px-1.5 flex items-center justify-between text-[7px] font-fnaf text-slate-200 shrink-0">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                FEED 04 — HOME
              </span>
              <span className="text-slate-400">LIVE</span>
            </div>

            <div className="flex-1 flex flex-col bg-[#06090c] p-1.5 gap-1.5 overflow-hidden">
              <div className="text-[5.5px] font-fnaf text-slate-400 flex justify-between border-b border-slate-700/60 pb-0.5">
                <span>NODE: RESIDENCE</span>
                <span className="text-emerald-400">SIGNAL 92%</span>
              </div>

              <div className="relative w-full aspect-video overflow-hidden bg-black border border-slate-700/70 shrink-0">
                <div
                  className="absolute top-0 left-0 pointer-events-none"
                  style={{
                    width: '1280px',
                    height: '720px',
                    transformOrigin: 'top left',
                    transform: 'scale(0.106)',
                  }}
                >
                  <NeutralLivingRoomTvMonitor active={stage === 'PLAYING'} />
                </div>
                <MonitorStaticOverlay intensity={0.18} />
              </div>

              <div className="flex-1 bg-[#080c10] border border-slate-800/80 p-1 flex flex-col justify-between text-[5px] font-fnaf text-slate-300/85 overflow-hidden">
                <div className="flex flex-col gap-0.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">SECTOR</span>
                    <span>LIVING RM</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">SUBJECT</span>
                    <span className="text-sky-300">MATIAS</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">DISPLAY</span>
                    <span className="text-amber-200">CRT CH-04</span>
                  </div>
                </div>
                <div className="flex items-end gap-[2px] h-5 pt-1 border-t border-slate-800">
                  {[30, 58, 46, 72, 64, 42, 80, 52, 68, 48, 76].map((pct, idx) => (
                    <span
                      key={idx}
                      className="flex-1 bg-rose-400/45"
                      style={{ height: `${pct}%` }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="h-4 bg-[#0d1116] border-t border-slate-800 px-1.5 flex items-center justify-between text-[6px] font-fnaf text-slate-400 shrink-0">
              <span>RESIDENCE</span>
              <span>REC</span>
            </div>
          </div>
          <span className="absolute bottom-0.5 right-2 w-1 h-1 rounded-full bg-red-400/70" />
        </div>

        {/* === 7. STANDING 17BP001 OBSERVER (upper body only, arms crossed behind back, revealed later during zoom-out) === */}
        <div
          className="absolute pointer-events-none select-none z-40"
          style={{
            left: '-6.5%',
            top: '26%',
            height: '116%',
            aspectRatio: '864 / 1152',
          }}
        >
          <img
            src={STANDING_17BP001_SRC}
            alt="17bp001 standing watching monitors"
            draggable={false}
            className="w-full h-full object-contain pointer-events-none select-none"
            style={{
              filter:
                'brightness(0.6) contrast(1.15) saturate(0.76) drop-shadow(0 16px 30px rgba(0, 0, 0, 0.96))',
            }}
          />
        </div>

        {/* Global Subtle Lab Vignette & Atmosphere */}
        <div
          className="absolute inset-0 pointer-events-none z-50"
          style={{
            background:
              'radial-gradient(ellipse 76% 74% at 50% 44%, transparent 38%, rgba(2, 3, 6, 0.58) 78%, rgba(0, 0, 0, 0.92) 100%)',
          }}
        />
      </div>

      {/* Subtle audio unlock hint only if autoplay was blocked */}
      {needsGesture && (
        <div className="absolute bottom-3 right-4 z-[60] pointer-events-none font-fnaf text-[10px] tracking-widest text-slate-400/70">
          CLICK ANYWHERE FOR AUDIO
        </div>
      )}
    </div>
  );
};
