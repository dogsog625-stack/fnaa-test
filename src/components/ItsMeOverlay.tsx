import React, { useEffect, useState } from 'react';

export const ITS_ME_TAI_SRC = '/assets/aistudio/its_me_tai_4c08f03b.jpg';
export const ITS_ME_WYNCE_SRC = '/assets/aistudio/itsme_wynce_3bb4718f.jpg';
export const ITS_ME_AUDIO_SRC = '/assets/aistudio/FNaF_Sound_Effect_-_It_s_Me_95814c2b.mp3';

type HallucinationBg = 'transparent' | 'black' | 'tai' | 'wynce';

interface TextPlacement {
  style: React.CSSProperties;
  heightPx: number;
}

// Crisp 10-row monochrome pixel glyphs for "001 WAS HERE"
const PIXEL_GLYPHS: Record<string, readonly string[]> = {
  '0': [
    '.####.',
    '##..##',
    '##..##',
    '##..##',
    '##..##',
    '##..##',
    '##..##',
    '##..##',
    '##..##',
    '.####.',
  ],
  '1': [
    '..##.',
    '.###.',
    '####.',
    '..##.',
    '..##.',
    '..##.',
    '..##.',
    '..##.',
    '..##.',
    '#####',
  ],
  ' ': [
    '...',
    '...',
    '...',
    '...',
    '...',
    '...',
    '...',
    '...',
    '...',
    '...',
  ],
  W: [
    '#.....#',
    '#.....#',
    '#.....#',
    '#..#..#',
    '#..#..#',
    '#..#..#',
    '#.###.#',
    '#.###.#',
    '###.###',
    '.#...#.',
  ],
  A: [
    '.####.',
    '##..##',
    '##..##',
    '##..##',
    '##..##',
    '######',
    '##..##',
    '##..##',
    '##..##',
    '##..##',
  ],
  S: [
    '.####.',
    '##..##',
    '##....',
    '##....',
    '.####.',
    '....##',
    '....##',
    '....##',
    '##..##',
    '.####.',
  ],
  H: [
    '##..##',
    '##..##',
    '##..##',
    '##..##',
    '######',
    '######',
    '##..##',
    '##..##',
    '##..##',
    '##..##',
  ],
  E: [
    '######',
    '##....',
    '##....',
    '##....',
    '#####.',
    '#####.',
    '##....',
    '##....',
    '##....',
    '######',
  ],
  R: [
    '#####.',
    '##..##',
    '##..##',
    '##..##',
    '#####.',
    '##.##.',
    '##..##',
    '##..##',
    '##..##',
    '##..##',
  ],
};

const HALLUCINATION_TEXT = '001 WAS HERE';
const GLYPH_GAP = 1.6;
const CELL_SIZE = 10.7;

const { runs: WORDMARK_SVG_RUNS, totalWidth: WORDMARK_VIEWBOX_W } = (() => {
  const runs: Array<[number, number, number]> = [];
  let cursorX = 0;
  for (let i = 0; i < HALLUCINATION_TEXT.length; i++) {
    const ch = HALLUCINATION_TEXT[i];
    const glyph = PIXEL_GLYPHS[ch];
    if (!glyph) continue;
    const widthCols = glyph[0].length;
    for (let row = 0; row < glyph.length; row++) {
      const line = glyph[row];
      let runStart = -1;
      for (let col = 0; col <= widthCols; col++) {
        const filled = col < widthCols && line[col] === '#';
        if (filled && runStart === -1) {
          runStart = col;
        } else if (!filled && runStart !== -1) {
          runs.push([
            Number(((cursorX + runStart) * CELL_SIZE).toFixed(2)),
            row,
            Number(((col - runStart) * CELL_SIZE).toFixed(2)),
          ]);
          runStart = -1;
        }
      }
    }
    cursorX += widthCols + (i < HALLUCINATION_TEXT.length - 1 ? GLYPH_GAP : 0);
  }
  return {
    runs,
    totalWidth: Math.ceil(cursorX * CELL_SIZE),
  };
})();

const WORDMARK_VIEWBOX_H = 107;
const ITS_ME_ASPECT = WORDMARK_VIEWBOX_W / WORDMARK_VIEWBOX_H;

const ItsMePixelWordmark: React.FC<{
  heightPx: number;
  fill?: string;
}> = ({ heightPx, fill = '#ffffff' }) => (
  <svg
    viewBox={`0 0 ${WORDMARK_VIEWBOX_W} ${WORDMARK_VIEWBOX_H}`}
    width={Math.round(heightPx * ITS_ME_ASPECT)}
    height={heightPx}
    shapeRendering="crispEdges"
    aria-hidden="true"
    style={{ display: 'block', overflow: 'visible' }}
  >
    {WORDMARK_SVG_RUNS.map(([x, row, w], idx) => (
      <rect
        key={idx}
        x={x}
        y={Number((row * CELL_SIZE).toFixed(2))}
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
    heightPx: 62,
  },
  // Top-center high
  {
    style: { top: '3%', left: '50%' },
    heightPx: 66,
  },
  // Top-right corner
  {
    style: { top: '5%', right: '3%' },
    heightPx: 62,
  },
  // Bottom-left corner
  {
    style: { bottom: '6%', left: '3%' },
    heightPx: 62,
  },
  // Bottom-center low
  {
    style: { bottom: '3%', left: '50%' },
    heightPx: 66,
  },
  // Bottom-right corner
  {
    style: { bottom: '6%', right: '3%' },
    heightPx: 62,
  },
  // Upper-left edge
  {
    style: { top: '24%', left: '2%' },
    heightPx: 42,
  },
  // Upper-right edge
  {
    style: { top: '24%', right: '2%' },
    heightPx: 42,
  },
  // Lower-left edge
  {
    style: { bottom: '24%', left: '2%' },
    heightPx: 42,
  },
  // Lower-right edge
  {
    style: { bottom: '24%', right: '2%' },
    heightPx: 42,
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

      {/* High-contrast monochrome "001 WAS HERE" pixel wordmark (peripheral zones only) */}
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
