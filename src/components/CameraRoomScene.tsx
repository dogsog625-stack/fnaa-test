import React from 'react';
import type { AnimatronicState, CameraId } from '../types/game';
import { AnimatronicSvg } from './AnimatronicSvg';

interface CameraRoomSceneProps {
  cameraId: CameraId;
  animatronics: AnimatronicState[];
  showCheong?: boolean;
  showFuntimeNg?: boolean;
  night?: number;
}

function getAnimatronicSlotClass(cameraId: CameraId, anim: AnimatronicState): string {
  const { id } = anim;
  switch (cameraId) {
    case 'CAM_1A':
      // Raised stage lineup: Mr. Ng left, Mr. Wynce center (behind mic stand), Mr. Tai right
      if (id === 'mr_ng') return 'left-[21%] bottom-[22%] h-[46%]';
      if (id === 'mr_wynce') return 'left-1/2 -translate-x-1/2 bottom-[25%] h-[57%] max-h-[300px]';
      return 'right-[21%] bottom-[22%] h-[46%]';

    case 'CAM_1B':
      // Main Hallway: Mr. Tai stands behind the right desk; Mr. Wynce stands in the center aisle;
      // Mr. Ng looms close-up in the left foreground with his cut-off lower body hidden below the camera edge
      if (id === 'mr_ng') return 'left-[25%] -translate-x-1/2 -bottom-[21%] h-[112%] z-30';
      if (id === 'mr_tai') return 'right-[20%] bottom-[24%] h-[46%]';
      return 'left-1/2 -translate-x-1/2 bottom-[29%] h-[48%] opacity-90 z-20';

    case 'CAM_3':
      // MPH Store Room: Mr. Ng very close in front of the camera, flush at bottom so frame hides his cut-off lower body
      if (id === 'mr_ng') return 'left-[53%] -translate-x-1/2 -bottom-[1%] h-[93%] z-20';
      return 'left-[54%] -translate-x-1/2 bottom-[14%] h-[70%] max-h-[360px]';

    case 'CAM_2A':
      // Primary Hall 1: Mr. Ng peeking close-up anchored to the very right & bottom corner of the room
      if (id === 'mr_ng') return 'right-0 -bottom-[1%] h-[102%] z-20 flex items-end justify-end';
      return 'left-1/2 -translate-x-1/2 bottom-[20%] h-[56%] max-h-[300px]';

    case 'CAM_2B':
      // Staff Room: Mr. Ng very close in front of the camera, flush at bottom and slightly right of center
      if (id === 'mr_ng') return 'left-[62%] -translate-x-1/2 -bottom-[1%] h-[93%] z-20';
      return 'left-[56%] -translate-x-1/2 bottom-[4%] h-[86%] max-h-[450px]';

    case 'CAM_4A':
      // Primary Hall 2: close-up lower-body cutoff illusion — Mr. Tai slightly left, Mr. Wynce slightly right
      if (id === 'mr_tai') return 'left-[38%] -translate-x-1/2 -bottom-[1%] h-[93%] z-20';
      return 'left-[62%] -translate-x-1/2 -bottom-[1%] h-[93%] z-20';

    case 'CAM_4B':
      // Admin's Office: Mr. Tai centered in foreground (z-30), Mr. Wynce slightly left behind him (z-20)
      if (id === 'mr_tai') return 'left-[46%] -translate-x-1/2 -bottom-[1%] h-[93%] z-30';
      return 'left-[37%] -translate-x-1/2 -bottom-[1%] h-[90%] z-20';

    case 'CAM_5': {
      // Keele's Room: slight rightward progression for moves 1-2, then noticeably way farther right on 4th sprite
      const stage = anim.heatStage ?? 0;
      if (stage === 1) return 'left-[57%] -translate-x-1/2 bottom-[13%] h-[64%] max-h-[352px] z-20';
      if (stage === 2) return 'left-[64%] -translate-x-1/2 bottom-[11%] h-[67%] max-h-[368px] z-20';
      if (stage === 3) return 'left-[88%] -translate-x-1/2 bottom-[7%] h-[72%] max-h-[400px] z-20';
      if (stage >= 4) return 'left-[94%] -translate-x-1/2 bottom-[6%] h-[74%] max-h-[410px] z-20';
      return 'left-[50%] -translate-x-1/2 bottom-[14%] h-[62%] max-h-[340px] z-20';
    }

    case 'CAM_9':
      return 'hidden';
  }
}

interface RoomLightingConfig {
  ambientWash: string;
  floorBounce: string;
}

function getRoomLightingConfig(cameraId: CameraId): RoomLightingConfig {
  switch (cameraId) {
    case 'CAM_1A':
      return {
        ambientWash:
          'radial-gradient(ellipse 74% 66% at 50% 42%, rgba(236, 253, 245, 0.22) 0%, rgba(20, 34, 30, 0.16) 58%, rgba(2, 6, 8, 0.56) 100%)',
        floorBounce:
          'radial-gradient(ellipse 58% 20% at 50% 80%, rgba(253, 230, 138, 0.24) 0%, rgba(167, 243, 208, 0.12) 45%, transparent 78%)',
      };

    case 'CAM_1B':
      return {
        ambientWash:
          'radial-gradient(ellipse 72% 64% at 50% 38%, rgba(209, 250, 229, 0.2) 0%, rgba(16, 26, 24, 0.2) 60%, rgba(2, 6, 8, 0.6) 100%)',
        floorBounce:
          'radial-gradient(ellipse 46% 16% at 50% 87%, rgba(165, 243, 252, 0.22) 0%, transparent 75%)',
      };

    case 'CAM_3':
      return {
        ambientWash:
          'radial-gradient(ellipse 66% 68% at 50% 34%, rgba(254, 240, 138, 0.24) 0%, rgba(18, 22, 20, 0.22) 60%, rgba(2, 6, 8, 0.64) 100%)',
        floorBounce:
          'radial-gradient(ellipse 40% 14% at 53% 88%, rgba(254, 240, 138, 0.22) 0%, transparent 76%)',
      };

    case 'CAM_2A':
      return {
        ambientWash:
          'radial-gradient(ellipse 68% 68% at 50% 38%, rgba(209, 250, 229, 0.22) 0%, rgba(14, 22, 20, 0.2) 60%, rgba(2, 6, 8, 0.62) 100%)',
        floorBounce:
          'radial-gradient(ellipse 44% 16% at 50% 84%, rgba(165, 243, 252, 0.24) 0%, transparent 75%)',
      };

    case 'CAM_2B':
      return {
        ambientWash:
          'radial-gradient(ellipse 70% 70% at 56% 40%, rgba(186, 230, 253, 0.2) 0%, rgba(14, 20, 20, 0.22) 60%, rgba(2, 6, 8, 0.64) 100%)',
        floorBounce:
          'radial-gradient(ellipse 46% 16% at 52% 92%, rgba(165, 243, 252, 0.18) 0%, transparent 75%)',
      };

    case 'CAM_4A':
      return {
        ambientWash:
          'radial-gradient(ellipse 68% 68% at 50% 38%, rgba(254, 249, 195, 0.22) 0%, rgba(14, 22, 20, 0.2) 60%, rgba(2, 6, 8, 0.62) 100%)',
        floorBounce:
          'radial-gradient(ellipse 42% 16% at 52% 84%, rgba(186, 230, 253, 0.22) 0%, transparent 75%)',
      };

    case 'CAM_4B':
      return {
        ambientWash:
          'radial-gradient(ellipse 70% 70% at 46% 38%, rgba(254, 243, 199, 0.2) 0%, rgba(14, 20, 20, 0.22) 60%, rgba(2, 6, 8, 0.64) 100%)',
        floorBounce:
          'radial-gradient(ellipse 48% 16% at 54% 90%, rgba(165, 243, 252, 0.18) 0%, transparent 75%)',
      };

    case 'CAM_5':
      return {
        ambientWash:
          'radial-gradient(ellipse 68% 60% at 50% 36%, rgba(255, 255, 255, 0.24) 0%, rgba(226, 232, 240, 0.08) 46%, rgba(4, 7, 10, 0.66) 100%)',
        floorBounce:
          'radial-gradient(ellipse 52% 18% at 50% 82%, rgba(248, 250, 252, 0.26) 0%, rgba(226, 232, 240, 0.1) 50%, transparent 78%)',
      };

    case 'CAM_9':
      return {
        ambientWash: 'transparent',
        floorBounce: 'transparent',
      };
  }
}

export const CameraRoomScene: React.FC<CameraRoomSceneProps> = ({
  cameraId,
  animatronics,
  showCheong = false,
  showFuntimeNg = true,
  night = 1,
}) => {
  if (cameraId === 'CAM_9') {
    return (
      <div className="relative w-full h-full overflow-hidden bg-black">
        <img
          src="/assets/aistudio/image_44a54631.png"
          alt="???"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-contain mix-blend-screen"
          style={{ transform: 'translateX(9%)' }}
        />
      </div>
    );
  }

  const lighting = getRoomLightingConfig(cameraId);

  const renderArchitecture = () => {
    switch (cameraId) {
      case 'CAM_1A':
        return (
          <svg
            viewBox="0 0 1200 675"
            preserveAspectRatio="none"
            className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="c1a-wall" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#121d1a" />
                <stop offset="62%" stopColor="#182522" />
                <stop offset="100%" stopColor="#0a110f" />
              </linearGradient>
              <pattern id="c1a-cinder" width="84" height="42" patternUnits="userSpaceOnUse">
                <rect width="84" height="42" fill="none" />
                <path d="M0 0 H84 M0 21 H84 M42 0 V21 M0 21 V42 M84 21 V42" stroke="#080e0c" strokeWidth="1.5" opacity="0.55" />
                <path d="M0 2 H84 M0 23 H84" stroke="#ffffff" strokeWidth="0.6" opacity="0.05" />
              </pattern>
              <linearGradient id="c1a-curtain-l" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#2b0707" />
                <stop offset="28%" stopColor="#691616" />
                <stop offset="52%" stopColor="#420c0c" />
                <stop offset="78%" stopColor="#751a1a" />
                <stop offset="100%" stopColor="#260606" />
              </linearGradient>
              <linearGradient id="c1a-curtain-r" x1="1" y1="0" x2="0" y2="0">
                <stop offset="0%" stopColor="#2b0707" />
                <stop offset="28%" stopColor="#691616" />
                <stop offset="52%" stopColor="#420c0c" />
                <stop offset="78%" stopColor="#751a1a" />
                <stop offset="100%" stopColor="#260606" />
              </linearGradient>
              <linearGradient id="c1a-wood" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3c2a1e" />
                <stop offset="45%" stopColor="#2b1d14" />
                <stop offset="100%" stopColor="#160e09" />
              </linearGradient>
              <linearGradient id="c1a-pipe" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#27272a" />
                <stop offset="35%" stopColor="#71717a" />
                <stop offset="70%" stopColor="#3f3f46" />
                <stop offset="100%" stopColor="#18181b" />
              </linearGradient>
              <radialGradient id="c1a-spot-l" cx="35%" cy="10%" r="65%">
                <stop offset="0%" stopColor="#d1fae5" stopOpacity="0.26" />
                <stop offset="60%" stopColor="#a7f3d0" stopOpacity="0.09" />
                <stop offset="100%" stopColor="#d1fae5" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="c1a-spot-r" cx="65%" cy="10%" r="65%">
                <stop offset="0%" stopColor="#fef3c7" stopOpacity="0.24" />
                <stop offset="60%" stopColor="#fde68a" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#fef3c7" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="c1a-stain" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#070d0b" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#070d0b" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Acoustic / Cinderblock Back Wall */}
            <rect width="1200" height="675" fill="url(#c1a-wall)" />
            <rect width="1200" height="520" fill="url(#c1a-cinder)" />

            {/* Subtle Water Stains & Peeling Wall Seams */}
            <path d="M265 0 Q272 160 262 320 T268 490 H292 Q284 310 294 150 T288 0 Z" fill="url(#c1a-stain)" />
            <path d="M895 0 Q904 140 892 290 T898 460 H922 Q912 280 924 130 T916 0 Z" fill="url(#c1a-stain)" />
            <ellipse cx="445" cy="390" rx="52" ry="70" fill="#070c0b" opacity="0.32" />
            <ellipse cx="755" cy="340" rx="44" ry="56" fill="#070c0b" opacity="0.28" />

            {/* Acoustic Sound Panels Flanking the Stage Backdrop */}
            {[225, 905].map((px) => (
              <g key={px}>
                <rect x={px} y="155" width="70" height="230" rx="3" fill="#15201d" stroke="#0b110f" strokeWidth="3" />
                <rect x={px + 8} y="165" width="54" height="210" fill="#1b2925" stroke="#2c3e38" strokeWidth="1" />
                <line x1={px + 14} y1="205" x2={px + 56} y2="205" stroke="#0c1412" strokeWidth="2" />
                <line x1={px + 14} y1="270" x2={px + 56} y2="270" stroke="#0c1412" strokeWidth="2" />
                <line x1={px + 14} y1="335" x2={px + 56} y2="335" stroke="#0c1412" strokeWidth="2" />
              </g>
            ))}

            {/* Overhead Ceiling Pipes & Steel Lighting Truss */}
            <rect x="0" y="14" width="1200" height="14" fill="url(#c1a-pipe)" />
            <rect x="190" y="34" width="820" height="10" fill="#18181b" stroke="#09090b" strokeWidth="2" />
            {[260, 410, 600, 790, 940].map((bx) => (
              <rect key={bx} x={bx - 4} y="0" width="8" height="44" fill="#27272a" stroke="#09090b" strokeWidth="1.5" />
            ))}

            {/* Stage Night-Sky Backdrop Cloth */}
            <rect x="310" y="92" width="580" height="395" fill="#101826" stroke="#090d14" strokeWidth="4" />
            <rect x="318" y="100" width="564" height="379" fill="#131c2e" opacity="0.85" />
            {/* Hanging School Pennant Bunting Across Stage Back */}
            <path d="M318,125 Q600,175 882,125" fill="none" stroke="#94a3b8" strokeWidth="2" opacity="0.65" />
            {[360, 430, 500, 570, 640, 710, 780, 845].map((px, idx) => (
              <polygon
                key={px}
                points={`${px - 18},${130 + Math.sin(idx) * 8} ${px + 18},${130 + Math.sin(idx) * 8} ${px},${168 + Math.sin(idx) * 8}`}
                fill={idx % 2 === 0 ? '#991b1b' : '#d97706'}
                opacity="0.72"
              />
            ))}
            {/* Crescent Moon & Glowing Stars */}
            <path d="M775,165 A28,28 0 1,1 748,215 A22,22 0 1,0 775,165 Z" fill="#fef08a" opacity="0.55" />
            <g fill="#fde047" opacity="0.48">
              <polygon points="390,170 394,180 405,180 396,187 399,197 390,191 381,197 384,187 375,180 386,180" />
              <polygon points="480,195 483,203 492,203 485,208 487,216 480,211 473,216 475,208 468,203 477,203" />
              <polygon points="615,172 619,182 630,182 621,189 624,199 615,193 606,199 609,189 600,182 611,182" />
              <circle cx="430" cy="245" r="3" />
              <circle cx="545" cy="230" r="2.5" />
              <circle cx="695" cy="215" r="3.5" />
              <circle cx="825" cy="248" r="3" />
            </g>

            {/* School Assembly Banner / Marquee */}
            <g>
              <rect x="405" y="48" width="390" height="52" rx="4" fill="#18181b" stroke="#92400e" strokeWidth="3.5" />
              <rect x="412" y="54" width="376" height="40" rx="2" fill="#27272a" stroke="#d97706" strokeWidth="1.5" />
              <text x="600" y="81" textAnchor="middle" fill="#fde68a" fontSize="24" fontWeight="700" letterSpacing="2.5">
                MR. WYNCE&apos;S SHOW STAGE
              </text>
              {[424, 464, 504, 696, 736, 776].map((lx) => (
                <circle key={lx} cx={lx} cy="52" r="3" fill="#fef08a" opacity="0.85" />
              ))}
            </g>

            {/* Spotlight Cans & Volumetric Cones */}
            <g>
              <polygon points="392,38 424,38 430,62 386,62" fill="#27272a" stroke="#09090b" strokeWidth="2" />
              <ellipse cx="408" cy="62" rx="18" ry="4" fill="#d1fae5" opacity="0.7" />
              <polygon points="408,62 215,540 595,540" fill="url(#c1a-spot-l)" />

              <polygon points="776,38 808,38 814,62 770,62" fill="#27272a" stroke="#09090b" strokeWidth="2" />
              <ellipse cx="792" cy="62" rx="18" ry="4" fill="#fef3c7" opacity="0.7" />
              <polygon points="792,62 605,540 985,540" fill="url(#c1a-spot-r)" />
            </g>

            {/* Raised Hardwood Stage Deck & Front Apron */}
            <polygon points="150,505 1050,505 1160,675 40,675" fill="url(#c1a-wood)" stroke="#0f0a07" strokeWidth="4" />
            {/* Wood Plank Perspective Seams */}
            {[260, 390, 525, 675, 810, 940].map((sx, idx) => (
              <line
                key={sx}
                x1={sx}
                y1="505"
                x2={120 + idx * 190}
                y2="675"
                stroke="#140c08"
                strokeWidth="2"
                opacity="0.7"
              />
            ))}
            <rect x="132" y="505" width="936" height="22" fill="#4b3222" stroke="#140c08" strokeWidth="3" />
            {/* Stage Footlight Hoods */}
            {[310, 495, 705, 890].map((fx) => (
              <g key={fx}>
                <path d={`M${fx - 16},506 Q${fx},492 ${fx + 16},506 Z`} fill="#27272a" stroke="#09090b" strokeWidth="1.5" />
                <ellipse cx={fx} cy="503" rx="9" ry="2.5" fill="#fef08a" opacity="0.45" />
              </g>
            ))}

            {/* Angled Floor Monitor Speakers */}
            <g>
              <polygon points="215,478 288,472 302,516 205,516" fill="#18181b" stroke="#3f3f46" strokeWidth="2.5" />
              <polygon points="224,483 280,479 290,509 216,509" fill="#09090b" />
              <circle cx="242" cy="495" r="10" fill="#27272a" stroke="#52525b" strokeWidth="1.5" />
              <circle cx="270" cy="494" r="7" fill="#27272a" stroke="#52525b" strokeWidth="1.5" />

              <polygon points="912,472 985,478 995,516 898,516" fill="#18181b" stroke="#3f3f46" strokeWidth="2.5" />
              <polygon points="920,479 976,483 984,509 910,509" fill="#09090b" />
              <circle cx="932" cy="494" r="7" fill="#27272a" stroke="#52525b" strokeWidth="1.5" />
              <circle cx="960" cy="495" r="10" fill="#27272a" stroke="#52525b" strokeWidth="1.5" />
            </g>

            {/* Layered Velvet Stage Curtains with Drape Folds */}
            <g>
              <path d="M0,0 H212 Q188,185 198,365 Q186,490 175,585 H0 Z" fill="url(#c1a-curtain-l)" stroke="#240505" strokeWidth="4" />
              <path d="M45,0 Q38,260 46,585 M98,0 Q88,260 96,585 M150,0 Q140,260 144,585" stroke="#220505" strokeWidth="5" opacity="0.65" fill="none" />
              <path d="M1200,0 H988 Q1012,185 1002,365 Q1014,490 1025,585 H1200 Z" fill="url(#c1a-curtain-r)" stroke="#240505" strokeWidth="4" />
              <path d="M1155,0 Q1162,260 1154,585 M1102,0 Q1112,260 1104,585 M1050,0 Q1060,260 1056,585" stroke="#220505" strokeWidth="5" opacity="0.65" fill="none" />
              {/* Top Scalloped Valance */}
              <path d="M175,0 Q320,62 465,12 Q600,66 735,12 Q880,62 1025,0 Z" fill="#6b1414" stroke="#b45309" strokeWidth="3" />
            </g>
          </svg>
        );

      case 'CAM_1B':
        return (
          <svg
            viewBox="0 0 1200 675"
            preserveAspectRatio="none"
            className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)]"
            aria-hidden="true"
          >
            <defs>
              <pattern id="c1b-cinder" width="72" height="36" patternUnits="userSpaceOnUse">
                <path d="M0 0 H72 M0 18 H72 M36 0 V18 M0 18 V36 M72 18 V36" stroke="#0a100e" strokeWidth="1.4" opacity="0.55" />
                <path d="M0 1.5 H72 M0 19.5 H72" stroke="#ffffff" strokeWidth="0.6" opacity="0.04" />
              </pattern>
              <pattern id="c1b-checker" width="64" height="44" patternUnits="userSpaceOnUse">
                <rect width="32" height="22" fill="#25303d" />
                <rect x="32" y="0" width="32" height="22" fill="#151d26" />
                <rect x="0" y="22" width="32" height="22" fill="#151d26" />
                <rect x="32" y="22" width="32" height="22" fill="#25303d" />
              </pattern>
              <clipPath id="c1b-floor-clip">
                <polygon points="235,415 965,415 1200,675 0,675" />
              </clipPath>
              <linearGradient id="c1b-stain" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#070c0b" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#070c0b" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="c1b-pipe" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#292524" />
                <stop offset="35%" stopColor="#a8a29e" />
                <stop offset="70%" stopColor="#57534e" />
                <stop offset="100%" stopColor="#1c1917" />
              </linearGradient>
            </defs>

            {/* Ceiling & Perspective Corridor Walls */}
            <rect width="1200" height="675" fill="#111917" />
            <polygon points="0,0 1200,0 965,135 235,135" fill="#0d1412" stroke="#070b0a" strokeWidth="2.5" />
            <polygon points="0,0 235,135 235,415 0,610" fill="#1a2623" stroke="#090e0d" strokeWidth="3" />
            <polygon points="1200,0 965,135 965,415 1200,610" fill="#192421" stroke="#090e0d" strokeWidth="3" />
            <rect x="235" y="135" width="730" height="280" fill="#16211e" stroke="#090e0d" strokeWidth="3" />
            <rect x="0" y="0" width="1200" height="430" fill="url(#c1b-cinder)" />

            {/* Wainscoting Dado Rail & Lower Wall Trim */}
            <rect x="235" y="330" width="730" height="85" fill="#121b18" />
            <rect x="235" y="324" width="730" height="8" fill="#2c3e38" stroke="#090e0d" strokeWidth="1.5" />
            <polygon points="0,425 235,324 235,332 0,438" fill="#2c3e38" />
            <polygon points="1200,425 965,324 965,332 1200,438" fill="#2c3e38" />

            {/* Subtle Water Stains Down the Walls */}
            <path d="M295 135 Q301 215 293 310 H315 Q308 210 315 135 Z" fill="url(#c1b-stain)" />
            <path d="M885 135 Q892 225 884 335 H906 Q898 220 905 135 Z" fill="url(#c1b-stain)" />

            {/* Bank of School Lockers Along Left & Right Side Walls */}
            <g>
              {/* Left wall perspective lockers */}
              <polygon points="32,125 182,190 182,455 32,535" fill="#27363b" stroke="#0c1315" strokeWidth="3" />
              {[0, 1, 2].map((idx) => {
                const lx1 = 42 + idx * 46;
                const lx2 = lx1 + 42;
                const top1 = 132 + idx * 19;
                const top2 = 132 + (idx + 1) * 19 - 2;
                const bot1 = 528 - idx * 25;
                const bot2 = 528 - (idx + 1) * 25 + 2;
                return (
                  <g key={idx}>
                    <polygon
                      points={`${lx1},${top1} ${lx2},${top2} ${lx2},${bot2} ${lx1},${bot1}`}
                      fill="#334155"
                      stroke="#0f172a"
                      strokeWidth="2"
                    />
                    <line x1={lx1 + 10} y1={top1 + 18} x2={lx2 - 10} y2={top2 + 18} stroke="#0f172a" strokeWidth="2.5" />
                    <line x1={lx1 + 10} y1={top1 + 26} x2={lx2 - 10} y2={top2 + 26} stroke="#0f172a" strokeWidth="2.5" />
                    <circle cx={lx2 - 8} cy={(top2 + bot2) * 0.5} r="2.8" fill="#cbd5e1" />
                  </g>
                );
              })}

              {/* Right wall perspective lockers */}
              <polygon points="1168,125 1018,190 1018,455 1168,535" fill="#27363b" stroke="#0c1315" strokeWidth="3" />
              {[0, 1, 2].map((idx) => {
                const rx1 = 1158 - idx * 46;
                const rx2 = rx1 - 42;
                const top1 = 132 + idx * 19;
                const top2 = 132 + (idx + 1) * 19 - 2;
                const bot1 = 528 - idx * 25;
                const bot2 = 528 - (idx + 1) * 25 + 2;
                return (
                  <g key={idx}>
                    <polygon
                      points={`${rx1},${top1} ${rx2},${top2} ${rx2},${bot2} ${rx1},${bot1}`}
                      fill="#334155"
                      stroke="#0f172a"
                      strokeWidth="2"
                    />
                    <line x1={rx2 + 10} y1={top2 + 18} x2={rx1 - 10} y2={top1 + 18} stroke="#0f172a" strokeWidth="2.5" />
                    <line x1={rx2 + 10} y1={top2 + 26} x2={rx1 - 10} y2={top1 + 26} stroke="#0f172a" strokeWidth="2.5" />
                    <circle cx={rx2 + 8} cy={(top2 + bot2) * 0.5} r="2.8" fill="#cbd5e1" />
                  </g>
                );
              })}
            </g>

            {/* Back Wall Left & Right School Notice Boards / Framed Posters */}
            <g>
              {/* Left cork notice board with school announcements */}
              <rect x="290" y="165" width="148" height="130" rx="2" fill="#452714" stroke="#1e1008" strokeWidth="4" />
              <rect x="298" y="173" width="132" height="114" fill="#7c5333" />
              <rect x="307" y="182" width="54" height="68" fill="#fef3c7" stroke="#b45309" strokeWidth="1" transform="rotate(-2 334 216)" />
              <text x="334" y="198" textAnchor="middle" fill="#991b1b" fontSize="10" fontWeight="800">NOTICE</text>
              <line x1="315" y1="208" x2="353" y2="208" stroke="#451a03" strokeWidth="1.5" />
              <line x1="315" y1="218" x2="353" y2="218" stroke="#451a03" strokeWidth="1.5" />
              <line x1="315" y1="228" x2="346" y2="228" stroke="#451a03" strokeWidth="1.5" />
              <circle cx="334" cy="185" r="2.8" fill="#dc2626" />

              <rect x="369" y="186" width="52" height="72" fill="#e0f2fe" stroke="#475569" strokeWidth="1" transform="rotate(3 395 222)" />
              <text x="395" y="203" textAnchor="middle" fill="#0f172a" fontSize="9.5" fontWeight="800">ASSEMBLY</text>
              <text x="395" y="218" textAnchor="middle" fill="#0369a1" fontSize="11" fontWeight="800">8:00 AM</text>
              <line x1="377" y1="230" x2="413" y2="230" stroke="#334155" strokeWidth="1.5" />
              <circle cx="395" cy="189" r="2.8" fill="#eab308" />

              {/* Center double hallway doors / arched banner */}
              <rect x="520" y="162" width="160" height="253" fill="#0d1412" stroke="#283733" strokeWidth="4" />
              <line x1="600" y1="162" x2="600" y2="415" stroke="#283733" strokeWidth="3" />
              <rect x="542" y="190" width="38" height="72" fill="#172421" stroke="#334155" strokeWidth="2" />
              <rect x="620" y="190" width="38" height="72" fill="#172421" stroke="#334155" strokeWidth="2" />
              <rect x="562" y="138" width="76" height="20" rx="2" fill="#090d0c" stroke="#10b981" strokeWidth="1.5" />
              <text x="600" y="152" textAnchor="middle" fill="#34d399" fontSize="12" fontWeight="800">EXIT</text>

              {/* Right framed trophy / poster display */}
              <rect x="760" y="168" width="144" height="126" rx="2" fill="#1e293b" stroke="#090d0c" strokeWidth="4" />
              <rect x="768" y="176" width="128" height="110" fill="#23312d" />
              <rect x="778" y="184" width="50" height="74" fill="#fef3c7" stroke="#78350f" strokeWidth="1.5" />
              <text x="803" y="202" textAnchor="middle" fill="#b91c1c" fontSize="10" fontWeight="800">RULES</text>
              <line x1="785" y1="212" x2="820" y2="212" stroke="#1e293b" strokeWidth="1.5" />
              <line x1="785" y1="222" x2="820" y2="222" stroke="#1e293b" strokeWidth="1.5" />
              <line x1="785" y1="232" x2="815" y2="232" stroke="#1e293b" strokeWidth="1.5" />
              <rect x="838" y="186" width="48" height="70" fill="#fee2e2" stroke="#991b1b" strokeWidth="1.5" />
              <text x="862" y="206" textAnchor="middle" fill="#991b1b" fontSize="9.5" fontWeight="800">NO</text>
              <text x="862" y="220" textAnchor="middle" fill="#991b1b" fontSize="9.5" fontWeight="800">RUNNING</text>
            </g>

            {/* Overhead Leaking Pipe & Suspended Fluorescent Fixture */}
            <rect x="0" y="42" width="1200" height="16" fill="url(#c1b-pipe)" />
            <rect x="330" y="38" width="16" height="24" fill="#292524" />
            <rect x="854" y="38" width="16" height="24" fill="#292524" />
            <g>
              <line x1="490" y1="0" x2="490" y2="105" stroke="#27272a" strokeWidth="3" />
              <line x1="710" y1="0" x2="710" y2="105" stroke="#27272a" strokeWidth="3" />
              <rect x="465" y="102" width="270" height="18" rx="2" fill="#1e293b" stroke="#090d0c" strokeWidth="2" />
              <rect x="475" y="114" width="250" height="9" fill="#d1fae5" opacity="0.82" />
            </g>

            {/* Checkered School Floor with Specular Wet Puddle */}
            <polygon points="235,415 965,415 1200,675 0,675" fill="url(#c1b-checker)" />
            <g clipPath="url(#c1b-floor-clip)" opacity="0.55">
              {[0, 1, 2, 3, 4, 5].map((r) => (
                <line key={r} x1="0" y1={415 + r * 44} x2="1200" y2={415 + r * 44} stroke="#090d12" strokeWidth="2" />
              ))}
              {[0, 1, 2, 3, 4, 5, 6, 7].map((c) => (
                <line key={c} x1={235 + c * 104} y1="415" x2={c * 171} y2="675" stroke="#090d12" strokeWidth="2" />
              ))}
            </g>
            <ellipse cx="600" cy="585" rx="190" ry="34" fill="#67e8f9" opacity="0.18" stroke="#22d3ee" strokeWidth="1.5" strokeOpacity="0.3" />

            {/* Overturned Metal Folding Chair */}
            <g transform="translate(132, 565) rotate(-18)">
              <line x1="-22" y1="0" x2="26" y2="-28" stroke="#64748b" strokeWidth="4.5" />
              <line x1="-10" y1="14" x2="38" y2="-14" stroke="#64748b" strokeWidth="4.5" />
              <rect x="-28" y="-12" width="38" height="22" rx="3" fill="#475569" stroke="#1e293b" strokeWidth="2" />
              <rect x="20" y="-34" width="30" height="16" rx="3" fill="#475569" stroke="#1e293b" strokeWidth="2" />
            </g>
          </svg>
        );

      case 'CAM_3':
        return (
          <svg
            viewBox="0 0 1200 675"
            preserveAspectRatio="none"
            className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)]"
            aria-hidden="true"
          >
            <defs>
              <pattern id="c3-brick" width="68" height="34" patternUnits="userSpaceOnUse">
                <path d="M0 0 H68 M0 17 H68 M34 0 V17 M0 17 V34 M68 17 V34" stroke="#0a0e0d" strokeWidth="1.5" opacity="0.6" />
                <path d="M0 1.5 H68 M0 18.5 H68" stroke="#ffffff" strokeWidth="0.5" opacity="0.04" />
              </pattern>
              <radialGradient id="c3-bulb" cx="50%" cy="19%" r="58%">
                <stop offset="0%" stopColor="#fef08a" stopOpacity="0.38" />
                <stop offset="50%" stopColor="#fef08a" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#fef08a" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="c3-stain" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#060908" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#060908" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Narrow Gritty Utility Closet Architecture */}
            <rect width="1200" height="675" fill="#131816" />
            <polygon points="0,0 275,98 275,522 0,675" fill="#1d2421" stroke="#090d0c" strokeWidth="3" />
            <polygon points="1200,0 925,98 925,522 1200,675" fill="#1b221f" stroke="#090d0c" strokeWidth="3" />
            <rect x="275" y="98" width="650" height="424" fill="#171e1b" stroke="#090d0c" strokeWidth="3" />
            <rect width="1200" height="525" fill="url(#c3-brick)" />
            <polygon points="275,522 925,522 1200,675 0,675" fill="#101514" />

            {/* Water Stains & Exposed Wall Conduit */}
            <path d="M355 98 Q364 210 354 340 H376 Q368 205 376 98 Z" fill="url(#c3-stain)" />
            <path d="M760 98 Q768 180 758 290 H778 Q770 180 778 98 Z" fill="url(#c3-stain)" />
            <rect x="780" y="0" width="12" height="205" fill="#57534e" stroke="#1c1917" strokeWidth="1.5" />
            <rect x="885" y="0" width="10" height="205" fill="#57534e" stroke="#1c1917" strokeWidth="1.5" />

            {/* Overhead Caged Hanging Bulb + Pull Chain */}
            <line x1="600" y1="0" x2="600" y2="108" stroke="#18181b" strokeWidth="6" />
            <polygon points="572,108 628,108 614,96 586,96" fill="#3f3f46" stroke="#09090b" strokeWidth="2" />
            <circle cx="600" cy="124" r="14" fill="#fef08a" stroke="#71717a" strokeWidth="2.5" />
            <ellipse cx="600" cy="126" rx="18" ry="20" fill="none" stroke="#52525b" strokeWidth="2" />
            <line x1="600" y1="106" x2="600" y2="146" stroke="#52525b" strokeWidth="1.5" />
            <line x1="582" y1="126" x2="618" y2="126" stroke="#52525b" strokeWidth="1.5" />
            <line x1="622" y1="108" x2="622" y2="178" stroke="#a1a1aa" strokeWidth="1.5" strokeDasharray="3 3" />
            <rect x="220" y="0" width="760" height="675" fill="url(#c3-bulb)" />

            {/* Industrial Metal Shelving Unit (Left) with Detailed Janitor Supplies */}
            <g>
              <rect x="135" y="165" width="235" height="405" fill="#23201e" stroke="#0c0a09" strokeWidth="4" />
              {/* Upright steel posts */}
              <rect x="135" y="165" width="12" height="405" fill="#44403c" />
              <rect x="358" y="165" width="12" height="405" fill="#44403c" />
              {/* Shelves */}
              {[255, 365, 475].map((sy) => (
                <rect key={sy} x="145" y={sy} width="215" height="11" fill="#57534e" stroke="#1c1917" strokeWidth="1.5" />
              ))}
              {/* Top Shelf: Bleach Jug, Blue Cleaner Spray, Rolled Towels */}
              <g>
                <rect x="165" y="205" width="38" height="50" rx="4" fill="#e2e8f0" stroke="#475569" strokeWidth="1.5" />
                <rect x="176" y="196" width="14" height="10" rx="2" fill="#dc2626" />
                <rect x="171" y="220" width="26" height="16" fill="#cbd5e1" />
                <line x1="175" y1="226" x2="193" y2="226" stroke="#dc2626" strokeWidth="2.5" />
              </g>
              <g>
                <rect x="222" y="216" width="26" height="39" rx="3" fill="#0284c7" stroke="#0c4a6e" strokeWidth="1.5" />
                <polygon points="228,216 242,216 246,204 224,204" fill="#e2e8f0" />
                <rect x="242" y="206" width="10" height="5" fill="#dc2626" />
              </g>
              <rect x="274" y="214" width="62" height="41" rx="2" fill="#d97706" stroke="#78350f" strokeWidth="2" />
              <text x="305" y="238" textAnchor="middle" fill="#451a03" fontSize="11" fontWeight="800">WIPES</text>

              {/* Middle Shelf: Heavy Floor Wax Gallon + Folded Rags */}
              <g>
                <rect x="165" y="312" width="48" height="53" rx="5" fill="#f59e0b" stroke="#78350f" strokeWidth="2" />
                <rect x="180" y="303" width="16" height="9" fill="#18181b" />
                <rect x="173" y="328" width="32" height="18" fill="#fef3c7" />
                <text x="189" y="340" textAnchor="middle" fill="#78350f" fontSize="9" fontWeight="800">WAX</text>
              </g>
              <rect x="240" y="346" width="64" height="18" rx="3" fill="#64748b" stroke="#1e293b" strokeWidth="1.5" />
              <rect x="246" y="330" width="52" height="16" rx="3" fill="#94a3b8" stroke="#334155" strokeWidth="1.5" />

              {/* Bottom Shelf: Cardboard Supply Box */}
              <rect x="172" y="418" width="155" height="57" fill="#92400e" stroke="#451a03" strokeWidth="2" />
              <line x1="172" y1="436" x2="327" y2="436" stroke="#451a03" strokeWidth="2" />
              <rect x="218" y="442" width="65" height="18" fill="#fef3c7" opacity="0.85" />
              <text x="250" y="455" textAnchor="middle" fill="#451a03" fontSize="10" fontWeight="800">SUPPLIES</text>
            </g>

            {/* Coiled Green Hose Hanging on Back Wall Hook */}
            <g>
              <circle cx="490" cy="245" r="34" fill="none" stroke="#15803d" strokeWidth="8" />
              <circle cx="492" cy="248" r="26" fill="none" stroke="#166534" strokeWidth="7" />
              <rect x="485" y="206" width="10" height="18" rx="2" fill="#71717a" />
            </g>

            {/* Detailed Mop, Push-Broom & Yellow Wringer Bucket */}
            <g>
              {/* Wooden mop handle + string mop head */}
              <line x1="422" y1="210" x2="374" y2="545" stroke="#a16207" strokeWidth="8" strokeLinecap="round" />
              <path d="M360,535 Q374,565 388,535 Q374,572 360,535 Z" fill="#cbd5e1" stroke="#475569" strokeWidth="1.5" />
              {/* Push broom */}
              <line x1="468" y1="235" x2="444" y2="545" stroke="#78350f" strokeWidth="7" strokeLinecap="round" />
              <rect x="415" y="540" width="60" height="14" rx="2" fill="#451a03" />
              <rect x="415" y="553" width="60" height="12" fill="#78716c" />
              {/* Wringer bucket */}
              <rect x="385" y="505" width="82" height="68" rx="6" fill="#ca8a04" stroke="#422006" strokeWidth="3" />
              <rect x="392" y="484" width="44" height="24" rx="2" fill="#a16207" stroke="#422006" strokeWidth="2" />
              <line x1="436" y1="488" x2="460" y2="472" stroke="#94a3b8" strokeWidth="4" />
              <circle cx="397" cy="576" r="5" fill="#18181b" />
              <circle cx="455" cy="576" r="5" fill="#18181b" />
            </g>

            {/* Detailed 240V Circuit Breaker Panel + Warning Label + Clipboard (Right) */}
            <g>
              <rect x="808" y="196" width="154" height="205" rx="4" fill="#334155" stroke="#0f172a" strokeWidth="4" />
              <rect x="820" y="210" width="130" height="176" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
              <rect x="832" y="220" width="106" height="24" fill="#f59e0b" />
              <text x="885" y="237" textAnchor="middle" fill="#0f172a" fontSize="16" fontWeight="800">240V PANEL</text>
              {/* Breaker switches */}
              {[260, 286, 312, 338].map((by) => (
                <g key={by}>
                  <rect x="844" y={by} width="32" height="14" rx="2" fill="#0f172a" />
                  <rect x="854" y={by + 2} width="12" height="10" fill="#cbd5e1" />
                  <rect x="894" y={by} width="32" height="14" rx="2" fill="#0f172a" />
                  <rect x="904" y={by + 2} width="12" height="10" fill="#ef4444" />
                </g>
              ))}
              {/* Wall clipboard */}
              <rect x="748" y="268" width="42" height="58" rx="2" fill="#78350f" stroke="#292524" strokeWidth="2" />
              <rect x="753" y="276" width="32" height="44" fill="#fef3c7" />
              <rect x="761" y="264" width="16" height="7" fill="#94a3b8" />
            </g>

            {/* Wet Floor Stain & Drain */}
            <ellipse cx="640" cy="595" rx="165" ry="30" fill="#67e8f9" opacity="0.16" stroke="#22d3ee" strokeWidth="1" strokeOpacity="0.25" />
          </svg>
        );

      case 'CAM_2A':
        return (
          <svg
            viewBox="0 0 1200 675"
            preserveAspectRatio="none"
            className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)]"
            aria-hidden="true"
          >
            <defs>
              <pattern id="c2a-cinder" width="76" height="38" patternUnits="userSpaceOnUse">
                <path d="M0 0 H76 M0 19 H76 M38 0 V19 M0 19 V38 M76 19 V38" stroke="#080e0c" strokeWidth="1.5" opacity="0.58" />
                <path d="M0 1.5 H76 M0 20.5 H76" stroke="#ffffff" strokeWidth="0.5" opacity="0.04" />
              </pattern>
              <pattern id="c2a-checker" width="60" height="42" patternUnits="userSpaceOnUse">
                <rect width="30" height="21" fill="#232e38" />
                <rect x="30" y="0" width="30" height="21" fill="#141c24" />
                <rect x="0" y="21" width="30" height="21" fill="#141c24" />
                <rect x="30" y="21" width="30" height="21" fill="#232e38" />
              </pattern>
              <clipPath id="c2a-floor-clip">
                <polygon points="380,450 820,450 1200,675 0,675" />
              </clipPath>
              <linearGradient id="c2a-stain" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#050a09" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#050a09" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Perspective West School Corridor */}
            <rect width="1200" height="675" fill="#111a18" />
            <polygon points="0,0 1200,0 820,170 380,170" fill="#0d1413" stroke="#070b0a" strokeWidth="3" />
            <polygon points="0,0 380,170 380,450 0,675" fill="#1b2825" stroke="#090f0e" strokeWidth="4" />
            <polygon points="1200,0 820,170 820,450 1200,675" fill="#182421" stroke="#090f0e" strokeWidth="4" />
            <rect x="380" y="170" width="440" height="280" fill="#0b1110" stroke="#090f0e" strokeWidth="4" />
            <rect width="1200" height="460" fill="url(#c2a-cinder)" />

            {/* Water Stains on Right & Left Walls */}
            <path d="M880 120 Q888 220 878 330 H904 Q894 215 902 120 Z" fill="url(#c2a-stain)" />
            <path d="M295 140 Q302 230 294 340 H314 Q306 225 312 140 Z" fill="url(#c2a-stain)" />

            {/* Distant Double Hallway Doors + Red EXIT Sign */}
            <g>
              <rect x="495" y="210" width="210" height="240" fill="#131c1a" stroke="#283834" strokeWidth="4" />
              <line x1="600" y1="210" x2="600" y2="450" stroke="#283834" strokeWidth="3" />
              <rect x="522" y="242" width="52" height="90" fill="#09100e" stroke="#475569" strokeWidth="2" />
              <rect x="626" y="242" width="52" height="90" fill="#09100e" stroke="#475569" strokeWidth="2" />
              <rect x="564" y="182" width="72" height="20" rx="2" fill="#18181b" stroke="#dc2626" strokeWidth="1.5" />
              <text x="600" y="196" textAnchor="middle" fill="#ef4444" fontSize="13" fontWeight="800">EXIT</text>
            </g>

            {/* Left Wall Row of School Lockers in Perspective */}
            <g>
              <polygon points="36,162 342,248 342,462 36,592" fill="#2c3a40" stroke="#0b1214" strokeWidth="3" />
              {[0, 1, 2, 3, 4].map((idx) => {
                const t = idx / 5;
                const t2 = (idx + 1) / 5;
                const x1 = 44 + t * 290;
                const x2 = 44 + t2 * 290 - 4;
                const top1 = 168 + t * 82;
                const top2 = 168 + t2 * 82;
                const bot1 = 584 - t * 124;
                const bot2 = 584 - t2 * 124;
                return (
                  <g key={idx}>
                    <polygon
                      points={`${x1},${top1} ${x2},${top2} ${x2},${bot2} ${x1},${bot1}`}
                      fill={idx === 2 ? '#1e293b' : '#334155'}
                      stroke="#0f172a"
                      strokeWidth="2"
                    />
                    <line x1={x1 + 8} y1={top1 + 16} x2={x2 - 8} y2={top2 + 16} stroke="#0f172a" strokeWidth="2" />
                    <line x1={x1 + 8} y1={top1 + 24} x2={x2 - 8} y2={top2 + 24} stroke="#0f172a" strokeWidth="2" />
                    <circle cx={x2 - 6} cy={(top2 + bot2) * 0.5} r="2.2" fill="#cbd5e1" />
                  </g>
                );
              })}
            </g>

            {/* Rusted Steam Pipes Running Overhead Along West Wall */}
            <polygon points="0,84 380,192 380,214 0,118" fill="#78350f" stroke="#292524" strokeWidth="2" />
            <polygon points="0,128 380,222 380,238 0,154" fill="#57534e" stroke="#1c1917" strokeWidth="2" />

            {/* Overhead Fluorescent Housing & Tube */}
            <g>
              <rect x="465" y="34" width="270" height="24" rx="2" fill="#1e293b" stroke="#090d0c" strokeWidth="2" />
              <rect x="480" y="44" width="240" height="12" fill="#d1fae5" opacity="0.88" />
            </g>

            {/* Right Wall: School Notice Board + Damp Floor Sign + Fire Extinguisher */}
            <g>
              <polygon points="870,195 1070,152 1070,342 870,355" fill="#452714" stroke="#1c1008" strokeWidth="3.5" />
              <polygon points="878,204 1060,164 1060,332 878,345" fill="#7c5333" />
              {/* Framed Damp Floor Warning */}
              <polygon points="894,218 968,202 968,312 894,322" fill="#fef3c7" stroke="#78350f" strokeWidth="1.5" />
              <text x="931" y="248" textAnchor="middle" fill="#dc2626" fontSize="15" fontWeight="800">DAMP</text>
              <text x="931" y="268" textAnchor="middle" fill="#0f172a" fontSize="13" fontWeight="800">FLOOR</text>
              <polygon points="931,278 916,304 946,300" fill="#f59e0b" stroke="#0f172a" strokeWidth="1" />
              {/* Pinned Announcement Flyer */}
              <polygon points="982,194 1048,180 1048,295 982,306" fill="#e2e8f0" stroke="#475569" strokeWidth="1.5" />
              <text x="1015" y="216" textAnchor="middle" fill="#1e293b" fontSize="11" fontWeight="800">CURFEW</text>
              <line x1="992" y1="232" x2="1038" y2="224" stroke="#475569" strokeWidth="1.5" />
              <line x1="992" y1="248" x2="1038" y2="240" stroke="#475569" strokeWidth="1.5" />
              <line x1="992" y1="264" x2="1032" y2="257" stroke="#475569" strokeWidth="1.5" />

              {/* Wall-Mounted Fire Extinguisher */}
              <rect x="1105" y="290" width="34" height="86" rx="10" fill="#b91c1c" stroke="#450a0a" strokeWidth="2.5" />
              <rect x="1114" y="278" width="16" height="14" fill="#18181b" />
              <path d="M1114,282 Q1095,295 1098,342" fill="none" stroke="#18181b" strokeWidth="4" />
            </g>

            {/* Perspective Checkered Corridor Floor + Reflective Puddle */}
            <polygon points="380,450 820,450 1200,675 0,675" fill="url(#c2a-checker)" />
            <g clipPath="url(#c2a-floor-clip)" opacity="0.55">
              {[0, 1, 2, 3, 4].map((r) => (
                <line key={r} x1="0" y1={450 + r * 45} x2="1200" y2={450 + r * 45} stroke="#090d12" strokeWidth="2" />
              ))}
              {[0, 1, 2, 3, 4, 5].map((c) => (
                <line key={c} x1={380 + c * 88} y1="450" x2={c * 240} y2="675" stroke="#090d12" strokeWidth="2" />
              ))}
            </g>
            <ellipse cx="595" cy="560" rx="195" ry="38" fill="#67e8f9" opacity="0.2" stroke="#22d3ee" strokeWidth="1.5" strokeOpacity="0.3" />
          </svg>
        );

      case 'CAM_2B':
        return (
          <svg
            viewBox="0 0 1200 675"
            preserveAspectRatio="none"
            className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)]"
            aria-hidden="true"
          >
            <defs>
              <pattern id="c2b-cinder" width="76" height="38" patternUnits="userSpaceOnUse">
                <path d="M0 0 H76 M0 19 H76 M38 0 V19 M0 19 V38 M76 19 V38" stroke="#090d0c" strokeWidth="1.6" opacity="0.6" />
                <path d="M0 1.5 H76 M0 20.5 H76" stroke="#ffffff" strokeWidth="0.5" opacity="0.04" />
              </pattern>
              <linearGradient id="c2b-pipe-g" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#292524" />
                <stop offset="35%" stopColor="#78716c" />
                <stop offset="70%" stopColor="#44403c" />
                <stop offset="100%" stopColor="#1c1917" />
              </linearGradient>
              <linearGradient id="c2b-rust" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#451a03" />
                <stop offset="40%" stopColor="#9a3412" />
                <stop offset="75%" stopColor="#7c2d12" />
                <stop offset="100%" stopColor="#291206" />
              </linearGradient>
              <linearGradient id="c2b-stain" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#050807" stopOpacity="0.74" />
                <stop offset="100%" stopColor="#050807" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Boiler Corner Cinderblock Walls */}
            <rect width="1200" height="675" fill="#131817" />
            <rect x="0" y="0" width="760" height="530" fill="#1c2422" stroke="#090d0c" strokeWidth="4" />
            <polygon points="760,0 1200,0 1200,675 760,530" fill="#161e1c" stroke="#090d0c" strokeWidth="4" />
            <rect width="1200" height="535" fill="url(#c2b-cinder)" />
            <polygon points="0,530 760,530 1200,675 0,675" fill="#0f1514" />

            {/* Heavy Moisture Streaks & Water Stains */}
            <path d="M375 0 Q384 190 374 370 T380 530 H412 Q402 350 412 180 T404 0 Z" fill="url(#c2b-stain)" />
            <path d="M585 0 Q595 160 584 310 T592 490 H618 Q608 300 618 150 T610 0 Z" fill="url(#c2b-stain)" />

            {/* Overhead Conduit & Dim Corner Lamp */}
            <rect x="0" y="34" width="760" height="14" fill="#292524" stroke="#0c0a09" strokeWidth="2" />
            <rect x="440" y="28" width="175" height="16" rx="2" fill="#1e293b" stroke="#090d0c" strokeWidth="2" />
            <rect x="454" y="39" width="147" height="7" fill="#bae6fd" opacity="0.72" />

            {/* Industrial Boiler Tank, Bolted Pipes, Pressure Gauge & Valve Wheel */}
            <g>
              <rect x="35" y="135" width="76" height="405" rx="16" fill="#27322f" stroke="#0c1110" strokeWidth="4" />
              <rect x="115" y="0" width="62" height="560" fill="url(#c2b-pipe-g)" stroke="#1c1917" strokeWidth="3.5" />
              <rect x="216" y="0" width="44" height="560" fill="url(#c2b-rust)" stroke="#291206" strokeWidth="3.5" />
              {/* Bolted pipe flanges */}
              {[135, 290, 445].map((fy) => (
                <g key={fy}>
                  <rect x="108" y={fy} width="76" height="14" rx="2" fill="#44403c" stroke="#1c1917" strokeWidth="2" />
                  <rect x="210" y={fy + 16} width="56" height="12" rx="2" fill="#78350f" stroke="#291206" strokeWidth="2" />
                </g>
              ))}
              {/* Brass pressure gauge */}
              <circle cx="238" cy="238" r="34" fill="#cbd5e1" stroke="#451a03" strokeWidth="5" />
              <circle cx="238" cy="238" r="26" fill="#f8fafc" stroke="#64748b" strokeWidth="1.5" />
              <line x1="238" y1="238" x2="256" y2="220" stroke="#dc2626" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="238" cy="238" r="4" fill="#1e293b" />
              {/* Red valve wheel */}
              <circle cx="146" cy="360" r="38" fill="none" stroke="#b91c1c" strokeWidth="8" />
              <line x1="108" y1="360" x2="184" y2="360" stroke="#b91c1c" strokeWidth="5" />
              <line x1="146" y1="322" x2="146" y2="398" stroke="#b91c1c" strokeWidth="5" />
              <circle cx="146" cy="360" r="8" fill="#7f1d1d" />
            </g>

            {/* School Corkboard & Pinned Student Artwork / Announcements on Right Wall */}
            <g>
              <polygon points="805,112 1135,175 1135,382 805,342" fill="#452714" stroke="#1c1008" strokeWidth="4" />
              <polygon points="815,122 1125,182 1125,372 815,334" fill="#785032" />

              <g transform="translate(835, 148) rotate(-3)">
                <rect width="108" height="136" fill="#fef3c7" stroke="#78350f" strokeWidth="2" />
                <circle cx="54" cy="48" r="18" fill="#78350f" />
                <rect x="40" y="68" width="28" height="36" fill="#78350f" />
                <text x="54" y="124" textAnchor="middle" fill="#1e293b" fontSize="13" fontWeight="800">MY DAY!</text>
                <circle cx="54" cy="8" r="3.5" fill="#dc2626" />
              </g>

              <g transform="translate(968, 178) rotate(4)">
                <rect width="102" height="132" fill="#e0f2fe" stroke="#475569" strokeWidth="2" />
                <circle cx="51" cy="46" r="16" fill="#4338ca" />
                <rect x="39" y="64" width="24" height="34" fill="#4338ca" />
                <text x="51" y="118" textAnchor="middle" fill="#1e293b" fontSize="11" fontWeight="800">WYNCE</text>
                <circle cx="51" cy="8" r="3.5" fill="#eab308" />
              </g>
            </g>

            {/* Cast-Iron Floor Drain Grate & Wet Puddle */}
            <g>
              <polygon points="325,584 555,584 595,648 285,648" fill="#090e14" stroke="#475569" strokeWidth="3.5" />
              {[345, 395, 445, 495, 535].map((gx) => (
                <line key={gx} x1={gx} y1="588" x2={gx - 12} y2="644" stroke="#334155" strokeWidth="4" />
              ))}
              <ellipse cx="450" cy="615" rx="195" ry="34" fill="#67e8f9" opacity="0.14" />
            </g>
          </svg>
        );

      case 'CAM_4A':
        return (
          <svg
            viewBox="0 0 1200 675"
            preserveAspectRatio="none"
            className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)]"
            aria-hidden="true"
          >
            <defs>
              <pattern id="c4a-cinder" width="76" height="38" patternUnits="userSpaceOnUse">
                <path d="M0 0 H76 M0 19 H76 M38 0 V19 M0 19 V38 M76 19 V38" stroke="#080e0c" strokeWidth="1.5" opacity="0.58" />
                <path d="M0 1.5 H76 M0 20.5 H76" stroke="#ffffff" strokeWidth="0.5" opacity="0.04" />
              </pattern>
              <pattern id="c4a-checker" width="60" height="42" patternUnits="userSpaceOnUse">
                <rect width="30" height="21" fill="#242e38" />
                <rect x="30" y="0" width="30" height="21" fill="#141c24" />
                <rect x="0" y="21" width="30" height="21" fill="#141c24" />
                <rect x="30" y="21" width="30" height="21" fill="#242e38" />
              </pattern>
              <clipPath id="c4a-floor-clip">
                <polygon points="380,450 820,450 1200,675 0,675" />
              </clipPath>
              <linearGradient id="c4a-stain" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#050a09" stopOpacity="0.7" />
                <stop offset="100%" stopColor="#050a09" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Perspective East School Corridor */}
            <rect width="1200" height="675" fill="#131b19" />
            <polygon points="0,0 1200,0 820,170 380,170" fill="#0d1413" stroke="#070b0a" strokeWidth="3" />
            <polygon points="0,0 380,170 380,450 0,675" fill="#1d2724" stroke="#090f0e" strokeWidth="4" />
            <polygon points="1200,0 820,170 820,450 1200,675" fill="#1d2724" stroke="#090f0e" strokeWidth="4" />
            <rect x="380" y="170" width="440" height="280" fill="#0b1110" stroke="#090f0e" strokeWidth="4" />
            <rect width="1200" height="460" fill="url(#c4a-cinder)" />

            {/* Red & Cream Wainscoting Trim Stripes */}
            <polygon points="0,330 380,340 380,362 0,365" fill="#991b1b" opacity="0.72" />
            <polygon points="1200,330 820,340 820,362 1200,365" fill="#991b1b" opacity="0.72" />
            <path d="M270 110 Q278 210 268 320 H292 Q284 205 292 110 Z" fill="url(#c4a-stain)" />

            {/* Far End Double School Doors + Clock */}
            <g>
              <rect x="495" y="210" width="210" height="240" fill="#121a18" stroke="#283834" strokeWidth="4" />
              <line x1="600" y1="210" x2="600" y2="450" stroke="#283834" strokeWidth="3" />
              <rect x="522" y="242" width="52" height="90" fill="#080e0c" stroke="#475569" strokeWidth="2" />
              <rect x="626" y="242" width="52" height="90" fill="#080e0c" stroke="#475569" strokeWidth="2" />
              <circle cx="600" cy="186" r="16" fill="#e2e8f0" stroke="#334155" strokeWidth="3" />
              <line x1="600" y1="186" x2="600" y2="176" stroke="#0f172a" strokeWidth="2" />
              <line x1="600" y1="186" x2="608" y2="188" stroke="#0f172a" strokeWidth="2" />
            </g>

            {/* Left Wall: Glass-Fronted School Trophy Display Case in Perspective */}
            <g>
              <polygon points="58,150 296,216 296,422 58,488" fill="#2c1810" stroke="#120905" strokeWidth="4" />
              <polygon points="74,166 282,224 282,410 74,468" fill="#11191a" stroke="#452719" strokeWidth="2" />
              {/* Shelf */}
              <polygon points="74,316 282,318 282,326 74,328" fill="#5c3622" />
              {/* Brass / Gold School Trophies */}
              {[118, 175, 232].map((tx, idx) => (
                <g key={tx}>
                  <rect x={tx - 10} y={292 + idx * 2} width="20" height="22" fill="#78350f" />
                  <polygon
                    points={`${tx - 14},${262 + idx * 2} ${tx + 14},${262 + idx * 2} ${tx + 8},${288 + idx * 2} ${tx - 8},${288 + idx * 2}`}
                    fill="#eab308"
                    stroke="#854d0e"
                    strokeWidth="1.5"
                  />
                </g>
              ))}
              {/* Framed Championship Pennant on Lower Shelf */}
              <polygon points="105,365 250,350 250,398 105,425" fill="#991b1b" stroke="#fde047" strokeWidth="1.5" />
              {/* Glass reflection sheen */}
              <polygon points="88,175 150,192 115,448 80,458" fill="#ffffff" opacity="0.08" />
            </g>

            {/* Right Wall: Framed Rules Poster & Pinned School Announcements */}
            <g>
              <polygon points="850,158 1095,122 1095,335 850,342" fill="#451a03" stroke="#1e0b02" strokeWidth="4" />
              <polygon points="862,168 1084,134 1084,324 862,332" fill="#fef3c7" opacity="0.88" />
              <text x="973" y="192" textAnchor="middle" fill="#7f1d1d" fontSize="20" fontWeight="800">RULES FOR SAFETY</text>
              <text x="973" y="218" textAnchor="middle" fill="#1e293b" fontSize="13" fontWeight="700">1. DO NOT RUN</text>
              <text x="973" y="242" textAnchor="middle" fill="#1e293b" fontSize="13" fontWeight="700">2. DO NOT YELL</text>
              <text x="973" y="266" textAnchor="middle" fill="#1e293b" fontSize="13" fontWeight="700">3. STAY IN OFFICE</text>
              <text x="973" y="290" textAnchor="middle" fill="#991b1b" fontSize="13" fontWeight="800">4. WATCH DEMERITS</text>
            </g>

            {/* Overhead Conduit & Fluorescent Housing */}
            <rect x="465" y="34" width="270" height="24" rx="2" fill="#1e293b" stroke="#090d0c" strokeWidth="2" />
            <rect x="480" y="44" width="240" height="12" fill="#fef9c3" opacity="0.86" />

            {/* Perspective Checkered Corridor Floor + Water Trail */}
            <polygon points="380,450 820,450 1200,675 0,675" fill="url(#c4a-checker)" />
            <g clipPath="url(#c4a-floor-clip)" opacity="0.55">
              {[0, 1, 2, 3, 4].map((r) => (
                <line key={r} x1="0" y1={450 + r * 45} x2="1200" y2={450 + r * 45} stroke="#090d12" strokeWidth="2" />
              ))}
              {[0, 1, 2, 3, 4, 5].map((c) => (
                <line key={c} x1={380 + c * 88} y1="450" x2={c * 240} y2="675" stroke="#090d12" strokeWidth="2" />
              ))}
            </g>
            <ellipse cx="620" cy="565" rx="145" ry="42" fill="#67e8f9" opacity="0.18" stroke="#22d3ee" strokeWidth="1.5" strokeOpacity="0.28" />
          </svg>
        );

      case 'CAM_4B':
        return (
          <svg
            viewBox="0 0 1200 675"
            preserveAspectRatio="none"
            className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)]"
            aria-hidden="true"
          >
            <defs>
              <pattern id="c4b-cinder" width="76" height="38" patternUnits="userSpaceOnUse">
                <path d="M0 0 H76 M0 19 H76 M38 0 V19 M0 19 V38 M76 19 V38" stroke="#080e0c" strokeWidth="1.6" opacity="0.6" />
                <path d="M0 1.5 H76 M0 20.5 H76" stroke="#ffffff" strokeWidth="0.5" opacity="0.04" />
              </pattern>
              <linearGradient id="c4b-stain" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#050807" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#050807" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="c4b-pipe" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#292524" />
                <stop offset="38%" stopColor="#a8a29e" />
                <stop offset="72%" stopColor="#57534e" />
                <stop offset="100%" stopColor="#1c1917" />
              </linearGradient>
            </defs>

            {/* Storage Corner Cinderblock Walls */}
            <rect width="1200" height="675" fill="#131817" />
            <rect x="0" y="0" width="800" height="525" fill="#1d2321" stroke="#090d0c" strokeWidth="4" />
            <polygon points="800,0 1200,0 1200,675 800,525" fill="#161c1a" stroke="#090d0c" strokeWidth="4" />
            <rect width="1200" height="530" fill="url(#c4b-cinder)" />
            <polygon points="0,525 800,525 1200,675 0,675" fill="#0f1413" />

            {/* Overhead Pipes & Fluorescent Light */}
            <rect x="0" y="42" width="800" height="16" fill="url(#c4b-pipe)" />
            <rect x="330" y="34" width="230" height="20" rx="2" fill="#1e293b" stroke="#090d0c" strokeWidth="2" />
            <rect x="346" y="44" width="198" height="9" fill="#fef3c7" opacity="0.78" />

            {/* Water Stains & Cracked Wall Plaster */}
            <path d="M180 0 Q188 150 178 300 H205 Q196 145 204 0 Z" fill="url(#c4b-stain)" />
            <path d="M680 0 Q690 190 678 390 H706 Q696 185 706 0 Z" fill="url(#c4b-stain)" />

            {/* Stacked Wooden Supply Crates with Planks & Stenciling (Left) */}
            <g>
              <rect x="85" y="452" width="248" height="64" fill="#6b3410" stroke="#361805" strokeWidth="3.5" />
              <line x1="85" y1="484" x2="333" y2="484" stroke="#361805" strokeWidth="2" />
              <rect x="92" y="452" width="14" height="64" fill="#522609" stroke="#361805" strokeWidth="1.5" />
              <rect x="312" y="452" width="14" height="64" fill="#522609" stroke="#361805" strokeWidth="1.5" />

              <rect x="102" y="390" width="216" height="62" fill="#854214" stroke="#361805" strokeWidth="3.5" />
              <line x1="102" y1="421" x2="318" y2="421" stroke="#361805" strokeWidth="2" />

              <rect x="115" y="328" width="194" height="62" fill="#9a4f18" stroke="#361805" strokeWidth="3.5" />
              <line x1="115" y1="359" x2="309" y2="359" stroke="#361805" strokeWidth="2" />
              <text x="212" y="365" textAnchor="middle" fill="#fef3c7" fontSize="16" fontWeight="800">
                MR. WYNCE&apos;S SCHOOL
              </text>
            </g>

            {/* Archive Boxes & Stacked Folding Chairs Behind Crates */}
            <g>
              <rect x="345" y="444" width="110" height="80" fill="#78512b" stroke="#3f2711" strokeWidth="3" />
              <rect x="366" y="468" width="68" height="22" fill="#fef3c7" opacity="0.85" />
              <text x="400" y="483" textAnchor="middle" fill="#451a03" fontSize="11" fontWeight="800">1993 FILES</text>
              {/* Leaning folding chair */}
              <line x1="474" y1="382" x2="462" y2="524" stroke="#64748b" strokeWidth="5" />
              <line x1="518" y1="382" x2="528" y2="524" stroke="#64748b" strokeWidth="5" />
              <rect x="470" y="392" width="48" height="26" rx="2" fill="#475569" stroke="#1e293b" strokeWidth="2" />
            </g>

            {/* Right Wall Metal AV Cart / CRT Monitor & Storage Crate */}
            <g>
              <rect x="855" y="352" width="228" height="202" fill="#334155" stroke="#0f172a" strokeWidth="4" />
              <rect x="866" y="365" width="206" height="12" fill="#475569" />
              <rect x="866" y="458" width="206" height="12" fill="#475569" />
              {/* Dusty CRT TV sitting on AV cart */}
              <rect x="895" y="254" width="136" height="98" rx="6" fill="#27272a" stroke="#09090b" strokeWidth="4" />
              <rect x="910" y="268" width="106" height="70" rx="3" fill="#091311" stroke="#3f3f46" strokeWidth="2" />
              {/* Traffic cone on lower shelf */}
              <polygon points="945,456 975,456 965,402 955,402" fill="#ea580c" stroke="#7c2d12" strokeWidth="1.5" />
              <rect x="938" y="452" width="44" height="7" fill="#ea580c" />
            </g>

            {/* Weathered "EMPLOYEE ONLY" Sign & School Clipboard */}
            <g transform="rotate(2 610 176)">
              <rect x="492" y="132" width="236" height="84" rx="3" fill="#cbd5e1" opacity="0.88" stroke="#475569" strokeWidth="3.5" />
              <circle cx="506" cy="146" r="3.5" fill="#334155" />
              <circle cx="714" cy="146" r="3.5" fill="#334155" />
              <text x="610" y="176" textAnchor="middle" fill="#b91c1c" fontSize="25" fontWeight="800">
                EMPLOYEE ONLY
              </text>
              <text x="610" y="200" textAnchor="middle" fill="#1e293b" fontSize="13" fontWeight="700">
                AUTHORIZED STAFF
              </text>
            </g>

            {/* Damp Corner Puddle */}
            <ellipse cx="640" cy="605" rx="195" ry="34" fill="#67e8f9" opacity="0.18" stroke="#22d3ee" strokeWidth="1.5" strokeOpacity="0.26" />
          </svg>
        );

      case 'CAM_5':
        return (
          <svg
            viewBox="0 0 1200 675"
            preserveAspectRatio="none"
            className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)]"
            aria-hidden="true"
          >
            <defs>
              <clipPath id="keele-left-wall">
                <polygon points="0,0 185,95 185,435 0,595" />
              </clipPath>
              <clipPath id="keele-right-wall">
                <polygon points="1200,0 1015,95 1015,435 1200,595" />
              </clipPath>
              <clipPath id="keele-whiteboard">
                <rect x="282" y="127" width="636" height="231" />
              </clipPath>
              <clipPath id="keele-floor">
                <polygon points="185,435 1015,435 1200,675 0,675" />
              </clipPath>
              <clipPath id="keele-chair-back">
                <rect x="-30" y="-34" width="60" height="42" rx="8" />
              </clipPath>

              {/* Gritty low-fi CCTV dithered pixel grain & noisy plaster textures */}
              <filter id="keele-grit" x="0%" y="0%" width="100%" height="100%">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.72"
                  numOctaves="3"
                  seed="11"
                  result="noise"
                />
                <feColorMatrix type="saturate" values="0" in="noise" result="mono" />
                <feComponentTransfer in="mono" result="dither">
                  <feFuncR type="discrete" tableValues="0 0.25 0.55 0.85 1" />
                  <feFuncG type="discrete" tableValues="0 0.25 0.55 0.85 1" />
                  <feFuncB type="discrete" tableValues="0 0.25 0.55 0.85 1" />
                  <feFuncA type="table" tableValues="0.22 0.22" />
                </feComponentTransfer>
              </filter>

              <pattern id="keele-dither" width="4" height="4" patternUnits="userSpaceOnUse">
                <rect x="0" y="0" width="2" height="2" fill="#0f172a" opacity="0.065" />
                <rect x="2" y="2" width="2" height="2" fill="#0f172a" opacity="0.065" />
                <rect x="2" y="0" width="2" height="2" fill="#ffffff" opacity="0.035" />
              </pattern>

              <pattern id="keele-cinder" width="76" height="38" patternUnits="userSpaceOnUse">
                <path
                  d="M0 0 H76 M0 19 H76 M38 0 V19 M0 19 V38 M76 19 V38"
                  stroke="#64748b"
                  strokeWidth="1.4"
                  opacity="0.24"
                />
                <path
                  d="M0 1.5 H76 M0 20.5 H76"
                  stroke="#ffffff"
                  strokeWidth="0.8"
                  opacity="0.35"
                />
              </pattern>

              <pattern id="keele-checker" width="64" height="44" patternUnits="userSpaceOnUse">
                <rect width="32" height="22" fill="#e2e8f0" />
                <rect x="32" y="0" width="32" height="22" fill="#c7d0db" />
                <rect x="0" y="22" width="32" height="22" fill="#c7d0db" />
                <rect x="32" y="22" width="32" height="22" fill="#e2e8f0" />
                <path d="M0 0 H64 M0 22 H64 M32 0 V44 M0 0 V44" stroke="#64748b" strokeWidth="1" opacity="0.32" />
              </pattern>

              <pattern id="keele-scanlines" width="1200" height="6" patternUnits="userSpaceOnUse">
                <rect x="0" y="0" width="1200" height="2.5" fill="#020617" opacity="0.16" />
                <rect x="0" y="2.5" width="1200" height="3.5" fill="transparent" />
              </pattern>

              <linearGradient id="keele-wall-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#cfd7df" />
                <stop offset="28%" stopColor="#edf1f5" />
                <stop offset="78%" stopColor="#dfe5ec" />
                <stop offset="100%" stopColor="#b8c1cb" />
              </linearGradient>

              <linearGradient id="keele-stain" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#475569" stopOpacity="0.46" />
                <stop offset="45%" stopColor="#78716c" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#78716c" stopOpacity="0" />
              </linearGradient>

              <linearGradient id="keele-yellow-age" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#a16207" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#a16207" stopOpacity="0" />
              </linearGradient>

              <linearGradient id="keele-fluro-beam" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.42" />
                <stop offset="55%" stopColor="#f8fafc" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#f8fafc" stopOpacity="0" />
              </linearGradient>

              <radialGradient id="keele-corner-vignette" cx="50%" cy="46%" r="64%">
                <stop offset="0%" stopColor="#000000" stopOpacity="0" />
                <stop offset="58%" stopColor="#090d12" stopOpacity="0.18" />
                <stop offset="86%" stopColor="#04070a" stopOpacity="0.56" />
                <stop offset="100%" stopColor="#020406" stopOpacity="0.82" />
              </radialGradient>
            </defs>

            {/* Harsh Clinical White Classroom Shell */}
            <rect width="1200" height="675" fill="#d8dfe7" />

            {/* Side Walls, Ceiling & Back Wall in Aged Chalky Whitewashed Concrete */}
            <polygon points="0,0 185,95 185,435 0,595" fill="#cbd3dc" stroke="#64748b" strokeWidth="2.5" />
            <polygon points="1200,0 1015,95 1015,435 1200,595" fill="#cbd3dc" stroke="#64748b" strokeWidth="2.5" />
            <polygon points="0,0 1200,0 1015,95 185,95" fill="#d9e0e7" stroke="#64748b" strokeWidth="2.2" />
            <rect x="185" y="95" width="830" height="340" fill="url(#keele-wall-grad)" stroke="#64748b" strokeWidth="2.5" />

            {/* Gritty Whitewashed Cinderblock / Plaster Texture Across Walls */}
            <rect x="0" y="0" width="1200" height="445" fill="url(#keele-cinder)" />

            {/* Aged Ceiling Acoustic Grid Seams & Exposed Conduit Pipe */}
            {[240, 480, 720, 960].map((cx) => (
              <line
                key={`ceil-seam-${cx}`}
                x1={cx}
                y1="0"
                x2={185 + ((cx - 185) * 830) / 1200}
                y2="95"
                stroke="#64748b"
                strokeWidth="1.2"
                opacity="0.38"
              />
            ))}
            <line x1="92" y1="48" x2="1108" y2="48" stroke="#64748b" strokeWidth="1.2" opacity="0.35" />
            <rect x="0" y="10" width="1200" height="9" fill="#64748b" opacity="0.6" />
            <rect x="0" y="12" width="1200" height="3" fill="#cbd5e1" opacity="0.65" />

            {/* Water-Stained Ceiling & Wall Streaks + Aged Yellowed Edge Grime */}
            <path d="M232 95 Q238 195 229 295 H254 Q246 190 253 95 Z" fill="url(#keele-stain)" />
            <path d="M948 95 Q956 210 946 335 H972 Q962 205 970 95 Z" fill="url(#keele-stain)" />
            <path d="M128 65 Q134 175 126 285 H146 Q140 175 144 74 Z" fill="url(#keele-stain)" />
            <path d="M1052 72 Q1058 185 1050 295 H1072 Q1066 185 1070 65 Z" fill="url(#keele-stain)" />
            <rect x="185" y="95" width="830" height="54" fill="url(#keele-yellow-age)" />

            {/* Hairline Plaster Cracks & Wall Scuffs */}
            <path d="M214 148 L224 178 L216 205 L228 228" fill="none" stroke="#475569" strokeWidth="1.6" opacity="0.55" />
            <path d="M982 142 L972 174 L980 206 L968 236" fill="none" stroke="#475569" strokeWidth="1.6" opacity="0.55" />
            <ellipse cx="220" cy="392" rx="34" ry="22" fill="#64748b" opacity="0.16" />
            <ellipse cx="976" cy="388" rx="38" ry="24" fill="#64748b" opacity="0.18" />

            {/* Scuffed Classroom Baseboard Molding Along Back & Side Walls */}
            <rect x="185" y="405" width="830" height="30" fill="#b4bec9" stroke="#64748b" strokeWidth="1.5" />
            <rect x="185" y="402" width="830" height="5" fill="#94a3b8" />
            <polygon points="0,545 185,405 185,435 0,595" fill="#9ea8b4" stroke="#64748b" strokeWidth="1.5" />
            <polygon points="1200,545 1015,405 1015,435 1200,595" fill="#9ea8b4" stroke="#64748b" strokeWidth="1.5" />

            {/* Harsh Clinical White Fluorescent Ceiling Light Troffers & Glare Cones */}
            <g>
              <polygon points="290,18 550,18 534,62 308,62" fill="#ffffff" stroke="#64748b" strokeWidth="2.5" />
              <line x1="303" y1="33" x2="544" y2="33" stroke="#cbd5e1" strokeWidth="1.5" />
              <line x1="306" y1="47" x2="539" y2="47" stroke="#cbd5e1" strokeWidth="1.5" />
              <polygon points="650,18 910,18 892,62 666,62" fill="#ffffff" stroke="#64748b" strokeWidth="2.5" />
              <line x1="656" y1="33" x2="904" y2="33" stroke="#cbd5e1" strokeWidth="1.5" />
              <line x1="661" y1="47" x2="898" y2="47" stroke="#cbd5e1" strokeWidth="1.5" />
              {/* Downward fluorescent wash */}
              <polygon points="308,62 534,62 620,440 215,440" fill="url(#keele-fluro-beam)" />
              <polygon points="666,62 892,62 985,440 580,440" fill="url(#keele-fluro-beam)" />
            </g>

            {/* Scuffed Checkered / Tiled Clinical Classroom Floor */}
            <polygon points="185,435 1015,435 1200,675 0,675" fill="url(#keele-checker)" stroke="#64748b" strokeWidth="2.5" />
            <g clipPath="url(#keele-floor)">
              {/* Perspective tile grid */}
              {[0, 1, 2, 3, 4, 5].map((r) => {
                const y = 435 + r * 44;
                return (
                  <line key={`f-r-${r}`} x1="0" y1={y} x2="1200" y2={y} stroke="#475569" strokeWidth="1.6" opacity="0.46" />
                );
              })}
              {[0, 1, 2, 3, 4, 5, 6, 7].map((c) => {
                const topX = 185 + c * 118.5;
                const botX = c * 171.4;
                return (
                  <line key={`f-c-${c}`} x1={topX} y1="435" x2={botX} y2="675" stroke="#475569" strokeWidth="1.6" opacity="0.42" />
                );
              })}
              {/* Aged scuffs, yellowed grime & heel drag marks */}
              <path d="M0,435 H1200 V462 H0 Z" fill="#475569" opacity="0.18" />
              <path d="M195,525 Q265,518 320,532 M440,605 Q515,595 570,612 M780,535 Q850,528 920,542" fill="none" stroke="#475569" strokeWidth="4" strokeLinecap="round" opacity="0.22" />
              <ellipse cx="600" cy="565" rx="220" ry="42" fill="#ffffff" opacity="0.22" />
            </g>

            {/* Large Stark White Classroom Whiteboard (Aged & Chalk-Smudged) */}
            <rect x="273" y="118" width="654" height="249" rx="3" fill="#475569" stroke="#334155" strokeWidth="3" />
            <rect x="275" y="120" width="650" height="245" rx="3" fill="#f8fafc" stroke="#64748b" strokeWidth="6" />
            <rect x="282" y="127" width="636" height="231" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />

            {/* Faint Aged Smudges & Yellowed/Scuffed Whiteboard Edges */}
            <g clipPath="url(#keele-whiteboard)" pointerEvents="none">
              <ellipse cx="420" cy="240" rx="135" ry="62" fill="#cbd5e1" opacity="0.22" />
              <ellipse cx="755" cy="235" rx="125" ry="66" fill="#cbd5e1" opacity="0.2" />
              <rect x="282" y="127" width="636" height="16" fill="#94a3b8" opacity="0.16" />
              <rect x="282" y="342" width="636" height="16" fill="#78716c" opacity="0.18" />
              <rect x="282" y="127" width="14" height="231" fill="#78716c" opacity="0.14" />
              <rect x="904" y="127" width="14" height="231" fill="#78716c" opacity="0.14" />
            </g>

            {/* Marker Tray, Markers & Worn Eraser */}
            <rect x="330" y="365" width="540" height="11" rx="2" fill="#cbd5e1" stroke="#475569" strokeWidth="1.8" />
            <rect x="430" y="359" width="32" height="6" rx="2" fill="#2563eb" />
            <rect x="472" y="359" width="32" height="6" rx="2" fill="#dc2626" />
            <rect x="514" y="359" width="32" height="6" rx="2" fill="#0f172a" />
            <rect x="572" y="355" width="46" height="10" rx="2" fill="#334155" />

            {/* Exact Whiteboard Math Equations (Left) */}
            <g fontWeight="700">
              <text x="312" y="168" fill="#1d4ed8" fontSize="25">
                ∫ x² dx = x³/3 + C
              </text>
              <text x="315" y="210" fill="#0f172a" fontSize="24">
                a² + b² = c²
              </text>
              <text x="315" y="252" fill="#0f172a" fontSize="22">
                lim (x→0) sin(x)/x = 1
              </text>
              <text x="318" y="295" fill="#1d4ed8" fontSize="23">
                f&apos;(x) = 3x² - 8x + 5
              </text>
              <text x="320" y="336" fill="#0f172a" fontSize="22">
                Σ n = n(n + 1) / 2
              </text>
            </g>

            {/* Exact Whiteboard Gibberish & Scribbles (Right) */}
            <g fontWeight="700">
              <text x="645" y="170" fill="#dc2626" fontSize="24" transform="rotate(-2 645 170)">
                xk#9!! ÷ glorp = ???
              </text>
              <text x="640" y="214" fill="#0f172a" fontSize="23" transform="rotate(2 640 214)">
                blargl + zzz → 404
              </text>
              <text x="655" y="258" fill="#1d4ed8" fontSize="23" transform="rotate(-3 655 258)">
                qwerty / 0 = NO!!
              </text>
              <text x="645" y="302" fill="#dc2626" fontSize="25" transform="rotate(1.5 645 302)">
                mrrp?? π * @#%?!
              </text>
              {/* Wild Marker Squiggles & Circled Scribble */}
              <path
                d="M640,332 Q660,315 680,334 T720,332 T760,336 T800,326 T845,336"
                fill="none"
                stroke="#0f172a"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <ellipse
                cx="780"
                cy="252"
                rx="88"
                ry="24"
                fill="none"
                stroke="#dc2626"
                strokeWidth="2.5"
                strokeDasharray="6 4"
                transform="rotate(-4 780 252)"
              />
            </g>

            {/* Floor Paint-Style Blood Splatters (placed clear of Keele & Cheong) */}
            <g clipPath="url(#keele-floor)" pointerEvents="none">
              <g transform="translate(278, 598) skewX(-24) scale(1, 0.34)">
                <path
                  d="M-24,-6 L-11,-9 L-16,-22 L-4,-11 L5,-26 L8,-10 L23,-17 L13,-3 L29,4 L11,7 L18,22 L3,11 L-5,24 L-8,9 L-27,13 L-13,2 Z"
                  fill="#7f1d1d"
                  opacity="0.46"
                />
                <path
                  d="M-10,-3 L-3,-10 L6,-4 L12,3 L2,8 L-7,4 Z"
                  fill="#450a0a"
                  opacity="0.54"
                />
                <path d="M24,-18 L34,-27 L28,-13 Z" fill="#7f1d1d" opacity="0.4" />
                <path d="M-32,14 L-45,21 L-29,19 Z" fill="#7f1d1d" opacity="0.38" />
                <path d="M12,24 L17,37 L8,29 Z" fill="#991b1b" opacity="0.38" />
              </g>

              <g transform="translate(838, 616) skewX(20) scale(1, 0.36)">
                <path
                  d="M-19,2 L-7,-6 L-12,-17 L2,-8 L16,-19 L10,-2 L26,2 L11,9 L17,21 L1,10 L-11,18 L-9,6 Z"
                  fill="#7f1d1d"
                  opacity="0.44"
                />
                <path d="M-5,-2 L6,-5 L9,3 L-3,5 Z" fill="#450a0a" opacity="0.52" />
                <path d="M25,-9 L39,-16 L29,-3 Z" fill="#7f1d1d" opacity="0.36" />
                <path d="M-24,-11 L-36,-17 L-21,-15 Z" fill="#991b1b" opacity="0.36" />
              </g>
            </g>

            {/* Left Wall Paint-Style Splatter */}
            <g clipPath="url(#keele-left-wall)" pointerEvents="none">
              <g transform="translate(94, 286) skewY(-10) scale(0.56, 1)">
                <path
                  d="M-22,-14 L-9,-8 L-14,-28 L-2,-11 L9,-31 L8,-10 L26,-19 L13,-2 L30,7 L11,9 L21,25 L5,13 L0,33 L-6,13 L-21,21 L-12,5 L-31,1 Z"
                  fill="#7f1d1d"
                  opacity="0.5"
                />
                <path
                  d="M-8,-5 L3,-9 L10,-1 L5,9 L-6,7 L-10,0 Z"
                  fill="#450a0a"
                  opacity="0.58"
                />
                <path d="M-3,10 L-1,39 L2,39 L3,11 Z" fill="#7f1d1d" opacity="0.48" />
                <path d="M11,8 L12,27 L14,27 L14,8 Z" fill="#7f1d1d" opacity="0.42" />
                <path d="M-26,-23 L-37,-34 L-21,-28 Z" fill="#991b1b" opacity="0.45" />
                <path d="M24,-25 L36,-35 L29,-20 Z" fill="#7f1d1d" opacity="0.44" />
                <path d="M-29,19 L-40,26 L-24,24 Z" fill="#7f1d1d" opacity="0.4" />
              </g>
            </g>

            {/* Right Wall Paint-Style Splatter */}
            <g clipPath="url(#keele-right-wall)" pointerEvents="none">
              <g transform="translate(1102, 244) skewY(12) scale(0.56, 1)">
                <path
                  d="M-28,-8 L-12,-4 L-19,-22 L-4,-8 L11,-25 L9,-5 L27,-12 L14,1 L25,13 L9,8 L14,24 L2,10 L-9,22 L-8,7 L-24,11 L-14,1 Z"
                  fill="#991b1b"
                  opacity="0.48"
                />
                <path
                  d="M-7,-3 L5,-6 L10,2 L2,7 L-6,4 Z"
                  fill="#450a0a"
                  opacity="0.55"
                />
                <path d="M1,9 L0,33 L3,33 L4,9 Z" fill="#7f1d1d" opacity="0.46" />
                <path d="M-13,6 L-14,22 L-11,22 L-10,6 Z" fill="#7f1d1d" opacity="0.4" />
                <path d="M25,-19 L40,-28 L31,-14 Z" fill="#991b1b" opacity="0.42" />
                <path d="M-28,-18 L-41,-25 L-24,-22 Z" fill="#7f1d1d" opacity="0.42" />
              </g>
            </g>

            {/* Whiteboard Lower-Right Corner Paint-Style Smear */}
            <g clipPath="url(#keele-whiteboard)" pointerEvents="none">
              <g transform="translate(884, 342)">
                <path
                  d="M-18,-5 L-7,-4 L-11,-17 L-1,-7 L8,-19 L6,-4 L20,-10 L11,1 L19,11 L6,7 L9,20 L-1,9 L-12,16 L-7,4 L-21,6 Z"
                  fill="#7f1d1d"
                  opacity="0.48"
                />
                <path d="M-5,-2 L4,-4 L7,3 L-2,5 Z" fill="#450a0a" opacity="0.55" />
                <path d="M-21,-13 L-33,-21 L-18,-17 Z" fill="#991b1b" opacity="0.4" />
                <path d="M19,-15 L30,-23 L23,-11 Z" fill="#7f1d1d" opacity="0.4" />
              </g>
            </g>

            {/* Scattered Classroom Chairs — kept completely on the left side so center (Keele), rightward movement lane, and Cheong remain 100% clear */}
            <g transform="translate(182, 444) rotate(-8) scale(0.9)">
              <line x1="-26" y1="22" x2="-30" y2="82" stroke="#475569" strokeWidth="5" strokeLinecap="round" />
              <line x1="26" y1="22" x2="30" y2="82" stroke="#475569" strokeWidth="5" strokeLinecap="round" />
              <line x1="-18" y1="10" x2="-22" y2="68" stroke="#64748b" strokeWidth="4" strokeLinecap="round" />
              <line x1="18" y1="10" x2="22" y2="68" stroke="#64748b" strokeWidth="4" strokeLinecap="round" />
              <polygon points="-28,16 28,16 22,2 -22,2" fill="#d3dce6" stroke="#64748b" strokeWidth="2" />
              <rect x="-30" y="-34" width="60" height="42" rx="8" fill="#dce3eb" stroke="#475569" strokeWidth="3" />
              <rect x="-14" y="-12" width="28" height="6" rx="3" fill="#94a3b8" />
            </g>

            <g transform="translate(328, 438) rotate(11) scale(0.92)">
              <line x1="-26" y1="22" x2="-30" y2="82" stroke="#475569" strokeWidth="5" strokeLinecap="round" />
              <line x1="26" y1="22" x2="30" y2="82" stroke="#475569" strokeWidth="5" strokeLinecap="round" />
              <line x1="-18" y1="10" x2="-22" y2="68" stroke="#64748b" strokeWidth="4" strokeLinecap="round" />
              <line x1="18" y1="10" x2="22" y2="68" stroke="#64748b" strokeWidth="4" strokeLinecap="round" />
              <polygon points="-28,16 28,16 22,2 -22,2" fill="#cbd5e1" stroke="#64748b" strokeWidth="2" />
              <rect x="-30" y="-34" width="60" height="42" rx="8" fill="#d8e0e8" stroke="#475569" strokeWidth="3" />
              <rect x="-14" y="-12" width="28" height="6" rx="3" fill="#94a3b8" />
            </g>

            <g transform="translate(108, 526) rotate(-19) scale(1.06)">
              <line x1="-26" y1="22" x2="-31" y2="86" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
              <line x1="26" y1="22" x2="31" y2="86" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
              <line x1="-18" y1="10" x2="-22" y2="70" stroke="#64748b" strokeWidth="4" strokeLinecap="round" />
              <line x1="18" y1="10" x2="22" y2="70" stroke="#64748b" strokeWidth="4" strokeLinecap="round" />
              <polygon points="-28,16 28,16 22,2 -22,2" fill="#cbd5e1" stroke="#475569" strokeWidth="2" />
              <rect x="-30" y="-34" width="60" height="42" rx="8" fill="#d4dde6" stroke="#334155" strokeWidth="3" />
              <rect x="-14" y="-12" width="28" height="6" rx="3" fill="#94a3b8" />
            </g>

            <g transform="translate(268, 520) rotate(6) scale(1.12)">
              <line x1="-26" y1="22" x2="-31" y2="88" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
              <line x1="26" y1="22" x2="31" y2="88" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
              <line x1="-18" y1="10" x2="-22" y2="72" stroke="#64748b" strokeWidth="4" strokeLinecap="round" />
              <line x1="18" y1="10" x2="22" y2="72" stroke="#64748b" strokeWidth="4" strokeLinecap="round" />
              <polygon points="-28,16 28,16 22,2 -22,2" fill="#cbd5e1" stroke="#475569" strokeWidth="2" />
              <rect x="-30" y="-34" width="60" height="42" rx="8" fill="#d8e0e8" stroke="#334155" strokeWidth="3" />
              <rect x="-14" y="-12" width="28" height="6" rx="3" fill="#94a3b8" />
              <g clipPath="url(#keele-chair-back)" pointerEvents="none">
                <path
                  d="M-21,-22 L-11,-19 L-14,-29 L-6,-20 L2,-27 L-1,-16 L8,-18 L1,-11 L6,-3 L-4,-8 L-7,4 L-10,-8 L-20,-5 L-13,-13 Z"
                  fill="#7f1d1d"
                  opacity="0.52"
                />
                <path d="M-10,-16 L-3,-18 L-1,-12 L-8,-11 Z" fill="#450a0a" opacity="0.58" />
                <path d="M-8,-6 L-8,8 L-6,8 L-5,-6 Z" fill="#7f1d1d" opacity="0.46" />
              </g>
            </g>

            {/* Gritty Dithered Pixel Grain, Thick Horizontal CRT Scanlines & Heavy Corner Vignette Shadows */}
            <rect width="1200" height="675" fill="url(#keele-dither)" pointerEvents="none" />
            <rect width="1200" height="675" filter="url(#keele-grit)" opacity="0.48" pointerEvents="none" />
            <rect width="1200" height="675" fill="url(#keele-scanlines)" pointerEvents="none" />
            <rect width="1200" height="675" fill="url(#keele-corner-vignette)" pointerEvents="none" />
          </svg>
        );
    }
  };

  const renderCam1AForegroundMic = () => (
    <svg
      viewBox="0 0 1200 675"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 w-full h-full"
      aria-hidden="true"
    >
      {/* Classic Silver Microphone Stand Center Front (in front of Mr. Wynce) */}
      <ellipse cx="600" cy="516" rx="26" ry="7" fill="#18181b" stroke="#52525b" strokeWidth="1.5" />
      <line x1="600" y1="340" x2="600" y2="514" stroke="#a1a1aa" strokeWidth="4" />
      <rect x="595" y="420" width="10" height="16" rx="2" fill="#27272a" />
      <ellipse cx="600" cy="334" rx="10" ry="12" fill="#d4d4d8" stroke="#52525b" strokeWidth="2" />
    </svg>
  );

  const renderCam1BForegroundDesks = () => (
    <svg
      viewBox="0 0 1200 675"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 w-full h-full"
      aria-hidden="true"
    >
      {/* Left Cafeteria / Study Table with Realistic School Props */}
      <g>
        {/* Steel table legs */}
        <line x1="190" y1="530" x2="190" y2="612" stroke="#334155" strokeWidth="7" />
        <line x1="435" y1="485" x2="435" y2="556" stroke="#334155" strokeWidth="7" />
        {/* Table top & front edge */}
        <polygon points="145,488 415,448 465,478 185,532" fill="#cbd5e1" stroke="#475569" strokeWidth="2.5" />
        <polygon points="185,532 465,478 465,500 185,556" fill="#991b1b" stroke="#450a0a" strokeWidth="2" />
        {/* Stacked Textbooks & Notebook */}
        <polygon points="235,484 282,476 292,489 245,498" fill="#1d4ed8" stroke="#0f172a" strokeWidth="1.5" />
        <polygon points="242,474 286,467 294,478 250,486" fill="#b91c1c" stroke="#0f172a" strokeWidth="1.5" />
        {/* Lunch tray + milk carton + spilled cup */}
        <polygon points="325,470 375,462 392,475 342,484" fill="#475569" stroke="#1e293b" strokeWidth="1.5" />
        <rect x="345" y="448" width="16" height="22" fill="#f8fafc" stroke="#334155" strokeWidth="1.2" />
        <rect x="345" y="454" width="16" height="6" fill="#38bdf8" />
        <rect x="396" y="468" width="18" height="11" rx="2" fill="#ef4444" transform="rotate(68 405 473)" />
        <line x1="408" y1="472" x2="420" y2="462" stroke="#f8fafc" strokeWidth="2" />
      </g>

      {/* Right Cafeteria / Study Table with Realistic School Props */}
      <g>
        <line x1="765" y1="485" x2="765" y2="556" stroke="#334155" strokeWidth="7" />
        <line x1="1010" y1="530" x2="1010" y2="612" stroke="#334155" strokeWidth="7" />
        <polygon points="785,448 1055,488 1015,532 735,478" fill="#cbd5e1" stroke="#475569" strokeWidth="2.5" />
        <polygon points="735,478 1015,532 1015,556 735,500" fill="#991b1b" stroke="#450a0a" strokeWidth="2" />
        {/* Open binder & scattered papers */}
        <polygon points="825,462 872,469 858,484 812,476" fill="#f8fafc" stroke="#64748b" strokeWidth="1.5" />
        <polygon points="895,475 930,481 922,492 886,486" fill="#fef3c7" stroke="#92400e" strokeWidth="1" />
        {/* Thermos & apple */}
        <rect x="945" y="452" width="16" height="32" rx="3" fill="#0f766e" stroke="#042f2e" strokeWidth="1.5" />
        <rect x="947" y="446" width="12" height="7" rx="1" fill="#cbd5e1" />
      </g>
    </svg>
  );

  const behindDeskAnimatronics =
    cameraId === 'CAM_1B'
      ? animatronics.filter((anim) => anim.id !== 'mr_wynce' && anim.id !== 'mr_ng')
      : animatronics;

  const foregroundAnimatronics =
    cameraId === 'CAM_1B'
      ? animatronics.filter((anim) => anim.id === 'mr_wynce' || anim.id === 'mr_ng')
      : [];

  const renderAnimatronic = (anim: AnimatronicState) => {
    const isCam2ANg = cameraId === 'CAM_2A' && anim.id === 'mr_ng';
    const srcOverride =
      cameraId === 'CAM_1B' && anim.id === 'mr_wynce'
        ? '/assets/aistudio/mr_wynce_hallway_520652fd.png'
        : cameraId === 'CAM_1B' && anim.id === 'mr_tai'
        ? '/assets/aistudio/mr_tai_hallway_1bd83986.png'
        : cameraId === 'CAM_1B' && anim.id === 'mr_ng'
        ? '/assets/aistudio/mr_ng_hallway_4f446446.png'
        : cameraId === 'CAM_3' && anim.id === 'mr_ng'
        ? '/assets/aistudio/mr_ng_3_77c8c0a3.png'
        : isCam2ANg
        ? '/assets/aistudio/Gemini_Generated_Image_zigpyzzigpyzzigp_54be036b.png'
        : cameraId === 'CAM_2B' && anim.id === 'mr_ng'
        ? '/assets/aistudio/mr_ng_is_there_bro_c6604d28.png'
        : cameraId === 'CAM_4A' && anim.id === 'mr_tai'
        ? '/assets/aistudio/tai_4a_6b53a9f5.png'
        : cameraId === 'CAM_4A' && anim.id === 'mr_wynce'
        ? '/assets/aistudio/wynce_4a_e76cf61e.png'
        : cameraId === 'CAM_4B' && anim.id === 'mr_tai'
        ? '/assets/aistudio/tai_4b_c32a92ee.png'
        : cameraId === 'CAM_4B' && anim.id === 'mr_wynce'
        ? '/assets/aistudio/wynce_4b_708fedba.png'
        : undefined;

    return (
      <div
        key={anim.id}
        className={`absolute pointer-events-none transition-all duration-500 ${getAnimatronicSlotClass(
          cameraId,
          anim
        )}`}
        style={isCam2ANg ? { transform: 'translateX(7.58%)' } : undefined}
      >
        <AnimatronicSvg
          id={anim.id}
          heatStage={anim.heatStage}
          srcOverride={srcOverride}
          pose={
            cameraId === 'CAM_1A'
              ? 'stage'
              : cameraId === 'CAM_2B' || cameraId === 'CAM_4B'
              ? 'doorway'
              : 'stalking'
          }
          className="h-full w-auto max-w-none"
        />
      </div>
    );
  };

  const renderCheong = () => {
    if (!showCheong) return null;

    if (cameraId === 'CAM_5') {
      return (
        <div className="absolute left-[40%] -translate-x-1/2 bottom-[21%] h-[64%] max-h-[350px] z-10 pointer-events-none">
          <img
            src="/assets/aistudio/cheong_in_keele_room_ab4a3118.png"
            alt="Cheong"
            className="h-full w-auto max-w-none object-contain pointer-events-none select-none"
            style={{
              filter:
                'brightness(0.82) contrast(1.08) saturate(0.86) drop-shadow(0 8px 14px rgba(0, 0, 0, 0.7))',
            }}
          />
        </div>
      );
    }

    if (cameraId === 'CAM_1B' || cameraId === 'CAM_2A' || cameraId === 'CAM_2B') {
      const bottomPeekSlotClass =
        cameraId === 'CAM_1B'
          ? 'left-[59%] bottom-0 h-[58%] z-30'
          : cameraId === 'CAM_2A'
          ? 'left-[37%] bottom-0 h-[60%] z-30'
          : 'left-[34%] bottom-0 h-[58%] z-30';

      return (
        <div
          className={`absolute pointer-events-none flex items-end justify-center ${bottomPeekSlotClass}`}
          style={{ transform: 'translateX(-50%) translateY(20%)' }}
        >
          <img
            src="/assets/aistudio/cheong_2_fixed_8904dc38.png"
            alt="Cheong"
            className="h-full w-auto max-w-none object-contain pointer-events-none select-none"
            style={{
              filter:
                'brightness(0.84) contrast(1.06) drop-shadow(0 8px 14px rgba(0, 0, 0, 0.72))',
            }}
          />
        </div>
      );
    }

    // CAM_1A, CAM_3, CAM_4A, CAM_4B: upside-down ceiling attachment positioned clear of all animatronics
    const ceilingSlotClass =
      cameraId === 'CAM_1A'
        ? 'left-[35%] -translate-x-1/2 -top-[1%] h-[38%] z-10'
        : cameraId === 'CAM_3'
        ? 'left-[78%] -translate-x-1/2 -top-[1%] h-[44%] z-10'
        : cameraId === 'CAM_4A'
        ? 'left-[49%] -translate-x-1/2 -top-[1%] h-[36%] z-10'
        : 'left-[76%] -translate-x-1/2 -top-[1%] h-[42%] z-10';

    return (
      <div className={`absolute pointer-events-none flex items-start justify-center ${ceilingSlotClass}`}>
        <img
          src="/assets/aistudio/cheong_1_f87a010b.png"
          alt="Cheong"
          className="h-full w-auto max-w-none object-contain pointer-events-none select-none"
          style={{
            filter:
              'brightness(0.84) contrast(1.06) drop-shadow(0 8px 14px rgba(0, 0, 0, 0.72))',
          }}
        />
      </div>
    );
  };

  return (
    <div className="relative w-full h-full bg-black overflow-hidden">
      {/* Base 2D Room Architecture */}
      {renderArchitecture()}

      {/* Soft Multi-Stop Room Lighting Wash (keeps room & sprites clearly visible) */}
      <div
        className="pointer-events-none absolute -inset-[2px]"
        style={{ background: lighting.ambientWash }}
      />

      {/* Room-Edge & Corner Ambient Occlusion */}
      <div
        className="pointer-events-none absolute -inset-[2px]"
        style={{
          boxShadow:
            'inset 85px 0 90px -24px rgba(2,6,8,0.68), inset -85px 0 90px -24px rgba(2,6,8,0.68), inset 0 56px 68px -16px rgba(2,6,8,0.62), inset 0 -56px 68px -16px rgba(0,0,0,0.68)',
        }}
      />

      {/* Specular Floor / Stage Bounce Pool */}
      <div
        className="pointer-events-none absolute -inset-[2px] mix-blend-screen"
        style={{ background: lighting.floorBounce }}
      />

      {/* Night 3 & Custom Night 7: Funtime Ng sitting in front of the CAM 3 grey supply shelf */}
      {cameraId === 'CAM_3' && (night === 3 || night === 7) && showFuntimeNg && (
        <div
          className="absolute left-[22%] -translate-x-1/2 -bottom-[8%] h-[66%] aspect-square z-10 pointer-events-none select-none"
        >
          <img
            src="/assets/aistudio/funtime_ng_4a851363.png"
            alt="Funtime Ng"
            className="w-full h-full object-contain pointer-events-none select-none"
            style={{
              filter:
                'brightness(0.58) contrast(1.14) saturate(0.74) sepia(0.18) hue-rotate(-6deg) drop-shadow(-10px 10px 16px rgba(0, 0, 0, 0.88))',
            }}
          />
          {/* Directional CAM 3 overhead-bulb & corner shadow shading masked to sprite silhouette */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(125deg, rgba(254, 240, 138, 0.10) 0%, rgba(16, 22, 18, 0.22) 48%, rgba(2, 6, 6, 0.62) 100%)',
              WebkitMaskImage: 'url(/assets/aistudio/funtime_ng_4a851363.png)',
              maskImage: 'url(/assets/aistudio/funtime_ng_4a851363.png)',
              WebkitMaskSize: 'contain',
              maskSize: 'contain',
              WebkitMaskRepeat: 'no-repeat',
              maskRepeat: 'no-repeat',
              WebkitMaskPosition: 'center',
              maskPosition: 'center',
            }}
          />
        </div>
      )}

      {/* Room-specific Animatronic Framing (behind CAM 1B desks for non-Wynce) */}
      {behindDeskAnimatronics.map(renderAnimatronic)}

      {/* CAM 1A Foreground Microphone Stand in front of Mr. Wynce */}
      {cameraId === 'CAM_1A' && renderCam1AForegroundMic()}

      {/* CAM 1B Foreground Desks Occluding Characters Standing Behind Them */}
      {cameraId === 'CAM_1B' && renderCam1BForegroundDesks()}

      {/* Mr. Wynce in CAM 1B remains unoccluded in the center aisle */}
      {foregroundAnimatronics.map(renderAnimatronic)}

      {/* Summoned Cheong Overlay */}
      {renderCheong()}
    </div>
  );
};
