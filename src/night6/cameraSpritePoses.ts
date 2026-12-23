import {
  KEELE_FLEE_CAM_016_SPRITE_SRC,
  type Night6CameraId,
  type Night6ThreatId,
} from './types';

export type Night6SpriteMotionMode =
  | 'none'
  | 'head_snap'
  | 'peek_snap'
  | 'ceiling_snap';

export interface Night6CharacterCameraPose {
  leftPercent: number;
  bottomPercent: number;
  topCss?: string;
  heightPercent: number;
  scale: number;
  rotateDeg: number;
  clipPath?: string;
  spriteSrc?: string;
  filterOverride?: string;
  flipX?: boolean;
  motion: Night6SpriteMotionMode;
  motionOriginX?: string;
  motionOriginY?: string;
  motionDelaySec: number;
  anchorToViewportEdge?: 'bottom' | 'top';
  closeUpVignette?: boolean;
  showGroundShadow: boolean;
  zOrder: number;
}

const MR_NG_PEEK_SRC =
  '/assets/aistudio/withered_ng_night_6_365afbd1_transparent.png';
const MR_NG_CEILING_SRC =
  '/assets/aistudio/withered_ng_upside_dcbe1df7_transparent.png';
const MR_TAI_PEEK_SRC =
  '/assets/aistudio/withered_mr_tai_night_6_1_960ecbe9_transparent.png';
const MR_TAI_HALF_SRC =
  '/assets/aistudio/withered_mr_tai_night_6_2_291eab75_transparent.png';
const MR_WYNCE_WITHERED_SRC =
  '/assets/aistudio/withered_wynce_cam_014_transparent.png';
const MR_WYNCE_CAM_012_SRC =
  '/assets/aistudio/withered_wynce_cam_012_e3549038.webp';
const MR_WYNCE_CAM_013_SRC =
  '/assets/aistudio/withered_wynce_cam_013_2b817c39.webp';
const MR_WYNCE_CAM_015_SRC =
  '/assets/aistudio/withered_wynce_cam_015_e8119c7d.webp';
const MR_WYNCE_CAM_016_SRC =
  '/assets/aistudio/withered_wynce_cam_016_016315cd.webp';
const MR_TAI_CAM_012_SRC =
  '/assets/aistudio/withered_tai_cam_012_b70d2c0e.png';
const MR_NG_CAM_014_015_SRC =
  '/assets/aistudio/withered_ng_cam_014___015_6e1ac5fd.png';
const MR_NG_CAM_016_SRC =
  '/assets/aistudio/withered_ng_cam_016_c5fc2430.png';
const MR_WYNCE_SHADOW_FILTER =
  'brightness(0.65) contrast(1.2) saturate(0.74) drop-shadow(0 16px 24px rgba(0, 0, 0, 0.96))';
const MR_WYNCE_MID_FILTER =
  'brightness(0.72) contrast(1.18) saturate(0.78) drop-shadow(0 16px 24px rgba(0, 0, 0, 0.96))';
const MR_NG_CEILING_FILTER =
  'brightness(0.62) contrast(1.22) saturate(0.74) drop-shadow(0 16px 24px rgba(0, 0, 0, 0.96))';
const MR_NG_CAM_FILTER =
  'brightness(0.68) contrast(1.2) saturate(0.76) drop-shadow(0 16px 24px rgba(0, 0, 0, 0.96))';
const MR_TAI_CAM_013_FILTER =
  'brightness(0.58) contrast(1.22) saturate(0.72) drop-shadow(0 16px 24px rgba(0, 0, 0, 0.96))';
const MR_TAI_CAM_014_FILTER =
  'brightness(0.48) contrast(1.24) saturate(0.68) drop-shadow(0 16px 24px rgba(0, 0, 0, 0.96))';
const MR_TAI_CAM_015_FILTER =
  'brightness(0.64) contrast(1.2) saturate(0.72) drop-shadow(0 16px 24px rgba(0, 0, 0, 0.96))';
const MR_TAI_CAM_016_FILTER =
  'brightness(0.56) contrast(1.22) saturate(0.7) drop-shadow(0 14px 22px rgba(0, 0, 0, 0.96))';

const CAMERA_SPRITE_POSES: Record<
  Night6CameraId,
  Record<Night6ThreatId, Night6CharacterCameraPose>
> = {
  // === OFFICE-ADJACENT CAMERAS (Erratic 2-frame head-tilt snaps + 2.2x lens stares) ===
  CAM_011: {
    mr_ng: {
      leftPercent: 52,
      bottomPercent: 0,
      topCss: 'calc(-7.3% - 12px)',
      heightPercent: 82,
      scale: 1.0,
      rotateDeg: 0,
      spriteSrc: MR_NG_CEILING_SRC,
      filterOverride: MR_NG_CEILING_FILTER,
      flipX: false,
      motion: 'none',
      motionOriginX: '50%',
      motionOriginY: '8.9%',
      motionDelaySec: -0.2,
      anchorToViewportEdge: 'top',
      closeUpVignette: true,
      showGroundShadow: false,
      zOrder: 34,
    },
    mr_tai: {
      leftPercent: 76,
      bottomPercent: -26,
      heightPercent: 108,
      scale: 1.0,
      rotateDeg: 0,
      spriteSrc: MR_TAI_CAM_012_SRC,
      motion: 'none',
      motionDelaySec: 0,
      anchorToViewportEdge: 'bottom',
      showGroundShadow: false,
      zOrder: 31,
    },
    mr_wynce: {
      leftPercent: 22,
      bottomPercent: -24,
      heightPercent: 108,
      scale: 1.0,
      rotateDeg: 0,
      spriteSrc: MR_WYNCE_CAM_016_SRC,
      filterOverride: MR_WYNCE_MID_FILTER,
      motion: 'none',
      motionDelaySec: 0,
      anchorToViewportEdge: 'bottom',
      showGroundShadow: false,
      zOrder: 31,
    },
  },

  CAM_012: {
    mr_ng: {
      leftPercent: 81.6,
      bottomPercent: 12.2,
      heightPercent: 64,
      scale: 1.0,
      rotateDeg: 0,
      spriteSrc: MR_NG_PEEK_SRC,
      filterOverride: MR_NG_CAM_FILTER,
      flipX: true,
      motion: 'none',
      motionDelaySec: -0.4,
      showGroundShadow: false,
      zOrder: 18,
    },
    mr_tai: {
      leftPercent: 50,
      bottomPercent: -26,
      heightPercent: 108,
      scale: 1.0,
      rotateDeg: 0,
      spriteSrc: MR_TAI_CAM_012_SRC,
      motion: 'none',
      motionDelaySec: -1.1,
      anchorToViewportEdge: 'bottom',
      showGroundShadow: false,
      zOrder: 30,
    },
    mr_wynce: {
      leftPercent: 21,
      bottomPercent: -24,
      heightPercent: 108,
      scale: 1.0,
      rotateDeg: 0,
      spriteSrc: MR_WYNCE_CAM_012_SRC,
      filterOverride: MR_WYNCE_MID_FILTER,
      motion: 'none',
      motionDelaySec: -1.7,
      anchorToViewportEdge: 'bottom',
      showGroundShadow: false,
      zOrder: 31,
    },
  },

  // === DISTANT NORTH & MID CAMERAS (Still grounded / corner / peeking poses — no breathing) ===
  CAM_013: {
    mr_wynce: {
      leftPercent: 27,
      bottomPercent: -2,
      heightPercent: 140,
      scale: 1.0,
      rotateDeg: 0,
      spriteSrc: MR_WYNCE_CAM_013_SRC,
      filterOverride: MR_WYNCE_MID_FILTER,
      motion: 'none',
      motionDelaySec: 0,
      anchorToViewportEdge: 'bottom',
      showGroundShadow: false,
      zOrder: 33,
    },
    mr_ng: {
      leftPercent: 23.07,
      bottomPercent: 10.6,
      heightPercent: 64,
      scale: 1.0,
      rotateDeg: 0,
      spriteSrc: MR_NG_PEEK_SRC,
      filterOverride: MR_NG_CAM_FILTER,
      flipX: false,
      motion: 'none',
      motionDelaySec: 0,
      showGroundShadow: false,
      zOrder: 16,
    },
    mr_tai: {
      leftPercent: 54,
      bottomPercent: 0,
      heightPercent: 72,
      scale: 1.0,
      rotateDeg: 0,
      spriteSrc: MR_TAI_HALF_SRC,
      filterOverride: MR_TAI_CAM_013_FILTER,
      flipX: false,
      motion: 'none',
      motionDelaySec: 0,
      anchorToViewportEdge: 'bottom',
      showGroundShadow: false,
      zOrder: 32,
    },
  },

  CAM_014: {
    mr_wynce: {
      leftPercent: 79,
      bottomPercent: 21,
      heightPercent: 63,
      scale: 1.0,
      rotateDeg: 2,
      spriteSrc: MR_WYNCE_WITHERED_SRC,
      filterOverride: MR_WYNCE_SHADOW_FILTER,
      motion: 'none',
      motionDelaySec: 0,
      showGroundShadow: true,
      zOrder: 14,
    },
    mr_tai: {
      leftPercent: 52,
      bottomPercent: 0,
      heightPercent: 72,
      scale: 1.0,
      rotateDeg: 0,
      spriteSrc: MR_TAI_HALF_SRC,
      filterOverride: MR_TAI_CAM_014_FILTER,
      flipX: false,
      motion: 'none',
      motionDelaySec: 0,
      anchorToViewportEdge: 'bottom',
      showGroundShadow: false,
      zOrder: 32,
    },
    mr_ng: {
      leftPercent: 23,
      bottomPercent: -24,
      heightPercent: 108,
      scale: 1.0,
      rotateDeg: 0,
      spriteSrc: MR_NG_CAM_014_015_SRC,
      filterOverride: MR_NG_CAM_FILTER,
      motion: 'none',
      motionDelaySec: 0,
      anchorToViewportEdge: 'bottom',
      showGroundShadow: false,
      zOrder: 33,
    },
  },

  CAM_015: {
    mr_tai: {
      leftPercent: 18.26,
      bottomPercent: 5.2,
      heightPercent: 66,
      scale: 1.0,
      rotateDeg: 0,
      spriteSrc: MR_TAI_PEEK_SRC,
      filterOverride: MR_TAI_CAM_015_FILTER,
      flipX: false,
      motion: 'none',
      motionOriginX: '27.30%',
      motionDelaySec: 0,
      showGroundShadow: false,
      zOrder: 17,
    },
    mr_ng: {
      leftPercent: 42,
      bottomPercent: -24,
      heightPercent: 108,
      scale: 1.0,
      rotateDeg: 0,
      spriteSrc: MR_NG_CAM_014_015_SRC,
      filterOverride: MR_NG_CAM_FILTER,
      motion: 'none',
      motionDelaySec: 0,
      anchorToViewportEdge: 'bottom',
      showGroundShadow: false,
      zOrder: 29,
    },
    mr_wynce: {
      leftPercent: 68,
      bottomPercent: -24,
      heightPercent: 108,
      scale: 1.0,
      rotateDeg: 0,
      spriteSrc: MR_WYNCE_CAM_015_SRC,
      filterOverride: MR_WYNCE_MID_FILTER,
      motion: 'none',
      motionDelaySec: 0,
      anchorToViewportEdge: 'bottom',
      showGroundShadow: false,
      zOrder: 30,
    },
  },

  // === OFFICE-ADJACENT CORRIDOR (Erratic 2-frame head-tilt snaps + 2.2x lens stares) ===
  CAM_016: {
    mr_tai: {
      leftPercent: 61.47,
      bottomPercent: 36.6,
      heightPercent: 42,
      scale: 1.0,
      rotateDeg: 0,
      spriteSrc: MR_TAI_PEEK_SRC,
      filterOverride: MR_TAI_CAM_016_FILTER,
      flipX: true,
      motion: 'none',
      motionOriginX: '27.30%',
      motionDelaySec: -0.3,
      showGroundShadow: false,
      zOrder: 19,
    },
    mr_ng: {
      leftPercent: 49,
      bottomPercent: 0,
      heightPercent: 82,
      scale: 1.0,
      rotateDeg: 0,
      spriteSrc: MR_NG_CAM_016_SRC,
      filterOverride: MR_NG_CAM_FILTER,
      motion: 'none',
      motionDelaySec: 0,
      anchorToViewportEdge: 'bottom',
      showGroundShadow: false,
      zOrder: 31,
    },
    mr_wynce: {
      leftPercent: 28,
      bottomPercent: -24,
      heightPercent: 108,
      scale: 1.0,
      rotateDeg: 0,
      spriteSrc: MR_WYNCE_CAM_016_SRC,
      filterOverride: MR_WYNCE_MID_FILTER,
      motion: 'none',
      motionDelaySec: -1.6,
      anchorToViewportEdge: 'bottom',
      showGroundShadow: false,
      zOrder: 32,
    },
  },
};

export function getCameraSpritePose(
  cameraId: Night6CameraId,
  threatId: Night6ThreatId
): Night6CharacterCameraPose {
  return CAMERA_SPRITE_POSES[cameraId][threatId];
}

export interface Night6KeeleCameraPose {
  leftPercent: number;
  bottomPercent: number;
  heightPercent: number;
  zOrder: number;
  filter: string;
}

const KEELE_CAM_FILTER =
  'brightness(0.66) contrast(1.22) saturate(0.75) drop-shadow(0 14px 20px rgba(0, 0, 0, 0.92))';
const KEELE_CAM_DEEP_FILTER =
  'brightness(0.58) contrast(1.22) saturate(0.72) drop-shadow(0 14px 20px rgba(0, 0, 0, 0.94))';
const KEELE_CAM_016_FLEE_FILTER =
  'brightness(0.56) contrast(1.22) saturate(0.68) drop-shadow(0 14px 22px rgba(0, 0, 0, 0.95))';

const KEELE_CAMERA_POSES: Record<
  Exclude<Night6CameraId, 'CAM_014'>,
  Night6KeeleCameraPose
> = {
  // Cam 011: In front of louvered vent (z=0), strictly behind stacked cardboard boxes (z=14)
  CAM_011: {
    leftPercent: 57.6,
    bottomPercent: 25,
    heightPercent: 56,
    zOrder: 12,
    filter: KEELE_CAM_FILTER,
  },
  // Cam 012: Back wall louvered vent alignment
  CAM_012: {
    leftPercent: 58.5,
    bottomPercent: 22,
    heightPercent: 60,
    zOrder: 16,
    filter: KEELE_CAM_FILTER,
  },
  // Cam 013: Center wall louvered vent alignment
  CAM_013: {
    leftPercent: 51.5,
    bottomPercent: 25,
    heightPercent: 58,
    zOrder: 16,
    filter: KEELE_CAM_FILTER,
  },
  // Cam 015: At wall louvered vent, zOrder strictly below Ng (zOrder 29 foreground)
  CAM_015: {
    leftPercent: 31.5,
    bottomPercent: 27,
    heightPercent: 54,
    zOrder: 15,
    filter: KEELE_CAM_FILTER,
  },
  // Cam 016: Back corridor louvered vent alignment
  CAM_016: {
    leftPercent: 51.5,
    bottomPercent: 31,
    heightPercent: 48,
    zOrder: 16,
    filter: KEELE_CAM_DEEP_FILTER,
  },
};

export function getKeeleCameraPose(
  cameraId: Exclude<Night6CameraId, 'CAM_014'>
): Night6KeeleCameraPose {
  return KEELE_CAMERA_POSES[cameraId];
}

export interface Night6KeeleFleeCameraPose extends Night6KeeleCameraPose {
  flipX: boolean;
  spriteSrc?: string;
}

const KEELE_FLEE_CAMERA_POSES: Record<
  Exclude<Night6CameraId, 'CAM_014'>,
  Night6KeeleFleeCameraPose
> = {
  // Cam 011: Facing right toward right exit, behind foreground stacked boxes (z=14)
  CAM_011: {
    leftPercent: 66,
    bottomPercent: 24,
    heightPercent: 54,
    zOrder: 12,
    flipX: false,
    filter: KEELE_CAM_FILTER,
  },
  // Cam 012: Exit steel door is on the right behind Ng (z=18); keep scaleX(1) and zOrder < 18
  CAM_012: {
    leftPercent: 78,
    bottomPercent: 18,
    heightPercent: 56,
    zOrder: 15,
    flipX: false,
    filter: KEELE_CAM_FILTER,
  },
  // Cam 013: Open dark doorway exit behind Ng (z=16) is on the left; flip scaleX(-1) and keep zOrder < 16
  CAM_013: {
    leftPercent: 27,
    bottomPercent: 19,
    heightPercent: 54,
    zOrder: 14,
    flipX: true,
    filter: KEELE_CAM_FILTER,
  },
  // Cam 015: Running from the room corner behind the table overlay (z=18) & Ng (z=29) toward the back-right doorway
  CAM_015: {
    leftPercent: 48,
    bottomPercent: 34,
    heightPercent: 44,
    zOrder: 15,
    flipX: false,
    filter: KEELE_CAM_FILTER,
  },
  // Cam 016: Dedicated front-facing sprite running toward camera, stepping on floor wires, behind Ng (z=31) & Wynce (z=32)
  CAM_016: {
    leftPercent: 41,
    bottomPercent: 20,
    heightPercent: 56,
    zOrder: 18,
    flipX: false,
    spriteSrc: KEELE_FLEE_CAM_016_SPRITE_SRC,
    filter: KEELE_CAM_016_FLEE_FILTER,
  },
};

export function getKeeleFleeCameraPose(
  cameraId: Exclude<Night6CameraId, 'CAM_014'>
): Night6KeeleFleeCameraPose {
  return KEELE_FLEE_CAMERA_POSES[cameraId];
}
