export type GameState =
  | 'STARTUP_WARNING'
  | 'TITLE_MENU'
  | 'NIGHT_1_NEWSPAPER'
  | 'NIGHT_INTRO'
  | 'NIGHT_2_CUTSCENE'
  | 'NIGHT_3_CUTSCENE'
  | 'GOLDEN_WYNCE_WARNING'
  | 'NIGHT_4_CUTSCENE'
  | 'NIGHT_5_CUTSCENE'
  | 'NIGHT_6_CUTSCENE'
  | 'PLAYING'
  | 'POWER_OUT'
  | 'JUMPSCARE'
  | 'GAME_OVER_CUTSCENE'
  | 'GAME_OVER'
  | 'NIGHT_COMPLETE'
  | 'NIGHT_6_ENDING'
  | 'SECRET_ENDING';

export type CameraId =
  | 'CAM_1A'
  | 'CAM_1B'
  | 'CAM_2A'
  | 'CAM_2B'
  | 'CAM_3'
  | 'CAM_4A'
  | 'CAM_4B'
  | 'CAM_5'
  | 'CAM_9';

export type AnimatronicId = 'mr_wynce' | 'mr_ng' | 'mr_tai' | 'keele';

export type JumpscareId = AnimatronicId | 'golden_wynce' | 'white_tai' | 'funtime_ng';

export type LocationId = CameraId | 'LEFT_DOOR' | 'RIGHT_DOOR';

export interface CameraInfo {
  id: CameraId;
  code: string;
  name: string;
  mapX: number; // percentage 0..100 inside floorplan
  mapY: number; // percentage 0..100 inside floorplan
  minNight?: number;
}

export interface AnimatronicState {
  id: AnimatronicId;
  name: string;
  role: string;
  location: LocationId;
  baseLevel: number; // 0..20
  doorSide: 'left' | 'right';
  doorPatience: number; // seconds remaining before entering if door open
  spottedAtDoor: boolean; // prevents repeating sting audio on same visit
  heatStage?: 0 | 1 | 2 | 3 | 4; // Keele's Room heat progression (0 = natural, 1..4 = moving out of frame)
}

export interface NightConfig {
  night: number;
  label: string;
  subtitle: string;
  levels: Record<AnimatronicId, number>;
  doorWaitSeconds: number;
  moveIntervalSeconds: number;
}

export type CustomNightMode = 'classic' | 'night6';

export interface CustomClassicLevels {
  mr_wynce: number;
  mr_tai: number;
  mr_ng: number;
  keele: number;
  cheong: number;
  funtime_ng: number;
  golden_wynce: number;
}

export interface CustomNight6Levels {
  mr_wynce: number;
  mr_tai: number;
  mr_ng: number;
  keele: number;
  cheong: number;
}

export const DEFAULT_CUSTOM_CLASSIC_LEVELS: CustomClassicLevels = {
  mr_wynce: 0,
  mr_tai: 0,
  mr_ng: 0,
  keele: 0,
  cheong: 0,
  funtime_ng: 0,
  golden_wynce: 0,
};

export const DEFAULT_CUSTOM_NIGHT6_LEVELS: CustomNight6Levels = {
  mr_wynce: 0,
  mr_tai: 0,
  mr_ng: 0,
  keele: 0,
  cheong: 0,
};

