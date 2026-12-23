import React from 'react';
import type { JumpscareId } from '../types/game';

interface AnimatronicSvgProps {
  id: JumpscareId;
  pose?: 'stage' | 'stalking' | 'doorway' | 'jumpscare';
  heatStage?: 0 | 1 | 2 | 3 | 4;
  srcOverride?: string;
  className?: string;
  style?: React.CSSProperties;
}

export const AnimatronicSvg: React.FC<AnimatronicSvgProps> = ({
  id,
  pose = 'stalking',
  heatStage = 0,
  srcOverride,
  className = '',
  style,
}) => {
  const isJumpscare = pose === 'jumpscare';

  if (id === 'golden_wynce') {
    return (
      <img
        src={
          srcOverride ??
          (isJumpscare
            ? '/assets/aistudio/golden_wynce_jumpscare_1_c9a85d8e.png'
            : '/assets/aistudio/GOLDEN_WYNCE_9b12952d.png')
        }
        alt="Golden Wynce"
        className={`${className} object-contain drop-shadow-[0_0_32px_rgba(245,158,11,0.65)] pointer-events-none select-none`}
        style={style}
      />
    );
  }

  if (id === 'mr_wynce') {
    return (
      <img
        src={
          srcOverride ??
          (isJumpscare
            ? '/assets/aistudio/wynce_jumpscare_1_b706b9ef.png'
            : '/assets/aistudio/mr_wynce_sprite_1_643dd65b.png')
        }
        alt="Mr. Wynce"
        className={`${className} object-contain pointer-events-none select-none`}
        style={{
          filter: isJumpscare
            ? 'brightness(0.96) contrast(1.08)'
            : 'brightness(0.84) contrast(1.06) drop-shadow(0 8px 14px rgba(0, 0, 0, 0.72))',
          ...style,
        }}
      />
    );
  }

  if (id === 'mr_ng') {
    return (
      <img
        src={
          srcOverride ??
          (isJumpscare
            ? '/assets/aistudio/ng_jumpscare_1_e2e390fb.png'
            : '/assets/aistudio/mr_ng_sprite_1_f6a9afb0.png')
        }
        alt="Mr. Ng"
        className={`${className} object-contain pointer-events-none select-none`}
        style={{
          filter: isJumpscare
            ? 'brightness(0.96) contrast(1.08)'
            : 'brightness(0.84) contrast(1.06) drop-shadow(0 8px 14px rgba(0, 0, 0, 0.72))',
          ...style,
        }}
      />
    );
  }

  if (id === 'keele') {
    const keeleSprite = isJumpscare
      ? {
          src: '/assets/aistudio/keele_jumpscare_1_f291e8c2.png',
          x: -90,
          y: -45,
          width: 420,
          height: 560,
        }
      : heatStage >= 3
      ? {
          src: '/assets/aistudio/keele_4th_correct_1_10525f0e.png',
          x: -37,
          y: -38,
          width: 290,
          height: 387,
        }
      : heatStage === 2
      ? {
          src: '/assets/aistudio/keele_3rd_correct_1_c570b9e8.png',
          x: -34,
          y: -38,
          width: 290,
          height: 387,
        }
      : heatStage === 1
      ? {
          src: '/assets/aistudio/keele_2nd_correct_1_f34e8b7c.png',
          x: -12,
          y: -24,
          width: 249,
          height: 387,
        }
      : {
          src: '/assets/aistudio/mr_kelly-removebg-preview_082d3dbe.png',
          x: -70,
          y: -40,
          width: 284,
          height: 378,
        };

    return (
      <svg
        viewBox="0 0 240 340"
        className={className}
        aria-label="Keele"
      >
        <image
          href={keeleSprite.src}
          x={keeleSprite.x}
          y={keeleSprite.y}
          width={keeleSprite.width}
          height={keeleSprite.height}
          preserveAspectRatio="xMidYMid meet"
          style={{
            filter: isJumpscare
              ? 'brightness(0.92) contrast(1.10) saturate(0.84)'
              : 'brightness(0.82) contrast(1.08) saturate(0.80) drop-shadow(0 6px 12px rgba(2, 6, 8, 0.65))',
          }}
        />
      </svg>
    );
  }

  return (
    <img
      src={
        srcOverride ??
        (isJumpscare
          ? '/assets/aistudio/tai_jumpscare_1_29f643b9.png'
          : '/assets/aistudio/mr_tai_sprite_1_d0e37ab4.png')
      }
      alt="Mr. Tai"
      className={`${className} object-contain pointer-events-none select-none`}
      style={{
        filter: isJumpscare
          ? 'brightness(0.96) contrast(1.08)'
          : 'brightness(0.84) contrast(1.06) drop-shadow(0 8px 14px rgba(0, 0, 0, 0.72))',
        ...style,
      }}
    />
  );
};
