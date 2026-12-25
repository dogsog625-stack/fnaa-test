import type { AnimatronicId } from '../types/game';

export type Night6CameraId =
  | 'CAM_011'
  | 'CAM_012'
  | 'CAM_013'
  | 'CAM_014'
  | 'CAM_015'
  | 'CAM_016';

export type Night6PropId =
  | 'crumpled_slips'
  | 'power_strip'
  | 'cassette_recorder'
  | 'disciplinary_folders'
  | 'paper_shredder';

export type Night6ThreatId = Exclude<AnimatronicId, 'keele'>;

export type Night6ThreatNode =
  | Night6CameraId
  | 'HALL_FAR'
  | 'HALL_MID'
  | 'HALL_NEAR';

export interface Night6PhoneState {
  usesLeft: number;
  broken: boolean;
  cueing: boolean;
  breaking: boolean;
  autoRepairDelayRemaining: number;
  repairing: boolean;
  repairRemaining: number;
  ringFlashRemaining: number;
}

export interface Night6ThreatState {
  id: Night6ThreatId;
  name: string;
  node: Night6ThreatNode;
  aggression: number; // 0..20
  patrolTimer: number;
  breachTimer: number;
  stunTimer: number; // e.g. flashlight glare delay in hall
}

export type Night6KeelePhase = 'IDLE' | 'BANGING_VENT' | 'FLEEING' | 'IN_VENT';

export type Night6KeeleCameraId = Exclude<Night6CameraId, 'CAM_014'>;

export interface Night6KeeleState {
  phase: Night6KeelePhase;
  room: Night6KeeleCameraId | null;
  spawnTimer: number;
  bangTimer: number;
  animTimer: number;
  frame: 0 | 1;
  lastBangIndex: number;
  repelDelayTimer: number;
  fleeTimer: number;
  ventAttackTimer: number;
}

export const KEELE_BANG_SPRITE_SRCS = [
  '/assets/aistudio/keele_bang_1_470b6fc5.webp',
  '/assets/aistudio/keele_bang_2_9bfb96ab.webp',
] as const;

export const KEELE_BANG_SOUND_SRCS = [
  '/assets/aistudio/night_6_ambience_-_vent1_correct_3c8cdb72.wav',
  '/assets/aistudio/night_6_ambience_-_vent2_correct_76cce8bf.wav',
  '/assets/aistudio/night_6_ambience_-_vent3_correct_86177909.wav',
  '/assets/aistudio/night_6_ambience_-_vent4_correct_41a69140.wav',
] as const;

export const KEELE_FLEE_SPRITE_SRC =
  '/assets/aistudio/withered_keele_running_80be8c5b.webp';

export const KEELE_FLEE_CAM_016_SPRITE_SRC =
  '/assets/aistudio/withered_keele_cam_016_92090cce.webp';

export const KEELE_FLEE_SOUND_SRC =
  '/assets/aistudio/night_6_ambience_-_flee_1d3694db.wav';

export const KEELE_VENT_CRAWL_SOUND_SRC =
  '/assets/aistudio/night_6_ambience_-_vent_crawl_75546101.wav';

export type Night6CheongPhase =
  | 'IDLE'
  | 'WAITING_IN_CAM'
  | 'SPOTTED'
  | 'LOCKED_OUT';

export interface Night6CheongState {
  phase: Night6CheongPhase;
  room: Night6CameraId | null;
  cooldownTimer: number;
  spotTimer: number;
  glitchActive: boolean;
  lockoutTimer: number;
}

export const WITHERED_CHEONG_CAM_SRC =
  '/assets/aistudio/withered_cheong_camera_19e64af4.jpg';

export const PROP_CLICK_SOUND_SRC =
  '/assets/aistudio/New_Project_-_clicked_6379dba3.wav';

export const CASSETTE_DEX_VM_SOUND_SRC =
  '/assets/aistudio/dex_vm_dc707611.wav';

export const SHADOW_WYNCE_CAM_014_SRCS = [
  '/assets/aistudio/shadow_wynce_cam_014_6cb7bc09.webp',
  '/assets/aistudio/shadow_wynce_cam_014_2_0e7ae96e.webp',
] as const;

export const SHADOW_WYNCE_HALL_SRC =
  '/assets/aistudio/shadow_wynce_in_hallway_ee2e0b40.webp';

export const SHADOW_WYNCE_SOUND_SRC =
  '/assets/aistudio/Phantom_Puppet_Sound_ff7dc5f8.mp3';

export type ShadowWynceCamPhase = 'IDLE' | 'APPEAR_STATIC' | 'VISIBLE';
export type ShadowWynceHallPhase = 'NONE' | 'WAITING' | 'SEEN' | 'GONE';

export interface Night6RoomSpriteSlot {
  leftPercent: number;
  bottomPercent: number;
  heightPercent: number;
}

export interface Night6CameraMeta {
  id: Night6CameraId;
  code: string;
  name: string;
  // Coordinates of the wall phone glow inside the room scene (0..100%)
  phoneSpotX: number;
  phoneSpotY: number;
  // Coordinates inside the FNaC 2 style wireframe mini-map (0..100%)
  labelX: number;
  labelY: number;
  phoneX: number;
  phoneY: number;
  // Staggered sprite slots if multiple threats occupy the same room
  spriteSlots: Night6RoomSpriteSlot[];
  // Adjacency for phone luring: ringing camId pulls threats from these closer nodes back into camId
  lureFrom: Night6ThreatNode[];
}

export const NIGHT6_CAMERAS: Night6CameraMeta[] = [
  {
    id: 'CAM_011',
    code: 'Cam 011',
    name: 'ICT Room',
    phoneSpotX: 43,
    phoneSpotY: 32,
    labelX: 37,
    labelY: 66,
    phoneX: 22,
    phoneY: 88,
    spriteSlots: [
      { leftPercent: 52, bottomPercent: 18, heightPercent: 58 },
      { leftPercent: 34, bottomPercent: 20, heightPercent: 54 },
      { leftPercent: 72, bottomPercent: 16, heightPercent: 56 },
    ],
    lureFrom: ['HALL_MID', 'HALL_NEAR', 'CAM_012'],
  },
  {
    id: 'CAM_012',
    code: 'Cam 012',
    name: 'Store Room',
    phoneSpotX: 26,
    phoneSpotY: 41,
    labelX: 34,
    labelY: 56,
    phoneX: 22,
    phoneY: 56,
    spriteSlots: [
      { leftPercent: 54, bottomPercent: 12, heightPercent: 68 },
      { leftPercent: 75, bottomPercent: 14, heightPercent: 66 },
      { leftPercent: 32, bottomPercent: 15, heightPercent: 60 },
    ],
    lureFrom: ['CAM_011', 'HALL_FAR', 'HALL_MID'],
  },
  {
    id: 'CAM_013',
    code: 'Cam 013',
    name: 'Library',
    phoneSpotX: 78,
    phoneSpotY: 34,
    labelX: 46,
    labelY: 13,
    phoneX: 31,
    phoneY: 13,
    spriteSlots: [
      { leftPercent: 46, bottomPercent: 19, heightPercent: 54 },
      { leftPercent: 26, bottomPercent: 22, heightPercent: 52 },
      { leftPercent: 66, bottomPercent: 18, heightPercent: 54 },
    ],
    lureFrom: ['CAM_012', 'CAM_014', 'HALL_FAR'],
  },
  {
    id: 'CAM_014',
    code: 'Cam 014',
    name: "Admin's Entrance",
    phoneSpotX: 66,
    phoneSpotY: 36,
    labelX: 58,
    labelY: 25,
    phoneX: 80,
    phoneY: 14,
    spriteSlots: [
      { leftPercent: 56, bottomPercent: 18, heightPercent: 58 },
      { leftPercent: 38, bottomPercent: 15, heightPercent: 60 },
      { leftPercent: 77, bottomPercent: 18, heightPercent: 56 },
    ],
    lureFrom: ['HALL_FAR', 'HALL_MID', 'CAM_015'],
  },
  {
    id: 'CAM_015',
    code: 'Cam 015',
    name: 'Discipline Room',
    phoneSpotX: 44,
    phoneSpotY: 34,
    labelX: 80,
    labelY: 45,
    phoneX: 93,
    phoneY: 54,
    spriteSlots: [
      { leftPercent: 44, bottomPercent: 20, heightPercent: 54 },
      { leftPercent: 63, bottomPercent: 22, heightPercent: 52 },
      { leftPercent: 25, bottomPercent: 16, heightPercent: 56 },
    ],
    lureFrom: ['CAM_016', 'HALL_FAR', 'HALL_MID'],
  },
  {
    id: 'CAM_016',
    code: 'Cam 016',
    name: 'Y11 Section',
    phoneSpotX: 36,
    phoneSpotY: 34,
    labelX: 85,
    labelY: 64,
    phoneX: 93,
    phoneY: 89,
    spriteSlots: [
      { leftPercent: 50, bottomPercent: 21, heightPercent: 54 },
      { leftPercent: 34, bottomPercent: 16, heightPercent: 60 },
      { leftPercent: 65, bottomPercent: 18, heightPercent: 56 },
    ],
    lureFrom: ['HALL_MID', 'HALL_NEAR', 'CAM_015'],
  },
];

export const PHONE_MAX_USES = 5;
export const PHONE_AUTO_REPAIR_DELAY_SECONDS = 1.5;
export const PHONE_REPAIR_SECONDS = 3.0;
