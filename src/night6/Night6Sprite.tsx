import React from 'react';
import type { Night6ThreatId } from './types';

export const NIGHT6_SPRITE_SRC: Record<Night6ThreatId, { src: string; alt: string }> = {
  mr_wynce: {
    src: '/assets/aistudio/mr_wynce_sprite_1_643dd65b.png',
    alt: 'Mr. Wynce',
  },
  mr_ng: {
    src: '/assets/aistudio/mr_ng_sprite_1_f6a9afb0.png',
    alt: 'Mr. Ng',
  },
  mr_tai: {
    src: '/assets/aistudio/mr_tai_sprite_1_d0e37ab4.png',
    alt: 'Mr. Tai',
  },
};

interface Night6SpriteProps {
  id: Night6ThreatId;
  mode: 'archive' | 'cctv';
  /** Optional override image path (e.g. dedicated peeking sprite on specific cams) */
  srcOverride?: string;
  /** Optional CSS filter override (e.g. room lighting match on specific cams) */
  filterOverride?: string;
  /** 0 = pitch dark silhouette, 1 = full Z-flash illumination (used in 'archive' mode) */
  illumination?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const Night6Sprite: React.FC<Night6SpriteProps> = ({
  id,
  mode,
  srcOverride,
  filterOverride,
  illumination = 0,
  className = '',
  style,
}) => {
  const base = NIGHT6_SPRITE_SRC[id];
  const src = srcOverride ?? base.src;
  const alt = base.alt;
  const lit = Math.max(0, Math.min(1, illumination));

  const filter =
    filterOverride ??
    (mode === 'cctv'
      ? 'brightness(0.88) contrast(1.14) saturate(0.9) drop-shadow(0 14px 20px rgba(0, 0, 0, 0.92))'
      : `brightness(${(0.018 + lit * 0.96).toFixed(3)}) contrast(${(1.18 - lit * 0.08).toFixed(2)}) saturate(${(
          0.18 +
          lit * 0.72
        ).toFixed(2)}) drop-shadow(0 12px 22px rgba(0, 0, 0, 0.96))`);

  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      className={`object-contain pointer-events-none select-none ${className}`}
      style={{
        filter,
        ...style,
      }}
    />
  );
};
