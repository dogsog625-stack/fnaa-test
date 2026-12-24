import React from 'react';
import {
  getCameraSpritePose,
  getKeeleCameraPose,
  getKeeleFleeCameraPose,
} from './cameraSpritePoses';
import { Night6Sprite } from './Night6Sprite';
import {
  KEELE_BANG_SPRITE_SRCS,
  KEELE_FLEE_SPRITE_SRC,
  NIGHT6_CAMERAS,
  SHADOW_WYNCE_CAM_014_SRCS,
  type Night6CameraId,
  type Night6KeeleState,
  type Night6ThreatState,
} from './types';

interface Night6CameraRoomSceneProps {
  cameraId: Night6CameraId;
  threats: Night6ThreatState[];
  keele: Night6KeeleState;
  phoneRinging: boolean;
  shadowWynceVariant?: 0 | 1 | null;
  onShadowWyncePosterClick?: () => void;
}

export const Night6CameraRoomScene: React.FC<Night6CameraRoomSceneProps> = ({
  cameraId,
  threats,
  keele,
  phoneRinging,
  shadowWynceVariant = null,
  onShadowWyncePosterClick,
}) => {
  const camMeta =
    NIGHT6_CAMERAS.find((c) => c.id === cameraId) ?? NIGHT6_CAMERAS[0];

  const renderArchitecture = () => {
    switch (cameraId) {
      case 'CAM_011':
        return (
          <svg
            viewBox="0 0 1200 675"
            preserveAspectRatio="none"
            className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)]"
            aria-hidden="true"
          >
            <defs>
              <pattern id="n6-c11-cinder" width="76" height="38" patternUnits="userSpaceOnUse">
                <path
                  d="M0 0 H76 M0 19 H76 M38 0 V19 M0 19 V38 M76 19 V38"
                  stroke="#0b0d11"
                  strokeWidth="1.5"
                  opacity="0.6"
                />
                <path d="M0 1.5 H76 M0 20.5 H76" stroke="#ffffff" strokeWidth="0.6" opacity="0.05" />
              </pattern>
              <linearGradient id="n6-c11-pipe" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2e2119" />
                <stop offset="35%" stopColor="#7c563c" />
                <stop offset="70%" stopColor="#4f3524" />
                <stop offset="100%" stopColor="#1b130e" />
              </linearGradient>
              <linearGradient id="n6-c11-boiler" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#242c2a" />
                <stop offset="35%" stopColor="#4c5c56" />
                <stop offset="72%" stopColor="#313c38" />
                <stop offset="100%" stopColor="#141a18" />
              </linearGradient>
              <radialGradient id="n6-c11-sconce" cx="50%" cy="0%" r="100%">
                <stop offset="0%" stopColor="#fef08a" stopOpacity="0.48" />
                <stop offset="55%" stopColor="#fde68a" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="n6-c11-stain" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#09110d" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#09110d" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Cinderblock Corner Room Shell */}
            <rect width="1200" height="675" fill="#131c19" />
            <polygon points="0,0 1200,0 1200,90 420,90 0,68" fill="#0d1311" stroke="#080a0d" strokeWidth="3" />
            <polygon points="0,68 420,90 420,415 0,485" fill="#1c2a26" stroke="#090c10" strokeWidth="3" />
            <polygon points="420,90 1200,90 1200,520 420,415" fill="#172420" stroke="#090c10" strokeWidth="3" />
            <polygon points="0,485 420,415 1200,520 1200,675 0,675" fill="#121a1d" stroke="#080a0d" strokeWidth="3" />
            <rect width="1200" height="515" fill="url(#n6-c11-cinder)" />

            {/* Subtle Baseboard & Water Stains */}
            <polygon points="0,472 420,404 420,415 0,485" fill="#2c3d38" />
            <polygon points="420,404 1200,506 1200,520 420,415" fill="#253530" />
            <path d="M565 90 Q572 190 564 295 H584 Q576 185 584 90 Z" fill="url(#n6-c11-stain)" />
            <path d="M980 90 Q988 210 978 340 H1002 Q992 205 1000 90 Z" fill="url(#n6-c11-stain)" />

            {/* Overhead Ceiling Pipes */}
            <rect x="280" y="16" width="920" height="16" fill="url(#n6-c11-pipe)" stroke="#080a0d" strokeWidth="1.5" />
            <rect x="520" y="42" width="680" height="12" fill="url(#n6-c11-pipe)" stroke="#080a0d" strokeWidth="1.5" />
            <rect x="440" y="6" width="12" height="44" fill="#523725" stroke="#080a0d" strokeWidth="1.5" />
            <rect x="860" y="6" width="12" height="54" fill="#523725" stroke="#080a0d" strokeWidth="1.5" />

            {/* Baseboard Pipes Connecting to Right Radiator */}
            <polygon points="220,382 420,350 800,398 800,412 420,364 220,396" fill="url(#n6-c11-pipe)" stroke="#080a0d" strokeWidth="1.5" />
            <polygon points="220,402 420,370 780,416 780,428 420,382 220,414" fill="url(#n6-c11-pipe)" stroke="#080a0d" strokeWidth="1.5" />

            {/* Tall Cylindrical Boiler Tank (Far Left) */}
            <g>
              <rect x="48" y="470" width="20" height="42" fill="#232c29" stroke="#080a0d" strokeWidth="2" />
              <rect x="200" y="458" width="20" height="42" fill="#232c29" stroke="#080a0d" strokeWidth="2" />
              <rect x="18" y="68" width="232" height="410" rx="8" fill="url(#n6-c11-boiler)" stroke="#080a0d" strokeWidth="3.5" />
              <ellipse cx="134" cy="68" rx="116" ry="18" fill="#3f4d48" stroke="#080a0d" strokeWidth="3" />
              <rect x="12" y="88" width="244" height="22" rx="3" fill="#543b2a" stroke="#080a0d" strokeWidth="2.5" />
              <rect x="14" y="446" width="240" height="22" rx="3" fill="#463123" stroke="#080a0d" strokeWidth="2.5" />
            </g>

            {/* Wall Sconce & Light Cone over Intercom Phone */}
            <g>
              <polygon points="516,132 456,315 576,315" fill="url(#n6-c11-sconce)" />
              <rect x="502" y="76" width="28" height="58" rx="2" fill="#3d3528" stroke="#080a0d" strokeWidth="2.5" />
              <rect x="506" y="128" width="20" height="7" fill="#fef08a" />
              {/* Wall Phone */}
              <rect x="498" y="210" width="36" height="54" rx="3" fill="#7f1d1d" stroke="#080a0d" strokeWidth="2.5" />
              <rect x="504" y="216" width="12" height="42" rx="2" fill="#991b1b" stroke="#080a0d" strokeWidth="1.5" />
              <rect x="520" y="220" width="9" height="18" fill="#fef3c7" opacity="0.72" />
              <path d="M510 264 Q504 282 514 288 Q524 282 518 264" fill="none" stroke="#181c22" strokeWidth="2.5" />
            </g>

            {/* Square Louvered Wall Vent Grate */}
            <g>
              <rect x="635" y="135" width="112" height="106" fill="#2c3a3e" stroke="#080a0d" strokeWidth="3" />
              <rect x="644" y="144" width="94" height="88" fill="#0c1214" stroke="#475c63" strokeWidth="1.5" />
              {[154, 166, 178, 190, 202, 214, 224].map((ly) => (
                <line key={ly} x1="648" y1={ly} x2="734" y2={ly} stroke="#42555c" strokeWidth="3.5" />
              ))}
            </g>

            {/* Dusty Chalkboard Easel (Axcel Archive Vault) */}
            <g>
              <line x1="355" y1="220" x2="312" y2="440" stroke="#4d311d" strokeWidth="7" />
              <line x1="468" y1="220" x2="504" y2="430" stroke="#4d311d" strokeWidth="7" />
              <rect x="330" y="218" width="155" height="138" fill="#593822" stroke="#0a0c0e" strokeWidth="3.5" />
              <rect x="340" y="228" width="135" height="114" fill="#183326" stroke="#111514" strokeWidth="2" />
              <text x="408" y="255" textAnchor="middle" fill="#fef3c7" fontSize="14" fontWeight="700" opacity="0.78">
                VAULT 11
              </text>
              <line x1="358" y1="276" x2="452" y2="276" stroke="#e2e8f0" strokeWidth="2" opacity="0.48" />
              <line x1="358" y1="296" x2="432" y2="296" stroke="#e2e8f0" strokeWidth="2" opacity="0.4" />
            </g>

            {/* Right Wall Geometric Radiator */}
            <g>
              <polygon points="822,340 1090,382 1090,545 822,482" fill="#323c42" stroke="#080a0d" strokeWidth="3" />
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((idx) => {
                const rx = 836 + idx * 21;
                const ryTop = 352 + idx * 3.1;
                const ryBot = 472 + idx * 5.1;
                return (
                  <rect
                    key={idx}
                    x={rx}
                    y={ryTop}
                    width="12"
                    height={ryBot - ryTop}
                    rx="2"
                    fill="#4b5a63"
                    stroke="#0c0f14"
                    strokeWidth="1.5"
                  />
                );
              })}
              <path d="M1090 420 H1128 V530" fill="none" stroke="#5e402b" strokeWidth="14" strokeLinejoin="round" />
              <path d="M1090 420 H1128 V530" fill="none" stroke="#080a0d" strokeWidth="2.5" strokeLinejoin="round" />
            </g>

            {/* Student Chair (Bottom Left) & Scattered Exam Test Papers */}
            <g>
              <polygon points="205,392 268,425 272,492 205,456" fill="#264359" stroke="#080a0d" strokeWidth="2.5" />
              <polygon points="205,495 310,468 415,496 300,536" fill="#325673" stroke="#080a0d" strokeWidth="2.5" />
              <line x1="210" y1="500" x2="205" y2="592" stroke="#181d24" strokeWidth="6" />
              <line x1="302" y1="536" x2="305" y2="638" stroke="#181d24" strokeWidth="6" />
              <line x1="406" y1="500" x2="424" y2="588" stroke="#181d24" strokeWidth="6" />

              <polygon points="365,542 465,514 510,552 405,586" fill="#e5d7b8" stroke="#1e293b" strokeWidth="1.5" opacity="0.84" />
              <polygon points="485,568 585,542 630,584 522,616" fill="#fef3c7" stroke="#1e293b" strokeWidth="1.5" opacity="0.86" />
              <line x1="510" y1="576" x2="572" y2="562" stroke="#991b1b" strokeWidth="2" />
              <line x1="520" y1="588" x2="582" y2="574" stroke="#1e3a8a" strokeWidth="2" />
            </g>
          </svg>
        );

      case 'CAM_012':
        return (
          <svg
            viewBox="0 0 1200 675"
            preserveAspectRatio="none"
            className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)]"
            aria-hidden="true"
          >
            <defs>
              <pattern id="n6-c12-cinder" width="70" height="35" patternUnits="userSpaceOnUse">
                <path
                  d="M0 0 H70 M0 17.5 H70 M35 0 V17.5 M0 17.5 V35 M70 17.5 V35"
                  stroke="#0a0c10"
                  strokeWidth="1.4"
                  opacity="0.55"
                />
              </pattern>
              <radialGradient id="n6-c12-sconce" cx="50%" cy="0%" r="100%">
                <stop offset="0%" stopColor="#fef08a" stopOpacity="0.52" />
                <stop offset="58%" stopColor="#fde68a" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Tight Corner Relay Closet Walls */}
            <rect width="1200" height="675" fill="#131c1a" />
            <polygon points="0,0 1200,0 1200,45 480,60 0,25" fill="#0d1311" stroke="#080a0d" strokeWidth="3" />
            <polygon points="0,25 480,60 480,450 0,535" fill="#1c2925" stroke="#090c10" strokeWidth="3" />
            <polygon points="480,60 1005,40 1005,530 480,450" fill="#17231f" stroke="#090c10" strokeWidth="3" />
            <polygon points="0,535 480,450 1005,530 1200,675 0,675" fill="#11191b" stroke="#080a0d" strokeWidth="3" />
            <rect width="1005" height="535" fill="url(#n6-c12-cinder)" />

            {/* Baseboard Rail */}
            <polygon points="0,518 480,438 480,450 0,535" fill="#2a3b36" />
            <polygon points="480,438 1005,516 1005,530 480,450" fill="#23332e" />

            {/* Conduit Pipes Along Ceiling & Floor */}
            <path d="M310 52 V24 L850 10 V270" fill="none" stroke="#634530" strokeWidth="10" />
            <path d="M460 398 V475 L1005 562" fill="none" stroke="#4c3525" strokeWidth="8" />

            {/* Wall Sconce Shining Directly Onto Wall Phone */}
            <g>
              <polygon points="312,118 145,425 450,425" fill="url(#n6-c12-sconce)" />
              <rect x="275" y="54" width="74" height="64" rx="2" fill="#3d3528" stroke="#080a0d" strokeWidth="3" />
              <rect x="282" y="112" width="60" height="9" fill="#fef08a" />
              {/* Intercom Phone */}
              <rect x="284" y="226" width="54" height="86" rx="4" fill="#7f1d1d" stroke="#080a0d" strokeWidth="3" />
              <rect x="294" y="236" width="18" height="66" rx="2" fill="#991b1b" stroke="#080a0d" strokeWidth="1.5" />
              <rect x="318" y="244" width="12" height="28" fill="#fef3c7" opacity="0.72" />
              <path d="M303 312 Q295 344 310 356 Q324 344 315 312" fill="none" stroke="#181c22" strokeWidth="3" />
            </g>

            {/* Vertical Power Strip & Hanging Cables */}
            <g>
              <rect x="444" y="310" width="24" height="95" rx="2" fill="#475569" stroke="#080a0d" strokeWidth="2.5" />
              <circle cx="456" cy="324" r="3" fill="#ef4444" />
              <rect x="450" y="338" width="12" height="12" fill="#0b0e12" />
              <rect x="450" y="358" width="12" height="12" fill="#0b0e12" />
              <rect x="450" y="378" width="12" height="12" fill="#0b0e12" />
              <path d="M456 344 C490 435 510 555 585 675" fill="none" stroke="#090c10" strokeWidth="3.5" />
              <path d="M456 364 C475 460 490 565 530 675" fill="none" stroke="#7f1d1d" strokeWidth="2.5" />
            </g>

            {/* Back Wall Louvered Vent Grate */}
            <g>
              <rect x="615" y="96" width="175" height="162" fill="#2c3b3f" stroke="#080a0d" strokeWidth="3.5" />
              <rect x="626" y="108" width="153" height="138" fill="#0c1214" stroke="#475c63" strokeWidth="1.5" />
              {[122, 138, 154, 170, 186, 202, 218, 234].map((ly) => (
                <line key={ly} x1="632" y1={ly} x2="773" y2={ly} stroke="#42555c" strokeWidth="4" />
              ))}
            </g>

            {/* Electrical Breaker Box */}
            <g>
              <rect x="772" y="274" width="112" height="118" rx="2" fill="#324146" stroke="#080a0d" strokeWidth="3" />
              <rect x="782" y="286" width="92" height="94" fill="#212d31" stroke="#080a0d" strokeWidth="1.5" />
              <rect x="795" y="298" width="46" height="16" fill="#eab308" opacity="0.72" />
              <circle cx="856" cy="340" r="5" fill="#991b1b" stroke="#080a0d" strokeWidth="1.5" />
            </g>

            {/* Student Chair + Exam Archive Boxes & Tied Textbook Bundles */}
            <g>
              <polygon points="10,492 98,522 102,605 10,575" fill="#264359" stroke="#080a0d" strokeWidth="2.5" />
              <polygon points="18,602 145,565 245,600 112,642" fill="#325673" stroke="#080a0d" strokeWidth="2.5" />
              <line x1="22" y1="608" x2="18" y2="675" stroke="#181d24" strokeWidth="6" />
              <line x1="115" y1="642" x2="115" y2="675" stroke="#181d24" strokeWidth="6" />

              <polygon points="220,545 340,520 398,542 276,572" fill="#946c46" stroke="#080a0d" strokeWidth="2.5" />
              <polygon points="220,545 276,572 276,638 220,608" fill="#765435" stroke="#080a0d" strokeWidth="2.5" />
              <polygon points="276,572 398,542 398,608 276,638" fill="#543b24" stroke="#080a0d" strokeWidth="2.5" />
              <rect x="425" y="555" width="76" height="44" fill="#1e3a8a" stroke="#080a0d" strokeWidth="2" />
              <line x1="425" y1="570" x2="501" y2="570" stroke="#080a0d" strokeWidth="2" />
              <line x1="425" y1="584" x2="501" y2="584" stroke="#080a0d" strokeWidth="2" />
              <line x1="463" y1="555" x2="463" y2="599" stroke="#fef3c7" strokeWidth="2" />
            </g>

            {/* Slightly Ajar Steel Door (Far Right) */}
            <g>
              <polygon points="945,0 1200,0 1200,675 945,675" fill="#06090b" />
              <polygon points="945,18 990,26 990,562 945,545" fill="#2a383c" stroke="#080a0d" strokeWidth="3" />
              <polygon points="1032,0 1200,0 1200,675 1032,675" fill="#34464b" stroke="#080a0d" strokeWidth="3.5" />
              <line x1="1062" y1="528" x2="1152" y2="518" stroke="#9ca3af" strokeWidth="10" strokeLinecap="round" />
              <circle cx="1076" cy="574" r="14" fill="#232f33" stroke="#080a0d" strokeWidth="2" />
            </g>
          </svg>
        );

      case 'CAM_013':
        return (
          <svg
            viewBox="0 0 1200 675"
            preserveAspectRatio="none"
            className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)]"
            aria-hidden="true"
          >
            <defs>
              <pattern id="n6-c13-cinder" width="74" height="37" patternUnits="userSpaceOnUse">
                <path
                  d="M0 0 H74 M0 18.5 H74 M37 0 V18.5 M0 18.5 V37 M74 18.5 V37"
                  stroke="#0a0c10"
                  strokeWidth="1.4"
                  opacity="0.58"
                />
              </pattern>
              <radialGradient id="n6-c13-sconce" cx="50%" cy="0%" r="100%">
                <stop offset="0%" stopColor="#fef08a" stopOpacity="0.48" />
                <stop offset="55%" stopColor="#fde68a" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Perspective Utility Room */}
            <rect width="1200" height="675" fill="#131c19" />
            <polygon points="0,0 1200,0 920,108 265,108" fill="#0d1311" stroke="#080a0d" strokeWidth="3" />
            <polygon points="0,0 265,108 265,418 0,552" fill="#1c2a26" stroke="#090c10" strokeWidth="3" />
            <polygon points="1200,0 920,108 920,418 1200,592" fill="#192521" stroke="#090c10" strokeWidth="3" />
            <rect x="265" y="108" width="655" height="310" fill="#16211e" stroke="#090c10" strokeWidth="3" />
            <rect width="1200" height="445" fill="url(#n6-c13-cinder)" />
            <polygon points="265,418 920,418 1200,592 1200,675 0,675 0,552" fill="#11191b" stroke="#080a0d" strokeWidth="3" />

            {/* Back-Left Open Dark Doorway */}
            <g>
              <polygon points="48,38 258,108 258,416 48,472" fill="#324146" stroke="#080a0d" strokeWidth="3" />
              <polygon points="72,62 238,118 238,412 72,456" fill="#090d0e" stroke="#080a0d" strokeWidth="2.5" />
            </g>

            {/* Square Louvered Vent Grate + Conduit */}
            <rect x="462" y="108" width="8" height="120" fill="#5e402b" stroke="#080a0d" strokeWidth="1.5" />
            <g>
              <rect x="550" y="92" width="136" height="122" fill="#2c3b3f" stroke="#080a0d" strokeWidth="3" />
              <rect x="560" y="102" width="116" height="102" fill="#0c1214" stroke="#475c63" strokeWidth="1.5" />
              {[114, 128, 142, 156, 170, 184, 198].map((ly) => (
                <line key={ly} x1="565" y1={ly} x2="671" y2={ly} stroke="#42555c" strokeWidth="3.5" />
              ))}
            </g>

            {/* Low Back Archive Shelf with Exam Boxes & Binders */}
            <g>
              <rect x="372" y="305" width="252" height="132" fill="#2c383d" stroke="#080a0d" strokeWidth="3" />
              <rect x="382" y="315" width="232" height="54" fill="#161e21" stroke="#080a0d" strokeWidth="1.5" />
              <rect x="382" y="376" width="232" height="50" fill="#161e21" stroke="#080a0d" strokeWidth="1.5" />
              {/* Exam Boxes on Top of Shelf */}
              <rect x="384" y="258" width="76" height="47" fill="#7c5836" stroke="#080a0d" strokeWidth="2" />
              <rect x="520" y="264" width="78" height="41" fill="#7c5836" stroke="#080a0d" strokeWidth="2" />
              <rect x="524" y="226" width="70" height="38" fill="#946c46" stroke="#080a0d" strokeWidth="2" />
              {/* Binders inside shelves */}
              {[392, 408, 424, 440, 565, 581, 597].map((bx, idx) => (
                <rect
                  key={bx}
                  x={bx}
                  y="325"
                  width="12"
                  height="42"
                  fill={idx % 3 === 0 ? '#7f1d1d' : idx % 3 === 1 ? '#1e3a8a' : '#14532d'}
                  stroke="#080a0d"
                  strokeWidth="1.5"
                />
              ))}
            </g>

            {/* Dusty Chalkboard Easel Beside Back Shelf */}
            <g>
              <line x1="646" y1="228" x2="612" y2="448" stroke="#4d311d" strokeWidth="6" />
              <line x1="744" y1="228" x2="732" y2="452" stroke="#4d311d" strokeWidth="6" />
              <polygon points="628,225 762,236 745,382 612,368" fill="#593822" stroke="#080a0d" strokeWidth="3" />
              <polygon points="638,236 750,246 736,368 624,356" fill="#183326" stroke="#080a0d" strokeWidth="2" />
            </g>

            {/* 3-Drawer Filing Cabinet */}
            <g>
              <polygon points="736,312 835,302 908,325 812,338" fill="#46585e" stroke="#080a0d" strokeWidth="2.5" />
              <polygon points="736,312 812,338 812,482 736,448" fill="#324146" stroke="#080a0d" strokeWidth="2.5" />
              <polygon points="812,338 908,325 908,458 812,482" fill="#232f33" stroke="#080a0d" strokeWidth="2.5" />
              {[345, 392, 438].map((dy, idx) => (
                <g key={dy}>
                  <polygon
                    points={`748,${dy} 802,${dy + 16} 802,${dy + 42} 748,${dy + 26}`}
                    fill="#3a4b50"
                    stroke="#080a0d"
                    strokeWidth="2"
                  />
                  <line
                    x1="768"
                    y1={dy + 14}
                    x2="784"
                    y2={dy + 19}
                    stroke="#ca8a04"
                    strokeWidth="2.5"
                  />
                  {idx === 2 && (
                    <polygon points="738,434 795,452 795,478 738,460" fill="#fef3c7" opacity="0.72" stroke="#080a0d" strokeWidth="1.5" />
                  )}
                </g>
              ))}
            </g>

            {/* Right Wall Sconce + Intercom Phone + Radiator */}
            <g>
              <polygon points="942,135 902,315 982,315" fill="url(#n6-c13-sconce)" />
              <rect x="926" y="74" width="34" height="62" fill="#3d3528" stroke="#080a0d" strokeWidth="2.5" />
              <rect x="932" y="130" width="22" height="7" fill="#fef08a" />
              <rect x="922" y="198" width="38" height="58" fill="#7f1d1d" stroke="#080a0d" strokeWidth="2.5" />
              <rect x="928" y="206" width="14" height="42" fill="#991b1b" stroke="#080a0d" strokeWidth="1.5" />

              <polygon points="872,374 988,436 988,655 872,562" fill="#323c42" stroke="#080a0d" strokeWidth="3" />
              {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
                <polygon
                  key={idx}
                  points={`${882 + idx * 14},${392 + idx * 7} ${892 + idx * 14},${397 + idx * 7} ${892 + idx * 14},${560 + idx * 12} ${882 + idx * 14},${552 + idx * 12}`}
                  fill="#4b5a63"
                  stroke="#0c0f14"
                  strokeWidth="1.5"
                />
              ))}
            </g>

            {/* Tall Metal Shelving Rack (Far Left Foreground) */}
            <g>
              <polygon points="0,125 225,172 225,585 0,675" fill="#182124" stroke="#080a0d" strokeWidth="3" />
              {[180, 295, 412, 530].map((sy, idx) => (
                <g key={sy}>
                  <polygon
                    points={`0,${sy} 225,${sy + 38} 225,${sy + 50} 0,${sy + 14}`}
                    fill="#3a4b52"
                    stroke="#080a0d"
                    strokeWidth="2"
                  />
                  {idx < 3 && (
                    <rect
                      x="28"
                      y={sy - 46 + idx * 4}
                      width="110"
                      height="46"
                      fill="#7c5836"
                      stroke="#080a0d"
                      strokeWidth="2"
                    />
                  )}
                </g>
              ))}
              <rect x="208" y="168" width="16" height="420" fill="#4e626b" stroke="#080a0d" strokeWidth="2" />
            </g>

            {/* Snaking Floor Cables */}
            <path d="M180 485 C390 485 520 515 735 452" fill="none" stroke="#1e293b" strokeWidth="4" />
            <path d="M195 505 C325 545 455 590 482 675" fill="none" stroke="#7f1d1d" strokeWidth="4" />
            <path d="M195 525 C280 578 360 622 395 675" fill="none" stroke="#080a0d" strokeWidth="3.5" />
          </svg>
        );

      case 'CAM_014':
        return (
          <svg
            viewBox="0 0 1200 675"
            preserveAspectRatio="none"
            className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)]"
            aria-hidden="true"
          >
            <defs>
              <pattern id="n6-c14-cinder" width="74" height="37" patternUnits="userSpaceOnUse">
                <path
                  d="M0 0 H74 M0 18.5 H74 M37 0 V18.5 M0 18.5 V37 M74 18.5 V37"
                  stroke="#0a0c10"
                  strokeWidth="1.4"
                  opacity="0.58"
                />
              </pattern>
              <radialGradient id="n6-c14-sconce" cx="50%" cy="0%" r="100%">
                <stop offset="0%" stopColor="#fef08a" stopOpacity="0.52" />
                <stop offset="56%" stopColor="#fde68a" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Perspective Entry Lobby Walls */}
            <rect width="1200" height="675" fill="#131c19" />
            <polygon points="0,0 1200,0 1125,80 658,80" fill="#0d1311" stroke="#080a0d" strokeWidth="3" />
            <polygon points="0,0 658,80 658,382 0,582" fill="#1c2a26" stroke="#090c10" strokeWidth="3" />
            <polygon points="658,80 1125,80 1125,442 658,382" fill="#17231f" stroke="#090c10" strokeWidth="3" />
            <polygon points="1125,80 1200,0 1200,675 1125,442" fill="#131d1a" stroke="#090c10" strokeWidth="3" />
            <polygon points="0,582 658,382 1125,442 1200,675 0,675" fill="#121a1d" stroke="#080a0d" strokeWidth="3" />
            <rect width="1125" height="450" fill="url(#n6-c14-cinder)" />

            {/* Wainscoting Trim */}
            <polygon points="0,564 658,368 658,382 0,582" fill="#2c3d38" />
            <polygon points="658,368 1125,428 1125,442 658,382" fill="#253530" />

            {/* Left Wall Notice Frame + School Rules & Exam Schedule */}
            <g>
              <polygon points="18,162 212,150 212,418 18,468" fill="#593822" stroke="#080a0d" strokeWidth="3.5" />
              <polygon points="28,176 200,166 200,402 28,448" fill="#e5d4b1" stroke="#080a0d" strokeWidth="2" />
              <text x="114" y="226" textAnchor="middle" fill="#991b1b" fontSize="18" fontWeight="800">
                AXCEL CODE
              </text>
              <line x1="48" y1="255" x2="178" y2="246" stroke="#1e293b" strokeWidth="3" />
              <line x1="48" y1="282" x2="178" y2="273" stroke="#1e293b" strokeWidth="2.5" />
              <line x1="48" y1="308" x2="165" y2="299" stroke="#1e293b" strokeWidth="2.5" />

              <polygon points="258,165 390,158 390,348 258,378" fill="#dbe4ec" stroke="#080a0d" strokeWidth="2.5" />
              <text x="324" y="198" textAnchor="middle" fill="#1e3a8a" fontSize="13" fontWeight="800">
                EXAMS 1988
              </text>
              <line x1="274" y1="222" x2="372" y2="216" stroke="#334155" strokeWidth="2" />
              <line x1="274" y1="242" x2="372" y2="236" stroke="#334155" strokeWidth="2" />
              <line x1="274" y1="262" x2="365" y2="256" stroke="#334155" strokeWidth="2" />

              <polygon points="416,144 510,138 510,295 416,315" fill="#d9cbb0" stroke="#080a0d" strokeWidth="2.5" />
              <circle cx="462" cy="215" r="24" fill="none" stroke="#991b1b" strokeWidth="2" />
            </g>

            {/* Back Wall Louvered Vent + Radiator */}
            <g>
              <polygon points="555,146 618,142 618,246 555,260" fill="#2c3b3f" stroke="#080a0d" strokeWidth="3" />
              {[160, 174, 188, 202, 216, 230].map((ly) => (
                <line key={ly} x1="562" y1={ly} x2="611" y2={ly - 5} stroke="#42555c" strokeWidth="3" />
              ))}

              <polygon points="550,322 658,300 658,395 550,425" fill="#323c42" stroke="#080a0d" strokeWidth="3" />
              {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
                <rect
                  key={idx}
                  x={560 + idx * 13}
                  y={326 - idx * 3}
                  width="8"
                  height="86"
                  fill="#4b5a63"
                  stroke="#0c0f14"
                  strokeWidth="1.2"
                />
              ))}
            </g>

            {/* Back Wall Sconce, Intercom Phone, Exit Sign & Steel Door */}
            <g>
              <polygon points="790,126 710,320 870,320" fill="url(#n6-c14-sconce)" />
              <rect x="774" y="64" width="32" height="64" fill="#3d3528" stroke="#080a0d" strokeWidth="2.5" />
              <rect x="780" y="122" width="20" height="7" fill="#fef08a" />
              <rect x="770" y="218" width="38" height="58" fill="#7f1d1d" stroke="#080a0d" strokeWidth="2.5" />
              <rect x="776" y="226" width="14" height="42" fill="#991b1b" stroke="#080a0d" strokeWidth="1.5" />

              {/* Exit Sign */}
              <rect x="818" y="74" width="60" height="22" fill="#143322" stroke="#080a0d" strokeWidth="2" />
              <text x="848" y="90" textAnchor="middle" fill="#4ade80" fontSize="12" fontWeight="800">
                EXIT
              </text>

              {/* Closed Steel Door */}
              <polygon points="878,60 1105,46 1105,436 878,408" fill="#2c3a3e" stroke="#080a0d" strokeWidth="3.5" />
              <polygon points="892,76 1090,64 1090,420 892,396" fill="#3a4c52" stroke="#080a0d" strokeWidth="2" />
              <polygon points="902,262 1082,272 1082,286 902,276" fill="#9ca3af" stroke="#080a0d" strokeWidth="2" />
            </g>

            {/* Stacked Chairs, Trash Bin, Exam Boxes & Overturned Student Desk */}
            <g>
              <polygon points="498,402 605,388 648,405 542,422" fill="#946c46" stroke="#080a0d" strokeWidth="2.5" />
              <polygon points="498,402 542,422 542,475 498,452" fill="#765435" stroke="#080a0d" strokeWidth="2" />
              <polygon points="542,422 648,405 648,458 542,475" fill="#543b24" stroke="#080a0d" strokeWidth="2" />

              {/* Trash Bin */}
              <polygon points="442,428 525,428 512,530 455,530" fill="#2f3c42" stroke="#080a0d" strokeWidth="2.5" />
              <ellipse cx="483" cy="428" rx="42" ry="12" fill="#181f22" stroke="#080a0d" strokeWidth="2.5" />

              {/* Stacked Student Chairs */}
              <polygon points="300,382 396,368 408,452 312,472" fill="#264359" stroke="#080a0d" strokeWidth="2.5" />
              <polygon points="312,472 442,452 510,482 372,510" fill="#325673" stroke="#080a0d" strokeWidth="2.5" />
              <line x1="316" y1="478" x2="310" y2="578" stroke="#181d24" strokeWidth="6" />
              <line x1="376" y1="510" x2="380" y2="612" stroke="#181d24" strokeWidth="6" />
              <line x1="498" y1="484" x2="518" y2="578" stroke="#181d24" strokeWidth="6" />

              {/* Foreground Left Student Chair */}
              <polygon points="240,468 312,510 318,595 240,545" fill="#7f2929" stroke="#080a0d" strokeWidth="2.5" />
              <polygon points="105,605 240,562 325,602 185,655" fill="#993232" stroke="#080a0d" strokeWidth="2.5" />

              {/* Overturned Wooden Desk */}
              <polygon points="695,436 802,402 802,520 695,552" fill="#6b442a" stroke="#080a0d" strokeWidth="3" />
              <line x1="652" y1="422" x2="778" y2="452" stroke="#64748b" strokeWidth="6" />
              <line x1="652" y1="538" x2="778" y2="562" stroke="#64748b" strokeWidth="6" />
              <polygon points="565,546 650,536 672,572 582,584" fill="#fef3c7" stroke="#1e293b" strokeWidth="1.5" opacity="0.82" />
            </g>
          </svg>
        );

      case 'CAM_015':
        return (
          <svg
            viewBox="0 0 1200 675"
            preserveAspectRatio="none"
            className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)]"
            aria-hidden="true"
          >
            <defs>
              <pattern id="n6-c15-cinder" width="76" height="38" patternUnits="userSpaceOnUse">
                <path
                  d="M0 0 H76 M0 19 H76 M38 0 V19 M0 19 V38 M76 19 V38"
                  stroke="#0a0c10"
                  strokeWidth="1.4"
                  opacity="0.58"
                />
              </pattern>
              <radialGradient id="n6-c15-sconce" cx="50%" cy="0%" r="100%">
                <stop offset="0%" stopColor="#fef08a" stopOpacity="0.52" />
                <stop offset="56%" stopColor="#fde68a" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Perspective Basement Review Room */}
            <rect width="1200" height="675" fill="#131c19" />
            <polygon points="0,0 1200,0 1200,45 595,62 0,32" fill="#0d1311" stroke="#080a0d" strokeWidth="3" />
            <polygon points="0,32 595,62 595,388 0,488" fill="#1c2a26" stroke="#090c10" strokeWidth="3" />
            <polygon points="595,62 1200,45 1200,538 595,388" fill="#17231f" stroke="#090c10" strokeWidth="3" />
            <polygon points="0,488 595,388 1200,538 1200,675 0,675" fill="#11191b" stroke="#080a0d" strokeWidth="3" />
            <rect width="1200" height="510" fill="url(#n6-c15-cinder)" />

            {/* Baseboard Rail */}
            <polygon points="0,472 595,374 595,388 0,488" fill="#2c3d38" />
            <polygon points="595,374 1200,522 1200,538 595,388" fill="#253530" />

            {/* Far Left Metal Shelf Edge */}
            <g>
              <polygon points="0,152 118,175 118,620 0,655" fill="#1a2427" stroke="#080a0d" strokeWidth="3" />
              {[210, 325, 442, 558].map((sy) => (
                <polygon
                  key={sy}
                  points={`0,${sy} 118,${sy + 14} 118,${sy + 26} 0,${sy + 12}`}
                  fill="#3a4b52"
                  stroke="#080a0d"
                  strokeWidth="2"
                />
              ))}
              <rect x="8" y="275" width="76" height="52" fill="#7c5836" stroke="#080a0d" strokeWidth="2" />
              <rect x="102" y="172" width="16" height="450" fill="#4e626b" stroke="#080a0d" strokeWidth="2" />
            </g>

            {/* Square Louvered Vent Grate & Radiator */}
            <g>
              <rect x="296" y="128" width="126" height="96" fill="#2c3b3f" stroke="#080a0d" strokeWidth="3" />
              <rect x="306" y="138" width="106" height="76" fill="#0c1214" stroke="#475c63" strokeWidth="1.5" />
              {[150, 164, 178, 192, 206].map((ly) => (
                <line key={ly} x1="312" y1={ly} x2="406" y2={ly} stroke="#42555c" strokeWidth="3.5" />
              ))}

              <polygon points="282,318 484,296 484,412 282,445" fill="#323c42" stroke="#080a0d" strokeWidth="3" />
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((idx) => (
                <rect
                  key={idx}
                  x={292 + idx * 18}
                  y={326 - idx * 2}
                  width="10"
                  height="96"
                  fill="#4b5a63"
                  stroke="#0c0f14"
                  strokeWidth="1.2"
                />
              ))}
            </g>

            {/* Wall Sconce & Intercom Phone */}
            <g>
              <polygon points="528,136 445,326 610,326" fill="url(#n6-c15-sconce)" />
              <rect x="512" y="76" width="32" height="62" fill="#3d3528" stroke="#080a0d" strokeWidth="2.5" />
              <rect x="518" y="132" width="20" height="7" fill="#fef08a" />
              <rect x="510" y="206" width="36" height="54" fill="#7f1d1d" stroke="#080a0d" strokeWidth="2.5" />
              <rect x="516" y="214" width="13" height="38" fill="#991b1b" stroke="#080a0d" strokeWidth="1.5" />
            </g>

            {/* Slightly Ajar Back-Right Doorway */}
            <g>
              <polygon points="635,68 770,56 770,418 635,392" fill="#080b0c" stroke="#2c3d38" strokeWidth="4" />
              <polygon points="642,74 695,70 695,402 642,390" fill="#543621" stroke="#080a0d" strokeWidth="2.5" />
              <line x1="664" y1="248" x2="686" y2="246" stroke="#ca8a04" strokeWidth="5" strokeLinecap="round" />
            </g>
          </svg>
        );

      case 'CAM_016':
        return (
          <svg
            viewBox="0 0 1200 675"
            preserveAspectRatio="none"
            className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)]"
            aria-hidden="true"
          >
            <defs>
              <pattern id="n6-c16-cinder" width="76" height="38" patternUnits="userSpaceOnUse">
                <path
                  d="M0 0 H76 M0 19 H76 M38 0 V19 M0 19 V38 M76 19 V38"
                  stroke="#0a0c10"
                  strokeWidth="1.4"
                  opacity="0.58"
                />
              </pattern>
              <radialGradient id="n6-c16-sconce" cx="50%" cy="0%" r="100%">
                <stop offset="0%" stopColor="#fef08a" stopOpacity="0.52" />
                <stop offset="56%" stopColor="#fde68a" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Long Receding Perspective Corridor */}
            <rect width="1200" height="675" fill="#131c19" />
            <polygon points="0,0 1200,0 800,118 400,118" fill="#0d1311" stroke="#080a0d" strokeWidth="3" />
            <polygon points="0,0 400,118 400,408 0,628" fill="#1c2a26" stroke="#090c10" strokeWidth="3" />
            <polygon points="1200,0 800,118 800,408 1200,628" fill="#17231f" stroke="#090c10" strokeWidth="3" />
            <rect x="400" y="118" width="400" height="290" fill="#151f1d" stroke="#090c10" strokeWidth="3" />
            <rect width="1200" height="430" fill="url(#n6-c16-cinder)" />
            <polygon points="400,408 800,408 1200,628 1200,675 0,675 0,628" fill="#11191b" stroke="#080a0d" strokeWidth="3" />

            {/* Overhead Ceiling Pipes & Thin Fluorescent Strip */}
            <polygon points="240,0 415,52 785,52 960,0" fill="#4f3524" stroke="#080a0d" strokeWidth="2" />
            <rect x="520" y="64" width="160" height="10" fill="#222b2e" stroke="#080a0d" strokeWidth="2" />
            <rect x="530" y="67" width="140" height="5" fill="#fef9c3" opacity="0.9" />

            {/* Left Wall Breaker Box + Sconce + Intercom Phone */}
            <g>
              <rect x="204" y="0" width="10" height="225" fill="#5e402b" stroke="#080a0d" strokeWidth="1.5" />
              <polygon points="185,222 260,226 260,296 185,288" fill="#324146" stroke="#080a0d" strokeWidth="2.5" />

              <polygon points="432,126 392,265 472,265" fill="url(#n6-c16-sconce)" />
              <rect x="422" y="84" width="20" height="44" fill="#3d3528" stroke="#080a0d" strokeWidth="2" />
              <rect x="425" y="124" width="14" height="5" fill="#fef08a" />
              <rect x="420" y="208" width="24" height="38" fill="#7f1d1d" stroke="#080a0d" strokeWidth="2" />
            </g>

            {/* Back Wall Louvered Vent + Radiator */}
            <g>
              <rect x="572" y="160" width="96" height="76" fill="#2c3b3f" stroke="#080a0d" strokeWidth="3" />
              <rect x="580" y="168" width="80" height="60" fill="#0c1214" stroke="#475c63" strokeWidth="1.5" />
              {[178, 190, 202, 214, 224].map((ly) => (
                <line key={ly} x1="585" y1={ly} x2="655" y2={ly} stroke="#42555c" strokeWidth="3" />
              ))}

              <rect x="532" y="290" width="152" height="92" fill="#323c42" stroke="#080a0d" strokeWidth="3" />
              {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((idx) => (
                <rect
                  key={idx}
                  x={540 + idx * 15}
                  y="298"
                  width="9"
                  height="76"
                  fill="#4b5a63"
                  stroke="#0c0f14"
                  strokeWidth="1.2"
                />
              ))}
            </g>

            {/* Right Wall Doorway + Bank of 3 Metal School Lockers + Boxes */}
            <g>
              <polygon points="755,152 802,135 802,415 755,402" fill="#080b0c" stroke="#2c3d38" strokeWidth="3" />

              {/* 3 Perspective Metal Lockers on Right Foreground */}
              <polygon points="815,318 935,288 1135,342 1002,382" fill="#2d4652" stroke="#080a0d" strokeWidth="3" />
              <polygon points="815,318 1002,382 1002,675 815,575" fill="#375663" stroke="#080a0d" strokeWidth="3" />
              <polygon points="1002,382 1135,342 1135,642 1002,675" fill="#223640" stroke="#080a0d" strokeWidth="3" />
              {[0, 1, 2].map((idx) => {
                const x1 = 824 + idx * 58;
                const x2 = x1 + 52;
                const yTop1 = 328 + idx * 20;
                const yTop2 = 328 + (idx + 1) * 20 - 2;
                const yBot1 = 574 + idx * 32;
                const yBot2 = 574 + (idx + 1) * 32 - 3;
                return (
                  <g key={idx}>
                    <polygon
                      points={`${x1},${yTop1} ${x2},${yTop2} ${x2},${yBot2} ${x1},${yBot1}`}
                      fill={idx === 0 ? '#1b2b33' : '#406373'}
                      stroke="#080a0d"
                      strokeWidth="2"
                    />
                    <line x1={x1 + 10} y1={yTop1 + 22} x2={x2 - 10} y2={yTop2 + 22} stroke="#080a0d" strokeWidth="2.5" />
                    <line x1={x1 + 10} y1={yTop1 + 32} x2={x2 - 10} y2={yTop2 + 32} stroke="#080a0d" strokeWidth="2.5" />
                  </g>
                );
              })}

              {/* Stacked Archive Boxes Beside Lockers */}
              <polygon points="995,468 1125,445 1195,472 1068,500" fill="#946c46" stroke="#080a0d" strokeWidth="2.5" />
              <polygon points="995,468 1068,500 1068,572 995,538" fill="#765435" stroke="#080a0d" strokeWidth="2.5" />
              <polygon points="1068,500 1195,472 1195,545 1068,572" fill="#543b24" stroke="#080a0d" strokeWidth="2.5" />
            </g>

            {/* Snaking Cables + Overturned Student Desk & Papers on Corridor Floor */}
            <g>
              <path d="M325 675 C325 510 475 452 755 435" fill="none" stroke="#1e293b" strokeWidth="4" />
              <path d="M355 675 C385 520 535 470 765 452" fill="none" stroke="#7f1d1d" strokeWidth="3.5" />

              <polygon points="562,475 765,442 765,575 562,608" fill="#6b442a" stroke="#080a0d" strokeWidth="3" />
              <line x1="560" y1="472" x2="725" y2="412" stroke="#64748b" strokeWidth="6" />
              <line x1="560" y1="595" x2="725" y2="532" stroke="#64748b" strokeWidth="6" />
              <polygon points="588,582 678,568 708,608 615,622" fill="#e5d7b8" stroke="#1e293b" strokeWidth="1.5" opacity="0.86" />
              <polygon points="712,596 798,582 825,624 736,642" fill="#fef3c7" stroke="#1e293b" strokeWidth="1.5" opacity="0.86" />
            </g>
          </svg>
        );
    }
  };

  const renderThreatSprite = (
    threat: Night6ThreatState,
    pose: ReturnType<typeof getCameraSpritePose>
  ) => {
    const motionClass =
      pose.motion === 'head_snap'
        ? 'animate-n6-head-snap'
        : pose.motion === 'peek_snap'
          ? 'animate-n6-peek-snap'
          : pose.motion === 'ceiling_snap'
            ? 'animate-n6-ceiling-snap'
            : '';

    const isPeekMotion =
      pose.motion === 'peek_snap' || pose.motion === 'ceiling_snap';
    const isTopAnchored = pose.anchorToViewportEdge === 'top';

    return (
      <div
        key={threat.id}
        className={`absolute -translate-x-1/2 pointer-events-none flex justify-center ${
          isTopAnchored ? 'items-start' : 'items-end'
        }`}
        style={{
          left: `${pose.leftPercent}%`,
          ...(isTopAnchored
            ? { top: pose.topCss ?? '-12px' }
            : { bottom: `${pose.bottomPercent}%` }),
          height: `${pose.heightPercent}%`,
          clipPath: pose.clipPath,
          zIndex: pose.zOrder,
        }}
      >
        {pose.closeUpVignette && (
          <div
            className="absolute -inset-x-[18%] -inset-y-[8%] pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse 64% 66% at 50% 42%, rgba(0, 0, 0, 0.72) 0%, rgba(0, 0, 0, 0.34) 54%, transparent 80%)',
            }}
          />
        )}
        {pose.showGroundShadow && (
          <div
            className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-[78%] h-7 rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(0,0,0,0.88) 0%, transparent 72%)',
            }}
          />
        )}
        <div
          className={`h-full flex justify-center ${
            isTopAnchored ? 'items-start' : 'items-end'
          }`}
          style={{
            transformOrigin: isTopAnchored ? 'top center' : 'bottom center',
            transform: `scale(${pose.scale * (pose.flipX ? -1 : 1)}, ${pose.scale}) rotate(${pose.rotateDeg}deg)`,
          }}
        >
          <div
            className={`h-full flex justify-center ${
              isTopAnchored ? 'items-start' : 'items-end'
            } ${motionClass}`}
            style={{
              transformOrigin: isPeekMotion
                ? `${pose.motionOriginX ?? '37.77%'} ${pose.motionOriginY ?? '50%'}`
                : pose.scale >= 1.8
                  ? '50% 64%'
                  : isTopAnchored
                    ? 'top center'
                    : 'bottom center',
              animationDelay:
                pose.motion !== 'none' ? `${pose.motionDelaySec}s` : undefined,
            }}
          >
            <Night6Sprite
              id={threat.id}
              mode="cctv"
              srcOverride={pose.spriteSrc}
              filterOverride={pose.filterOverride}
              className="relative h-full w-auto max-w-none"
            />
          </div>
        </div>
      </div>
    );
  };

  const roomThreats = threats.filter(
    (threat) => !getCameraSpritePose(cameraId, threat.id).anchorToViewportEdge
  );
  const foregroundThreats = threats.filter(
    (threat) => Boolean(getCameraSpritePose(cameraId, threat.id).anchorToViewportEdge)
  );

  const keelePose =
    keele.phase === 'BANGING_VENT' && keele.room === cameraId
      ? getKeeleCameraPose(keele.room)
      : null;
  const keeleFleePose =
    keele.phase === 'FLEEING' && keele.room === cameraId
      ? getKeeleFleeCameraPose(keele.room)
      : null;

  return (
    <div className="relative w-full h-full overflow-hidden bg-black">
      {/* Unified Stage Space Locked 100% x 100% Inside #game-wrapper */}
      <div className="relative w-full h-full">
        {/* Crisp 2D Geometric Vector Room Architecture (Matches Nights 1-5 Style with Extremely Muted Color) */}
        {renderArchitecture()}

        {/* Soft Ambient CCTV Wash */}
        <div
          className="pointer-events-none absolute -inset-[2px]"
          style={{
            background:
              'radial-gradient(ellipse 72% 66% at 50% 42%, rgba(235, 228, 205, 0.1) 0%, rgba(12, 18, 20, 0.16) 58%, rgba(2, 4, 7, 0.56) 100%)',
          }}
        />

        {/* Room-Edge & Corner Ambient Occlusion */}
        <div
          className="pointer-events-none absolute -inset-[2px]"
          style={{
            boxShadow:
              'inset 85px 0 90px -24px rgba(2,4,8,0.68), inset -85px 0 90px -24px rgba(2,4,8,0.68), inset 0 56px 68px -16px rgba(2,4,8,0.62), inset 0 -56px 68px -16px rgba(0,0,0,0.68)',
          }}
        />

        {/* Easter Egg: Clickable Circular Poster next to EXAMS 1988 in CAM_014 */}
        {cameraId === 'CAM_014' && onShadowWyncePosterClick && (
          <button
            type="button"
            onClick={onShadowWyncePosterClick}
            aria-label="Inspect poster"
            className="absolute bg-transparent border-0 p-0 m-0 cursor-pointer pointer-events-auto focus:outline-none z-20"
            style={{
              left: '34.67%',
              top: '20.44%',
              width: '7.83%',
              height: '26.22%',
              clipPath: 'polygon(0% 3.4%, 100% 0%, 100% 88.7%, 0% 100%)',
            }}
          />
        )}

        {/* Wall Phone Ring Visual Pulse Inside Camera Feed */}
        {phoneRinging && (
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10"
            style={{
              left: `${camMeta.phoneSpotX}%`,
              top: `${camMeta.phoneSpotY}%`,
            }}
          >
            <span className="block w-16 h-16 rounded-full border-2 border-amber-100/80 animate-ping" />
            <span className="absolute inset-3 rounded-full bg-amber-100/60 blur-sm" />
          </div>
        )}

        {/* Keele Vent-Banging Sprite (layered in front of vent & behind Cam 011 boxes / Cam 015 Ng) */}
        {keelePose && (
          <div
            className="absolute -translate-x-1/2 pointer-events-none flex items-end justify-center"
            style={{
              left: `${keelePose.leftPercent}%`,
              bottom: `${keelePose.bottomPercent}%`,
              height: `${keelePose.heightPercent}%`,
              zIndex: keelePose.zOrder,
            }}
          >
            <img
              src={KEELE_BANG_SPRITE_SRCS[keele.frame]}
              alt="Keele"
              draggable={false}
              className="relative h-full w-auto max-w-none object-contain pointer-events-none select-none"
              style={{ filter: keelePose.filter }}
            />
          </div>
        )}

        {/* Keele 250ms Fleeing Exit Sprite (pre-blurred asset, exact room exit direction & z-index) */}
        {keeleFleePose && (
          <div
            className="absolute -translate-x-1/2 pointer-events-none flex items-end justify-center"
            style={{
              left: `${keeleFleePose.leftPercent}%`,
              bottom: `${keeleFleePose.bottomPercent}%`,
              height: `${keeleFleePose.heightPercent}%`,
              zIndex: keeleFleePose.zOrder,
            }}
          >
            <img
              src={keeleFleePose.spriteSrc ?? KEELE_FLEE_SPRITE_SRC}
              alt="Keele Fleeing"
              draggable={false}
              className="relative h-full w-auto max-w-none object-contain pointer-events-none select-none"
              style={{
                transform: keeleFleePose.flipX ? 'scaleX(-1)' : 'scaleX(1)',
                filter: keeleFleePose.filter,
              }}
            />
          </div>
        )}

        {/* Cam 011 Foreground Stacked Boxes Layer (anchored cleanly onto concrete floor in front of Keele at zIndex 14) */}
        {cameraId === 'CAM_011' && (
          <svg
            viewBox="0 0 1200 675"
            preserveAspectRatio="none"
            className="pointer-events-none absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)]"
            style={{ zIndex: 14 }}
            aria-hidden="true"
          >
            <g>
              {/* Ground Contact Shadow Under Stacked Boxes Beside Vault 11 Whiteboard */}
              <polygon points="528,494 638,514 680,492 570,474" fill="rgba(0,0,0,0.68)" />

              <polygon points="535,444 638,459 638,512 535,494" fill="#705032" stroke="#0a0c0e" strokeWidth="2.5" />
              <polygon points="535,444 572,428 672,442 638,459" fill="#8f6842" stroke="#0a0c0e" strokeWidth="2" />
              <polygon points="638,459 672,442 672,492 638,512" fill="#523922" stroke="#0a0c0e" strokeWidth="2" />

              <polygon points="540,392 638,404 638,452 540,438" fill="#805b38" stroke="#0a0c0e" strokeWidth="2.5" />
              <polygon points="540,392 575,378 670,389 638,404" fill="#9c734b" stroke="#0a0c0e" strokeWidth="2" />
              <polygon points="638,404 670,389 670,436 638,452" fill="#5b4027" stroke="#0a0c0e" strokeWidth="2" />
              <text x="588" y="428" textAnchor="middle" fill="#fef3c7" fontSize="11" fontWeight="800" opacity="0.88">
                11 ****
              </text>

              {/* Ground Contact Shadow Under Right Floor Box */}
              <polygon points="688,518 798,542 846,518 736,496" fill="rgba(0,0,0,0.68)" />
              <polygon points="695,462 798,480 798,538 695,516" fill="#765435" stroke="#0a0c0e" strokeWidth="2.5" />
              <polygon points="695,462 738,444 838,460 798,480" fill="#946c46" stroke="#0a0c0e" strokeWidth="2" />
              <polygon points="798,480 838,460 838,518 798,538" fill="#543b24" stroke="#0a0c0e" strokeWidth="2" />
            </g>
          </svg>
        )}

        {/* Cam 015 Foreground Table, Chairs & Trash Bin Layer (sits in front of Keele fleeing at zIndex 15, behind Ng/Wynce) */}
        {cameraId === 'CAM_015' && (
          <svg
            viewBox="0 0 1200 675"
            preserveAspectRatio="none"
            className="pointer-events-none absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)]"
            style={{ zIndex: 18 }}
            aria-hidden="true"
          >
            <g>
              {/* Back Chairs */}
              <rect x="652" y="362" width="84" height="58" fill="#264359" stroke="#080a0d" strokeWidth="2.5" />
              <rect x="785" y="346" width="88" height="58" fill="#264359" stroke="#080a0d" strokeWidth="2.5" />

              {/* Rectangular Table */}
              <polygon points="615,412 895,375 1072,418 765,482" fill="#6b472d" stroke="#080a0d" strokeWidth="3" />
              <polygon points="615,412 765,482 765,500 615,428" fill="#4f3320" stroke="#080a0d" strokeWidth="2" />
              <polygon points="765,482 1072,418 1072,436 765,500" fill="#3a2517" stroke="#080a0d" strokeWidth="2" />
              <line x1="630" y1="436" x2="630" y2="575" stroke="#181d24" strokeWidth="7" />
              <line x1="768" y1="500" x2="768" y2="655" stroke="#181d24" strokeWidth="8" />
              <line x1="1048" y1="438" x2="1048" y2="598" stroke="#181d24" strokeWidth="7" />

              {/* Trash Bin */}
              <polygon points="610,492 715,492 700,618 625,618" fill="#2b383d" stroke="#080a0d" strokeWidth="2.5" />
              <ellipse cx="662" cy="492" rx="52" ry="15" fill="#141b1d" stroke="#080a0d" strokeWidth="2.5" />

              {/* Scattered Exam Papers, Folders & Textbooks on Table */}
              <polygon points="738,430 818,418 852,436 772,452" fill="#fef3c7" stroke="#1e293b" strokeWidth="1.5" />
              <polygon points="852,415 928,402 958,418 880,432" fill="#e5d4b1" stroke="#0f172a" strokeWidth="1.5" />
              <polygon points="895,388 972,374 1005,392 925,408" fill="#7f1d1d" stroke="#0f172a" strokeWidth="2" />
              <polygon points="900,378 972,364 1002,380 928,395" fill="#1e3a8a" stroke="#0f172a" strokeWidth="2" />

              {/* Front Chair */}
              <polygon points="845,468 955,455 965,542 855,560" fill="#264359" stroke="#080a0d" strokeWidth="2.5" />
              <polygon points="815,555 942,525 1038,552 905,590" fill="#325673" stroke="#080a0d" strokeWidth="2.5" />
              <line x1="825" y1="562" x2="825" y2="665" stroke="#181d24" strokeWidth="6" />
              <line x1="910" y1="590" x2="910" y2="675" stroke="#181d24" strokeWidth="6" />
              <line x1="1028" y1="556" x2="1032" y2="668" stroke="#181d24" strokeWidth="6" />
            </g>
          </svg>
        )}

        {/* Room-Grounded & Cover-Peeking 2D Teacher PNG Sprites */}
        {roomThreats.map((threat) =>
          renderThreatSprite(threat, getCameraSpritePose(cameraId, threat.id))
        )}
      </div>

      {/* Lens-Close Foreground Sprites Anchored Flush to Bottom of Camera Viewport */}
      {foregroundThreats.map((threat) =>
        renderThreatSprite(threat, getCameraSpritePose(cameraId, threat.id))
      )}

      {/* Easter Egg: Shadow Wynce Foreground Upper-Body Apparition (upfront, right of Tai, slightly overlapping Withered Wynce) */}
      {cameraId === 'CAM_014' && shadowWynceVariant !== null && (
        <div
          className="absolute -translate-x-1/2 pointer-events-none flex items-end justify-center"
          style={{
            left: '70.5%',
            bottom: '-14%',
            height: '92%',
            zIndex: 31,
          }}
        >
          <img
            src={SHADOW_WYNCE_CAM_014_SRCS[shadowWynceVariant]}
            alt="Shadow Wynce"
            draggable={false}
            className="relative h-full w-auto max-w-none object-contain pointer-events-none select-none"
            style={{
              filter:
                'brightness(0.68) contrast(1.22) saturate(0.72) drop-shadow(0 16px 24px rgba(0, 0, 0, 0.96))',
            }}
          />
        </div>
      )}
    </div>
  );
};
