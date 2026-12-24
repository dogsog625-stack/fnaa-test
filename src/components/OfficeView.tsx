import React from 'react';
import { Lightbulb, Lock, LockOpen, Fan } from 'lucide-react';
import type { AnimatronicId } from '../types/game';
import { AnimatronicSvg } from './AnimatronicSvg';
import { CylindricalStage } from './CylindricalStage';

interface OfficeViewProps {
  pan: number; // -1 (left door) to +1 (right door)
  onPanChange: (nextPan: number) => void;
  leftDoorClosed: boolean;
  rightDoorClosed: boolean;
  leftLightOn: boolean;
  rightLightOn: boolean;
  fanOn: boolean;
  powerOut: boolean;
  doorsJammed?: boolean;
  showPowerOutEyes?: boolean;
  leftDoorAnimatronic: AnimatronicId | null;
  rightDoorAnimatronic: AnimatronicId | null;
  onToggleLeftDoor: () => void;
  onToggleRightDoor: () => void;
  onToggleLeftLight: () => void;
  onToggleRightLight: () => void;
  onToggleFan: () => void;
  onPosterHonk: () => void;
  hourLabel: string;
  night: number;
  goldenWynceActive?: boolean;
  goldenWynceSlip?: { x: number; y: number } | null;
  whiteTaiActive?: boolean;
  funtimeNgArmedActive?: boolean;
  memoItsMeKeele?: boolean;
  onCollectGoldenWynceSlip?: () => void;
  cameraCount?: number;
  curveStrength: number;
  horizontalFov: number;
  projectionEnabled?: boolean;
}

const DoorHallwayScene: React.FC<{ side: 'left' | 'right'; lit?: boolean }> = ({
  side,
  lit = true,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const isRight = side === 'right';
  return (
    <svg
      viewBox="0 0 220 460"
      preserveAspectRatio="none"
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{
        transform: isRight ? 'scaleX(-1)' : undefined,
        filter: lit ? undefined : 'saturate(0.55) contrast(1.06)',
      }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`hall-ceil-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e2926" />
          <stop offset="100%" stopColor="#070c0b" />
        </linearGradient>
        <linearGradient id={`hall-wall-l-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#475953" />
          <stop offset="65%" stopColor="#222e2a" />
          <stop offset="100%" stopColor="#09100e" />
        </linearGradient>
        <linearGradient id={`hall-wall-r-${uid}`} x1="1" y1="0" x2="0" y2="0">
          <stop offset="0%" stopColor="#3f504a" />
          <stop offset="65%" stopColor="#1d2824" />
          <stop offset="100%" stopColor="#080e0c" />
        </linearGradient>
        <linearGradient id={`hall-floor-${uid}`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="55%" stopColor="#1a2433" />
          <stop offset="100%" stopColor="#070b10" />
        </linearGradient>
        <linearGradient id={`cross-wall-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#202c28" />
          <stop offset="55%" stopColor="#17211d" />
          <stop offset="100%" stopColor="#0b110f" />
        </linearGradient>
        <linearGradient id={`cross-side-fade-l-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#030605" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#030605" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`cross-side-fade-r-${uid}`} x1="1" y1="0" x2="0" y2="0">
          <stop offset="0%" stopColor="#030605" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#030605" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`hall-glow-${uid}`} cx="50%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#fef3c7" stopOpacity="0.4" />
          <stop offset="45%" stopColor="#d1fae5" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#020608" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`hall-floor-clip-${uid}`}>
          <polygon points="92,240 128,240 220,460 0,460" />
        </clipPath>
        <clipPath id={`cross-clip-${uid}`}>
          <rect x="92" y="150" width="36" height="90" />
        </clipPath>
      </defs>

      {/* Deep Narrow Corridor Shell */}
      <rect width="220" height="460" fill="#060a09" />

      {/* === DISTANT HORIZONTAL CROSS-HALLWAY (FAR TOP BAR OF THE T-JUNCTION) === */}
      <g clipPath={`url(#cross-clip-${uid})`}>
        {/* Horizontal Cross-Hallway Ceiling Slab */}
        <rect x="92" y="150" width="36" height="10" fill="#111917" stroke="#080d0c" strokeWidth="0.7" />
        {/* Horizontal Overhead Pipe & Distant Fluorescent Strip Light */}
        <rect x="92" y="151.8" width="36" height="1.5" fill="#57534e" />
        <rect x="96" y="154.5" width="28" height="2.4" rx="0.5" fill="#1e293b" />
        <rect
          x="97.5"
          y="155.1"
          width="25"
          height="1.2"
          fill={lit ? '#fef9c3' : '#334155'}
          opacity={lit ? 0.82 : 0.35}
        />

        {/* Horizontal Back Wall of Far Perpendicular Hallway */}
        <rect x="92" y="160" width="36" height="70" fill={`url(#cross-wall-${uid})`} />

        {/* Subtle Horizontal Mortar Lines */}
        {[168, 177, 186, 195, 204, 213, 222].map((y) => (
          <line key={y} x1="92" y1={y} x2="128" y2={y} stroke="#080e0c" strokeWidth="0.6" opacity="0.36" />
        ))}

        {/* Continuous Horizontal Red School Wainscoting Band */}
        <rect x="92" y="205" width="36" height="4.5" fill="#7f1d1d" opacity="0.7" />
        <line x1="92" y1="205" x2="128" y2="205" stroke="#450a0a" strokeWidth="0.7" />

        {/* Miniature Horizontal Front-Facing Lockers (Left Half) */}
        <g>
          <rect x="95" y="185" width="14" height="42" fill="#263338" stroke="#0c1315" strokeWidth="0.8" />
          {[0, 1].map((idx) => {
            const lx = 96 + idx * 6.4;
            return (
              <g key={idx}>
                <rect x={lx} y="186.5" width="5.5" height="39" fill="#2d3b4b" stroke="#0f172a" strokeWidth="0.7" />
                <line x1={lx + 1.4} y1="190" x2={lx + 4.1} y2="190" stroke="#0f172a" strokeWidth="0.7" />
                <line x1={lx + 1.4} y1="192.3" x2={lx + 4.1} y2="192.3" stroke="#0f172a" strokeWidth="0.7" />
              </g>
            );
          })}
        </g>

        {/* Miniature Horizontal Notice Board & Fire Box (Right Half) */}
        <rect x="112.5" y="182.5" width="12.5" height="11" fill="#451a03" stroke="#1c1917" strokeWidth="0.8" />
        <rect x="114" y="184" width="4.5" height="6.5" fill="#fef3c7" opacity="0.7" />
        <rect x="119.5" y="184.5" width="4.2" height="5" fill="#e2e8f0" opacity="0.62" />
        <rect x="116" y="199" width="3.8" height="4.5" rx="0.5" fill="#991b1b" stroke="#090d12" strokeWidth="0.6" />

        {/* Horizontal Checkered Baseboard Along Bottom of Far Cross-Wall */}
        <rect x="92" y="226.8" width="36" height="3.2" fill="#18222e" />
        {Array.from({ length: 10 }).map((_, i) => (
          <rect
            key={i}
            x={92 + i * 3.6}
            y="227"
            width="1.8"
            height="2.7"
            fill="#cbd5e1"
            opacity="0.36"
          />
        ))}

        {/* Horizontal Cross-Hallway Floor Strip Running Left & Right */}
        <rect x="92" y="230" width="36" height="10" fill="#131c26" />
        <line x1="92" y1="233.3" x2="128" y2="233.3" stroke="#070a0e" strokeWidth="0.7" opacity="0.75" />
        <line x1="92" y1="236.6" x2="128" y2="236.6" stroke="#070a0e" strokeWidth="0.7" opacity="0.75" />
        {Array.from({ length: 6 }).map((_, i) => (
          <line
            key={i}
            x1={94.5 + i * 5.4}
            y1="230"
            x2={94.5 + i * 5.4}
            y2="240"
            stroke="#cbd5e1"
            strokeWidth="0.5"
            opacity="0.16"
          />
        ))}

        {/* Lateral Corridor Depth Shadows Behind Both Far T-Corners */}
        <rect x="92" y="150" width="8.5" height="90" fill={`url(#cross-side-fade-l-${uid})`} />
        <rect x="119.5" y="150" width="8.5" height="90" fill={`url(#cross-side-fade-r-${uid})`} />
        <rect x="92" y="160" width="36" height="5" fill="#040807" opacity="0.48" />
      </g>

      {/* === LONG NARROW CORRIDOR STEM (VERTICAL LINE OF THE T) === */}
      {/* Receding Ceiling */}
      <polygon points="0,0 220,0 128,150 92,150" fill={`url(#hall-ceil-${uid})`} stroke="#070b0a" strokeWidth="1.5" />

      {/* Left & Right Narrow Corridor Walls Ending at Far T-Corners */}
      <polygon points="0,0 92,150 92,240 0,460" fill={`url(#hall-wall-l-${uid})`} stroke="#090f0e" strokeWidth="1.5" />
      <polygon points="220,0 128,150 128,240 220,460" fill={`url(#hall-wall-r-${uid})`} stroke="#090f0e" strokeWidth="1.5" />

      {/* Subtle Corner Edges Marking the Far T-Junction Opening */}
      <line x1="92" y1="150" x2="92" y2="240" stroke="#4c615a" strokeWidth="0.9" opacity="0.5" />
      <line x1="128" y1="150" x2="128" y2="240" stroke="#4c615a" strokeWidth="0.9" opacity="0.5" />
      <line x1="92" y1="150" x2="128" y2="150" stroke="#070c0b" strokeWidth="1.4" />

      {/* School Wainscoting Stripe Running Down Both Long Walls */}
      <polygon points="0,245 92,205 92,209.5 0,262" fill="#7f1d1d" opacity="0.72" />
      <polygon points="220,245 128,205 128,209.5 220,262" fill="#7f1d1d" opacity="0.72" />

      {/* Long Perspective Bank of School Lockers on Outer Wall (1-Point Depth Foreshortening) */}
      <g>
        <polygon points="6,118 78,171 78,248 6,368" fill="#2c3a40" stroke="#0c1315" strokeWidth="1.6" />
        {[0, 1, 2, 3, 4].map((idx) => {
          const s1 = 1 / (1 + idx * 0.45);
          const s2 = 1 / (1 + (idx + 1) * 0.45);
          const x1 = 110 - 102 * s1 + 1.2;
          const x2 = 110 - 102 * s2 - 1.0;
          const top1 = 195 - 73 * s1;
          const top2 = 195 - 73 * s2;
          const bot1 = 195 + 167 * s1;
          const bot2 = 195 + 167 * s2;
          return (
            <g key={idx}>
              <polygon
                points={`${x1},${top1} ${x2},${top2} ${x2},${bot2} ${x1},${bot1}`}
                fill="#334155"
                stroke="#0f172a"
                strokeWidth="1.1"
              />
              <line x1={x1 + 2} y1={top1 + 9 * s1} x2={x2 - 2} y2={top2 + 9 * s2} stroke="#0f172a" strokeWidth="1" />
              <line x1={x1 + 2} y1={top1 + 13 * s1} x2={x2 - 2} y2={top2 + 13 * s2} stroke="#0f172a" strokeWidth="1" />
            </g>
          );
        })}
      </g>

      {/* School Safety Poster & Distant Wall Box on Opposite Wall */}
      <polygon points="150,161.5 198,120 198,214 150,203.4" fill="#fef3c7" opacity="0.82" stroke="#451a03" strokeWidth="1.4" />
      <line x1="156" y1="171" x2="191" y2="143" stroke="#991b1b" strokeWidth="2.6" />
      <line x1="156" y1="181" x2="191" y2="159" stroke="#334155" strokeWidth="1.4" />
      <line x1="156" y1="190" x2="187" y2="172" stroke="#334155" strokeWidth="1.4" />
      <polygon points="135,180 142,175 142,199 135,198" fill="#1e293b" stroke="#090d12" strokeWidth="1" opacity="0.85" />

      {/* Overhead Pipe & Perspective Fluorescent Strip Lights */}
      <polygon points="64,0 100,150 103,150 75,0" fill="#57534e" stroke="#1c1917" strokeWidth="1" />
      <polygon
        points="92,14 128,14 123,36 97,36"
        fill={lit ? '#fef9c3' : '#1e293b'}
        opacity={lit ? 0.9 : 0.45}
      />
      <polygon
        points="100,62 120,62 117.5,78 102.5,78"
        fill={lit ? '#d1fae5' : '#1e293b'}
        opacity={lit ? 0.72 : 0.4}
      />
      <polygon
        points="104.5,104 115.5,104 114,116 106,116"
        fill={lit ? '#d1fae5' : '#1e293b'}
        opacity={lit ? 0.55 : 0.35}
      />

      {/* Deep Perspective Checkered School Corridor Floor */}
      <polygon points="92,240 128,240 220,460 0,460" fill={`url(#hall-floor-${uid})`} />
      <g clipPath={`url(#hall-floor-clip-${uid})`}>
        {[240, 250, 264, 284, 312, 350, 400].map((y, r) => (
          <line key={r} x1="0" y1={y} x2="220" y2={y} stroke="#090d12" strokeWidth="1.3" opacity="0.65" />
        ))}
        {[0, 1, 2, 3, 4].map((c) => {
          const topX = 92 + c * 9;
          const botX = c * 55;
          return <line key={c} x1={topX} y1="240" x2={botX} y2="460" stroke="#cbd5e1" strokeWidth="1" opacity="0.28" />;
        })}
        {/* Glossy Wet Hallway Puddle */}
        <ellipse cx="110" cy="348" rx="34" ry="13" fill="#67e8f9" opacity={lit ? 0.16 : 0.08} />
      </g>

      {/* Warm/Cool Hallway Light Cone Wash (only when hallway light is ON) */}
      {lit && <rect width="220" height="460" fill={`url(#hall-glow-${uid})`} />}
    </svg>
  );
};

const DoorwayDarknessOverlay: React.FC<{ powerOut: boolean }> = ({ powerOut }) => {
  if (powerOut) {
    return (
      <div
        className="absolute inset-0 pointer-events-none z-10"
        style={{ backgroundColor: 'rgba(2, 3, 3, 0.985)' }}
      />
    );
  }

  return (
    <div
      className="absolute inset-0 pointer-events-none z-10"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 48% 62% at 50% 38%, rgba(0, 0, 0, 0.97) 0%, rgba(0, 0, 0, 0.97) 38%, rgba(0, 0, 0, 0.90) 54%, rgba(0, 0, 0, 0.77) 70%, rgba(0, 0, 0, 0.71) 85%, rgba(0, 0, 0, 0.67) 100%)',
      }}
    />
  );
};

const MemoBloodHandprint: React.FC = () => {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 200 200"
      aria-hidden="true"
      className="pointer-events-none select-none absolute right-0 top-1/2 -translate-y-1/2 w-28 h-28 z-20 -rotate-6 opacity-[0.28] mix-blend-multiply"
    >
      <defs>
        <filter id={`memo-hand-rough-${uid}`} x="-12%" y="-12%" width="124%" height="124%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.095"
            numOctaves="3"
            seed="11"
            result="noise"
          />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="3.6" />
        </filter>
        <mask id={`memo-hand-dry-${uid}`}>
          <rect width="200" height="200" fill="white" />
          {/* Dry skin-crease & unprinted palm breaks */}
          <ellipse cx="122" cy="134" rx="22" ry="26" fill="black" opacity="0.88" />
          <ellipse cx="56" cy="155" rx="16" ry="7" fill="black" opacity="0.58" />
          <path d="M84,96 Q118,86 154,96" stroke="black" strokeWidth="3.2" fill="none" opacity="0.72" />
          <path d="M55,95 L70,106" stroke="black" strokeWidth="3.5" fill="none" opacity="0.78" />
          <path d="M74,80 L88,92" stroke="black" strokeWidth="2.8" fill="none" opacity="0.65" />
          <path d="M101,71 L114,79" stroke="black" strokeWidth="2.8" fill="none" opacity="0.65" />
          <path d="M132,68 L146,74" stroke="black" strokeWidth="2.8" fill="none" opacity="0.65" />
          <circle cx="96" cy="144" r="9" fill="black" opacity="0.68" />
          <circle cx="144" cy="126" r="7" fill="black" opacity="0.65" />
          <circle cx="130" cy="162" r="8" fill="black" opacity="0.7" />
        </mask>
      </defs>

      <g filter={`url(#memo-hand-rough-${uid})`} mask={`url(#memo-hand-dry-${uid})`}>
        {/* Pinky Finger (far left, splayed outward with gap near base) */}
        <path
          d="M14,68 C11,62 15,57 22,60 L35,71 C41,77 47,82 50,87 L43,93 C34,88 24,80 17,74 Z"
          fill="#ef4444"
        />
        <path d="M50,90 L61,99 L57,104 L46,95 Z" fill="#f87171" opacity="0.75" />
        <circle cx="5" cy="73" r="1.5" fill="#ef4444" />
        <path d="M23,59 L25,54 L26,60 Z" fill="#ef4444" opacity="0.8" />

        {/* Ring Finger (jagged shaft + tip bristles + broken knuckle) */}
        <path
          d="M36,36 C33,27 39,21 47,25 L54,34 C58,41 67,50 75,60 L86,73 L78,83 L66,72 C55,60 44,49 36,36 Z"
          fill="#ef4444"
        />
        <path d="M42,24 L44,17 L46,24 Z" fill="#ef4444" opacity="0.85" />
        <path d="M48,26 L53,19 L51,27 Z" fill="#ef4444" opacity="0.8" />
        <circle cx="34" cy="20" r="1.2" fill="#ef4444" opacity="0.75" />
        <path d="M80,82 L89,89 L84,94 L76,87 Z" fill="#f87171" opacity="0.55" />

        {/* Middle Finger (tall, slightly bowed, raw tip) */}
        <path
          d="M67,22 C65,14 71,9 79,11 L84,18 C91,30 99,43 109,59 L114,68 L104,75 L96,63 C86,48 75,35 67,22 Z"
          fill="#ef4444"
        />
        <path d="M78,11 L82,5 L81,13 Z" fill="#ef4444" opacity="0.8" />
        <circle cx="85" cy="14" r="1.2" fill="#ef4444" opacity="0.7" />

        {/* Index Finger (thick ragged pad + left-side paint bleed) */}
        <path
          d="M115,28 C113,20 120,16 127,19 L133,31 C139,42 144,54 148,66 L142,72 L133,67 C127,56 120,44 115,28 Z"
          fill="#ef4444"
        />
        <path d="M111,32 L117,29 L119,37 L113,38 Z" fill="#dc2626" opacity="0.85" />
        <path d="M114,22 L111,16 L117,20 Z" fill="#ef4444" opacity="0.75" />

        {/* Upper Palm Ball (heavy textured crescent, open hollow center below) */}
        <path
          d="M84,100 C95,86 113,75 133,73 C146,72 158,78 164,92 C164,98 159,102 152,100 C142,97 131,96 120,101 C109,106 100,116 90,117 C83,116 80,107 84,100 Z"
          fill="#dc2626"
        />
        <path
          d="M92,96 C106,85 127,79 148,82 C155,84 159,90 156,95 C144,91 129,92 117,97 C106,102 98,108 90,106 Z"
          fill="#b91c1c"
          opacity="0.55"
        />

        {/* Staggered Outer Right Edge & Broken Heel Print */}
        <path
          d="M159,97 C167,108 166,126 156,143 L149,141 C156,127 157,112 151,102 Z"
          fill="#ef4444"
          opacity="0.82"
        />
        <path
          d="M153,144 C147,154 138,162 128,167 L123,162 C133,157 141,150 146,141 Z"
          fill="#f87171"
          opacity="0.58"
        />
        <path
          d="M82,126 C87,138 92,151 96,162 L89,165 C83,155 77,142 75,130 Z"
          fill="#f87171"
          opacity="0.62"
        />
        <path d="M98,166 C108,169 118,168 126,164 L122,158 C114,161 106,162 99,160 Z" fill="#ef4444" opacity="0.55" />
        <ellipse cx="182" cy="156" rx="4" ry="2.2" transform="rotate(-32 182 156)" fill="#ef4444" opacity="0.52" />

        {/* Broken Staggered Thumb (lower left hook & patchy shaft) */}
        <path
          d="M44,148 C36,149 33,156 38,162 L43,160 C39,156 41,152 47,152 Z"
          fill="#dc2626"
          opacity="0.9"
        />
        <path d="M47,149 L64,156 L60,163 L45,155 Z" fill="#ef4444" opacity="0.52" />
        <path d="M67,158 L80,165 L76,170 L64,163 Z" fill="#f87171" opacity="0.45" />
      </g>
    </svg>
  );
};

export const OfficeView: React.FC<OfficeViewProps> = ({
  pan,
  onPanChange,
  leftDoorClosed,
  rightDoorClosed,
  leftLightOn,
  rightLightOn,
  fanOn,
  powerOut,
  doorsJammed = false,
  showPowerOutEyes = true,
  leftDoorAnimatronic,
  rightDoorAnimatronic,
  onToggleLeftDoor,
  onToggleRightDoor,
  onToggleLeftLight,
  onToggleRightLight,
  onToggleFan,
  onPosterHonk,
  hourLabel,
  night,
  goldenWynceActive = false,
  goldenWynceSlip = null,
  whiteTaiActive = false,
  funtimeNgArmedActive = false,
  memoItsMeKeele = false,
  onCollectGoldenWynceSlip,
  cameraCount = 7,
  curveStrength,
  horizontalFov,
  projectionEnabled = true,
}) => {
  const touchDragRef = React.useRef<{
    startX: number;
    startPan: number;
    dragging: boolean;
  } | null>(null);

  // Smooth continuous mouse panning + touch-swipe panning across the curved 2.5D office
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') return;
    touchDragRef.current = {
      startX: e.clientX,
      startPan: pan,
      dragging: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;

    if (e.pointerType === 'mouse') {
      const relX = (e.clientX - rect.left) / rect.width; // 0..1
      const mapped = Math.max(-1, Math.min(1, (relX - 0.5) * 2.5));
      onPanChange(mapped);
      return;
    }

    const drag = touchDragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    if (Math.abs(dx) > 8) {
      drag.dragging = true;
    }
    if (drag.dragging) {
      const nextPan = Math.max(-1, Math.min(1, drag.startPan - (dx / rect.width) * 2.2));
      onPanChange(nextPan);
    }
  };

  const handlePointerEnd = () => {
    touchDragRef.current = null;
  };

  // Virtual office width is 139% of viewport, panned smoothly via translateX
  const translatePercent = -((pan + 1) / 2) * 28;

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-black select-none touch-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
    >
      {/* Panoramic Office Stage wrapped in Fixed Cylindrical 2.5D Perspective Projection */}
      <CylindricalStage
        curveStrength={curveStrength}
        horizontalFov={horizontalFov}
        enabled={projectionEnabled}
      >
        <div
          className="relative -top-[2px] h-[calc(100%+4px)] transition-transform duration-200 ease-out"
          style={{
            left: '-2px',
            width: 'calc(139% + 6px)',
            transform: `translate3d(${translatePercent}%, 0, 0)`,
          }}
        >
          {/* === BACKGROUND: PRE-RENDERED 3D DAMP WELL-LIT CINDERBLOCK OFFICE === */}
          <div
            className="absolute -inset-[2px] transition-all duration-500"
            style={{
              background: powerOut
                ? 'radial-gradient(ellipse 65% 55% at 50% 42%, #182224 0%, #0d1316 55%, #040709 100%)'
                : 'radial-gradient(ellipse 52% 48% at 50% 24%, #5c756d 0%, #3d514b 38%, #253430 72%, #111918 100%)',
            }}
          >
            {/* Beveled Cinderblock Mortar Grid with Subtle Relief */}
            <div
              className="absolute -inset-[2px] opacity-35"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(6,10,10,0.85) 1px, rgba(255,255,255,0.06) 2px, transparent 3px), linear-gradient(to bottom, rgba(6,10,10,0.85) 1px, rgba(255,255,255,0.05) 2px, transparent 3px)',
                backgroundSize: '74px 36px',
              }}
            />

            {/* Damp Moisture Streaks, Grime & Mold Patina */}
            <div
              className="absolute -inset-[2px] pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse 26% 42% at 32% 30%, rgba(10, 28, 22, 0.65), transparent 72%), radial-gradient(ellipse 24% 48% at 68% 36%, rgba(8, 25, 20, 0.68), transparent 72%), radial-gradient(ellipse 18% 38% at 15% 58%, rgba(6, 18, 16, 0.55), transparent 70%), radial-gradient(ellipse 18% 38% at 85% 58%, rgba(6, 18, 16, 0.55), transparent 70%)',
              }}
            />

            {/* Lower Wall Grime Along Floor Trim & Around Far-Left / Far-Right Door Frames */}
            <div
              className="absolute inset-x-0 bottom-[23.5%] h-32 pointer-events-none"
              style={{
                background:
                  'linear-gradient(to top, rgba(4, 9, 8, 0.78) 0%, rgba(12, 22, 18, 0.42) 45%, transparent 100%)',
              }}
            />
            <div
              className="absolute top-[11%] bottom-[24%] left-[2.5%] w-[24%] pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse 75% 55% at 48% 55%, rgba(6, 12, 10, 0.58) 0%, transparent 78%)',
              }}
            />
            <div
              className="absolute top-[11%] bottom-[24%] right-[2.5%] w-[24%] pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse 75% 55% at 52% 55%, rgba(6, 12, 10, 0.58) 0%, transparent 78%)',
              }}
            />

            {/* Faint Wall Cracks, Scuffs & Grime Streaks */}
            <svg
              viewBox="0 0 1400 800"
              preserveAspectRatio="none"
              className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] pointer-events-none opacity-65"
              aria-hidden="true"
            >
              {/* Hairline plaster & mortar cracks */}
              <path
                d="M 62 150 L 74 182 L 66 210 L 79 242 M 74 182 L 91 196"
                fill="none"
                stroke="#07100d"
                strokeWidth="1.6"
                opacity="0.7"
              />
              <path
                d="M 358 122 L 348 158 L 361 195 L 352 225 M 348 158 L 331 176"
                fill="none"
                stroke="#07100d"
                strokeWidth="1.5"
                opacity="0.65"
              />
              <path
                d="M 1038 134 L 1052 172 L 1044 214 L 1060 250 M 1052 172 L 1070 185"
                fill="none"
                stroke="#07100d"
                strokeWidth="1.5"
                opacity="0.65"
              />
              <path
                d="M 1335 162 L 1320 202 L 1330 238 L 1315 275"
                fill="none"
                stroke="#07100d"
                strokeWidth="1.6"
                opacity="0.7"
              />
              {/* Scuffs & water-leak streaks above floor trim and near doors */}
              <path
                d="M 120 568 Q 165 556 215 574 M 275 584 Q 320 572 356 588 M 1040 576 Q 1095 562 1152 580 M 1195 586 Q 1245 574 1295 588"
                fill="none"
                stroke="#0b1512"
                strokeWidth="6"
                strokeLinecap="round"
                opacity="0.48"
              />
              <path
                d="M 48 490 Q 52 548 46 600 M 392 480 Q 396 544 390 598 M 1012 482 Q 1008 548 1014 598 M 1354 494 Q 1348 548 1356 598"
                fill="none"
                stroke="#06120e"
                strokeWidth="8"
                strokeLinecap="round"
                opacity="0.45"
              />
              {/* Subtle flaking paint patches */}
              <polygon points="325,522 344,515 352,535 330,542" fill="#0d1714" opacity="0.45" />
              <polygon points="1055,518 1078,524 1072,544 1048,536" fill="#0d1714" opacity="0.45" />
              <polygon points="88,112 114,106 108,125 84,122" fill="#0d1714" opacity="0.38" />
              <polygon points="1288,108 1316,115 1310,130 1284,124" fill="#0d1714" opacity="0.38" />
            </svg>

            {/* Multi-Stop Overhead Fluorescent Volumetric Light Cones */}
            {!powerOut && (
              <div
                className="absolute -inset-[2px] pointer-events-none animate-tube-flicker"
                style={{
                  background:
                    'radial-gradient(ellipse 36% 62% at 41% 6%, rgba(236, 253, 245, 0.36) 0%, rgba(167, 243, 208, 0.14) 48%, transparent 78%), radial-gradient(ellipse 36% 62% at 59% 6%, rgba(236, 253, 245, 0.36) 0%, rgba(167, 243, 208, 0.14) 48%, transparent 78%)',
                }}
              />
            )}

            {/* Deep Ambient Occlusion (AO) Wall Corners & Ceiling/Wall Creases */}
            <div
              className="absolute -inset-[2px] pointer-events-none"
              style={{
                boxShadow:
                  'inset 95px 0 90px -24px rgba(2, 6, 8, 0.88), inset -95px 0 90px -24px rgba(2, 6, 8, 0.88), inset 0 65px 70px -15px rgba(2, 5, 7, 0.82)',
              }}
            />
            {/* Vertical Corner Seams for 3D Room Depth */}
            <div
              className="absolute top-0 bottom-[24%] left-[27.5%] w-10 pointer-events-none opacity-65"
              style={{
                background: 'linear-gradient(to right, rgba(2,6,8,0.65), transparent)',
              }}
            />
            <div
              className="absolute top-0 bottom-[24%] right-[27.5%] w-10 pointer-events-none opacity-65"
              style={{
                background: 'linear-gradient(to left, rgba(2,6,8,0.65), transparent)',
              }}
            />
          </div>

          {/* === CEILING PIPES, 3D FLUORESCENT FIXTURES, COBWEBS, WIRES & CORNER HARDWARE === */}
          <div className="absolute top-0 left-0 right-0 h-44 pointer-events-none">
            {/* Recessed 3D Ceiling Soffit */}
            <div
              className="h-9 border-b border-slate-950"
              style={{
                background: 'linear-gradient(to bottom, #0b1113 0%, #1c282b 78%, #090e10 100%)',
                boxShadow: '0 10px 24px rgba(0,0,0,0.72)',
              }}
            />
            {/* Specular Cylindrical Overhead Pipe */}
            <div
              className="absolute top-10 left-[11%] right-[11%] h-4 rounded-xs"
              style={{
                background:
                  'linear-gradient(to bottom, #44403c 0%, #d6d3d1 24%, #78716c 52%, #292524 85%, #0c0a09 100%)',
                boxShadow: '0 10px 16px rgba(0,0,0,0.68)',
              }}
            />

            {/* Dangling Wires & Loops Draped Along the Overhead Pipe */}
            <svg
              viewBox="0 0 1200 120"
              preserveAspectRatio="none"
              className="absolute top-9 left-[11%] w-[78%] h-24 overflow-visible"
              aria-hidden="true"
            >
              {/* Left sagging wire loop & frayed drop */}
              <path
                d="M 110 12 Q 152 62 210 13 M 126 12 Q 162 46 202 12 M 265 13 Q 272 52 260 82"
                fill="none"
                stroke="#0f172a"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                d="M 110 12 Q 152 62 210 13 M 265 13 Q 272 52 260 82"
                fill="none"
                stroke="#475569"
                strokeWidth="1"
                strokeLinecap="round"
                opacity="0.7"
              />
              <path
                d="M 260 82 L 254 90 M 260 82 L 266 89"
                fill="none"
                stroke="#b91c1c"
                strokeWidth="1.3"
                strokeLinecap="round"
              />

              {/* Right sagging conduit loop & loose wire */}
              <path
                d="M 960 13 Q 1015 58 1075 12 M 975 12 Q 1020 44 1066 13 M 895 13 Q 888 46 900 72"
                fill="none"
                stroke="#090d12"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M 960 13 Q 1015 58 1075 12"
                fill="none"
                stroke="#64748b"
                strokeWidth="1"
                strokeLinecap="round"
                opacity="0.65"
              />
              <path
                d="M 900 72 L 896 80 M 900 72 L 906 78"
                fill="none"
                stroke="#d97706"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </svg>

            {/* Pipe Brackets with AO Drop Shadow */}
            <div
              className="absolute top-8 left-[33%] w-4 h-7 rounded-xs border border-stone-950 shadow-[0_8px_12px_rgba(0,0,0,0.75)]"
              style={{
                background: 'linear-gradient(to right, #292524, #a8a29e 45%, #1c1917)',
              }}
            />
            <div
              className="absolute top-8 left-[66%] w-4 h-7 rounded-xs border border-stone-950 shadow-[0_8px_12px_rgba(0,0,0,0.75)]"
              style={{
                background: 'linear-gradient(to right, #292524, #a8a29e 45%, #1c1917)',
              }}
            />

            {/* Hanging Cobwebs in Top-Left & Top-Right Corners */}
            <svg
              viewBox="0 0 180 180"
              className="absolute top-7 left-0 w-44 h-44 opacity-45"
              aria-hidden="true"
            >
              <g stroke="#cbd5e1" fill="none" strokeWidth="1.1">
                <line x1="0" y1="0" x2="170" y2="28" />
                <line x1="0" y1="0" x2="145" y2="80" />
                <line x1="0" y1="0" x2="108" y2="128" />
                <line x1="0" y1="0" x2="62" y2="156" />
                <line x1="0" y1="0" x2="16" y2="172" />
                <path d="M 38 6 Q 34 26 24 34 Q 14 42 4 42" />
                <path d="M 76 13 Q 68 48 48 64 Q 30 78 8 82" />
                <path d="M 116 20 Q 102 70 74 94 Q 48 116 12 122" />
                <path d="M 155 26 Q 134 92 96 122 Q 60 150 15 162" />
              </g>
            </svg>
            <svg
              viewBox="0 0 180 180"
              className="absolute top-7 right-0 w-44 h-44 opacity-45 scale-x-[-1]"
              aria-hidden="true"
            >
              <g stroke="#cbd5e1" fill="none" strokeWidth="1.1">
                <line x1="0" y1="0" x2="170" y2="28" />
                <line x1="0" y1="0" x2="145" y2="80" />
                <line x1="0" y1="0" x2="108" y2="128" />
                <line x1="0" y1="0" x2="62" y2="156" />
                <line x1="0" y1="0" x2="16" y2="172" />
                <path d="M 38 6 Q 34 26 24 34 Q 14 42 4 42" />
                <path d="M 76 13 Q 68 48 48 64 Q 30 78 8 82" />
                <path d="M 116 20 Q 102 70 74 94 Q 48 116 12 122" />
                <path d="M 155 26 Q 134 92 96 122 Q 60 150 15 162" />
              </g>
            </svg>

            {/* Wall-Mounted PA Intercom Speaker Near Top-Left Ceiling */}
            <div className="absolute top-12 left-[24.5%] w-14 h-12 drop-shadow-[0_10px_14px_rgba(0,0,0,0.85)]">
              <div
                className="w-full h-full rounded-xs border-2 border-stone-900 p-1.5 flex flex-col justify-between"
                style={{
                  background: 'linear-gradient(150deg, #64748b 0%, #334155 60%, #1e293b 100%)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="w-1 h-1 rounded-full bg-stone-950" />
                  <span className="text-[7px] font-mono-tabular text-slate-300/75 tracking-widest">PA-01</span>
                  <span className="w-1 h-1 rounded-full bg-stone-950" />
                </div>
                <div className="flex flex-col gap-1 px-0.5">
                  {[0, 1, 2, 3].map((slot) => (
                    <div key={slot} className="h-[2px] w-full bg-slate-950/90 rounded-full" />
                  ))}
                </div>
              </div>
            </div>

            {/* Small Wall-Mounted Office Security Camera Near Top-Right Ceiling */}
            <div className="absolute top-11 right-[24.5%] w-16 h-12 drop-shadow-[0_10px_14px_rgba(0,0,0,0.85)]">
              <svg viewBox="0 0 80 60" className="w-full h-full" aria-hidden="true">
                {/* Wall mounting plate & arm */}
                <rect x="64" y="6" width="12" height="24" rx="2" fill="#1e293b" stroke="#090d12" strokeWidth="1.5" />
                <path d="M 65 18 L 44 26" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
                {/* Camera housing */}
                <g transform="rotate(-14 34 26)">
                  <rect x="14" y="16" width="38" height="20" rx="3" fill="#475569" stroke="#0f172a" strokeWidth="1.6" />
                  <rect x="11" y="18" width="6" height="16" rx="1" fill="#0f172a" />
                  <circle cx="14" cy="26" r="3" fill="#020617" stroke="#334155" strokeWidth="1" />
                  {/* Recording status LED */}
                  <circle
                    cx="44"
                    cy="22"
                    r="2.2"
                    fill={powerOut ? '#450a0a' : '#ef4444'}
                  />
                </g>
              </svg>
            </div>

            {/* Bright Dual Fluorescent Ceiling Fixtures (3D Housings + Specular Tubes) */}
            <div className="absolute top-2.5 left-1/2 -translate-x-1/2 flex items-center gap-16">
              {[0, 1].map((idx) => (
                <div
                  key={idx}
                  className="w-64 p-1 rounded-xs bg-slate-800 border border-slate-950 shadow-[0_8px_16px_rgba(0,0,0,0.8)]"
                >
                  <div
                    className={`w-full h-3.5 rounded-xs transition-all duration-300 ${
                      powerOut
                        ? 'bg-slate-900 border border-slate-700 shadow-none'
                        : 'bg-gradient-to-b from-white via-emerald-50 to-emerald-200 shadow-[0_0_54px_18px_rgba(209,250,229,0.58)] animate-tube-flicker'
                    }`}
                  />
                </div>
              ))}
            </div>

            {/* Animated Falling Water Droplets */}
            <div className="absolute top-13 left-[33.4%] w-1.5 h-3.5 rounded-full bg-cyan-100/90 shadow-[0_0_8px_rgba(165,243,252,0.85)] animate-water-drip" />
            <div className="absolute top-13 left-[66.4%] w-1.5 h-3.5 rounded-full bg-cyan-100/80 shadow-[0_0_8px_rgba(165,243,252,0.75)] animate-water-drip-delayed" />
          </div>

          {/* === PRE-RENDERED WET FLOOR, AO BASEBOARD, CHECKER TILES & SPECULAR PUDDLES === */}
          <div
            className="absolute bottom-0 left-0 right-0 h-[24%] border-t-2 border-slate-950 overflow-hidden"
            style={{
              background: powerOut
                ? 'linear-gradient(to bottom, #0d1213 0%, #06090a 100%)'
                : 'radial-gradient(ellipse 46% 70% at 50% 10%, #2a3b37 0%, #16201f 55%, #090e0e 100%)',
              boxShadow: 'inset 0 22px 32px -8px rgba(0,0,0,0.85)',
            }}
          >
            {/* Minor Gritty Perspective Checker Tile Pattern */}
            <svg
              viewBox="0 0 1400 220"
              preserveAspectRatio="none"
              className={`absolute inset-0 w-full h-full pointer-events-none transition-opacity duration-300 ${
                powerOut ? 'opacity-10' : 'opacity-[0.26]'
              }`}
              aria-hidden="true"
            >
              {(() => {
                const rowYs = [22, 46, 76, 114, 162, 220];
                const cols = 28;
                const tiles: React.ReactNode[] = [];
                for (let r = 0; r < rowYs.length - 1; r++) {
                  const y0 = rowYs[r];
                  const y1 = rowYs[r + 1];
                  const spread0 = 1 + (y0 - 22) * 0.0022;
                  const spread1 = 1 + (y1 - 22) * 0.0022;
                  for (let c = 0; c < cols; c++) {
                    const u0 = c / cols - 0.5;
                    const u1 = (c + 1) / cols - 0.5;
                    const x00 = 700 + u0 * 1400 * spread0;
                    const x01 = 700 + u1 * 1400 * spread0;
                    const x11 = 700 + u1 * 1400 * spread1;
                    const x10 = 700 + u0 * 1400 * spread1;
                    const isLight = (r + c) % 2 === 0;
                    tiles.push(
                      <polygon
                        key={`${r}-${c}`}
                        points={`${x00.toFixed(1)},${y0} ${x01.toFixed(1)},${y0} ${x11.toFixed(1)},${y1} ${x10.toFixed(1)},${y1}`}
                        fill={isLight ? '#475569' : '#090d10'}
                        fillOpacity={isLight ? 0.34 : 0.48}
                        stroke="#05080a"
                        strokeWidth="1.2"
                        strokeOpacity="0.65"
                      />
                    );
                  }
                }
                return tiles;
              })()}
              {/* Subtle Floor Scuffs & Wear Patches */}
              <ellipse cx="430" cy="118" rx="115" ry="26" fill="#060a0c" opacity="0.45" />
              <ellipse cx="970" cy="132" rx="135" ry="28" fill="#060a0c" opacity="0.45" />
              <path
                d="M 270 155 Q 320 146 375 164 M 1020 148 Q 1085 162 1140 145"
                fill="none"
                stroke="#040709"
                strokeWidth="4"
                strokeLinecap="round"
                opacity="0.42"
              />
            </svg>

            {/* Checkered Baseboard with AO Crease */}
            <div
              className="relative h-5 w-full opacity-55 border-b border-black/80"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, #cbd5e1 0 22px, #1e293b 22px 44px)',
                boxShadow: '0 6px 14px rgba(0,0,0,0.75)',
              }}
            />
            {/* Small Light Border Trim at Bottom of Entire Checkerboard for Seamless Door Fit */}
            <div
              className={`relative h-[2px] w-full border-b border-black/85 shadow-[0_3px_10px_rgba(0,0,0,0.85)] transition-opacity duration-300 ${
                powerOut ? 'opacity-20' : 'opacity-80'
              }`}
              style={{
                background:
                  'linear-gradient(90deg, rgba(148,163,184,0.22) 0%, rgba(203,213,225,0.48) 50%, rgba(148,163,184,0.22) 100%)',
              }}
            />

            {/* Glossy Wet Puddle Reflections */}
            <div
              className="absolute top-9 left-[28%] w-52 h-14 rounded-full opacity-60 pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(186,230,253,0.34) 0%, rgba(103,232,249,0.14) 45%, transparent 72%)',
              }}
            />
            <div
              className="absolute top-11 left-[61%] w-60 h-16 rounded-full opacity-55 pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(186,230,253,0.3) 0%, rgba(103,232,249,0.12) 45%, transparent 72%)',
              }}
            />

            {/* Damp Weathered Newspapers on the Floor */}
            <div
              className={`pointer-events-none transition-opacity duration-300 ${
                powerOut ? 'opacity-20' : 'opacity-90'
              }`}
              aria-hidden="true"
            >
              {/* Left Walkway Damp Broadsheet Near Drip Bucket */}
              <svg
                viewBox="0 0 110 64"
                className="absolute bottom-[18%] left-[25.2%] w-24 h-14 drop-shadow-[0_6px_8px_rgba(0,0,0,0.9)]"
              >
                <ellipse cx="56" cy="40" rx="46" ry="18" fill="#04080a" opacity="0.55" />
                <polygon
                  points="14,22 76,12 96,42 26,52"
                  fill="#475569"
                  stroke="#0f172a"
                  strokeWidth="1.4"
                />
                <polygon
                  points="20,17 82,16 90,40 24,45"
                  fill="#64748b"
                  stroke="#1e293b"
                  strokeWidth="1.2"
                />
                {/* Water-soaked dark edge stain */}
                <path
                  d="M 54 17 Q 74 22 86 38 L 62 42 Q 48 32 54 17 Z"
                  fill="#1e293b"
                  opacity="0.55"
                />
                {/* Smudged headline & ink columns */}
                <line x1="27" y1="23" x2="72" y2="21" stroke="#0f172a" strokeWidth="3.2" opacity="0.78" />
                <rect x="27" y="27" width="17" height="11" fill="#334155" stroke="#0f172a" strokeWidth="0.9" opacity="0.8" />
                <line x1="48" y1="28" x2="77" y2="27" stroke="#0f172a" strokeWidth="1.4" opacity="0.58" />
                <line x1="48" y1="32" x2="74" y2="31" stroke="#0f172a" strokeWidth="1.4" opacity="0.55" />
                <line x1="48" y1="36" x2="79" y2="35" stroke="#0f172a" strokeWidth="1.4" opacity="0.5" />
              </svg>

              {/* Right-of-Desk Damp Newspaper Sheet Near Rubbish Bin */}
              <svg
                viewBox="0 0 116 68"
                className="absolute bottom-[14%] left-[72.2%] w-28 h-16 drop-shadow-[0_6px_8px_rgba(0,0,0,0.92)]"
              >
                <ellipse cx="58" cy="44" rx="48" ry="17" fill="#04080a" opacity="0.6" />
                <polygon
                  points="10,30 68,14 102,38 36,56"
                  fill="#52525b"
                  stroke="#090d12"
                  strokeWidth="1.4"
                />
                <polygon
                  points="22,20 88,18 98,42 30,48"
                  fill="#6b7280"
                  stroke="#18181b"
                  strokeWidth="1.2"
                />
                {/* Damp soak stain across bottom-left */}
                <ellipse cx="44" cy="39" rx="18" ry="8" fill="#1e293b" opacity="0.5" />
                <line x1="30" y1="25" x2="80" y2="23" stroke="#090d12" strokeWidth="3.4" opacity="0.8" />
                <line x1="32" y1="30" x2="60" y2="29" stroke="#0f172a" strokeWidth="1.5" opacity="0.6" />
                <line x1="33" y1="34" x2="62" y2="33" stroke="#0f172a" strokeWidth="1.5" opacity="0.55" />
                <rect x="66" y="28" width="18" height="11" fill="#374151" stroke="#0f172a" strokeWidth="0.9" opacity="0.75" />
              </svg>

              {/* Far-Right Folded Damp Paper Near East Door */}
              <svg
                viewBox="0 0 90 54"
                className="absolute bottom-[36%] right-[21%] w-20 h-12 drop-shadow-[0_5px_7px_rgba(0,0,0,0.88)]"
              >
                <polygon
                  points="12,24 62,12 78,34 22,44"
                  fill="#4b5563"
                  stroke="#0f172a"
                  strokeWidth="1.3"
                />
                <path d="M 38 18 L 48 39" stroke="#0f172a" strokeWidth="1.4" opacity="0.55" />
                <ellipse cx="60" cy="27" rx="12" ry="7" fill="#1e293b" opacity="0.48" />
                <line x1="20" y1="26" x2="40" y2="21" stroke="#090d12" strokeWidth="2.4" opacity="0.75" />
                <line x1="22" y1="31" x2="41" y2="27" stroke="#0f172a" strokeWidth="1.3" opacity="0.55" />
                <line x1="48" y1="22" x2="66" y2="29" stroke="#0f172a" strokeWidth="1.3" opacity="0.55" />
              </svg>
            </div>
          </div>

          {/* Galvanized 3D Water Drip Bucket + Floor AO Shadow */}
          <div className="absolute bottom-[19.5%] left-[32%] w-16 h-13 pointer-events-none">
            <div
              className="absolute -bottom-2 -inset-x-3 h-5 rounded-full"
              style={{
                background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.88) 0%, transparent 72%)',
              }}
            />
            <div
              className="relative w-14 h-12 mx-auto border-2 border-slate-900 rounded-b-lg shadow-2xl overflow-hidden"
              style={{
                background:
                  'linear-gradient(to right, #334155 0%, #cbd5e1 32%, #64748b 65%, #1e293b 100%)',
              }}
            >
              <div className="w-full h-2.5 bg-cyan-950/90 border-b border-cyan-300/35 relative">
                <div className="absolute inset-0 m-auto w-6 h-1.5 rounded-full border border-cyan-200/70 animate-bucket-ripple" />
              </div>
            </div>
          </div>

          {/* === LEFT DOORWAY + 3D METALLIC WALL SWITCH PANEL === */}
          <div className="absolute top-[13%] left-[5.5%] w-[19%] h-[calc(63%+22px)] flex items-stretch gap-3">
            {/* Deep Recessed 3D Door Frame & Corridor Opening */}
            <div
              className="relative flex-1 bg-[#020303] border-t-[6px] border-x-[6px] border-b-0 border-stone-700 rounded-t-sm overflow-hidden flex flex-col"
              style={{
                boxShadow:
                  '0 18px 34px rgba(0,0,0,0.9), inset 0 0 28px rgba(0,0,0,0.95), 0 0 0 2px #0f172a',
              }}
            >
              {/* Architectural Doorway Header Transom Grille & Faded Corridor Placard */}
              <div
                className="relative z-20 h-9 shrink-0 border-b-2 border-stone-950 px-2 flex items-center justify-between gap-2"
                style={{
                  background: 'linear-gradient(180deg, #44403c 0%, #292524 65%, #1c1917 100%)',
                }}
              >
                <div className="flex-1 h-4 rounded-xs bg-stone-950/90 border border-stone-700/60 flex flex-col justify-evenly px-1">
                  <span className="h-[1.5px] w-full bg-stone-600/70" />
                  <span className="h-[1.5px] w-full bg-stone-600/70" />
                  <span className="h-[1.5px] w-full bg-stone-600/70" />
                </div>
                <div className="px-1.5 py-0.5 bg-amber-100/75 border border-stone-800 rounded-[1px] shadow-xs -rotate-1">
                  <span className="block text-[7px] font-mono-tabular font-bold tracking-wider text-stone-900 leading-none">
                    WEST HALL
                  </span>
                </div>
              </div>

              <div className="relative flex-1 overflow-hidden">
                {/* Damp Narrow School Hallway Backdrop inside doorway (always rendered) */}
                <div className="absolute inset-0 bg-[#020303]">
                  <DoorHallwayScene side="left" lit={leftLightOn && !powerOut} />
                  {(!leftLightOn || powerOut) && <DoorwayDarknessOverlay powerOut={powerOut} />}
                  {leftDoorAnimatronic && leftLightOn && !leftDoorClosed && !powerOut && (
                    leftDoorAnimatronic === 'mr_ng' ? (
                      <div
                        className="absolute left-0 -bottom-[2.5%] h-[94%] z-10 pointer-events-none flex items-end justify-start"
                        style={{ transform: 'translateX(-7.48%)' }}
                      >
                        <AnimatronicSvg
                          id="mr_ng"
                          pose="doorway"
                          srcOverride="/assets/aistudio/mr_ng_door_b2b04da3.png"
                          className="h-full w-auto max-w-none shrink-0 drop-shadow-[0_14px_22px_rgba(0,0,0,0.95)]"
                        />
                      </div>
                    ) : (
                      <div className="absolute inset-x-0 bottom-0 top-2 z-10 flex items-end justify-center">
                        <AnimatronicSvg
                          id={leftDoorAnimatronic}
                          pose="doorway"
                          className="h-full w-auto max-w-none shrink-0 drop-shadow-[0_14px_22px_rgba(0,0,0,0.95)] max-h-[305px]"
                        />
                      </div>
                    )
                  )}
                </div>

                {/* Inner Doorframe Shadow (top lintel & inner jamb vignette for thick recessed wall) */}
                <div
                  className="absolute inset-0 z-[15] pointer-events-none"
                  style={{
                    boxShadow:
                      'inset 0 22px 26px -6px rgba(0,0,0,0.92), inset 16px 0 22px -8px rgba(0,0,0,0.88), inset -16px 0 22px -8px rgba(0,0,0,0.88)',
                  }}
                />

                {/* Heavy 3D Embossed Steel Blast Door */}
                <div
                  className={`absolute inset-0 z-20 transition-transform duration-150 ease-out ${
                    leftDoorClosed && !powerOut ? 'translate-y-0' : '-translate-y-full'
                  }`}
                  style={{
                    background:
                      'linear-gradient(to right, #334155 0%, #64748b 25%, #94a3b8 48%, #475569 78%, #1e293b 100%)',
                    boxShadow:
                      'inset 0 8px 18px rgba(255,255,255,0.22), inset 0 -14px 20px rgba(0,0,0,0.72), 0 18px 28px rgba(0,0,0,0.85)',
                  }}
                >
                  <div className="h-full w-full flex flex-col gap-2 px-3 pt-3 pb-2 opacity-90">
                    {/* Reinforced Wired-Glass Viewport / Louver */}
                    <div className="h-14 shrink-0 rounded-xs border-2 border-slate-900 bg-slate-950/90 p-1.5 flex items-center justify-center shadow-[inset_0_2px_8px_rgba(0,0,0,0.8)]">
                      <div
                        className="w-full h-full border border-slate-700/80 opacity-60"
                        style={{
                          backgroundImage:
                            'repeating-linear-gradient(45deg, transparent 0 6px, rgba(148,163,184,0.35) 6px 7px), repeating-linear-gradient(-45deg, transparent 0 6px, rgba(148,163,184,0.35) 6px 7px)',
                        }}
                      />
                    </div>
                    {[0, 1, 2, 3].map((row) => (
                      <div
                        key={row}
                        className="flex-1 rounded-xs border-t border-white/25 border-b-2 border-slate-950/90"
                        style={{
                          background:
                            'linear-gradient(to bottom, rgba(255,255,255,0.12) 0%, rgba(15,23,42,0.25) 100%)',
                          boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.45)',
                        }}
                      />
                    ))}
                    {/* Worn-down Bottom Hazard Sign Strip */}
                    <div className="relative h-6 shrink-0 rounded-xs border border-slate-950/95 overflow-hidden shadow-[inset_0_1px_4px_rgba(0,0,0,0.85)]">
                      <div
                        className="absolute inset-0 opacity-75"
                        style={{
                          backgroundImage:
                            'repeating-linear-gradient(-45deg, #b47b16 0 9px, #111827 9px 18px)',
                        }}
                      />
                      {/* Grime, fading, and chipped metal wear */}
                      <div
                        className="absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(to bottom, rgba(15,23,42,0.22) 0%, rgba(15,23,42,0.08) 45%, rgba(2,6,23,0.58) 100%)',
                        }}
                      />
                      <svg
                        viewBox="0 0 180 24"
                        preserveAspectRatio="none"
                        className="absolute inset-0 w-full h-full pointer-events-none"
                      >
                        <path d="M12 0 L24 6 L16 11 L6 4 Z" fill="#475569" opacity="0.62" />
                        <path d="M68 18 L86 24 L62 24 Z" fill="#334155" opacity="0.7" />
                        <path d="M132 3 L144 0 L150 9 L136 10 Z" fill="#64748b" opacity="0.5" />
                        <path d="M164 14 L180 11 L180 24 L158 24 Z" fill="#1e293b" opacity="0.72" />
                        <line x1="28" y1="21" x2="62" y2="5" stroke="#94a3b8" strokeWidth="1" opacity="0.45" />
                        <line x1="95" y1="4" x2="124" y2="17" stroke="#0f172a" strokeWidth="1.4" opacity="0.55" />
                        <line x1="108" y1="20" x2="146" y2="9" stroke="#cbd5e1" strokeWidth="0.8" opacity="0.32" />
                        <ellipse cx="48" cy="14" rx="18" ry="6" fill="#090d16" opacity="0.28" />
                        <ellipse cx="122" cy="18" rx="22" ry="7" fill="#090d16" opacity="0.32" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Left Door & Light Controls */}
            <div className="relative z-20 w-16 self-center flex flex-col items-center">
              <button
                type="button"
                disabled={powerOut}
                onClick={onToggleLeftDoor}
                aria-label={leftDoorClosed ? 'Open West Door' : 'Close West Door'}
                title="West Door"
                className="group relative -mx-2 px-2 pt-2 pb-1.5 flex items-center justify-center cursor-pointer disabled:cursor-default focus:outline-none"
              >
                <span
                  className={`pointer-events-none relative w-14 h-14 rounded-md border flex items-center justify-center transition-all group-active:scale-95 group-data-[stage-active=true]:scale-95 group-disabled:opacity-40 group-focus-visible:ring-2 group-focus-visible:ring-white overflow-hidden ${
                    doorsJammed && !powerOut
                      ? 'opacity-45 brightness-75 border-red-900/80 text-white/70 shadow-[0_6px_12px_rgba(0,0,0,0.6)]'
                      : leftDoorClosed && !powerOut
                        ? 'border-emerald-200 text-white shadow-[0_0_18px_rgba(16,185,129,0.6),inset_0_2px_4px_rgba(255,255,255,0.45)] group-hover:brightness-110 group-data-[stage-hover=true]:brightness-110'
                        : 'border-red-300/70 text-white shadow-[0_6px_12px_rgba(0,0,0,0.6),inset_0_2px_4px_rgba(255,255,255,0.35)] group-hover:brightness-110 group-data-[stage-hover=true]:brightness-110'
                  }`}
                  style={{
                    background:
                      leftDoorClosed && !powerOut
                        ? 'linear-gradient(180deg, #34d399 0%, #059669 45%, #065f46 100%)'
                        : 'linear-gradient(180deg, #ef4444 0%, #b91c1c 48%, #7f1d1d 100%)',
                  }}
                >
                  <span className="pointer-events-none absolute inset-x-1 top-0.5 h-2 rounded-full bg-white/30 blur-[0.5px]" />
                  {leftDoorClosed ? <Lock className="w-5 h-5" /> : <LockOpen className="w-5 h-5" />}
                </span>
              </button>
              <button
                type="button"
                disabled={powerOut}
                onClick={onToggleLeftLight}
                aria-label={leftLightOn ? 'Turn Off West Light' : 'Turn On West Light'}
                title="West Light"
                className="group relative -mx-2 px-2 pt-1.5 pb-2 flex items-center justify-center cursor-pointer disabled:cursor-default focus:outline-none"
              >
                <span
                  className={`pointer-events-none relative w-14 h-14 rounded-md border flex items-center justify-center transition-all group-active:scale-95 group-data-[stage-active=true]:scale-95 group-disabled:opacity-40 group-focus-visible:ring-2 group-focus-visible:ring-white overflow-hidden ${
                    doorsJammed && !powerOut
                      ? 'opacity-45 brightness-75 border-slate-700/80 text-slate-300/70 shadow-[0_6px_12px_rgba(0,0,0,0.6)]'
                      : leftLightOn && !powerOut
                        ? 'border-amber-100 text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.75),inset_0_2px_4px_rgba(255,255,255,0.7)] group-hover:brightness-110 group-data-[stage-hover=true]:brightness-110'
                        : 'border-slate-400/70 text-slate-100 shadow-[0_6px_12px_rgba(0,0,0,0.6),inset_0_2px_4px_rgba(255,255,255,0.3)] group-hover:brightness-110 group-data-[stage-hover=true]:brightness-110'
                  }`}
                  style={{
                    background:
                      leftLightOn && !powerOut
                        ? 'linear-gradient(180deg, #fef08a 0%, #fbbf24 50%, #d97706 100%)'
                        : 'linear-gradient(180deg, #64748b 0%, #334155 50%, #1e293b 100%)',
                  }}
                >
                  <span className="pointer-events-none absolute inset-x-1 top-0.5 h-2 rounded-full bg-white/30 blur-[0.5px]" />
                  <Lightbulb className="w-5 h-5" />
                </span>
              </button>
            </div>
          </div>

          {/* === CENTER WALL: AXCELLIANS POSTER, CLOCK & MEMO WITH WALL AO SHADOWS === */}
          <div className="absolute top-[14%] left-1/2 -translate-x-1/2 w-[34%] flex items-start justify-center gap-6">
            <button
              type="button"
              onClick={onPosterHonk}
              aria-label="Axcellians Poster"
              title="Axcellians Poster"
              className="group relative w-44 h-56 bg-slate-900 border-4 border-stone-800 rounded-xs p-2.5 flex flex-col items-center justify-between hover:brightness-110 data-[stage-hover=true]:brightness-110 active:scale-[0.99] data-[stage-active=true]:scale-[0.99] transition cursor-pointer shrink-0"
              style={{
                boxShadow:
                  '0 18px 28px rgba(0,0,0,0.82), 0 0 0 1px rgba(255,255,255,0.08)',
              }}
            >
              <span className="font-display text-amber-300 text-[23px] tracking-wide whitespace-nowrap leading-none">
                AXCELLIANS!
              </span>
              <div className="flex items-end justify-center w-full h-32 bg-slate-950/90 rounded-xs px-0 py-1 overflow-hidden shadow-inner">
                <AnimatronicSvg id="mr_ng" pose="stage" className="h-[88px] w-auto max-w-none shrink-0 -mx-[26px]" />
                <AnimatronicSvg id="mr_wynce" pose="stage" className="h-[96px] w-auto max-w-none shrink-0 -mx-[26px]" />
                <AnimatronicSvg id="mr_tai" pose="stage" className="h-[92px] w-auto max-w-none shrink-0 -mx-[26px]" />
              </div>
              <span className="text-xs font-mono-tabular text-slate-300 leading-none">
                MR. WYNCE&apos;S SCHOOL · EST. 1993
              </span>
            </button>

            <div className="flex flex-col items-center gap-3.5 pt-1">
              <div
                className="w-24 h-24 rounded-full border-4 border-stone-800 flex flex-col items-center justify-center text-slate-900"
                style={{
                  background:
                    'radial-gradient(circle at 32% 28%, #ffffff 0%, #cbd5e1 68%, #94a3b8 100%)',
                  boxShadow:
                    '0 14px 24px rgba(0,0,0,0.78), inset 0 2px 6px rgba(0,0,0,0.35)',
                }}
              >
                <span className="text-sm font-semibold uppercase tracking-wider text-slate-600 leading-none">
                  Shift
                </span>
                <span className="font-mono-tabular text-xl font-bold leading-tight">{hourLabel}</span>
              </div>
              {memoItsMeKeele ? (
                <div
                  className="relative w-56 aspect-video border border-stone-600 rounded-xs rotate-1 overflow-hidden bg-black"
                  style={{
                    boxShadow: '0 10px 18px rgba(0,0,0,0.68)',
                  }}
                >
                  <img
                    src="/assets/aistudio/itsme_keele_d125d3b9.jpg"
                    alt="IT'S ME"
                    draggable={false}
                    className="w-full h-full object-cover select-none"
                  />
                </div>
              ) : (
                <div
                  className="relative w-56 text-slate-900 border border-stone-600 p-2.5 rounded-xs rotate-1 overflow-hidden"
                  style={{
                    background: 'linear-gradient(155deg, #fef3c7 0%, #fde68a 60%, #d97706 160%)',
                    boxShadow: '0 10px 18px rgba(0,0,0,0.68)',
                  }}
                >
                  <p className="relative z-10 text-[15px] font-bold leading-[1.15]">
                    {night === 5
                      ? 'GOLDEN WYNCE IS HERE'
                      : 'MEMO FROM ALUMNI: Beware of the Golden Wynce. He is a force to be reckoned with. Keep track of your demerits, or else he will find you.'}
                  </p>
                  {/* Faint Staggered Light-Red Blood Handprint Over Memo */}
                  <MemoBloodHandprint />
                </div>
              )}
            </div>
          </div>

          {/* === CENTER 3D METAL DESK + DEEP AO SHADOWS + SPECULAR FAN === */}
          <div className="absolute bottom-[16%] left-1/2 -translate-x-1/2 w-[36%] h-[27%] flex flex-col justify-end">
            {/* Deep Ambient Occlusion Drop Shadow Pool Behind & Under the Desk */}
            <div
              className="absolute -inset-x-10 -bottom-10 top-14 rounded-full pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.68) 55%, transparent 80%)',
              }}
            />

            {/* Props on Desk Surface */}
            <div className="relative flex items-end justify-between pl-8 pr-4 z-10">
              {/* Left Desk Props: Shaded Papers + 3D Cylindrical Coffee Mug */}
              <div className="flex items-end gap-4 pb-1">
                <div
                  className="w-16 h-5 border border-slate-500 rounded-xs -rotate-3 shadow-[0_6px_10px_rgba(0,0,0,0.65)]"
                  style={{
                    background: 'linear-gradient(135deg, #f1f5f9 0%, #94a3b8 100%)',
                  }}
                />
                <div
                  className="w-8 h-9 border-2 border-amber-950 rounded-b-md relative shadow-[0_8px_12px_rgba(0,0,0,0.75)]"
                  style={{
                    background:
                      'linear-gradient(to right, #451a03 0%, #d97706 32%, #92400e 65%, #271002 100%)',
                  }}
                >
                  <div className="absolute inset-x-0.5 top-0 h-1 rounded-full bg-amber-200/40" />
                  <div className="absolute -right-2 top-2 w-2.5 h-4 border-2 border-amber-950 rounded-r-full" />
                </div>
              </div>

              {/* CENTERPIECE: 3D METALLIC SPECULAR DESK FAN (Full-Sprite + Graze Hitbox) */}
              <button
                type="button"
                disabled={powerOut}
                onClick={onToggleFan}
                aria-label={fanOn && !powerOut ? 'Turn Off Desk Fan' : 'Turn On Desk Fan'}
                title="Toggle Desk Fan"
                className="group relative z-20 -mx-2 px-2 -mt-2 pt-2 -mb-1 pb-1 flex flex-col items-center cursor-pointer disabled:cursor-default focus:outline-none"
              >
                <span
                  className={`pointer-events-none relative flex flex-col items-center transition-transform group-active:scale-[0.98] group-data-[stage-active=true]:scale-[0.98] group-hover:brightness-110 group-data-[stage-hover=true]:brightness-110 ${
                    fanOn && !powerOut ? 'animate-fan-vibrate' : ''
                  }`}
                >
                  {/* Fan AO Shadow behind & beneath cage */}
                  <span
                    className="absolute -bottom-1 w-28 h-8 rounded-full pointer-events-none"
                    style={{
                      background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.82), transparent 72%)',
                    }}
                  />

                  {/* Chrome / Gunmetal Wire Cage & Shaded Blades */}
                  <span
                    className="relative w-28 h-28 rounded-full border-4 border-slate-400 flex items-center justify-center overflow-hidden group-focus-visible:ring-2 group-focus-visible:ring-white"
                    style={{
                      background:
                        'radial-gradient(circle at 35% 30%, rgba(148,163,184,0.22) 0%, rgba(15,23,42,0.78) 65%, rgba(2,6,23,0.92) 100%)',
                      boxShadow:
                        'inset 0 3px 8px rgba(255,255,255,0.45), inset 0 -6px 12px rgba(0,0,0,0.8), 0 12px 24px rgba(0,0,0,0.82)',
                    }}
                  >
                    {/* Specular Rim Arc */}
                    <span className="absolute inset-0.5 rounded-full border-t-2 border-white/45 pointer-events-none" />
                    <span className="absolute inset-0 border border-slate-300/35 rounded-full m-2.5 pointer-events-none" />
                    <span className="absolute inset-0 border border-slate-400/35 rounded-full m-6 pointer-events-none" />
                    <span className="absolute w-full h-[1px] bg-slate-300/35 pointer-events-none" />
                    <span className="absolute h-full w-[1px] bg-slate-300/35 pointer-events-none" />

                    {/* 4-Blade Rotor with Metallic Specular Gradient */}
                    <span
                      className={`relative w-22 h-22 flex items-center justify-center ${
                        fanOn && !powerOut ? 'animate-fan-spin' : ''
                      }`}
                    >
                      <span
                        className="absolute w-4 h-20 rounded-full opacity-95"
                        style={{
                          background:
                            'linear-gradient(to right, #334155 0%, #f1f5f9 38%, #64748b 70%, #0f172a 100%)',
                        }}
                      />
                      <span
                        className="absolute w-20 h-4 rounded-full opacity-95"
                        style={{
                          background:
                            'linear-gradient(to bottom, #334155 0%, #f1f5f9 38%, #64748b 70%, #0f172a 100%)',
                        }}
                      />
                      <span
                        className="w-6 h-6 rounded-full border-2 border-slate-800 z-10 shadow-md"
                        style={{
                          background:
                            'radial-gradient(circle at 32% 30%, #ffffff 0%, #94a3b8 45%, #1e293b 100%)',
                        }}
                      />
                    </span>
                  </span>

                  {/* Specular Cylindrical Neck */}
                  <span
                    className="w-4 h-5 border-x border-slate-900"
                    style={{
                      background: 'linear-gradient(to right, #1e293b, #cbd5e1 45%, #0f172a)',
                    }}
                  />

                  {/* Cast-Iron Fan Base + Specular Metallic Switch */}
                  <span
                    className="relative px-3.5 py-1 border border-slate-400/70 rounded-t-lg text-sm font-mono-tabular font-semibold text-slate-100 flex items-center gap-1.5 group-disabled:opacity-50 overflow-hidden"
                    style={{
                      background:
                        'linear-gradient(180deg, #64748b 0%, #334155 45%, #0f172a 100%)',
                      boxShadow:
                        'inset 0 2px 3px rgba(255,255,255,0.4), 0 6px 14px rgba(0,0,0,0.85)',
                    }}
                  >
                    <span className="pointer-events-none absolute inset-x-1.5 top-0.5 h-1 rounded-full bg-white/30" />
                    <Fan className="w-3 h-3 text-emerald-300" />
                    <span>{fanOn && !powerOut ? 'FAN ON' : 'FAN OFF'}</span>
                  </span>
                </span>
              </button>

              {/* Right Desk Props: 3D Beveled Security CRT Monitor + Far-Right Folders & Desk Lamp */}
              <div className="flex items-end gap-2.5">
                <div
                  className="w-32 h-24 border-2 border-slate-950 rounded-md p-2 flex flex-col justify-between"
                  style={{
                    background:
                      'linear-gradient(145deg, #64748b 0%, #334155 55%, #1e293b 100%)',
                    boxShadow:
                      'inset 0 2px 3px rgba(255,255,255,0.35), 0 12px 22px rgba(0,0,0,0.85)',
                  }}
                >
                  <div className="flex-1 bg-emerald-950 border-2 border-slate-950 rounded-xs flex items-center justify-center relative overflow-hidden shadow-inner">
                    <div className="crt-scanlines absolute inset-0" />
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background:
                          'linear-gradient(135deg, rgba(255,255,255,0.18) 0%, transparent 45%)',
                      }}
                    />
                    <span className="font-mono-tabular text-sm text-emerald-300/90 font-semibold">
                      {powerOut ? 'NO SIGNAL' : `${cameraCount} CAMS READY`}
                    </span>
                  </div>
                  <div className="h-2 flex items-center justify-end gap-1 pt-1">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        powerOut ? 'bg-red-600' : 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                      }`}
                    />
                  </div>
                </div>

                {/* Subtle Stack of Manila Folders on Far-Right Desk Edge */}
                <div className="relative w-12 h-5 pb-0.5 flex flex-col justify-end items-center pointer-events-none">
                  <div
                    className="w-11 h-2 rounded-[1px] border border-stone-900/80 -rotate-2 shadow-xs"
                    style={{ background: 'linear-gradient(90deg, #9a8662 0%, #78674b 100%)' }}
                  />
                  <div
                    className="w-12 h-2 rounded-[1px] border border-stone-900/85 rotate-1 -mt-0.5 shadow-sm"
                    style={{ background: 'linear-gradient(90deg, #b09a72 0%, #877555 100%)' }}
                  />
                  <div
                    className="w-12 h-2.5 rounded-[1px] border border-stone-950 -mt-0.5 shadow-[0_4px_8px_rgba(0,0,0,0.75)] relative"
                    style={{ background: 'linear-gradient(90deg, #a38e68 0%, #736247 100%)' }}
                  >
                    <span className="absolute -top-1 left-1 w-4 h-1 rounded-t-[1px] bg-[#b09a72] border-t border-x border-stone-900/80" />
                  </div>
                </div>

                {/* Compact Vintage Metal Desk Lamp on Far-Right Edge */}
                <svg
                  viewBox="0 0 46 68"
                  className="w-10 h-16 shrink-0 pointer-events-none drop-shadow-[0_8px_12px_rgba(0,0,0,0.85)]"
                  aria-hidden="true"
                >
                  {/* Weighted base */}
                  <ellipse cx="26" cy="63" rx="14" ry="4" fill="#1e293b" stroke="#020617" strokeWidth="1.5" />
                  <ellipse cx="26" cy="61.5" rx="11" ry="2.6" fill="#475569" opacity="0.7" />
                  {/* Curved gooseneck arm */}
                  <path
                    d="M 28 60 Q 34 36 27 18 Q 23 10 15 13"
                    fill="none"
                    stroke="#334155"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 28 60 Q 34 36 27 18 Q 23 10 15 13"
                    fill="none"
                    stroke="#94a3b8"
                    strokeWidth="1"
                    strokeLinecap="round"
                    opacity="0.5"
                  />
                  {/* Angled metal shade */}
                  <polygon
                    points="17,8 5,19 13,26 23,14"
                    fill="#3f4d5e"
                    stroke="#090d12"
                    strokeWidth="1.4"
                  />
                  <ellipse cx="9" cy="22.5" rx="4.5" ry="2.5" transform="rotate(-44 9 22.5)" fill="#0f172a" />
                  {!powerOut && (
                    <circle cx="9.5" cy="22" r="2.2" fill="#fde68a" opacity="0.55" />
                  )}
                </svg>
              </div>
            </div>

            {/* Heavy 3D Brushed-Steel Desk Slab with Specular Front Lip */}
            <div
              className="relative z-10 h-24 border-t-[3px] border-slate-300/70 rounded-t-sm flex items-center justify-between px-10"
              style={{
                background:
                  'linear-gradient(180deg, #94a3b8 0%, #475569 14%, #334155 55%, #0f172a 100%)',
                boxShadow:
                  'inset 0 2px 4px rgba(255,255,255,0.45), 0 28px 46px rgba(0,0,0,0.94)',
              }}
            >
              {[0, 1].map((drawer) => (
                <div
                  key={drawer}
                  className="w-28 h-12 bg-slate-800/95 border border-slate-950 rounded-xs flex items-center justify-center shadow-[inset_0_3px_8px_rgba(0,0,0,0.75)]"
                >
                  <div
                    className="w-9 h-2 rounded-full shadow-md"
                    style={{
                      background: 'linear-gradient(to bottom, #e2e8f0, #475569)',
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* === SMALL METAL RUBBISH BIN WITH CRUMPLED PAPER NEAR RIGHT DESK BASE === */}
          <div className="absolute bottom-[13%] left-[69.2%] w-12 h-14 pointer-events-none">
            <div
              className="absolute -bottom-1.5 -inset-x-2 h-4 rounded-full"
              style={{
                background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.88) 0%, transparent 72%)',
              }}
            />
            <svg viewBox="0 0 56 64" className="relative w-full h-full drop-shadow-[0_8px_12px_rgba(0,0,0,0.85)]" aria-hidden="true">
              <defs>
                <linearGradient id="desk-bin-metal" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#1e293b" />
                  <stop offset="32%" stopColor="#64748b" />
                  <stop offset="65%" stopColor="#475569" />
                  <stop offset="100%" stopColor="#0f172a" />
                </linearGradient>
              </defs>
              {/* Dark interior rim */}
              <ellipse cx="28" cy="14" rx="18" ry="4.5" fill="#090d12" stroke="#334155" strokeWidth="1.2" />
              {/* Crumpled paper balls tucked inside bin opening */}
              <polygon points="15,12 22,6 28,12 25,17 16,16" fill="#cbd5e1" stroke="#475569" strokeWidth="1" />
              <polyline points="18,10 22,13 25,10" fill="none" stroke="#64748b" strokeWidth="0.9" />
              <polygon points="27,13 34,7 41,13 37,18 29,17" fill="#94a3b8" stroke="#334155" strokeWidth="1" />
              <polyline points="31,11 34,14 38,12" fill="none" stroke="#475569" strokeWidth="0.9" />
              {/* Tapered corrugated brushed-metal bin body */}
              <polygon
                points="10,14 46,14 41,58 15,58"
                fill="url(#desk-bin-metal)"
                stroke="#090d12"
                strokeWidth="1.5"
              />
              {/* Vertical metal ribs */}
              <line x1="18" y1="15" x2="20" y2="57" stroke="#0f172a" strokeWidth="1" opacity="0.65" />
              <line x1="28" y1="15" x2="28" y2="57" stroke="#0f172a" strokeWidth="1" opacity="0.65" />
              <line x1="38" y1="15" x2="36" y2="57" stroke="#0f172a" strokeWidth="1" opacity="0.65" />
              {/* Rolled front lip & bottom base rim */}
              <path d="M 9 14 Q 28 18 47 14" fill="none" stroke="#94a3b8" strokeWidth="1.5" opacity="0.7" />
              <path d="M 15 58 Q 28 60 41 58" fill="none" stroke="#020617" strokeWidth="2" />
            </svg>
          </div>

          {/* === RIGHT DOORWAY + 3D METALLIC WALL SWITCH PANEL === */}
          <div className="absolute top-[13%] right-[5.5%] w-[19%] h-[calc(63%+22px)] flex items-stretch gap-3">
            {/* Right Door & Light Controls */}
            <div className="relative z-20 w-16 self-center flex flex-col items-center">
              <button
                type="button"
                disabled={powerOut}
                onClick={onToggleRightDoor}
                aria-label={rightDoorClosed ? 'Open East Door' : 'Close East Door'}
                title="East Door"
                className="group relative -mx-2 px-2 pt-2 pb-1.5 flex items-center justify-center cursor-pointer disabled:cursor-default focus:outline-none"
              >
                <span
                  className={`pointer-events-none relative w-14 h-14 rounded-md border flex items-center justify-center transition-all group-active:scale-95 group-data-[stage-active=true]:scale-95 group-disabled:opacity-40 group-focus-visible:ring-2 group-focus-visible:ring-white overflow-hidden ${
                    doorsJammed && !powerOut
                      ? 'opacity-45 brightness-75 border-red-900/80 text-white/70 shadow-[0_6px_12px_rgba(0,0,0,0.6)]'
                      : rightDoorClosed && !powerOut
                        ? 'border-emerald-200 text-white shadow-[0_0_18px_rgba(16,185,129,0.6),inset_0_2px_4px_rgba(255,255,255,0.45)] group-hover:brightness-110 group-data-[stage-hover=true]:brightness-110'
                        : 'border-red-300/70 text-white shadow-[0_6px_12px_rgba(0,0,0,0.6),inset_0_2px_4px_rgba(255,255,255,0.35)] group-hover:brightness-110 group-data-[stage-hover=true]:brightness-110'
                  }`}
                  style={{
                    background:
                      rightDoorClosed && !powerOut
                        ? 'linear-gradient(180deg, #34d399 0%, #059669 45%, #065f46 100%)'
                        : 'linear-gradient(180deg, #ef4444 0%, #b91c1c 48%, #7f1d1d 100%)',
                  }}
                >
                  <span className="pointer-events-none absolute inset-x-1 top-0.5 h-2 rounded-full bg-white/30 blur-[0.5px]" />
                  {rightDoorClosed ? <Lock className="w-5 h-5" /> : <LockOpen className="w-5 h-5" />}
                </span>
              </button>
              <button
                type="button"
                disabled={powerOut}
                onClick={onToggleRightLight}
                aria-label={rightLightOn ? 'Turn Off East Light' : 'Turn On East Light'}
                title="East Light"
                className="group relative -mx-2 px-2 pt-1.5 pb-2 flex items-center justify-center cursor-pointer disabled:cursor-default focus:outline-none"
              >
                <span
                  className={`pointer-events-none relative w-14 h-14 rounded-md border flex items-center justify-center transition-all group-active:scale-95 group-data-[stage-active=true]:scale-95 group-disabled:opacity-40 group-focus-visible:ring-2 group-focus-visible:ring-white overflow-hidden ${
                    doorsJammed && !powerOut
                      ? 'opacity-45 brightness-75 border-slate-700/80 text-slate-300/70 shadow-[0_6px_12px_rgba(0,0,0,0.6)]'
                      : rightLightOn && !powerOut
                        ? 'border-amber-100 text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.75),inset_0_2px_4px_rgba(255,255,255,0.7)] group-hover:brightness-110 group-data-[stage-hover=true]:brightness-110'
                        : 'border-slate-400/70 text-slate-100 shadow-[0_6px_12px_rgba(0,0,0,0.6),inset_0_2px_4px_rgba(255,255,255,0.3)] group-hover:brightness-110 group-data-[stage-hover=true]:brightness-110'
                  }`}
                  style={{
                    background:
                      rightLightOn && !powerOut
                        ? 'linear-gradient(180deg, #fef08a 0%, #fbbf24 50%, #d97706 100%)'
                        : 'linear-gradient(180deg, #64748b 0%, #334155 50%, #1e293b 100%)',
                  }}
                >
                  <span className="pointer-events-none absolute inset-x-1 top-0.5 h-2 rounded-full bg-white/30 blur-[0.5px]" />
                  <Lightbulb className="w-5 h-5" />
                </span>
              </button>
            </div>

            {/* Deep Recessed 3D Door Frame & Corridor Opening */}
            <div
              className="relative flex-1 bg-[#020303] border-t-[6px] border-x-[6px] border-b-0 border-stone-700 rounded-t-sm overflow-hidden flex flex-col"
              style={{
                boxShadow:
                  '0 18px 34px rgba(0,0,0,0.9), inset 0 0 28px rgba(0,0,0,0.95), 0 0 0 2px #0f172a',
              }}
            >
              {/* Architectural Doorway Header Transom Grille & Faded Corridor Placard */}
              <div
                className="relative z-20 h-9 shrink-0 border-b-2 border-stone-950 px-2 flex items-center justify-between gap-2"
                style={{
                  background: 'linear-gradient(180deg, #44403c 0%, #292524 65%, #1c1917 100%)',
                }}
              >
                <div className="px-1.5 py-0.5 bg-amber-100/75 border border-stone-800 rounded-[1px] shadow-xs rotate-1">
                  <span className="block text-[7px] font-mono-tabular font-bold tracking-wider text-stone-900 leading-none">
                    EAST HALL
                  </span>
                </div>
                <div className="flex-1 h-4 rounded-xs bg-stone-950/90 border border-stone-700/60 flex flex-col justify-evenly px-1">
                  <span className="h-[1.5px] w-full bg-stone-600/70" />
                  <span className="h-[1.5px] w-full bg-stone-600/70" />
                  <span className="h-[1.5px] w-full bg-stone-600/70" />
                </div>
              </div>

              <div className="relative flex-1 overflow-hidden">
                <div className="absolute inset-0 bg-[#020303]">
                  <DoorHallwayScene side="right" lit={rightLightOn && !powerOut} />
                  {(!rightLightOn || powerOut) && <DoorwayDarknessOverlay powerOut={powerOut} />}
                  {rightDoorAnimatronic && rightLightOn && !rightDoorClosed && !powerOut && (
                    rightDoorAnimatronic === 'mr_tai' ? (
                      <div
                        className="absolute right-0 -bottom-[2.5%] h-[94%] z-10 pointer-events-none flex items-end justify-end"
                        style={{ transform: 'translateX(12.83%)' }}
                      >
                        <AnimatronicSvg
                          id="mr_tai"
                          pose="doorway"
                          srcOverride="/assets/aistudio/mr_tai_door_140f561d.png"
                          className="h-full w-auto max-w-none shrink-0 drop-shadow-[0_14px_22px_rgba(0,0,0,0.95)]"
                        />
                      </div>
                    ) : rightDoorAnimatronic === 'mr_wynce' ? (
                      <div
                        className="absolute right-0 -bottom-[1.5%] h-[94%] z-10 pointer-events-none flex items-end justify-end"
                        style={{ transform: 'translateX(10.27%)' }}
                      >
                        <AnimatronicSvg
                          id="mr_wynce"
                          pose="doorway"
                          srcOverride="/assets/aistudio/mr_wynce_door_7af81cf2.png"
                          className="h-full w-auto max-w-none shrink-0 drop-shadow-[0_14px_22px_rgba(0,0,0,0.95)]"
                        />
                      </div>
                    ) : (
                      <div className="absolute inset-x-0 bottom-0 top-2 z-10 flex items-end justify-center">
                        <AnimatronicSvg
                          id={rightDoorAnimatronic}
                          pose="doorway"
                          className="h-full w-auto max-w-none shrink-0 drop-shadow-[0_14px_22px_rgba(0,0,0,0.95)] max-h-[305px]"
                        />
                      </div>
                    )
                  )}
                </div>

                {/* Inner Doorframe Shadow (top lintel & inner jamb vignette for thick recessed wall) */}
                <div
                  className="absolute inset-0 z-[15] pointer-events-none"
                  style={{
                    boxShadow:
                      'inset 0 22px 26px -6px rgba(0,0,0,0.92), inset 16px 0 22px -8px rgba(0,0,0,0.88), inset -16px 0 22px -8px rgba(0,0,0,0.88)',
                  }}
                />

                {/* Heavy 3D Embossed Steel Blast Door */}
                <div
                  className={`absolute inset-0 z-20 transition-transform duration-150 ease-out ${
                    rightDoorClosed && !powerOut ? 'translate-y-0' : '-translate-y-full'
                  }`}
                  style={{
                    background:
                      'linear-gradient(to left, #334155 0%, #64748b 25%, #94a3b8 48%, #475569 78%, #1e293b 100%)',
                    boxShadow:
                      'inset 0 8px 18px rgba(255,255,255,0.22), inset 0 -14px 20px rgba(0,0,0,0.72), 0 18px 28px rgba(0,0,0,0.85)',
                  }}
                >
                  <div className="h-full w-full flex flex-col gap-2 px-3 pt-3 pb-2 opacity-90">
                    {/* Reinforced Wired-Glass Viewport / Louver */}
                    <div className="h-14 shrink-0 rounded-xs border-2 border-slate-900 bg-slate-950/90 p-1.5 flex items-center justify-center shadow-[inset_0_2px_8px_rgba(0,0,0,0.8)]">
                      <div
                        className="w-full h-full border border-slate-700/80 opacity-60"
                        style={{
                          backgroundImage:
                            'repeating-linear-gradient(45deg, transparent 0 6px, rgba(148,163,184,0.35) 6px 7px), repeating-linear-gradient(-45deg, transparent 0 6px, rgba(148,163,184,0.35) 6px 7px)',
                        }}
                      />
                    </div>
                    {[0, 1, 2, 3].map((row) => (
                      <div
                        key={row}
                        className="flex-1 rounded-xs border-t border-white/25 border-b-2 border-slate-950/90"
                        style={{
                          background:
                            'linear-gradient(to bottom, rgba(255,255,255,0.12) 0%, rgba(15,23,42,0.25) 100%)',
                          boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.45)',
                        }}
                      />
                    ))}
                    {/* Worn-down Bottom Hazard Sign Strip */}
                    <div className="relative h-6 shrink-0 rounded-xs border border-slate-950/95 overflow-hidden shadow-[inset_0_1px_4px_rgba(0,0,0,0.85)]">
                      <div
                        className="absolute inset-0 opacity-75"
                        style={{
                          backgroundImage:
                            'repeating-linear-gradient(45deg, #b47b16 0 9px, #111827 9px 18px)',
                        }}
                      />
                      {/* Grime, fading, and chipped metal wear */}
                      <div
                        className="absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(to bottom, rgba(15,23,42,0.22) 0%, rgba(15,23,42,0.08) 45%, rgba(2,6,23,0.58) 100%)',
                        }}
                      />
                      <svg
                        viewBox="0 0 180 24"
                        preserveAspectRatio="none"
                        className="absolute inset-0 w-full h-full pointer-events-none"
                      >
                        <path d="M4 13 L20 24 L0 24 L0 15 Z" fill="#1e293b" opacity="0.68" />
                        <path d="M42 0 L58 7 L47 12 L34 2 Z" fill="#475569" opacity="0.58" />
                        <path d="M104 17 L122 24 L96 24 Z" fill="#334155" opacity="0.68" />
                        <path d="M154 2 L169 0 L172 10 L156 8 Z" fill="#64748b" opacity="0.5" />
                        <line x1="22" y1="7" x2="58" y2="19" stroke="#cbd5e1" strokeWidth="0.8" opacity="0.34" />
                        <line x1="74" y1="20" x2="108" y2="5" stroke="#0f172a" strokeWidth="1.4" opacity="0.52" />
                        <line x1="128" y1="6" x2="160" y2="21" stroke="#94a3b8" strokeWidth="1" opacity="0.44" />
                        <ellipse cx="64" cy="17" rx="20" ry="6" fill="#090d16" opacity="0.3" />
                        <ellipse cx="140" cy="14" rx="18" ry="6" fill="#090d16" opacity="0.28" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* === GOLDEN WYNCE (NIGHT 5 OFFICE SPAWN TO THE FAN'S LEFT) & CLICKABLE SLIP === */}
          {goldenWynceActive && !powerOut && (
            <img
              src="/assets/aistudio/golden_wynce_fr_301f3265.png"
              alt="Golden Wynce"
              className="pointer-events-none select-none absolute -bottom-[1%] left-[35.5%] -translate-x-1/2 h-[94%] w-auto max-w-none z-30 drop-shadow-[0_18px_36px_rgba(0,0,0,0.98)]"
            />
          )}

          {goldenWynceActive && goldenWynceSlip && !powerOut && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCollectGoldenWynceSlip?.();
              }}
              aria-label="Collect slip"
              style={{
                left: `${goldenWynceSlip.x}%`,
                top: `${goldenWynceSlip.y}%`,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-40 w-16 h-16 p-1 cursor-pointer transition-transform hover:scale-110 data-[stage-hover=true]:scale-110 active:scale-95 data-[stage-active=true]:scale-95 focus:outline-none"
            >
              <img
                src="/assets/aistudio/wynce_slip_dad57cd8.png"
                alt="Slip"
                className="w-full h-full object-contain opacity-60 drop-shadow-[0_4px_12px_rgba(0,0,0,0.95)] pointer-events-none select-none"
              />
            </button>
          )}

          {/* === WHITE TAI (CAM 9 STARE CONSEQUENCE — IN FRONT OF MONITOR, ABNORMALLY TALL) === */}
          {whiteTaiActive && !powerOut && (
            <img
              src="/assets/aistudio/white_tai_c6d54392.png"
              alt="White Tai"
              className="pointer-events-none select-none absolute -bottom-[2%] left-[58.5%] -translate-x-1/2 h-[106%] w-auto max-w-none z-30 drop-shadow-[0_18px_40px_rgba(0,0,0,0.98)]"
            />
          )}

          {/* === NIGHT 1 EXCLUSIVE: FUNTIME NG ARMED IN FRONT OF MEMO & 7 CAMS READY MONITOR === */}
          {funtimeNgArmedActive && !powerOut && (
            <img
              src="/assets/aistudio/funtime_ng_armed_94fc44bf.png"
              alt="Funtime Ng"
              className="pointer-events-none select-none absolute -bottom-[2%] left-[58.5%] -translate-x-1/2 h-[98%] w-auto max-w-none z-30 brightness-[0.88] contrast-[1.06] drop-shadow-[0_18px_38px_rgba(0,0,0,0.98)]"
            />
          )}

          {/* === POWER-OUT BLACKOUT & STATIONARY FLICKERING DOORWAY EYES === */}
          {powerOut && (
            <>
              <div className="pointer-events-none absolute -inset-[2px] z-30 bg-black/[0.95]" />
              {showPowerOutEyes && (
                <div className="pointer-events-none absolute top-[13%] left-[5.5%] w-[19%] h-[calc(63%+22px)] z-40 flex items-stretch gap-3">
                  <div className="relative flex-1 flex items-center justify-center pb-10">
                    <img
                      src="/assets/aistudio/bloody_eye_01162e4b.jpg"
                      alt="Eyes in the doorway"
                      className="w-[82%] max-w-[175px] aspect-square object-contain mix-blend-screen animate-eyes-flicker pointer-events-none select-none"
                    />
                  </div>
                  <div className="w-16" />
                </div>
              )}
            </>
          )}
        </div>
      </CylindricalStage>

      {/* Subtle Pre-Rendered Film Grain Overlay */}
      <svg
        className="pointer-events-none absolute -inset-[2px] z-10 w-[calc(100%+4px)] h-[calc(100%+4px)] opacity-[0.07] mix-blend-overlay"
        aria-hidden="true"
      >
        <filter id="office-film-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="2"
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#office-film-grain)" />
      </svg>

      {/* Dark Edge Vignette Framing the Office */}
      <div
        className="pointer-events-none absolute -inset-[2px] z-10"
        style={{
          background: powerOut
            ? 'radial-gradient(ellipse 72% 70% at 50% 50%, rgba(0, 0, 0, 0.25) 35%, rgba(0, 0, 0, 0.78) 72%, rgba(0, 0, 0, 0.97) 100%)'
            : 'radial-gradient(ellipse 76% 74% at 50% 50%, transparent 45%, rgba(2, 6, 10, 0.42) 76%, rgba(0, 0, 0, 0.84) 100%)',
        }}
      />
    </div>
  );
};
