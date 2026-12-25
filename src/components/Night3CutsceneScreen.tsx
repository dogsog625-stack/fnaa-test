import React, { useEffect, useId, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { drawCctvStaticFrame } from '../hooks/useCctvMovementStatic';

interface Night3CutsceneScreenProps {
  onComplete: () => void;
}

const PAN_DURATION_SEC = 20.0;
const FUNTIME_NG_ENTER_SEC = 14.0;
const POST_PAN_WAIT_MS = 3000;
const NEON_EYES_HOLD_MS = 2500;

// Panoramic 1280x720 world calibration:
// Camera pans linearly left-to-right at 122 px/sec over 20.0s (0px -> 2440px).
// At t = 14.0s, camX = 1708px and right viewport edge = 2988px.
// Funtime Ng sprite (820x820, opaque left edge at 10.35% = 85px) sits at left = 2903px,
// so his leftmost visible pixel is at exactly 2988px and starts entering from the right at 14.0s.
const VIEWPORT_WIDTH = 1280;
const WORLD_WIDTH = 3720;
const MAX_CAM_X = WORLD_WIDTH - VIEWPORT_WIDTH; // 2440px
const WALL_END_X = 2960; // Leaves left 40.6% as textured green wall, right 59.4% dark alcove in final frame
const FUNTIME_NG_BOX_SIZE = 820;
const FUNTIME_NG_LEFT_X = 2903;
const FUNTIME_NG_BOTTOM_PX = -68;

const SPOTLIGHT_CENTERS_X = [170, 595, 1020, 1465, 1915, 2365, 2785];

const HANGING_WIRES = [
  { x: 215, topY: 0, botY: 720, curve: -26, thickness: 9, twinOffset: 16, density: 'light' },
  { x: 640, topY: 0, botY: 720, curve: 32, thickness: 11, twinOffset: 20, density: 'light' },
  { x: 1090, topY: 0, botY: 720, curve: -34, thickness: 13, twinOffset: 24, density: 'medium' },
  { x: 1525, topY: 0, botY: 720, curve: 38, thickness: 14, twinOffset: 22, density: 'medium' },
  { x: 1965, topY: 0, botY: 720, curve: -28, thickness: 16, twinOffset: 26, density: 'heavy' },
  { x: 2410, topY: 0, botY: 720, curve: 30, thickness: 15, twinOffset: 24, density: 'heavy' },
  { x: 2860, topY: 0, botY: 720, curve: -22, thickness: 17, twinOffset: 28, density: 'heavy' },
] as const;

const CONFETTI_PIECES = [
  { x: 112, y: 54, rot: 18, color: '#6b21a8' },
  { x: 268, y: 78, rot: -24, color: '#0f766e' },
  { x: 542, y: 42, rot: 42, color: '#9d174d' },
  { x: 785, y: 66, rot: -14, color: '#4338ca' },
  { x: 1018, y: 48, rot: 33, color: '#0f766e' },
  { x: 1310, y: 82, rot: -38, color: '#6b21a8' },
  { x: 1588, y: 52, rot: 22, color: '#9d174d' },
  { x: 1860, y: 69, rot: -20, color: '#0f766e' },
  { x: 2150, y: 44, rot: 48, color: '#4338ca' },
  { x: 2475, y: 58, rot: -16, color: '#6b21a8' },
  { x: 2740, y: 46, rot: 29, color: '#9d174d' },
  { x: 2825, y: 74, rot: -31, color: '#0f766e' },
] as const;

type PosterVariant =
  | 'wynce_balloons'
  | 'golden_wynce'
  | 'tai_smile'
  | 'cheong_box'
  | 'trio_heads'
  | 'keele_door'
  | 'funtime_ng'
  | 'axcel_rules';

interface AxcelPoster {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  topTitle: string;
  bottomTitle: string;
  variant: PosterVariant;
  subtleMark?: React.ReactNode;
}

const AXCEL_POSTERS: AxcelPoster[] = [
  {
    id: 'p1',
    x: 130,
    y: 86,
    w: 162,
    h: 190,
    rot: -3.5,
    topTitle: 'MY DAY AT THE NEW',
    bottomTitle: 'Axcel Int. School!',
    variant: 'wynce_balloons',
  },
  {
    id: 'p2',
    x: 345,
    y: 448,
    w: 166,
    h: 192,
    rot: 4.5,
    topTitle: 'MEET OUR HEAD',
    bottomTitle: 'Mr. Wynce!',
    variant: 'trio_heads',
    subtleMark: (
      <text
        x="148"
        y="51"
        textAnchor="end"
        fill="#334155"
        opacity="0.62"
        fontFamily="'Tiny5', 'VT323', monospace"
        fontSize="11"
        fontWeight="400"
        letterSpacing="0.4"
        style={{ fontVariantNumeric: 'slashed-zero' }}
        transform="rotate(-7 140 50)"
      >
        001
      </text>
    ),
  },
  {
    id: 'p3',
    x: 560,
    y: 74,
    w: 160,
    h: 186,
    rot: 2.5,
    topTitle: 'MY DAY AT',
    bottomTitle: 'Axcel Campus!',
    variant: 'tai_smile',
  },
  {
    id: 'p4',
    x: 860,
    y: 356,
    w: 164,
    h: 190,
    rot: -4.8,
    topTitle: 'LISTEN TO THE',
    bottomTitle: 'Music Box!',
    variant: 'cheong_box',
  },
  {
    id: 'p5',
    x: 1185,
    y: 122,
    w: 164,
    h: 188,
    rot: 3.4,
    topTitle: 'MY DAY AT THE NEW',
    bottomTitle: "Wynce's Hall!",
    variant: 'golden_wynce',
    subtleMark: (
      <g transform="rotate(-2.2 82 157)">
        <text
          x="82"
          y="156"
          textAnchor="middle"
          fill="#991b1b"
          opacity="0.84"
          fontFamily="'Tiny5', 'VT323', monospace"
          fontSize="9.6"
          fontWeight="400"
          letterSpacing="0.1"
          style={{ fontVariantNumeric: 'slashed-zero' }}
        >
          GOLDEN WYNCE IS COMING
        </text>
      </g>
    ),
  },
  {
    id: 'p6',
    x: 1525,
    y: 410,
    w: 162,
    h: 186,
    rot: -2.8,
    topTitle: "DON'T HEAT UP",
    bottomTitle: "Keele's Room!",
    variant: 'keele_door',
  },
  {
    id: 'p7',
    x: 1880,
    y: 102,
    w: 168,
    h: 194,
    rot: -3.2,
    topTitle: 'MY DAY AT THE NEW',
    bottomTitle: 'Axcel Night Shift!',
    variant: 'axcel_rules',
    subtleMark: (
      <text
        x="20"
        y="148"
        fill="#7f1d1d"
        opacity="0.8"
        fontFamily="'Tiny5', 'VT323', monospace"
        fontSize="11.5"
        fontWeight="400"
        letterSpacing="0.3"
        style={{ fontVariantNumeric: 'slashed-zero' }}
        transform="rotate(-1.8 68 148)"
      >
        001 WAS HERE
      </text>
    ),
  },
  {
    id: 'p8',
    x: 2240,
    y: 416,
    w: 164,
    h: 188,
    rot: 3.8,
    topTitle: 'MY BEST FRIENDS',
    bottomTitle: 'At Axcel!',
    variant: 'trio_heads',
  },
  {
    id: 'p9',
    x: 2545,
    y: 175,
    w: 166,
    h: 192,
    rot: -2.6,
    topTitle: 'MY DAY AT THE NEW',
    bottomTitle: 'Funtime Show!',
    variant: 'funtime_ng',
    subtleMark: (
      <text
        x="16"
        y="156"
        fill="#334155"
        opacity="0.64"
        fontFamily="'Tiny5', 'VT323', monospace"
        fontSize="10.5"
        fontWeight="400"
        letterSpacing="0.3"
        style={{ fontVariantNumeric: 'slashed-zero' }}
        transform="rotate(2.4 34 156)"
      >
        17BP001
      </text>
    ),
  },
  {
    id: 'p10',
    x: 2718,
    y: 446,
    w: 162,
    h: 186,
    rot: 4.2,
    topTitle: 'HE IS ALWAYS',
    bottomTitle: 'Watching You!',
    variant: 'golden_wynce',
    subtleMark: (
      <g>
        <text
          x="81"
          y="156"
          textAnchor="middle"
          fill="#7f1d1d"
          opacity="0.78"
          fontFamily="'Tiny5', 'VT323', monospace"
          fontSize="10.5"
          fontWeight="400"
          letterSpacing="0.25"
          style={{ fontVariantNumeric: 'slashed-zero' }}
          transform="rotate(-2.5 81 156)"
        >
          001 // IT&apos;S HIM
        </text>
      </g>
    ),
  },
];

function renderPosterArt(variant: PosterVariant): React.ReactNode {
  switch (variant) {
    case 'wynce_balloons':
      return (
        <g>
          {/* Balloons */}
          <line x1="126" y1="62" x2="112" y2="118" stroke="#1e293b" strokeWidth="1.8" />
          <line x1="138" y1="54" x2="112" y2="118" stroke="#1e293b" strokeWidth="1.8" />
          <circle cx="126" cy="58" r="10" fill="#dc2626" stroke="#111827" strokeWidth="1.5" />
          <circle cx="140" cy="52" r="9" fill="#2563eb" stroke="#111827" strokeWidth="1.5" />
          <circle cx="136" cy="70" r="8" fill="#eab308" stroke="#111827" strokeWidth="1.5" />
          {/* Mr. Wynce figure in mustard suit */}
          <circle cx="48" cy="74" r="14" fill="#f3c6a5" stroke="#111827" strokeWidth="2" />
          <path d="M36 66 Q48 54 60 66" fill="#18181b" />
          <circle cx="43" cy="73" r="2" fill="#111827" />
          <circle cx="53" cy="73" r="2" fill="#111827" />
          <path d="M42 80 Q48 86 54 80" fill="none" stroke="#111827" strokeWidth="2" />
          <rect x="34" y="88" width="28" height="42" rx="4" fill="#ca8a04" stroke="#111827" strokeWidth="2" />
          <polygon points="46,89 50,89 49,114 47,114" fill="#111827" />
          {/* Kid */}
          <circle cx="102" cy="96" r="11" fill="#fde68a" stroke="#111827" strokeWidth="2" />
          <circle cx="98" cy="95" r="1.6" fill="#111827" />
          <circle cx="106" cy="95" r="1.6" fill="#111827" />
          <path d="M98 101 Q102 105 106 101" fill="none" stroke="#111827" strokeWidth="1.6" />
          <rect x="93" y="108" width="18" height="26" fill="#16a34a" stroke="#111827" strokeWidth="2" />
          {/* Hearts */}
          <path d="M72 60 C72 54 80 54 80 60 C80 65 72 70 72 70 C72 70 64 65 64 60 C64 54 72 54 72 60 Z" fill="#dc2626" />
        </g>
      );
    case 'golden_wynce':
      return (
        <g>
          {/* Yellow suit Golden Wynce */}
          <rect x="55" y="92" width="52" height="52" rx="6" fill="#eab308" stroke="#111827" strokeWidth="2.4" />
          <polygon points="78,94 84,94 83,128 79,128" fill="#09090b" />
          <circle cx="81" cy="72" r="20" fill="#fde047" stroke="#111827" strokeWidth="2.4" />
          <path d="M62 64 Q81 46 100 64" fill="#18181b" />
          {/* Hollow glowing white pinprick eyes */}
          <circle cx="74" cy="72" r="4.5" fill="#09090b" />
          <circle cx="88" cy="72" r="4.5" fill="#09090b" />
          <circle cx="74" cy="72" r="1.6" fill="#ffffff" />
          <circle cx="88" cy="72" r="1.6" fill="#ffffff" />
          <path d="M73 84 Q81 80 89 84" fill="none" stroke="#111827" strokeWidth="2.2" />
          {/* Squiggly warning bolts */}
          <path d="M24 62 L36 74 L26 84 L38 96" fill="none" stroke="#dc2626" strokeWidth="2.4" />
          <path d="M138 62 L126 74 L136 84 L124 96" fill="none" stroke="#dc2626" strokeWidth="2.4" />
        </g>
      );
    case 'tai_smile':
      return (
        <g>
          <rect x="74" y="88" width="46" height="54" rx="5" fill="#475569" stroke="#111827" strokeWidth="2.2" />
          <polygon points="94,90 100,90 99,122 95,122" fill="#0f172a" />
          <circle cx="97" cy="68" r="18" fill="#f3c6a5" stroke="#111827" strokeWidth="2.2" />
          <path d="M80 58 Q97 44 114 58" fill="#09090b" />
          <circle cx="91" cy="67" r="2.2" fill="#111827" />
          <circle cx="104" cy="67" r="2.6" fill="#dc2626" />
          <rect x="88" y="75" width="18" height="6" rx="1" fill="#ffffff" stroke="#111827" strokeWidth="1.5" />
          {/* Kid waving */}
          <circle cx="38" cy="100" r="11" fill="#fde68a" stroke="#111827" strokeWidth="2" />
          <rect x="29" y="112" width="18" height="28" fill="#2563eb" stroke="#111827" strokeWidth="2" />
          <line x1="47" y1="114" x2="64" y2="104" stroke="#111827" strokeWidth="2.4" />
        </g>
      );
    case 'cheong_box':
      return (
        <g>
          {/* Gift / Music box */}
          <rect x="50" y="102" width="62" height="38" fill="#2563eb" stroke="#111827" strokeWidth="2.2" />
          <rect x="76" y="102" width="10" height="38" fill="#dc2626" />
          <rect x="46" y="96" width="70" height="8" fill="#1d4ed8" stroke="#111827" strokeWidth="2" />
          {/* Cheong emerging */}
          <rect x="72" y="76" width="18" height="22" fill="#1e3a8a" stroke="#111827" strokeWidth="2" />
          <circle cx="81" cy="64" r="15" fill="#f5d0b5" stroke="#111827" strokeWidth="2.2" />
          <rect x="70" y="59" width="9" height="6" fill="none" stroke="#111827" strokeWidth="1.5" />
          <rect x="83" y="59" width="9" height="6" fill="none" stroke="#111827" strokeWidth="1.5" />
          <line x1="79" y1="62" x2="83" y2="62" stroke="#111827" strokeWidth="1.5" />
          <path d="M75 72 Q81 76 87 72" fill="none" stroke="#111827" strokeWidth="1.8" />
          {/* Notes */}
          <text x="26" y="78" fill="#7c3aed" fontSize="22" fontWeight="900">♪</text>
          <text x="118" y="70" fill="#7c3aed" fontSize="24" fontWeight="900">♫</text>
        </g>
      );
    case 'trio_heads':
      return (
        <g>
          {/* Wynce head */}
          <circle cx="48" cy="74" r="20" fill="#eab308" stroke="#111827" strokeWidth="2.2" />
          <path d="M30 66 Q48 50 66 66" fill="#18181b" />
          <circle cx="42" cy="73" r="2.2" fill="#111827" />
          <circle cx="54" cy="73" r="2.2" fill="#111827" />
          <path d="M40 82 Q48 88 56 82" fill="none" stroke="#111827" strokeWidth="2" />
          {/* Ng head */}
          <circle cx="114" cy="74" r="20" fill="#1e3a8a" stroke="#111827" strokeWidth="2.2" />
          <circle cx="107" cy="73" r="4" fill="#cbd5e1" stroke="#111827" strokeWidth="1.4" />
          <circle cx="121" cy="73" r="4" fill="#cbd5e1" stroke="#111827" strokeWidth="1.4" />
          <path d="M106 84 Q114 89 122 84" fill="none" stroke="#f8fafc" strokeWidth="2" />
          {/* Tai head */}
          <circle cx="81" cy="116" r="21" fill="#64748b" stroke="#111827" strokeWidth="2.2" />
          <circle cx="74" cy="114" r="2.2" fill="#111827" />
          <circle cx="88" cy="114" r="2.2" fill="#111827" />
          <rect x="72" y="122" width="18" height="5" fill="#ffffff" stroke="#111827" strokeWidth="1.4" />
        </g>
      );
    case 'keele_door':
      return (
        <g>
          <rect x="52" y="54" width="58" height="86" fill="#cbd5e1" stroke="#111827" strokeWidth="2.2" />
          <circle cx="81" cy="84" r="14" fill="#f3c6a5" stroke="#111827" strokeWidth="2" />
          <rect x="70" y="80" width="9" height="5" fill="none" stroke="#111827" strokeWidth="1.4" />
          <rect x="83" y="80" width="9" height="5" fill="none" stroke="#111827" strokeWidth="1.4" />
          <rect x="66" y="99" width="30" height="36" fill="#2563eb" stroke="#111827" strokeWidth="2" />
          <path d="M118 68 Q128 82 118 96" fill="none" stroke="#dc2626" strokeWidth="2.4" />
          <path d="M42 68 Q32 82 42 96" fill="none" stroke="#dc2626" strokeWidth="2.4" />
        </g>
      );
    case 'funtime_ng':
      return (
        <g>
          {/* Seated Funtime Ng cartoon foreshadow */}
          <rect x="54" y="88" width="52" height="46" rx="6" fill="#e2e8f0" stroke="#111827" strokeWidth="2.2" />
          <polygon points="56,88 72,88 68,126 56,120" fill="#9d174d" />
          <polygon points="104,88 88,88 92,126 104,120" fill="#9d174d" />
          <circle cx="80" cy="108" r="7" fill="#475569" stroke="#111827" strokeWidth="1.6" />
          <circle cx="80" cy="68" r="19" fill="#f1f5f9" stroke="#111827" strokeWidth="2.2" />
          <path d="M62 59 Q80 44 98 59" fill="#18181b" />
          {/* Rosy cheeks */}
          <circle cx="67" cy="73" r="4" fill="#dc2626" />
          <circle cx="93" cy="73" r="4" fill="#dc2626" />
          {/* Blue eyes */}
          <circle cx="73" cy="67" r="3" fill="#06b6d4" stroke="#111827" strokeWidth="1.2" />
          <circle cx="87" cy="67" r="3" fill="#06b6d4" stroke="#111827" strokeWidth="1.2" />
          <path d="M72 78 Q80 84 88 78" fill="none" stroke="#111827" strokeWidth="2" />
          {/* Plate dividers */}
          <line x1="80" y1="50" x2="80" y2="86" stroke="#334155" strokeWidth="1" />
        </g>
      );
    case 'axcel_rules':
      return (
        <g>
          <text
            x="81"
            y="71"
            textAnchor="middle"
            fill="#dc2626"
            fontFamily="'Tiny5', 'VT323', monospace"
            fontSize="15"
            fontWeight="400"
          >
            NIGHT RULES
          </text>
          <text
            x="18"
            y="92"
            fill="#111827"
            fontFamily="'Tiny5', 'VT323', monospace"
            fontSize="12"
            fontWeight="400"
          >
            1. CHECK DOORS
          </text>
          <text
            x="18"
            y="109"
            fill="#111827"
            fontFamily="'Tiny5', 'VT323', monospace"
            fontSize="12"
            fontWeight="400"
          >
            2. WATCH CAMS
          </text>
          <text
            x="18"
            y="126"
            fill="#111827"
            fontFamily="'Tiny5', 'VT323', monospace"
            fontSize="12"
            fontWeight="400"
          >
            3. STAY ALIVE
          </text>
          <path d="M120 112 L134 126 M134 112 L120 126" stroke="#dc2626" strokeWidth="3" />
        </g>
      );
  }
}

type Night3CutscenePhase = 'initial_black' | 'scene';

const INITIAL_BLACK_MS = 2000;

export const Night3CutsceneScreen: React.FC<Night3CutsceneScreenProps> = ({
  onComplete,
}) => {
  const uid = useId();
  const grainFilterId = `n3-cam-grain-${uid}`;
  const wallPlasterFilterId = `n3-wall-plaster-${uid}`;

  const [phase, setPhase] = useState<Night3CutscenePhase>('initial_black');
  const [camX, setCamX] = useState(0);
  const [panStopped, setPanStopped] = useState(false);
  const [neonEyesActive, setNeonEyesActive] = useState(false);

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const sceneStaticCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const noiseSeedRef = useRef<number>(0x4e71a9c3);
  const finishedRef = useRef(false);

  // Instant cut to pure black for 2 seconds while preloading sprites and audio
  useEffect(() => {
    const baseImg = new Image();
    baseImg.src = '/assets/aistudio/funtime_ng_cutscene._2abd6271.webp';
    const neonImg = new Image();
    neonImg.src = '/assets/aistudio/funtime_ng_neon_eyes_577813c9.webp';

    const panPreload = new Audio('/assets/aistudio/New_Project_-_night_3_cutscene_d43bcb1e.wav');
    panPreload.preload = 'auto';
    const factoryPreload = new Audio('/assets/aistudio/Factory__Five_Nights_at_Candy_s_2_Ambience_2fea9167.mp3');
    factoryPreload.preload = 'auto';
    const activatePreload = new Audio('/assets/aistudio/New_Project_-_activate_9705df5b.wav');
    activatePreload.preload = 'auto';

    const timerId = window.setTimeout(() => {
      setPhase('scene');
    }, INITIAL_BLACK_MS);

    return () => window.clearTimeout(timerId);
  }, []);

  // Main Night 3 cutscene timeline (starts right after 2s black cut):
  // 0.0s -> 20.0s: Play night_3_cutscene.wav + loop Factory Ambience & pan right (Funtime Ng enters at 14.0s)
  // 20.0s -> 23.0s: Camera stops moving, wait 3.0s
  // 23.0s: Switch to funtime_ng_neon_eyes & cue activate.wav
  // 23.0s -> 25.5s: Hold for 2.5s -> stop Factory Ambience & transition to GOLDEN_WYNCE_WARNING
  useEffect(() => {
    if (phase !== 'scene') return;

    finishedRef.current = false;

    const cutsceneAudio = new Audio('/assets/aistudio/New_Project_-_night_3_cutscene_d43bcb1e.wav');
    cutsceneAudio.preload = 'auto';
    cutsceneAudio.loop = false;
    cutsceneAudio.volume = soundEngine.getMuted() ? 0 : 0.92;

    const factoryAmbienceAudio = new Audio(
      '/assets/aistudio/Factory__Five_Nights_at_Candy_s_2_Ambience_2fea9167.mp3'
    );
    factoryAmbienceAudio.preload = 'auto';
    factoryAmbienceAudio.loop = true;
    factoryAmbienceAudio.volume = soundEngine.getMuted() ? 0 : 0.85;

    const activateAudio = new Audio('/assets/aistudio/New_Project_-_activate_9705df5b.wav');
    activateAudio.preload = 'auto';
    activateAudio.loop = false;
    activateAudio.volume = soundEngine.getMuted() ? 0 : 0.95;

    let rafId = 0;
    let waitTimerId = 0;
    let endTimerId = 0;
    let panCompleted = false;
    let audioStarted = false;
    const startPerfMs = performance.now();

    cutsceneAudio.currentTime = 0;
    void cutsceneAudio
      .play()
      .then(() => {
        audioStarted = true;
      })
      .catch(() => {
        audioStarted = false;
      });

    factoryAmbienceAudio.currentTime = 0;
    void factoryAmbienceAudio.play().catch(() => {});

    const triggerPostPanSequence = () => {
      if (panCompleted || finishedRef.current) return;
      panCompleted = true;
      setCamX(MAX_CAM_X);
      setPanStopped(true);

      // 3-second wait after camera stops at 20.0s
      waitTimerId = window.setTimeout(() => {
        if (finishedRef.current) return;
        setNeonEyesActive(true);

        try {
          activateAudio.volume = soundEngine.getMuted() ? 0 : 0.95;
          activateAudio.currentTime = 0;
          void activateAudio.play().catch(() => {});
        } catch {
          // ignore
        }

        // Hold 2.5 seconds after neon eyes activate, then end Factory Ambience and show GOLDEN WYNCE IS COMING
        endTimerId = window.setTimeout(() => {
          if (finishedRef.current) return;
          finishedRef.current = true;
          try {
            factoryAmbienceAudio.pause();
            factoryAmbienceAudio.currentTime = 0;
          } catch {
            // ignore
          }
          onCompleteRef.current();
        }, NEON_EYES_HOLD_MS);
      }, POST_PAN_WAIT_MS);
    };

    const tick = (now: number) => {
      if (finishedRef.current || panCompleted) return;

      const audioTime = cutsceneAudio.currentTime;
      const perfElapsedSec = (now - startPerfMs) / 1000;
      const currentSec =
        audioStarted && !cutsceneAudio.paused && audioTime > 0 ? audioTime : perfElapsedSec;

      const clampedSec = Math.max(0, Math.min(PAN_DURATION_SEC, currentSec));
      const progress = clampedSec / PAN_DURATION_SEC;
      setCamX(progress * MAX_CAM_X);

      if (currentSec >= PAN_DURATION_SEC || cutsceneAudio.ended) {
        triggerPostPanSequence();
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      finishedRef.current = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(waitTimerId);
      window.clearTimeout(endTimerId);
      try {
        cutsceneAudio.pause();
        cutsceneAudio.currentTime = 0;
        factoryAmbienceAudio.pause();
        factoryAmbienceAudio.currentTime = 0;
        activateAudio.pause();
        activateAudio.currentTime = 0;
      } catch {
        // ignore
      }
    };
  }, [phase]);

  // Live CCTV static noise canvas matching other cutscenes
  useEffect(() => {
    if (phase !== 'scene') return;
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
        drawCctvStaticFrame(ctx, imgData, noiseSeedRef, {
          baseGrainAlpha: 22,
          switchBurstAlpha: 0,
          movementIntensity: 0,
        });
      }
      rafId = requestAnimationFrame(renderNoise);
    };

    rafId = requestAnimationFrame(renderNoise);
    return () => cancelAnimationFrame(rafId);
  }, [phase]);

  if (phase === 'initial_black') {
    return <div className="absolute -inset-[2px] z-50 bg-black overflow-hidden select-none" />;
  }

  // Expose exact 14s gate only defensively alongside calibrated world X so zero pre-14s pixels appear
  const currentSecApprox = (camX / MAX_CAM_X) * PAN_DURATION_SEC;
  const funtimeVisible = panStopped || currentSecApprox >= FUNTIME_NG_ENTER_SEC - 0.05;

  return (
    <div className="absolute -inset-[2px] z-50 bg-black overflow-hidden select-none">
      {/* Straight 2D Panning Panoramic Hallway (NO Cylindrical Projection) */}
      <div
        className="relative h-full will-change-transform"
        style={{
          width: `${WORLD_WIDTH}px`,
          transform: `translate3d(-${camX}px, 0, 0)`,
        }}
      >
        {/* Background: Gritty Dark Green Camera Wall (x=0..2960) + Deep Darkness Alcove (x=2960..3720) */}
        <svg
          width={WORLD_WIDTH}
          height={720}
          viewBox={`0 0 ${WORLD_WIDTH} 720`}
          preserveAspectRatio="none"
          className="absolute inset-0 block pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            {/* Gritty bumpy dark green plaster texture */}
            <filter id={wallPlasterFilterId} x="0%" y="0%" width="100%" height="100%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.16 0.14"
                numOctaves="4"
                seed="11"
                result="noise"
              />
              <feDiffuseLighting
                in="noise"
                lightingColor="#5f8f76"
                surfaceScale="3.4"
                diffuseConstant="0.95"
                result="lit"
              >
                <feDistantLight azimuth="58" elevation="42" />
              </feDiffuseLighting>
              <feColorMatrix
                in="lit"
                type="matrix"
                values="
                  0.24 0    0    0 0.015
                  0    0.42 0    0 0.032
                  0    0    0.31 0 0.02
                  0    0    0    1 0"
              />
            </filter>

            {/* Consistent checkered wall pattern */}
            <pattern id="n3-wall-checker" width="88" height="88" patternUnits="userSpaceOnUse">
              <rect x="0" y="0" width="44" height="44" fill="#173c2f" />
              <rect x="44" y="0" width="44" height="44" fill="#081611" />
              <rect x="0" y="44" width="44" height="44" fill="#081611" />
              <rect x="44" y="44" width="44" height="44" fill="#173c2f" />
              <path
                d="M0 0 H88 M0 44 H88 M44 0 V88 M0 0 V88"
                stroke="#030806"
                strokeWidth="2"
                opacity="0.72"
              />
            </pattern>

            {/* Fine grit dither over wall */}
            <pattern id="n3-grit-dither" width="6" height="6" patternUnits="userSpaceOnUse">
              <rect x="0" y="0" width="2" height="2" fill="#000000" opacity="0.22" />
              <rect x="3" y="3" width="2" height="2" fill="#000000" opacity="0.24" />
              <rect x="4" y="1" width="1.5" height="1.5" fill="#99f6e4" opacity="0.06" />
            </pattern>

            {/* Vertical grime drip gradient */}
            <linearGradient id="n3-drip" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#020504" stopOpacity="0.95" />
              <stop offset="65%" stopColor="#040a08" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#040a08" stopOpacity="0" />
            </linearGradient>

            {/* Overhead dark spotlight beam columns */}
            {SPOTLIGHT_CENTERS_X.map((cx, i) => (
              <radialGradient
                key={`spot-def-${i}`}
                id={`n3-spot-${i}`}
                cx="50%"
                cy="34%"
                r="55%"
                fx="50%"
                fy="22%"
              >
                <stop offset="0%" stopColor="#a7f3d0" stopOpacity="0.24" />
                <stop offset="52%" stopColor="#34d399" stopOpacity="0.11" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0" />
              </radialGradient>
            ))}

            <linearGradient id="n3-wall-edge-fade" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#000000" stopOpacity="0" />
              <stop offset="70%" stopColor="#000000" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.96" />
            </linearGradient>
          </defs>

          {/* Pitch black base behind everything */}
          <rect width={WORLD_WIDTH} height={720} fill="#000000" />

          {/* Gritty dark green concrete wall spanning 0 -> 2960 */}
          <rect x="0" y="0" width={WALL_END_X} height={720} fill="#0c1914" />
          <rect
            x="0"
            y="0"
            width={WALL_END_X}
            height={720}
            filter={`url(#${wallPlasterFilterId})`}
            opacity="0.9"
          />
          <rect x="0" y="0" width={WALL_END_X} height={720} fill="url(#n3-grit-dither)" />

          {/* Consistent Horizontal Checkered Band */}
          <rect x="0" y="398" width={WALL_END_X} height="88" fill="url(#n3-wall-checker)" />
          <rect x="0" y="394" width={WALL_END_X} height="5" fill="#030605" />
          <rect x="0" y="485" width={WALL_END_X} height="6" fill="#030605" />

          {/* Grime & water stain drips descending under the checkered band (growing denser rightward) */}
          {[
            180, 415, 690, 965, 1185, 1440, 1690, 1895, 2080, 2265, 2440, 2610, 2790, 2895,
          ].map((dx, i) => (
            <path
              key={`drip-${i}`}
              d={`M${dx},490 Q${dx + (i % 2 === 0 ? 12 : -10)},585 ${dx + 4},715 H${dx + 22 + (i % 3) * 7} Q${dx + 16},580 ${dx + 20},490 Z`}
              fill="url(#n3-drip)"
              opacity={0.45 + Math.min(0.42, i * 0.032)}
            />
          ))}

          {/* Confetti triangles near upper wall */}
          {CONFETTI_PIECES.map((c, idx) => (
            <polygon
              key={`conf-${idx}`}
              points="0,-9 8,7 -8,7"
              fill={c.color}
              opacity="0.65"
              transform={`translate(${c.x}, ${c.y}) rotate(${c.rot})`}
            />
          ))}

          {/* Gradual Wall Cracks & Chipped Plaster (subtle on left, heavy jagged cracks moving right) */}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Mild early hairline crack */}
            <path
              d="M720,168 L738,214 L728,252 L746,294 M738,214 L762,226"
              stroke="#030806"
              strokeWidth="2.2"
              opacity="0.62"
            />
            {/* Mid-wall fractures */}
            <path
              d="M1340,94 L1366,148 L1352,202 L1382,258 L1368,318 M1366,148 L1404,162 M1352,202 L1324,224"
              stroke="#020605"
              strokeWidth="2.8"
              opacity="0.76"
            />
            <path
              d="M1675,522 L1698,568 L1686,612 L1710,664"
              stroke="#020605"
              strokeWidth="2.6"
              opacity="0.72"
            />
            {/* Right-half deep creeping fissures */}
            <path
              d="M2040,48 L2068,118 L2048,184 L2086,256 L2065,334 L2092,394 M2068,118 L2112,136 M2048,184 L2010,208 M2086,256 L2126,274"
              stroke="#020504"
              strokeWidth="3.4"
              opacity="0.88"
            />
            <path
              d="M2385,498 L2412,554 L2394,608 L2424,672 L2410,715 M2412,554 L2446,568"
              stroke="#020504"
              strokeWidth="3.2"
              opacity="0.86"
            />
            <path
              d="M2685,22 L2712,92 L2692,158 L2728,236 L2710,312 L2738,388 M2712,92 L2756,112 M2692,158 L2652,182 M2728,236 L2768,252"
              stroke="#020504"
              strokeWidth="3.6"
              opacity="0.9"
            />
            <path
              d="M2890,340 L2922,386 L2902,442 L2938,496 L2918,572"
              stroke="#020504"
              strokeWidth="3.8"
              opacity="0.92"
            />
          </g>

          {/* Exposed chipped concrete patches on right section of wall */}
          <g fill="#050b09" opacity="0.82">
            <polygon points="2052,248 2088,240 2076,274 2046,268" />
            <polygon points="2698,378 2732,370 2722,402 2690,394" />
            <polygon points="2884,186 2924,174 2912,216 2876,204" />
          </g>

          {/* Axcel / Wynce-Themed Student Drawings Pinned Along the Wall */}
          {AXCEL_POSTERS.map((poster) => (
            <g
              key={poster.id}
              transform={`translate(${poster.x}, ${poster.y}) rotate(${poster.rot})`}
            >
              {/* Soft drop shadow */}
              <rect
                x="4"
                y="6"
                width={poster.w}
                height={poster.h}
                fill="#000000"
                opacity="0.52"
              />
              {/* Paper */}
              <rect
                x="0"
                y="0"
                width={poster.w}
                height={poster.h}
                fill="#b8c3bd"
                stroke="#0f172a"
                strokeWidth="1.5"
              />
              {/* Masking tape piece at top */}
              <rect
                x={poster.w * 0.36}
                y="-5"
                width={poster.w * 0.28}
                height="11"
                fill="#9ca38f"
                opacity="0.72"
              />
              {/* Crayon header */}
              <text
                x={poster.w / 2}
                y="21"
                textAnchor="middle"
                fill="#1e3a8a"
                fontFamily="'Tiny5', 'VT323', monospace"
                fontSize="13"
                fontWeight="400"
                letterSpacing="0.2"
              >
                {poster.topTitle}
              </text>
              <text
                x={poster.w / 2}
                y="38"
                textAnchor="middle"
                fill="#15803d"
                fontFamily="'Tiny5', 'VT323', monospace"
                fontSize="16.5"
                fontWeight="400"
                letterSpacing="0.5"
              >
                NEW
              </text>
              {/* Center child illustration */}
              {renderPosterArt(poster.variant)}
              {/* Optional subtle handwritten 001 / Golden Wynce mark inside poster */}
              {poster.subtleMark}
              {/* Bottom school signature */}
              <text
                x={poster.w / 2}
                y={poster.h - 14}
                textAnchor="middle"
                fill="#4c1d95"
                fontFamily="'Tiny5', 'VT323', monospace"
                fontSize="14.5"
                fontWeight="400"
              >
                {poster.bottomTitle}
              </text>
            </g>
          ))}

          {/* FNaF 2 Trailer Moody Vertical Shadow Gaps + Spotlight Columns Across Wall */}
          <rect x="0" y="0" width={WALL_END_X} height={720} fill="#000000" opacity="0.62" />
          {SPOTLIGHT_CENTERS_X.map((cx, i) => (
            <ellipse
              key={`spot-col-${i}`}
              cx={cx}
              cy="330"
              rx="182"
              ry="420"
              fill={`url(#n3-spot-${i})`}
              style={{ mixBlendMode: 'screen' }}
            />
          ))}

          {/* Dark ragged wall corner fade at x=2960 into the deep dark alcove */}
          <rect x={WALL_END_X - 130} y="0" width="135" height="720" fill="url(#n3-wall-edge-fade)" />
        </svg>

        {/* Funtime Ng (Revealed from right edge at 14.0s, settles in dark right alcove at 20.0s, shoe-level bottom crop) */}
        {funtimeVisible && (
          <div
            className="absolute pointer-events-none z-10"
            style={{
              left: `${FUNTIME_NG_LEFT_X}px`,
              bottom: `${FUNTIME_NG_BOTTOM_PX}px`,
              width: `${FUNTIME_NG_BOX_SIZE}px`,
              height: `${FUNTIME_NG_BOX_SIZE}px`,
            }}
          >
            {/* Base Funtime Ng Sprite (shrouded in dark green room shadow like Withered Bonnie) */}
            <img
              src={
                neonEyesActive
                  ? '/assets/aistudio/funtime_ng_neon_eyes_577813c9.webp'
                  : '/assets/aistudio/funtime_ng_cutscene._2abd6271.webp'
              }
              alt="Funtime Ng"
              className="w-full h-full object-contain pointer-events-none select-none"
              style={{
                filter: neonEyesActive
                  ? 'brightness(0.54) contrast(1.22) saturate(0.88) drop-shadow(0 0 32px rgba(0, 0, 0, 0.98))'
                  : 'brightness(0.45) contrast(1.2) saturate(0.76) drop-shadow(0 0 32px rgba(0, 0, 0, 0.98))',
              }}
            />

            {/* Smooth bottom & right shadow melt into the dark backroom */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(to top, rgba(0, 0, 0, 0.9) 0%, rgba(0, 0, 0, 0.32) 26%, transparent 52%), linear-gradient(to left, rgba(0, 0, 0, 0.78) 0%, rgba(0, 0, 0, 0.18) 28%, transparent 58%)',
              }}
            />
          </div>
        )}

        {/* Foreground Dangling Black Wires & Coiled Cables (growing denser moving right) */}
        <svg
          width={WORLD_WIDTH}
          height={720}
          viewBox={`0 0 ${WORLD_WIDTH} 720`}
          preserveAspectRatio="none"
          className="absolute inset-0 z-20 pointer-events-none"
          aria-hidden="true"
        >
          {HANGING_WIRES.map((wire, idx) => {
            const c1x = wire.x + wire.curve;
            const c2x = wire.x - wire.curve * 0.85;
            const mainPath = `M${wire.x},${wire.topY} C${c1x},230 ${c2x},490 ${wire.x + wire.curve * 0.25},${wire.botY}`;
            const twinPath = `M${wire.x + wire.twinOffset},${wire.topY} C${c2x + wire.twinOffset},240 ${c1x + wire.twinOffset},480 ${wire.x + wire.twinOffset * 0.6},${wire.botY}`;
            const looseEndY = 175 + (idx % 3) * 58;
            return (
              <g key={`wire-${idx}`}>
                {/* Main heavy dark cable */}
                <path
                  d={mainPath}
                  fill="none"
                  stroke="#020303"
                  strokeWidth={wire.thickness}
                />
                {/* Tiny specular dot reflections matching glossy hanging cables */}
                <path
                  d={mainPath}
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="1.5"
                  strokeDasharray="2 11"
                  opacity="0.45"
                />
                {/* Twin interwoven cable */}
                <path
                  d={twinPath}
                  fill="none"
                  stroke="#030404"
                  strokeWidth={Math.max(6, wire.thickness - 4)}
                />
                <path
                  d={twinPath}
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="1.2"
                  strokeDasharray="2 13"
                  opacity="0.34"
                />
                {/* Extra hanging coiled wire strand on medium/heavy sections */}
                {(wire.density === 'medium' || wire.density === 'heavy') && (
                  <>
                    <path
                      d={`M${wire.x - 24},0 Q${wire.x - 42},${looseEndY * 0.55} ${wire.x - 16},${looseEndY}`}
                      fill="none"
                      stroke="#050707"
                      strokeWidth="4.5"
                    />
                    <path
                      d={`M${wire.x + wire.twinOffset + 18},0 C${wire.x + wire.twinOffset + 40},90 ${wire.x + wire.twinOffset + 4},180 ${wire.x + wire.twinOffset + 24},265`}
                      fill="none"
                      stroke="#070a09"
                      strokeWidth="3.2"
                    />
                  </>
                )}
                {wire.density === 'heavy' && (
                  <path
                    d={`M${wire.x + 8},720 C${wire.x + 48},620 ${wire.x - 28},510 ${wire.x + 14},430`}
                    fill="none"
                    stroke="#040606"
                    strokeWidth="5"
                    opacity="0.88"
                  />
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Same CRT / Static Overlay Style as Other Cutscenes (without cylindrical distortion) */}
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
            'radial-gradient(ellipse 76% 74% at 50% 50%, transparent 40%, rgba(2, 6, 9, 0.52) 74%, rgba(0, 0, 0, 0.9) 100%)',
        }}
      />
      <div className="crt-scanlines absolute -inset-[2px] z-30 pointer-events-none" />
      <canvas
        ref={sceneStaticCanvasRef}
        width={320}
        height={180}
        className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] z-30 pointer-events-none"
      />
    </div>
  );
};
