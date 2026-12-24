import React, { useEffect, useState } from 'react';

export const ITS_ME_TAI_SRC = '/assets/aistudio/its_me_tai_4c08f03b.jpg';
export const ITS_ME_WYNCE_SRC = '/assets/aistudio/itsme_wynce_3bb4718f.jpg';
export const ITS_ME_AUDIO_SRC = '/assets/aistudio/FNaF_Sound_Effect_-_It_s_Me_95814c2b.mp3';

type HallucinationBg = 'transparent' | 'black' | 'tai' | 'wynce';

interface TextPlacement {
  style: React.CSSProperties;
  heightPx: number;
}

// Pixel-exact "IT'S ME" bitmap extracted from /assets/aistudio/image_ea642fbc.png (viewBox 644x107, 10 rows)
const ITS_ME_SVG_RUNS: ReadonlyArray<readonly [number, number, number]> = [
  // Row 0
  [1, 0, 53], [75, 0, 97], [216, 0, 10], [289, 0, 42], [343, 0, 10], [462, 0, 22], [539, 0, 20], [568, 0, 75],
  // Row 1
  [22, 1, 10], [75, 1, 10], [118, 1, 10], [162, 1, 10], [216, 1, 10], [278, 1, 10], [332, 1, 21], [474, 1, 10], [539, 1, 10], [580, 1, 10], [633, 1, 10],
  // Row 2
  [22, 2, 10], [118, 2, 10], [216, 2, 10], [278, 2, 10], [343, 2, 10], [474, 2, 21], [528, 2, 21], [580, 2, 10],
  // Row 3
  [22, 3, 10], [118, 3, 10], [216, 3, 10], [278, 3, 10], [474, 3, 21], [528, 3, 21], [580, 3, 10], [611, 3, 10],
  // Row 4
  [22, 4, 10], [118, 4, 10], [289, 4, 31], [474, 4, 10], [496, 4, 10], [517, 4, 10], [539, 4, 10], [580, 4, 41],
  // Row 5
  [22, 5, 10], [118, 5, 10], [321, 5, 21], [474, 5, 10], [496, 5, 10], [517, 5, 10], [539, 5, 10], [580, 5, 10], [611, 5, 10],
  // Row 6
  [22, 6, 10], [118, 6, 10], [343, 6, 10], [474, 6, 10], [506, 6, 10], [539, 6, 10], [580, 6, 10],
  // Row 7
  [22, 7, 10], [118, 7, 10], [278, 7, 10], [343, 7, 10], [474, 7, 10], [506, 7, 10], [539, 7, 10], [580, 7, 10],
  // Row 8
  [22, 8, 10], [118, 8, 10], [278, 8, 21], [343, 8, 10], [474, 8, 10], [539, 8, 10], [580, 8, 10], [633, 8, 10],
  // Row 9
  [1, 9, 53], [97, 9, 54], [278, 9, 10], [300, 9, 42], [462, 9, 33], [528, 9, 31], [568, 9, 75],
];

const ITS_ME_ASPECT = 644 / 107;
const ITS_ME_ROW_HEIGHT = 10.7;

const ItsMePixelWordmark: React.FC<{
  heightPx: number;
  fill?: string;
}> = ({ heightPx, fill = '#ffffff' }) => (
  <svg
    viewBox="0 0 644 107"
    width={Math.round(heightPx * ITS_ME_ASPECT)}
    height={heightPx}
    shapeRendering="crispEdges"
    aria-hidden="true"
    style={{ display: 'block', overflow: 'visible' }}
  >
    {ITS_ME_SVG_RUNS.map(([x, row, w], idx) => (
      <rect
        key={idx}
        x={x}
        y={Number((row * ITS_ME_ROW_HEIGHT).toFixed(2))}
        width={w}
        height={10.8}
        fill={fill}
      />
    ))}
  </svg>
);

// Explicit peripheral anchor zones keeping the central face/office middle completely clear
const PERIPHERAL_PLACEMENTS: readonly TextPlacement[] = [
  // Top-left corner
  {
    style: { top: '5%', left: '3%' },
    heightPx: 86,
  },
  // Top-center high
  {
    style: { top: '3%', left: '50%' },
    heightPx: 88,
  },
  // Top-right corner
  {
    style: { top: '5%', right: '3%' },
    heightPx: 86,
  },
  // Bottom-left corner
  {
    style: { bottom: '6%', left: '3%' },
    heightPx: 86,
  },
  // Bottom-center low
  {
    style: { bottom: '3%', left: '50%' },
    heightPx: 88,
  },
  // Bottom-right corner
  {
    style: { bottom: '6%', right: '3%' },
    heightPx: 86,
  },
  // Upper-left edge
  {
    style: { top: '24%', left: '2%' },
    heightPx: 54,
  },
  // Upper-right edge
  {
    style: { top: '24%', right: '2%' },
    heightPx: 54,
  },
  // Lower-left edge
  {
    style: { bottom: '24%', left: '2%' },
    heightPx: 54,
  },
  // Lower-right edge
  {
    style: { bottom: '24%', right: '2%' },
    heightPx: 54,
  },
];

interface GlitchBar {
  topPct: number;
  heightPx: number;
  opacity: number;
  color: string;
}

interface HallucinationFrame {
  bg: HallucinationBg;
  showText: boolean;
  placementIndex: number;
  jitterX: number;
  jitterY: number;
  rotateDeg: number;
  scale: number;
  imgJitterX: number;
  imgJitterY: number;
  imgScale: number;
  invertBg: boolean;
  scanlineShift: number;
  showGhostCopy: boolean;
  ghostDx: number;
  ghostDy: number;
  bars: GlitchBar[];
}

function pickNextBg(prev: HallucinationBg): HallucinationBg {
  // Strobe frequently back to the live office/camera frame ('transparent') as well as black, Tai, and Wynce
  const roll = Math.random();
  let next: HallucinationBg;
  if (roll < 0.30) {
    next = 'transparent';
  } else if (roll < 0.56) {
    next = 'black';
  } else if (roll < 0.78) {
    next = 'tai';
  } else {
    next = 'wynce';
  }
  // Avoid repeating the exact same background twice in a row for a harsh strobe feel
  if (next === prev) {
    if (prev === 'transparent') return Math.random() < 0.5 ? 'tai' : 'wynce';
    if (prev === 'black') return 'transparent';
    return Math.random() < 0.55 ? 'transparent' : 'black';
  }
  return next;
}

function generateFrame(prevBg: HallucinationBg): HallucinationFrame {
  const bg = pickNextBg(prevBg);
  const placementIndex = Math.floor(Math.random() * PERIPHERAL_PLACEMENTS.length);
  const showText = bg === 'transparent' ? Math.random() < 0.65 : Math.random() < 0.92;
  const barCount = bg === 'transparent' ? Math.floor(Math.random() * 3) : 2 + Math.floor(Math.random() * 5);
  const bars: GlitchBar[] = [];
  for (let i = 0; i < barCount; i++) {
    bars.push({
      topPct: Math.random() * 96,
      heightPx: 2 + Math.floor(Math.random() * 14),
      opacity: bg === 'transparent' ? 0.12 + Math.random() * 0.18 : 0.22 + Math.random() * 0.38,
      color: bg === 'transparent' ? '#ffffff' : Math.random() < 0.22 ? '#000000' : '#ffffff',
    });
  }

  return {
    bg,
    showText,
    placementIndex,
    jitterX: Math.round((Math.random() - 0.5) * 24),
    jitterY: Math.round((Math.random() - 0.5) * 16),
    rotateDeg: Number(((Math.random() - 0.5) * 4.5).toFixed(2)),
    scale: Number((0.95 + Math.random() * 0.12).toFixed(2)),
    imgJitterX: Math.round((Math.random() - 0.5) * 18),
    imgJitterY: Math.round((Math.random() - 0.5) * 14),
    imgScale: Number((1.06 + Math.random() * 0.08).toFixed(2)),
    invertBg: bg !== 'transparent' && bg !== 'black' && Math.random() < 0.14,
    scanlineShift: Math.floor(Math.random() * 4),
    showGhostCopy: Math.random() < 0.32,
    ghostDx: Math.round((Math.random() - 0.5) * 36),
    ghostDy: Math.round((Math.random() - 0.5) * 18),
    bars,
  };
}

interface ItsMeOverlayProps {
  active: boolean;
}

export const ItsMeOverlay: React.FC<ItsMeOverlayProps> = ({ active }) => {
  const [frame, setFrame] = useState<HallucinationFrame>(() => generateFrame('transparent'));

  useEffect(() => {
    if (!active) return;

    let cancelled = false;
    let timeoutId = 0;
    let lastBg: HallucinationBg = 'tai';

    setFrame({
      ...generateFrame('black'),
      bg: 'tai',
      showText: true,
    });

    const step = () => {
      if (cancelled) return;
      const next = generateFrame(lastBg);
      lastBg = next.bg;
      setFrame(next);
      // Rapid FNaF 1 strobe cadence (~42ms - 72ms per frame)
      const delayMs = 42 + Math.floor(Math.random() * 32);
      timeoutId = window.setTimeout(step, delayMs);
    };

    timeoutId = window.setTimeout(step, 52);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [active]);

  if (!active) return null;

  const placement = PERIPHERAL_PLACEMENTS[frame.placementIndex] ?? PERIPHERAL_PLACEMENTS[0];
  const isCenteredX = placement.style.left === '50%';
  const textTransform = `${isCenteredX ? 'translateX(-50%) ' : ''}translate3d(${frame.jitterX}px, ${frame.jitterY}px, 0) rotate(${frame.rotateDeg}deg) scale(${frame.scale})`;

  return (
    <div
      aria-hidden="true"
      className="absolute -inset-[2px] z-[60] pointer-events-none overflow-hidden select-none"
      style={{
        backgroundColor:
          frame.bg === 'transparent' ? 'transparent' : '#000000',
      }}
    >
      {/* Pre-mounted attached images swapped cleanly without compositing filters on hidden layers */}
      <img
        src={ITS_ME_TAI_SRC}
        alt=""
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover"
        style={{
          opacity: frame.bg === 'tai' ? 1 : 0,
          visibility: frame.bg === 'tai' ? 'visible' : 'hidden',
          transform:
            frame.bg === 'tai'
              ? `translate3d(${frame.imgJitterX}px, ${frame.imgJitterY}px, 0) scale(${frame.imgScale})`
              : undefined,
          filter:
            frame.bg === 'tai'
              ? `${frame.invertBg ? 'invert(1) ' : ''}contrast(1.45) brightness(1.08)`
              : undefined,
        }}
      />
      <img
        src={ITS_ME_WYNCE_SRC}
        alt=""
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover"
        style={{
          opacity: frame.bg === 'wynce' ? 1 : 0,
          visibility: frame.bg === 'wynce' ? 'visible' : 'hidden',
          transform:
            frame.bg === 'wynce'
              ? `translate3d(${frame.imgJitterX}px, ${frame.imgJitterY}px, 0) scale(${frame.imgScale})`
              : undefined,
          filter:
            frame.bg === 'wynce'
              ? `${frame.invertBg ? 'invert(1) ' : ''}contrast(1.45) brightness(1.08)`
              : undefined,
        }}
      />

      {/* High-contrast monochrome IT'S ME wordmark reusing exact bitmap font from image_ea642fbc.png (peripheral zones only) */}
      {frame.showText && (
        <>
          {frame.showGhostCopy && (
            <div
              className="absolute pointer-events-none"
              style={{
                ...placement.style,
                opacity: 0.36,
                transform: `${isCenteredX ? 'translateX(-50%) ' : ''}translate3d(${frame.jitterX + frame.ghostDx}px, ${frame.jitterY + frame.ghostDy}px, 0) rotate(${-frame.rotateDeg * 0.7}deg) scale(${frame.scale})`,
                filter: 'drop-shadow(0 0 12px rgba(0, 0, 0, 0.95))',
              }}
            >
              <ItsMePixelWordmark heightPx={placement.heightPx} fill="#d4d4d8" />
            </div>
          )}
          <div
            className="absolute pointer-events-none"
            style={{
              ...placement.style,
              transform: textTransform,
              filter: 'drop-shadow(0 0 14px rgba(0, 0, 0, 0.95))',
            }}
          >
            <ItsMePixelWordmark heightPx={placement.heightPx} fill="#ffffff" />
          </div>
        </>
      )}

      {/* Horizontal monochrome static bars */}
      {frame.bars.map((bar, idx) => (
        <div
          key={idx}
          className="absolute inset-x-0"
          style={{
            top: `${bar.topPct}%`,
            height: `${bar.heightPx}px`,
            opacity: bar.opacity,
            backgroundColor: bar.color,
          }}
        />
      ))}

      {/* Heavy CSS scanlines overlay (overscanned vertically so translateY never leaves an edge gap) */}
      <div
        className="absolute -inset-y-2 inset-x-0"
        style={{
          backgroundImage:
            'repeating-linear-gradient(to bottom, rgba(0, 0, 0, 0.58) 0px, rgba(0, 0, 0, 0.58) 2px, transparent 2px, transparent 4px)',
          transform: `translate3d(0, ${frame.scanlineShift}px, 0)`,
          opacity: frame.bg === 'transparent' ? 0.35 : 0.85,
        }}
      />
    </div>
  );
};
