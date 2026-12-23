import type { AnimatronicId, CameraInfo, LocationId, NightConfig } from '../types/game';

export const SHIFT_DURATION_SECONDS = 210; // 3 minutes 30 seconds (35s per hour: 12 AM -> 6 AM)
export const NIGHT6_SHIFT_DURATION_SECONDS = 360; // 6 minutes (60s per hour: 12 AM -> 6 AM)

export function getShiftDurationSeconds(night: number): number {
  return night === 6 ? NIGHT6_SHIFT_DURATION_SECONDS : SHIFT_DURATION_SECONDS;
}
// Balanced base & per-system drain; fan adds 0.22%/s only when ON
export const BATTERY_DRAIN_BASE_PER_SEC = 0.12;
export const BATTERY_DRAIN_PER_EXTRA_BAR_SEC = 0.18;
export const BATTERY_DRAIN_FAN_ON_PER_SEC = 0.22;

// Night 2+ office heat mechanic (°C): baseline 60°C, tightening max temp & step per night
export const ROOM_TEMP_MIN = 60;
export const ROOM_TEMP_MAX = 100;
export const TEMP_HEAT_PER_SEC = 0.45; // +0.45°C/s when fan is OFF
export const TEMP_COOL_PER_SEC = 0.45; // -0.45°C/s when fan is ON (cools back to 60°C, then maintains)
export const KEELE_HEAT_THRESHOLDS = [70, 80, 90, 100] as const;
export const KEELE_MAX_HEAT_GRACE_SECONDS = 4.0; // Seconds at max temp (Move 4) before 5th move jumpscare

export interface KeeleHeatConfig {
  thresholds: readonly [number, number, number, number];
  warnTemp: number;
  maxTemp: number;
}

export function getKeeleHeatConfig(night: number): KeeleHeatConfig {
  if (night === 3) {
    return {
      thresholds: [68, 76, 84, 92],
      warnTemp: 76,
      maxTemp: 92,
    };
  }
  if (night === 4) {
    return {
      thresholds: [67, 74, 81, 88],
      warnTemp: 74,
      maxTemp: 88,
    };
  }
  if (night >= 5) {
    return {
      thresholds: [66, 72, 78, 84],
      warnTemp: 72,
      maxTemp: 84,
    };
  }
  return {
    thresholds: KEELE_HEAT_THRESHOLDS,
    warnTemp: 80,
    maxTemp: ROOM_TEMP_MAX,
  };
}

// Tunable 2.5D cylindrical perspective projection defaults
export const DEFAULT_CURVE_STRENGTH = 0.65;
export const DEFAULT_HORIZONTAL_FOV = 96;

export const CAMERAS: CameraInfo[] = [
  {
    id: 'CAM_1A',
    code: 'CAM 1A',
    name: 'MPH',
    mapX: 46,
    mapY: 12,
  },
  {
    id: 'CAM_1B',
    code: 'CAM 1B',
    name: 'Main Hallway',
    mapX: 46,
    mapY: 36,
  },
  {
    id: 'CAM_3',
    code: 'CAM 3',
    name: 'MPH Store Room',
    mapX: 14,
    mapY: 56,
  },
  {
    id: 'CAM_2A',
    code: 'CAM 2A',
    name: 'Primary Hall 1',
    mapX: 25,
    mapY: 70,
  },
  {
    id: 'CAM_2B',
    code: 'CAM 2B',
    name: 'Staff Room',
    mapX: 25,
    mapY: 88,
  },
  {
    id: 'CAM_4A',
    code: 'CAM 4A',
    name: 'Primary Hall 2',
    mapX: 70,
    mapY: 70,
  },
  {
    id: 'CAM_4B',
    code: 'CAM 4B',
    name: "Admin's Office",
    mapX: 70,
    mapY: 88,
  },
  {
    id: 'CAM_5',
    code: 'CAM 5',
    name: "Keele's Room",
    mapX: 86,
    mapY: 56,
    minNight: 2,
  },
  {
    id: 'CAM_9',
    code: 'CAM 9',
    name: '???',
    mapX: 86,
    mapY: 32,
  },
];

export const ANIMATRONIC_PATHS: Record<Exclude<AnimatronicId, 'keele'>, LocationId[]> = {
  mr_ng: ['CAM_1A', 'CAM_1B', 'CAM_3', 'CAM_2A', 'CAM_2B', 'LEFT_DOOR'],
  mr_tai: ['CAM_1A', 'CAM_1B', 'CAM_4A', 'CAM_4B', 'RIGHT_DOOR'],
  mr_wynce: ['CAM_1A', 'CAM_1B', 'CAM_4A', 'CAM_4B', 'RIGHT_DOOR'],
};

export const LOCATION_FOOTSTEP_VOLUME: Record<LocationId, number> = {
  CAM_1A: 0.5,
  CAM_1B: 0.5,
  CAM_3: 0.5,
  CAM_5: 0.5,
  CAM_9: 0.5,
  CAM_2A: 0.75,
  CAM_2B: 0.75,
  CAM_4A: 0.75,
  CAM_4B: 0.75,
  LEFT_DOOR: 0.9,
  RIGHT_DOOR: 0.9,
};

export const NIGHT_CONFIGS: NightConfig[] = [
  {
    night: 1,
    label: 'Night 1',
    subtitle: 'Orientation Shift',
    levels: { mr_ng: 4, mr_tai: 3, mr_wynce: 1, keele: 0 },
    doorWaitSeconds: 6.5,
    moveIntervalSeconds: 5.0,
  },
  {
    night: 2,
    label: 'Night 2',
    subtitle: 'Pipe Leak Warning',
    levels: { mr_ng: 3, mr_tai: 2, mr_wynce: 1, keele: 8 },
    doorWaitSeconds: 6.5,
    moveIntervalSeconds: 5.2,
  },
  {
    night: 3,
    label: 'Night 3',
    subtitle: 'Active Patrol',
    levels: { mr_ng: 10, mr_tai: 9, mr_wynce: 6, keele: 11 },
    doorWaitSeconds: 5.2,
    moveIntervalSeconds: 4.5,
  },
  {
    night: 4,
    label: 'Night 4',
    subtitle: 'High Pressure',
    levels: { mr_ng: 13, mr_tai: 12, mr_wynce: 10, keele: 14 },
    doorWaitSeconds: 4.6,
    moveIntervalSeconds: 4.2,
  },
  {
    night: 5,
    label: 'Night 5',
    subtitle: 'Final Inspection',
    levels: { mr_ng: 16, mr_tai: 15, mr_wynce: 14, keele: 17 },
    doorWaitSeconds: 4.1,
    moveIntervalSeconds: 3.9,
  },
  {
    night: 6,
    label: 'Night 6',
    subtitle: 'Overtime Shift',
    levels: { mr_ng: 15, mr_tai: 14, mr_wynce: 13, keele: 18 },
    doorWaitSeconds: 3.8,
    moveIntervalSeconds: 3.6,
  },
];
