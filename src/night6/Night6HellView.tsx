import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { preloadNight6Sprites } from '../assets/spritePreloader';
import archiveHallwayImg from '../assets/images/archive_hallway_clean_1796811338091.jpg';
import { soundEngine } from '../audio/soundEngine';
import { CylindricalStage } from '../components/CylindricalStage';
import {
  MonitorFlipOverlay,
  useMonitorFlipTransition,
} from '../components/MonitorFlipTransition';
import {
  DEFAULT_CURVE_STRENGTH,
  DEFAULT_HORIZONTAL_FOV,
} from '../data/cameras';
import {
  CCTV_MOVEMENT_STATIC_DURATION_MS,
  useCctvMovementStatic,
} from '../hooks/useCctvMovementStatic';
import {
  gameplayReplayStore,
  REPLAY_CAPTURE_INTERVAL_MS,
} from '../replay/gameplayReplayStore';
import type { CustomNight6Levels, JumpscareId } from '../types/game';
import { Night6CctvOverlay } from './Night6CctvMap';
import { night6Audio } from './night6Audio';
import { Night6Sprite } from './Night6Sprite';
import {
  KEELE_BANG_SPRITE_SRCS,
  KEELE_FLEE_CAM_016_SPRITE_SRC,
  KEELE_FLEE_SPRITE_SRC,
  NIGHT6_CAMERAS,
  PHONE_AUTO_REPAIR_DELAY_SECONDS,
  PHONE_MAX_USES,
  PHONE_REPAIR_SECONDS,
  SHADOW_WYNCE_HALL_SRC,
  WITHERED_CHEONG_CAM_SRC,
  type Night6CameraId,
  type Night6CheongState,
  type Night6KeeleCameraId,
  type Night6KeeleState,
  type Night6PhoneState,
  type Night6PropId,
  type Night6ThreatId,
  type Night6ThreatNode,
  type Night6ThreatState,
  type ShadowWynceCamPhase,
  type ShadowWynceHallPhase,
} from './types';

interface Night6HellViewProps {
  night?: number;
  customAiLevels?: CustomNight6Levels | null;
  hourLabel: string;
  isPlaying: boolean;
  jumpscareAttacker?: JumpscareId | null;
  onJumpscare: (who: JumpscareId, reason: string) => void;
  onCameraOpen?: () => void;
}

const FLASH_DURATION_SECONDS = 1.5;
const FLASH_COOLDOWN_SECONDS = 2.0;
const KEELE_BANG_INTERVAL_SECONDS = 0.5;
const KEELE_REPEL_DELAY_SECONDS = 2.8;
const KEELE_FLEE_DURATION_SECONDS = 0.25;
const CHEONG_LOCKOUT_SECONDS = 7.0;

function getCheongDodgeWindowSeconds(
  hourIndex: number,
  customAiLevels?: CustomNight6Levels | null
): number {
  if (customAiLevels) {
    const ai = Math.max(0, Math.min(20, customAiLevels.cheong));
    if (ai <= 0) return 2.6;
    const t = (ai - 1) / 19;
    return Number((2.6 - t * 1.0).toFixed(2));
  }
  return hourIndex < 2 ? 2.0 : 1.8;
}

function getPatrolResetSeconds(
  node: Night6ThreatNode,
  hourIndex: number
): number {
  const clampedHour = Math.max(0, Math.min(5, hourIndex));
  if (isHallwayNode(node)) {
    const minHall = 9.5 - clampedHour * 0.5;
    return minHall + Math.random() * 3.0;
  }
  const minCam = 6.2 - clampedHour * 0.25;
  return minCam + Math.random() * 2.4;
}

const NIGHT6_HALLWAY_SPRITE_SRC: Record<Night6ThreatId, string> = {
  mr_wynce: '/assets/aistudio/withered_wynce_hallway_56cd25f8.webp',
  mr_ng: '/assets/aistudio/withered_ng_hallway_3028a121.png',
  mr_tai: '/assets/aistudio/withered_tai_hallway_d6f4fb30.png',
};

function isHallwayNode(node: Night6ThreatNode): boolean {
  return node === 'HALL_FAR' || node === 'HALL_MID' || node === 'HALL_NEAR';
}

function parseHourIndex(hourLabel: string): number {
  const trimmed = hourLabel.trim().toUpperCase();
  if (trimmed.startsWith('12')) return 0;
  const num = parseInt(trimmed, 10);
  return Number.isFinite(num) && num >= 1 && num <= 5 ? num : 0;
}

const NIGHT6_THREAT_AI_BY_HOUR: Record<Night6ThreatId, readonly number[]> = {
  mr_wynce: [7, 8, 9, 10, 11, 12],
  mr_tai: [0, 8, 9, 10, 11, 12],
  mr_ng: [0, 0, 0, 9, 11, 12],
};

function getThreatAggressionForHour(
  id: Night6ThreatId,
  hourIndex: number,
  customAiLevels?: CustomNight6Levels | null
): number {
  if (customAiLevels) {
    return Math.max(0, Math.min(20, Math.round(customAiLevels[id])));
  }
  const table = NIGHT6_THREAT_AI_BY_HOUR[id];
  const clamped = Math.max(0, Math.min(table.length - 1, hourIndex));
  return table[clamped];
}

function getKeeleBangDurationSeconds(
  hourIndex: number,
  customAiLevels?: CustomNight6Levels | null
): number {
  if (customAiLevels) {
    const ai = Math.max(1, Math.min(20, customAiLevels.keele));
    const t = (ai - 1) / 19;
    return Number((11.0 - t * 5.5).toFixed(2));
  }
  const clamped = Math.max(2, Math.min(5, hourIndex));
  return Number((9.5 - ((clamped - 2) * 4.0) / 3).toFixed(2));
}

function getKeeleSpawnRange(
  hourIndex: number,
  customAiLevels?: CustomNight6Levels | null
): [number, number] | null {
  if (customAiLevels) {
    const ai = Math.max(0, Math.min(20, customAiLevels.keele));
    if (ai <= 0) return null;
    const t = (ai - 1) / 19;
    return [45 - t * 38.5, 55 - t * 45.5];
  }
  if (hourIndex < 2) return null; // Sleeps during 12 AM - 2 AM; wakes at 2 AM
  if (hourIndex === 2) return [30, 30];
  if (hourIndex === 3) return [20, 20];
  if (hourIndex === 4) return [13, 18];
  return [6.6, 9.9];
}

function getKeeleSpawnDelay(
  hourIndex: number,
  customAiLevels?: CustomNight6Levels | null
): number {
  const range = getKeeleSpawnRange(hourIndex, customAiLevels);
  if (!range) return 30;
  const [minDelay, maxDelay] = range;
  return minDelay + Math.random() * (maxDelay - minDelay);
}

function createInitialKeeleState(
  hourIndex = 0,
  customAiLevels?: CustomNight6Levels | null
): Night6KeeleState {
  return {
    phase: 'IDLE',
    room: null,
    spawnTimer: getKeeleSpawnDelay(hourIndex, customAiLevels),
    bangTimer: 0,
    animTimer: 0,
    frame: 0,
    lastBangIndex: -1,
    repelDelayTimer: 0,
    fleeTimer: 0,
    ventAttackTimer: 0,
  };
}

function pickNextKeeleBangIndex(lastBangIndex: number): number {
  const available = [0, 1, 2, 3].filter((idx) => idx !== lastBangIndex);
  return available[Math.floor(Math.random() * available.length)];
}

function pickEligibleKeeleRoom(
  threats: Night6ThreatState[]
): Night6KeeleCameraId | null {
  const candidates: Night6KeeleCameraId[] = [
    'CAM_011',
    'CAM_012',
    'CAM_013',
    'CAM_015',
    'CAM_016',
  ];
  const valid = candidates.filter((camId) => {
    if (camId === 'CAM_013') {
      return !threats.some(
        (t) => t.id === 'mr_wynce' && t.aggression > 0 && t.node === 'CAM_013'
      );
    }
    if (camId === 'CAM_012') {
      return !threats.some(
        (t) => t.id === 'mr_tai' && t.aggression > 0 && t.node === 'CAM_012'
      );
    }
    if (camId === 'CAM_011') {
      return !threats.some(
        (t) => t.id === 'mr_ng' && t.aggression > 0 && t.node === 'CAM_011'
      );
    }
    return true;
  });
  if (valid.length === 0) return null;
  return valid[Math.floor(Math.random() * valid.length)];
}

function getCheongCooldownRange(
  hourIndex: number,
  customAiLevels?: CustomNight6Levels | null
): [number, number] | null {
  if (customAiLevels) {
    const ai = Math.max(0, Math.min(20, customAiLevels.cheong));
    if (ai <= 0) return null;
    const t = (ai - 1) / 19;
    return [45 - t * 39.0, 55 - t * 46.0];
  }
  if (hourIndex <= 1) return [20, 20];
  if (hourIndex <= 3) return [13, 18];
  if (hourIndex === 4) return [8.5, 13];
  return [6, 9.3];
}

function getCheongCooldownDelay(
  hourIndex: number,
  customAiLevels?: CustomNight6Levels | null
): number {
  const range = getCheongCooldownRange(hourIndex, customAiLevels);
  if (!range) return 30;
  const [minDelay, maxDelay] = range;
  return minDelay + Math.random() * (maxDelay - minDelay);
}

function createInitialCheongState(
  hourIndex = 0,
  customAiLevels?: CustomNight6Levels | null
): Night6CheongState {
  return {
    phase: 'IDLE',
    room: null,
    cooldownTimer: getCheongCooldownDelay(hourIndex, customAiLevels),
    spotTimer: 0,
    glitchActive: false,
    lockoutTimer: 0,
  };
}

function pickCheongRoom(excludeCam: Night6CameraId | null): Night6CameraId {
  const eligible = NIGHT6_CAMERAS.filter((c) => c.id !== excludeCam);
  const pool = eligible.length > 0 ? eligible : NIGHT6_CAMERAS;
  return pool[Math.floor(Math.random() * pool.length)].id;
}

const PROP_LABELS: Record<Night6PropId, string> = {
  crumpled_slips: 'Crumpled Demerit Slips',
  power_strip: 'Desk Power Strip',
  cassette_recorder: 'Archive Tape Recorder',
  disciplinary_folders: 'Disciplinary Case Files',
  paper_shredder: 'Paper Shredder',
};

function createInitialPhones(): Record<Night6CameraId, Night6PhoneState> {
  return {
    CAM_011: { usesLeft: PHONE_MAX_USES, broken: false, cueing: false, breaking: false, autoRepairDelayRemaining: 0, repairing: false, repairRemaining: 0, ringFlashRemaining: 0 },
    CAM_012: { usesLeft: PHONE_MAX_USES, broken: false, cueing: false, breaking: false, autoRepairDelayRemaining: 0, repairing: false, repairRemaining: 0, ringFlashRemaining: 0 },
    CAM_013: { usesLeft: PHONE_MAX_USES, broken: false, cueing: false, breaking: false, autoRepairDelayRemaining: 0, repairing: false, repairRemaining: 0, ringFlashRemaining: 0 },
    CAM_014: { usesLeft: PHONE_MAX_USES, broken: false, cueing: false, breaking: false, autoRepairDelayRemaining: 0, repairing: false, repairRemaining: 0, ringFlashRemaining: 0 },
    CAM_015: { usesLeft: PHONE_MAX_USES, broken: false, cueing: false, breaking: false, autoRepairDelayRemaining: 0, repairing: false, repairRemaining: 0, ringFlashRemaining: 0 },
    CAM_016: { usesLeft: PHONE_MAX_USES, broken: false, cueing: false, breaking: false, autoRepairDelayRemaining: 0, repairing: false, repairRemaining: 0, ringFlashRemaining: 0 },
  };
}

function createInitialThreats(
  hourIndex = 0,
  customAiLevels?: CustomNight6Levels | null
): Night6ThreatState[] {
  return [
    {
      id: 'mr_wynce',
      name: 'Mr. Wynce',
      node: 'CAM_014',
      aggression: getThreatAggressionForHour('mr_wynce', hourIndex, customAiLevels),
      patrolTimer: 6.5,
      breachTimer: 7.5,
      stunTimer: 0,
    },
    {
      id: 'mr_ng',
      name: 'Mr. Ng',
      node: 'CAM_013',
      aggression: getThreatAggressionForHour('mr_ng', hourIndex, customAiLevels),
      patrolTimer: 5.5,
      breachTimer: 7.2,
      stunTimer: 0,
    },
    {
      id: 'mr_tai',
      name: 'Mr. Tai',
      node: 'CAM_015',
      aggression: getThreatAggressionForHour('mr_tai', hourIndex, customAiLevels),
      patrolTimer: 6.0,
      breachTimer: 7.2,
      stunTimer: 0,
    },
  ];
}

function nextNodeForThreat(threat: Night6ThreatState): Night6ThreatNode {
  const { id, node } = threat;

  if (id === 'mr_wynce') {
    const route: Record<string, Night6ThreatNode> = {
      CAM_014: 'HALL_FAR',
      CAM_013: 'CAM_014',
      CAM_012: 'HALL_MID',
      CAM_011: 'HALL_MID',
      CAM_015: 'HALL_MID',
      CAM_016: 'HALL_NEAR',
      HALL_FAR: 'HALL_MID',
      HALL_MID: 'HALL_NEAR',
      HALL_NEAR: 'HALL_NEAR',
    };
    return route[node] ?? 'HALL_FAR';
  }

  if (id === 'mr_ng') {
    const route: Record<string, Night6ThreatNode> = {
      CAM_013: 'CAM_012',
      CAM_012: 'CAM_011',
      CAM_011: 'HALL_FAR',
      CAM_014: 'HALL_MID',
      CAM_015: 'HALL_MID',
      CAM_016: 'HALL_NEAR',
      HALL_FAR: 'HALL_MID',
      HALL_MID: 'HALL_NEAR',
      HALL_NEAR: 'HALL_NEAR',
    };
    return route[node] ?? 'HALL_FAR';
  }

  // Default fallback (Mr. Tai)
  const route: Record<string, Night6ThreatNode> = {
    CAM_014: 'CAM_015',
    CAM_015: 'CAM_016',
    CAM_016: 'HALL_FAR',
    CAM_013: 'CAM_012',
    CAM_012: 'HALL_MID',
    CAM_011: 'HALL_MID',
    HALL_FAR: 'HALL_MID',
    HALL_MID: 'HALL_NEAR',
    HALL_NEAR: 'HALL_NEAR',
  };
  return route[node] ?? 'HALL_FAR';
}

export const Night6HellView: React.FC<Night6HellViewProps> = ({
  night = 6,
  customAiLevels = null,
  hourLabel,
  isPlaying,
  jumpscareAttacker = null,
  onJumpscare,
  onCameraOpen,
}) => {
  const uid = useId();
  const grainFilterId = `n6-office-grain-${uid}`;

  // React UI state
  const [pan, setPan] = useState<number>(0);
  const [cameraOpen, setCameraOpen] = useState<boolean>(false);
  const monitorFlip = useMonitorFlipTransition(cameraOpen, isPlaying);
  const [activeCamera, setActiveCamera] = useState<Night6CameraId>('CAM_014');
  const [flashCooldownRemaining, setFlashCooldownRemaining] = useState<number>(0);
  const [flashCurve, setFlashCurve] = useState<number>(0);
  const [phones, setPhones] = useState<Record<Night6CameraId, Night6PhoneState>>(() =>
    createInitialPhones()
  );
  const [threats, setThreats] = useState<Night6ThreatState[]>(() =>
    createInitialThreats(parseHourIndex(hourLabel), customAiLevels)
  );
  const [keele, setKeele] = useState<Night6KeeleState>(() =>
    createInitialKeeleState(parseHourIndex(hourLabel), customAiLevels)
  );
  const [cheong, setCheong] = useState<Night6CheongState>(() =>
    createInitialCheongState(parseHourIndex(hourLabel), customAiLevels)
  );
  const [propFeedback, setPropFeedback] = useState<string | null>(null);
  const [staticBurstAlpha, setStaticBurstAlpha] = useState<number>(0);
  const [powerStripOn, setPowerStripOn] = useState<boolean>(true);
  const [cassetteSpinning, setCassetteSpinning] = useState<boolean>(false);
  const [shredderActive, setShredderActive] = useState<boolean>(false);
  const [shadowWynceVariant, setShadowWynceVariant] = useState<0 | 1 | null>(null);
  const shadowWynceVariantRef = useRef<0 | 1 | null>(null);
  shadowWynceVariantRef.current = shadowWynceVariant;
  const [shadowWynceHallPhase, setShadowWynceHallPhase] =
    useState<ShadowWynceHallPhase>('NONE');

  const simRef = useRef({
    isPlaying,
    customAiLevels,
    hourIndex: parseHourIndex(hourLabel),
    lastHourIndex: parseHourIndex(hourLabel),
    cameraOpen: false,
    activeCamera: 'CAM_014' as Night6CameraId,
    flashRemaining: 0,
    flashCooldownRemaining: 0,
    phones: createInitialPhones(),
    activePhoneCue: null as Night6CameraId | null,
    pendingHallLures: {} as Partial<Record<Night6ThreatId, Night6CameraId>>,
    threats: createInitialThreats(parseHourIndex(hourLabel), customAiLevels),
    keele: createInitialKeeleState(parseHourIndex(hourLabel), customAiLevels),
    cheong: createInitialCheongState(parseHourIndex(hourLabel), customAiLevels),
    staticBurstAlpha: 0,
    cassetteSpinning: false,
    shredderAnimRemaining: 0,
    powerStripOn: true,
    breachTriggered: false,
  });

  simRef.current.isPlaying = isPlaying;
  simRef.current.customAiLevels = customAiLevels;
  simRef.current.hourIndex = parseHourIndex(hourLabel);

  const callbacksRef = useRef({ onJumpscare, onCameraOpen });
  callbacksRef.current = { onJumpscare, onCameraOpen };

  const feedbackTimerRef = useRef<number>(0);
  const phoneRingCancelRef = useRef<(() => void) | null>(null);
  const cheongGlitchCancelRef = useRef<(() => void) | null>(null);
  const phoneBreakTimersRef = useRef<number[]>([]);
  const keeleRepelTimerRef = useRef<number | null>(null);
  const keeleRepelDeadlineRef = useRef<number>(0);
  const shadowWynceCamPhaseRef = useRef<ShadowWynceCamPhase>('IDLE');
  const shadowWynceHallPhaseRef = useRef<ShadowWynceHallPhase>('NONE');
  const shadowWynceTimerRef = useRef<number | null>(null);
  const shadowWynceAudioCancelRef = useRef<(() => void) | null>(null);
  const panRef = useRef<number>(pan);
  const hourLabelRef = useRef<string>(hourLabel);
  panRef.current = pan;
  hourLabelRef.current = hourLabel;
  const touchDragRef = useRef<{
    startX: number;
    startPan: number;
    dragging: boolean;
  } | null>(null);
  const {
    staticUntilByCameraRef: cctvStaticUntilRef,
    startStaticForCameras: startCctvStaticForCameras,
    recordLocationChanges: recordCctvMoves,
    resetAllStatic: resetCctvStatic,
  } = useCctvMovementStatic();

  useEffect(() => {
    void preloadNight6Sprites();
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'mouse') return;
      if (!simRef.current.isPlaying || simRef.current.cameraOpen) return;
      touchDragRef.current = {
        startX: e.clientX,
        startPan: pan,
        dragging: false,
      };
    },
    [pan]
  );

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!simRef.current.isPlaying || simRef.current.cameraOpen) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;

    if (e.pointerType === 'mouse') {
      const relX = (e.clientX - rect.left) / rect.width; // 0..1
      const mapped = Math.max(-1, Math.min(1, (relX - 0.5) * 2.5));
      setPan(mapped);
      return;
    }

    const drag = touchDragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    if (Math.abs(dx) > 8) {
      drag.dragging = true;
    }
    if (drag.dragging) {
      const nextPan = Math.max(-1, Math.min(1, drag.startPan - (dx / rect.width) * 2.2));
      setPan(nextPan);
    }
  }, []);

  const handlePointerEnd = useCallback(() => {
    touchDragRef.current = null;
  }, []);

  const showTransientPropFeedback = useCallback((msg: string) => {
    setPropFeedback(msg);
    window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => {
      setPropFeedback(null);
    }, 2400);
  }, []);

  const clearKeeleRepelTimer = useCallback(() => {
    if (keeleRepelTimerRef.current !== null) {
      window.clearTimeout(keeleRepelTimerRef.current);
      keeleRepelTimerRef.current = null;
    }
    keeleRepelDeadlineRef.current = 0;
  }, []);

  const triggerKeeleFlee = useCallback(
    (expectedRoom: Night6KeeleCameraId | null) => {
      clearKeeleRepelTimer();
      const curr = simRef.current;
      if (!curr.isPlaying || curr.breachTriggered) return;
      if (curr.keele.phase !== 'BANGING_VENT') return;
      if (expectedRoom && curr.keele.room !== expectedRoom) return;

      night6Audio.stopKeeleVentBang();
      night6Audio.playKeeleFleeCue();
      curr.keele = {
        phase: 'FLEEING',
        room: curr.keele.room,
        spawnTimer: 0,
        bangTimer: 0,
        animTimer: 0,
        frame: 0,
        lastBangIndex: curr.keele.lastBangIndex,
        repelDelayTimer: 0,
        fleeTimer: KEELE_FLEE_DURATION_SECONDS,
        ventAttackTimer: 0,
      };
      setKeele(curr.keele);
    },
    [clearKeeleRepelTimer]
  );

  const clearShadowWynceEffects = useCallback(() => {
    if (shadowWynceTimerRef.current !== null) {
      window.clearTimeout(shadowWynceTimerRef.current);
      shadowWynceTimerRef.current = null;
    }
    shadowWynceAudioCancelRef.current?.();
    shadowWynceAudioCancelRef.current = null;
    shadowWynceCamPhaseRef.current = 'IDLE';
    setShadowWynceVariant(null);
    night6Audio.stopShadowWynce();
  }, []);

  const clearPendingPhoneEffects = useCallback(() => {
    phoneRingCancelRef.current?.();
    phoneRingCancelRef.current = null;
    cheongGlitchCancelRef.current?.();
    cheongGlitchCancelRef.current = null;
    clearKeeleRepelTimer();
    clearShadowWynceEffects();
    for (const tid of phoneBreakTimersRef.current) {
      window.clearTimeout(tid);
    }
    phoneBreakTimersRef.current = [];
    simRef.current.activePhoneCue = null;
    simRef.current.pendingHallLures = {};
    night6Audio.stopPhoneAudio();
  }, [clearKeeleRepelTimer, clearShadowWynceEffects]);

  const handleToggleCamera = useCallback(() => {
    const s = simRef.current;
    if (!s.isPlaying || s.breachTriggered) return;
    if (s.keele.phase === 'IN_VENT') {
      s.breachTriggered = true;
      clearPendingPhoneEffects();
      night6Audio.stopArchiveDrone();
      callbacksRef.current.onJumpscare(
        'keele',
        'Keele dropped from the vent when you toggled the CCTV monitor.'
      );
      return;
    }
    const next = !s.cameraOpen;
    s.cameraOpen = next;
    s.staticBurstAlpha = 0.9;
    setCameraOpen(next);
    setStaticBurstAlpha(0.9);
    soundEngine.playCameraFlip(next);
    if (next) {
      callbacksRef.current.onCameraOpen?.();
    }

    if (!next && s.cheong.phase === 'SPOTTED') {
      s.cheong = createInitialCheongState(s.hourIndex, s.customAiLevels);
      setCheong(s.cheong);
    } else if (
      next &&
      s.cheong.phase === 'WAITING_IN_CAM' &&
      s.cheong.room === s.activeCamera
    ) {
      s.cheong = {
        phase: 'SPOTTED',
        room: s.activeCamera,
        cooldownTimer: 0,
        spotTimer: getCheongDodgeWindowSeconds(s.hourIndex, s.customAiLevels),
        glitchActive: false,
        lockoutTimer: 0,
      };
      setCheong(s.cheong);
    }
  }, [clearPendingPhoneEffects]);

  const handleSelectCamera = useCallback((camId: Night6CameraId) => {
    const s = simRef.current;
    if (!s.isPlaying || !s.cameraOpen) return;
    if (s.cheong.phase === 'LOCKED_OUT') return;

    s.activeCamera = camId;
    s.staticBurstAlpha = 0.85;
    setActiveCamera(camId);
    setStaticBurstAlpha(0.85);
    soundEngine.playCameraSwitch();

    if (s.cheong.phase === 'SPOTTED' && camId !== s.cheong.room) {
      s.cheong = createInitialCheongState(s.hourIndex, s.customAiLevels);
      setCheong(s.cheong);
    } else if (s.cheong.phase === 'WAITING_IN_CAM' && camId === s.cheong.room) {
      s.cheong = {
        phase: 'SPOTTED',
        room: camId,
        cooldownTimer: 0,
        spotTimer: getCheongDodgeWindowSeconds(s.hourIndex, s.customAiLevels),
        glitchActive: false,
        lockoutTimer: 0,
      };
      setCheong(s.cheong);
    }
  }, []);

  const handleShadowWyncePosterClick = useCallback(() => {
    const s = simRef.current;
    if (
      !s.isPlaying ||
      s.breachTriggered ||
      !s.cameraOpen ||
      s.activeCamera !== 'CAM_014' ||
      s.cheong.phase === 'LOCKED_OUT' ||
      shadowWynceCamPhaseRef.current !== 'IDLE'
    ) {
      return;
    }

    const pickedVariant: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
    shadowWynceCamPhaseRef.current = 'APPEAR_STATIC';
    startCctvStaticForCameras(['CAM_014'], CCTV_MOVEMENT_STATIC_DURATION_MS);

    shadowWynceTimerRef.current = window.setTimeout(() => {
      shadowWynceTimerRef.current = null;
      const curr = simRef.current;
      if (!curr.isPlaying || curr.breachTriggered) {
        shadowWynceCamPhaseRef.current = 'IDLE';
        return;
      }

      shadowWynceCamPhaseRef.current = 'VISIBLE';
      setShadowWynceVariant(pickedVariant);

      shadowWynceAudioCancelRef.current = night6Audio.playShadowWynceCue(() => {
        shadowWynceAudioCancelRef.current = null;
        const after = simRef.current;
        if (!after.isPlaying || after.breachTriggered) {
          shadowWynceCamPhaseRef.current = 'IDLE';
          setShadowWynceVariant(null);
          return;
        }

        setShadowWynceVariant(null);
        shadowWynceCamPhaseRef.current = 'IDLE';
        startCctvStaticForCameras(['CAM_014'], CCTV_MOVEMENT_STATIC_DURATION_MS);

        if (shadowWynceHallPhaseRef.current === 'NONE') {
          shadowWynceHallPhaseRef.current = 'WAITING';
          setShadowWynceHallPhase('WAITING');
        }
      });
    }, CCTV_MOVEMENT_STATIC_DURATION_MS);
  }, [startCctvStaticForCameras]);

  const handleTriggerFlash = useCallback(() => {
    const s = simRef.current;
    if (!s.isPlaying || s.cameraOpen) return;
    if (s.flashCooldownRemaining > 0) return;

    // One-time harmless Shadow Wynce hallway surprise:
    // Flash #1 shows him on stage 3 (WAITING -> SEEN); Flash #2 removes him (SEEN -> GONE).
    if (shadowWynceHallPhaseRef.current === 'WAITING') {
      shadowWynceHallPhaseRef.current = 'SEEN';
      setShadowWynceHallPhase('SEEN');
    } else if (shadowWynceHallPhaseRef.current === 'SEEN') {
      shadowWynceHallPhaseRef.current = 'GONE';
      setShadowWynceHallPhase('GONE');
    }

    s.flashRemaining = FLASH_DURATION_SECONDS;
    s.flashCooldownRemaining = FLASH_COOLDOWN_SECONDS;
    setThreats(s.threats);
    setFlashCurve(1);
    setFlashCooldownRemaining(FLASH_COOLDOWN_SECONDS);
    night6Audio.playCameraFlash();
  }, []);

  const handlePropClick = useCallback(
    (propId: Night6PropId) => {
      const s = simRef.current;
      if (!s.isPlaying || s.cameraOpen) return;
      if (propId === 'cassette_recorder') {
        window.clearTimeout(feedbackTimerRef.current);
        setPropFeedback(null);
        night6Audio.playCassetteDexVm(() => {
          simRef.current.cassetteSpinning = false;
          setCassetteSpinning(false);
        });
        return;
      }

      night6Audio.playPropClick();
      if (propId === 'paper_shredder') {
        s.shredderAnimRemaining = 0.85;
        setShredderActive(true);
        showTransientPropFeedback('Shredded IGCSE papers');
      } else if (propId === 'power_strip') {
        s.powerStripOn = !s.powerStripOn;
        setPowerStripOn(s.powerStripOn);
        showTransientPropFeedback(
          s.powerStripOn ? 'Projector turned ON' : 'Projector turned OFF'
        );
      } else if (propId === 'crumpled_slips') {
        showTransientPropFeedback("Ms Siti's paper ball");
      } else if (propId === 'disciplinary_folders') {
        showTransientPropFeedback('Axcel International School - The Wynce Files');
      }
    },
    [showTransientPropFeedback]
  );

  const handleRingPhone = useCallback(
    (camId: Night6CameraId) => {
      const s = simRef.current;
      if (!s.isPlaying || s.breachTriggered) return;
      if (s.cheong.phase === 'LOCKED_OUT') return;
      if (s.activePhoneCue) return;
      const phone = s.phones[camId];
      if (phone.broken || phone.repairing || phone.cueing || phone.breaking) return;

      const camMeta = NIGHT6_CAMERAS.find((c) => c.id === camId);
      if (!camMeta) return;

      const nextUses = Math.max(0, phone.usesLeft - 1);
      const willBreak = nextUses === 0;

      s.activePhoneCue = camId;
      s.phones = {
        ...s.phones,
        [camId]: {
          ...phone,
          usesLeft: nextUses,
          cueing: true,
          ringFlashRemaining: 3.4,
        },
      };
      setPhones(s.phones);

      // Same-room phone counter against Keele: immediately start a hidden 2.8s countdown right when the phone is clicked
      if (!willBreak && s.keele.phase === 'BANGING_VENT' && s.keele.room === camId) {
        const targetRoom = camId as Night6KeeleCameraId;
        clearKeeleRepelTimer();
        keeleRepelDeadlineRef.current =
          performance.now() + KEELE_REPEL_DELAY_SECONDS * 1000;
        keeleRepelTimerRef.current = window.setTimeout(() => {
          triggerKeeleFlee(targetRoom);
        }, KEELE_REPEL_DELAY_SECONDS * 1000);
        s.keele = {
          ...s.keele,
          repelDelayTimer: KEELE_REPEL_DELAY_SECONDS,
        };
        setKeele(s.keele);
      }

      phoneRingCancelRef.current = night6Audio.playPhoneRingCue(() => {
        phoneRingCancelRef.current = null;
        const curr = simRef.current;
        if (!curr.isPlaying || curr.breachTriggered) return;

        curr.activePhoneCue = null;
        const currentPhone = curr.phones[camId];

        if (willBreak) {
          // 5th click: play audio cue, then wait 1s before breaking; starts 1.5s delay before auto-repair
          curr.phones = {
            ...curr.phones,
            [camId]: {
              ...currentPhone,
              cueing: false,
              breaking: true,
              ringFlashRemaining: 0,
            },
          };
          setPhones(curr.phones);

          const tid = window.setTimeout(() => {
            phoneBreakTimersRef.current = phoneBreakTimersRef.current.filter((id) => id !== tid);
            const after = simRef.current;
            if (!after.isPlaying || after.breachTriggered) return;

            night6Audio.playPhoneBroke();
            after.phones = {
              ...after.phones,
              [camId]: {
                ...after.phones[camId],
                cueing: false,
                breaking: false,
                broken: true,
                autoRepairDelayRemaining: PHONE_AUTO_REPAIR_DELAY_SECONDS,
                repairing: false,
                repairRemaining: 0,
                ringFlashRemaining: 0,
              },
            };
            setPhones(after.phones);
          }, 1000);
          phoneBreakTimersRef.current.push(tid);
          return;
        }

        // Clicks 1-4: once phone ring no break.wav finishes, lure animatronics
        curr.phones = {
          ...curr.phones,
          [camId]: {
            ...currentPhone,
            cueing: false,
            ringFlashRemaining: 0,
          },
        };
        setPhones(curr.phones);

        const isHallwayFlashed =
          !curr.cameraOpen && curr.flashRemaining > 0.005;
        let luredCount = 0;
        const nextPendingLures = { ...curr.pendingHallLures };
        const nextThreats = curr.threats.map((threat) => {
          if (
            threat.aggression > 0 &&
            luredCount < 2 &&
            camMeta.lureFrom.includes(threat.node)
          ) {
            luredCount += 1;
            if (isHallwayFlashed && isHallwayNode(threat.node)) {
              // Wait until the active flashlight beam finishes before luring out of the hallway
              nextPendingLures[threat.id] = camId;
              return threat;
            }
            delete nextPendingLures[threat.id];
            return {
              ...threat,
              node: camId,
              patrolTimer: 6.5 + Math.random() * 2.5,
              breachTimer: 7.5,
              stunTimer: 1.8,
            };
          }
          return threat;
        });
        curr.pendingHallLures = nextPendingLures;
        recordCctvMoves(curr.threats, nextThreats, (t) => t.node);
        curr.threats = nextThreats;
        setThreats(nextThreats);
      });
    },
    [clearKeeleRepelTimer, recordCctvMoves, startCctvStaticForCameras, triggerKeeleFlee]
  );

  const handleRepairPhone = useCallback((camId: Night6CameraId) => {
    const s = simRef.current;
    if (!s.isPlaying) return;
    if (s.cheong.phase === 'LOCKED_OUT') return;
    const phone = s.phones[camId];
    if (!phone.broken || phone.repairing) return;

    s.phones = {
      ...s.phones,
      [camId]: {
        ...phone,
        repairing: true,
        repairRemaining: PHONE_REPAIR_SECONDS,
      },
    };
    setPhones(s.phones);
    night6Audio.playPhoneRepairStart();
  }, []);

  // Start / Stop Night 6 archive drone audio cleanly
  useEffect(() => {
    if (isPlaying) {
      night6Audio.setMuted(soundEngine.getMuted());
      night6Audio.startArchiveDrone();
    } else {
      clearPendingPhoneEffects();
      night6Audio.stopArchiveDrone();
      resetCctvStatic();
      shadowWynceHallPhaseRef.current = 'NONE';
      setShadowWynceHallPhase('NONE');
      simRef.current.cassetteSpinning = false;
      setCassetteSpinning(false);
    }
    return () => {
      clearPendingPhoneEffects();
      night6Audio.stopArchiveDrone();
    };
  }, [clearPendingPhoneEffects, isPlaying, resetCctvStatic]);

  // Keyboard shortcuts (Space camera, Z camera flash, 1-6 cams)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!simRef.current.isPlaying) return;
      const k = e.key.toLowerCase();

      if (k === ' ') {
        e.preventDefault();
        handleToggleCamera();
        return;
      }

      if (simRef.current.cameraOpen) {
        const idx = Number(k) - 1;
        if (idx >= 0 && idx < NIGHT6_CAMERAS.length) {
          handleSelectCamera(NIGHT6_CAMERAS[idx].id);
        }
        return;
      }

      if ((e.code === 'KeyZ' || k === 'z') && !e.repeat) {
        handleTriggerFlash();
        return;
      }

      if (k === 'a' || e.key === 'ArrowLeft') {
        setPan((prev) => Math.max(-1, prev - 0.5));
      } else if (k === 'd' || e.key === 'ArrowRight') {
        setPan((prev) => Math.min(1, prev + 0.5));
      } else if (k === 's' || e.key === 'ArrowDown') {
        setPan(0);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleSelectCamera,
    handleToggleCamera,
    handleTriggerFlash,
  ]);

  // Core 2D Simulation Loop (Night 6 hallway AI, phones, Z-flash & desk props)
  useEffect(() => {
    let rafId = 0;
    let disposed = false;
    let prevTime = performance.now();
    let uiSyncAccum = 0;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;

      const s = simRef.current;

      let forceSyncAfterFlash = false;

      if (s.isPlaying) {
        // Update Phone Repair & Ring Flash Timers
        let phoneChanged = false;
        const nextPhones = { ...s.phones };
        for (const camId of Object.keys(nextPhones) as Night6CameraId[]) {
          const ph = nextPhones[camId];
          let changed = false;
          let updated = ph;

          if (ph.ringFlashRemaining > 0) {
            updated = {
              ...updated,
              ringFlashRemaining: Math.max(0, updated.ringFlashRemaining - dt),
            };
            changed = true;
          }

          if (ph.broken && !ph.repairing && ph.autoRepairDelayRemaining > 0) {
            const delayRem = Math.max(0, updated.autoRepairDelayRemaining - dt);
            if (delayRem <= 0) {
              updated = {
                ...updated,
                autoRepairDelayRemaining: 0,
                repairing: true,
                repairRemaining: PHONE_REPAIR_SECONDS,
              };
              night6Audio.playPhoneRepairStart();
            } else {
              updated = { ...updated, autoRepairDelayRemaining: delayRem };
            }
            changed = true;
          } else if (ph.repairing) {
            const rem = Math.max(0, updated.repairRemaining - dt);
            if (rem <= 0) {
              updated = {
                usesLeft: PHONE_MAX_USES,
                broken: false,
                cueing: false,
                breaking: false,
                autoRepairDelayRemaining: 0,
                repairing: false,
                repairRemaining: 0,
                ringFlashRemaining: 0,
              };
              night6Audio.playPhoneRepairDone();
            } else {
              updated = { ...updated, repairRemaining: rem };
            }
            changed = true;
          }

          if (changed) {
            nextPhones[camId] = updated;
            phoneChanged = true;
          }
        }
        if (phoneChanged) {
          s.phones = nextPhones;
        }

        // Static burst & Z-key camera-flash strobe / cooldown decay
        const prevFlashRemaining = s.flashRemaining;
        if (s.staticBurstAlpha > 0) {
          s.staticBurstAlpha = Math.max(0, s.staticBurstAlpha - dt * 3.4);
        }
        if (s.flashRemaining > 0) {
          s.flashRemaining = Math.max(0, s.flashRemaining - dt);
        }
        if (prevFlashRemaining > 0 && s.flashRemaining === 0) {
          forceSyncAfterFlash = true;
        }
        if (s.flashCooldownRemaining > 0) {
          s.flashCooldownRemaining = Math.max(0, s.flashCooldownRemaining - dt);
        }
        const nowHallLit =
          !s.cameraOpen &&
          (s.flashRemaining > 0 || prevFlashRemaining > 0);

        // Desk prop micro-timers & cassette playback spin gate (spins only from >= 1.0s until ended)
        const nextCassetteSpinning = night6Audio.isCassetteTapeSpinning();
        if (nextCassetteSpinning !== s.cassetteSpinning) {
          s.cassetteSpinning = nextCassetteSpinning;
          setCassetteSpinning(nextCassetteSpinning);
        }
        if (s.shredderAnimRemaining > 0) {
          s.shredderAnimRemaining = Math.max(0, s.shredderAnimRemaining - dt);
        }

        // Advance Night 6 Threat AI (hallway threats remain frozen while illuminated by flashlight)
        if (!s.breachTriggered) {
          let breachWho: JumpscareId | null = null;
          let breachReason = '';

          // Flush any deferred hallway lures once the flashlight cycle has completed
          let baseThreats = s.threats;
          if (!nowHallLit && Object.keys(s.pendingHallLures).length > 0) {
            const pendingMap = s.pendingHallLures;
            s.pendingHallLures = {};
            const luredThreats = baseThreats.map((threat) => {
              const targetCam = pendingMap[threat.id];
              if (targetCam && isHallwayNode(threat.node)) {
                return {
                  ...threat,
                  node: targetCam,
                  patrolTimer: 6.5 + Math.random() * 2.5,
                  breachTimer: 7.5,
                  stunTimer: 1.8,
                };
              }
              return threat;
            });
            recordCctvMoves(baseThreats, luredThreats, (t) => t.node);
            baseThreats = luredThreats;
            forceSyncAfterFlash = true;
          }

          const hourChanged = s.hourIndex !== s.lastHourIndex;
          const prevHourIndex = s.lastHourIndex;
          s.lastHourIndex = s.hourIndex;

          const nextThreats = baseThreats.map((rawThreat) => {
            const currentAggression = getThreatAggressionForHour(
              rawThreat.id,
              s.hourIndex,
              s.customAiLevels
            );
            const justWokeUp = rawThreat.aggression <= 0 && currentAggression > 0;
            if (justWokeUp) {
              forceSyncAfterFlash = true;
              if (rawThreat.node.startsWith('CAM_')) {
                startCctvStaticForCameras([rawThreat.node], 1000);
              }
            }
            const threat =
              rawThreat.aggression === currentAggression && !justWokeUp
                ? rawThreat
                : {
                    ...rawThreat,
                    aggression: currentAggression,
                    patrolTimer: justWokeUp
                      ? rawThreat.id === 'mr_tai'
                        ? 6.0
                        : 5.5
                      : rawThreat.patrolTimer,
                    stunTimer: justWokeUp ? 0 : rawThreat.stunTimer,
                  };

            if (threat.aggression <= 0) {
              return threat;
            }

            if (nowHallLit && isHallwayNode(threat.node)) {
              return threat;
            }

            if (threat.stunTimer > 0) {
              return { ...threat, stunTimer: Math.max(0, threat.stunTimer - dt) };
            }

            // Central Hall Near Confrontation
            if (threat.node === 'HALL_NEAR') {
              const nextBreach = threat.breachTimer - dt;
              if (nextBreach <= 0) {
                breachWho = threat.id;
                breachReason = `${threat.name} crossed the main archive desk.`;
                return threat;
              }
              return { ...threat, breachTimer: nextBreach };
            }

            // Patrol timer progression across rooms and hallway stages (slower, balanced hallway pace)
            const nextPatrol = threat.patrolTimer - dt;
            if (nextPatrol <= 0) {
              const candidate = nextNodeForThreat(threat);
              if (nowHallLit && isHallwayNode(candidate)) {
                // Hold camera threats from entering the illuminated hallway while flashlight is active
                return { ...threat, patrolTimer: 0 };
              }
              const roll = Math.random() * 20;
              const clampedHour = Math.max(0, Math.min(5, s.hourIndex));
              if (roll < threat.aggression) {
                return {
                  ...threat,
                  node: candidate,
                  patrolTimer: getPatrolResetSeconds(candidate, s.hourIndex),
                  breachTimer: 7.5 - clampedHour * 0.2,
                };
              }
              return {
                ...threat,
                patrolTimer: getPatrolResetSeconds(threat.node, s.hourIndex),
              };
            }

            return { ...threat, patrolTimer: nextPatrol };
          });

          recordCctvMoves(baseThreats, nextThreats, (t) => t.node);
          s.threats = nextThreats;

          // Advance Keele (sleeps 12 AM - 2 AM in Night 6; custom AI 0 disables, 1-20 active all night)
          const k = s.keele;
          if (k.phase === 'IDLE') {
            const keeleRange = getKeeleSpawnRange(s.hourIndex, s.customAiLevels);
            if (!keeleRange) {
              if (k.spawnTimer !== 30) {
                s.keele = { ...k, spawnTimer: 30 };
              }
            } else {
              let effectiveSpawnTimer = k.spawnTimer;
              if (hourChanged && !s.customAiLevels) {
                effectiveSpawnTimer =
                  prevHourIndex < 2
                    ? getKeeleSpawnDelay(s.hourIndex, s.customAiLevels)
                    : Math.min(k.spawnTimer, keeleRange[1]);
              }
              const nextSpawn = effectiveSpawnTimer - dt;
              if (nextSpawn <= 0) {
                const targetRoom = pickEligibleKeeleRoom(nextThreats);
                if (!targetRoom) {
                  s.keele = { ...k, spawnTimer: 2.0 };
                } else {
                  const firstBangIndex = pickNextKeeleBangIndex(k.lastBangIndex);
                  night6Audio.playKeeleVentBang(
                    firstBangIndex,
                    s.cameraOpen && s.activeCamera === targetRoom
                  );
                  s.keele = {
                    phase: 'BANGING_VENT',
                    room: targetRoom,
                    spawnTimer: 0,
                    bangTimer: getKeeleBangDurationSeconds(s.hourIndex, s.customAiLevels),
                    animTimer: KEELE_BANG_INTERVAL_SECONDS,
                    frame: 0,
                    lastBangIndex: firstBangIndex,
                    repelDelayTimer: 0,
                    fleeTimer: 0,
                    ventAttackTimer: 0,
                  };
                  startCctvStaticForCameras([targetRoom], 550);
                  forceSyncAfterFlash = true;
                }
              } else {
                s.keele = { ...k, spawnTimer: nextSpawn };
              }
            }
          } else if (k.phase === 'BANGING_VENT') {
            if (k.repelDelayTimer > 0) {
              const remainingRepel =
                keeleRepelDeadlineRef.current > 0
                  ? (keeleRepelDeadlineRef.current - now) / 1000
                  : k.repelDelayTimer - dt;
              if (remainingRepel <= 0) {
                triggerKeeleFlee(k.room);
                forceSyncAfterFlash = true;
              } else {
                let nextAnim = k.animTimer - dt;
                let nextFrame: 0 | 1 = k.frame;
                let nextLastBangIndex = k.lastBangIndex;
                if (nextAnim <= 0) {
                  while (nextAnim <= 0) {
                    nextAnim += KEELE_BANG_INTERVAL_SECONDS;
                    nextFrame = nextFrame === 0 ? 1 : 0;
                  }
                  nextLastBangIndex = pickNextKeeleBangIndex(nextLastBangIndex);
                  night6Audio.playKeeleVentBang(
                    nextLastBangIndex,
                    s.cameraOpen && s.activeCamera === k.room
                  );
                  forceSyncAfterFlash = true;
                }
                s.keele = {
                  ...k,
                  animTimer: nextAnim,
                  frame: nextFrame,
                  lastBangIndex: nextLastBangIndex,
                  repelDelayTimer: remainingRepel,
                };
              }
            } else {
              const nextBang = k.bangTimer - dt;
              if (nextBang <= 0) {
                const breachedRoom = k.room;
                s.keele = {
                  phase: 'IN_VENT',
                  room: null,
                  spawnTimer: 0,
                  bangTimer: 0,
                  animTimer: 0,
                  frame: 0,
                  lastBangIndex: k.lastBangIndex,
                  repelDelayTimer: 0,
                  fleeTimer: 0,
                  ventAttackTimer: 5.0,
                };
                night6Audio.stopKeeleVentBang();
                night6Audio.playKeeleVentCrawl();
                if (breachedRoom) {
                  startCctvStaticForCameras([breachedRoom], 300);
                }
                if (s.cameraOpen && breachedRoom && s.activeCamera === breachedRoom) {
                  s.staticBurstAlpha = 0.9;
                }
                forceSyncAfterFlash = true;
              } else {
                let nextAnim = k.animTimer - dt;
                let nextFrame: 0 | 1 = k.frame;
                let nextLastBangIndex = k.lastBangIndex;
                if (nextAnim <= 0) {
                  while (nextAnim <= 0) {
                    nextAnim += KEELE_BANG_INTERVAL_SECONDS;
                    nextFrame = nextFrame === 0 ? 1 : 0;
                  }
                  nextLastBangIndex = pickNextKeeleBangIndex(nextLastBangIndex);
                  night6Audio.playKeeleVentBang(
                    nextLastBangIndex,
                    s.cameraOpen && s.activeCamera === k.room
                  );
                  forceSyncAfterFlash = true;
                }
                s.keele = {
                  ...k,
                  bangTimer: nextBang,
                  animTimer: nextAnim,
                  frame: nextFrame,
                  lastBangIndex: nextLastBangIndex,
                };
              }
            }
          } else if (k.phase === 'FLEEING') {
            // Brief 250ms dedicated running exit frame before camera static burst & IDLE reset
            const nextFlee = k.fleeTimer - dt;
            if (nextFlee <= 0) {
              const fledRoom = k.room;
              s.keele = createInitialKeeleState(s.hourIndex, s.customAiLevels);
              if (fledRoom) {
                startCctvStaticForCameras([fledRoom], 550);
              }
              if (s.cameraOpen && fledRoom && s.activeCamera === fledRoom) {
                s.staticBurstAlpha = 0.9;
              }
              forceSyncAfterFlash = true;
            } else {
              s.keele = { ...k, fleeTimer: nextFlee };
            }
          } else if (k.phase === 'IN_VENT') {
            // IN_VENT: waits up to 5 seconds (or triggers immediately on [SPACE] CCTV toggle)
            const nextVent = k.ventAttackTimer - dt;
            if (nextVent <= 0 && !breachWho) {
              breachWho = 'keele';
              breachReason = 'Keele crawled through the vent and ambushed you.';
            } else {
              s.keele = { ...k, ventAttackTimer: Math.max(0, nextVent) };
            }
          }

          // Advance Withered Cheong (FNaC 2 Withered Penguin-style camera hazard)
          const c = s.cheong;
          if (c.phase === 'IDLE') {
            const cheongRange = getCheongCooldownRange(s.hourIndex, s.customAiLevels);
            if (!cheongRange) {
              if (c.cooldownTimer !== 30) {
                s.cheong = { ...c, cooldownTimer: 30 };
              }
            } else {
              const [, maxCheongDelay] = cheongRange;
              const effectiveCooldown =
                hourChanged && !s.customAiLevels
                  ? Math.min(c.cooldownTimer, maxCheongDelay)
                  : c.cooldownTimer;
              const nextCooldown = effectiveCooldown - dt;
              if (nextCooldown <= 0) {
                const targetRoom = pickCheongRoom(s.cameraOpen ? s.activeCamera : null);
                s.cheong = {
                  phase: 'WAITING_IN_CAM',
                  room: targetRoom,
                  cooldownTimer: 0,
                  spotTimer: 0,
                  glitchActive: false,
                  lockoutTimer: 0,
                };
                forceSyncAfterFlash = true;
              } else {
                s.cheong = { ...c, cooldownTimer: nextCooldown };
              }
            }
          } else if (c.phase === 'WAITING_IN_CAM') {
            if (s.cameraOpen && s.activeCamera === c.room) {
              s.cheong = {
                phase: 'SPOTTED',
                room: c.room,
                cooldownTimer: 0,
                spotTimer: getCheongDodgeWindowSeconds(s.hourIndex, s.customAiLevels),
                glitchActive: false,
                lockoutTimer: 0,
              };
              forceSyncAfterFlash = true;
            }
          } else if (c.phase === 'SPOTTED') {
            if (!s.cameraOpen || s.activeCamera !== c.room) {
              s.cheong = createInitialCheongState(s.hourIndex, s.customAiLevels);
              forceSyncAfterFlash = true;
            } else {
              const nextSpot = c.spotTimer - dt;
              if (nextSpot <= 0) {
                s.cheong = {
                  phase: 'LOCKED_OUT',
                  room: c.room,
                  cooldownTimer: 0,
                  spotTimer: 0,
                  glitchActive: true,
                  lockoutTimer: CHEONG_LOCKOUT_SECONDS,
                };
                cheongGlitchCancelRef.current?.();
                cheongGlitchCancelRef.current = night6Audio.playCheongGlitchCue(() => {
                  cheongGlitchCancelRef.current = null;
                  const curr = simRef.current;
                  if (!curr.isPlaying || curr.breachTriggered) return;
                  if (curr.cheong.phase === 'LOCKED_OUT') {
                    curr.cheong = { ...curr.cheong, glitchActive: false };
                    setCheong(curr.cheong);
                  }
                });
                forceSyncAfterFlash = true;
              } else {
                s.cheong = { ...c, spotTimer: nextSpot };
              }
            }
          } else {
            // LOCKED_OUT: 7.0s CCTV & phone lockout while reboot completes
            const nextLockout = c.lockoutTimer - dt;
            if (nextLockout <= 0) {
              cheongGlitchCancelRef.current?.();
              cheongGlitchCancelRef.current = null;
              s.cheong = createInitialCheongState(s.hourIndex, s.customAiLevels);
              forceSyncAfterFlash = true;
            } else {
              s.cheong = { ...c, lockoutTimer: nextLockout };
            }
          }

          if (breachWho) {
            s.breachTriggered = true;
            clearPendingPhoneEffects();
            night6Audio.stopArchiveDrone();
            callbacksRef.current.onJumpscare(breachWho, breachReason);
          }
        }
      }

      // Compute smooth flash curve immediately at ~30-60Hz when flashing, ~12Hz otherwise
      const flashNorm = Math.max(0, Math.min(1, s.flashRemaining / FLASH_DURATION_SECONDS));
      const nextFlashCurve = flashNorm > 0 ? Math.pow(flashNorm, 0.65) : 0;

      uiSyncAccum += dt;
      if (
        forceSyncAfterFlash ||
        uiSyncAccum >= 0.05 ||
        nextFlashCurve > 0.001
      ) {
        uiSyncAccum = 0;
        setFlashCurve(nextFlashCurve);
        setFlashCooldownRemaining(s.flashCooldownRemaining);
        setStaticBurstAlpha(s.staticBurstAlpha);
        setPhones(s.phones);
        setThreats(s.threats);
        setKeele(s.keele);
        setCheong(s.cheong);
        setShredderActive(s.shredderAnimRemaining > 0);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(feedbackTimerRef.current);
      clearPendingPhoneEffects();
    };
  }, [
    clearPendingPhoneEffects,
    recordCctvMoves,
    startCctvStaticForCameras,
    triggerKeeleFlee,
  ]);

  // Lightweight Night 6 replay snapshot capture for Secret Ending monitor
  useEffect(() => {
    if (!isPlaying) return;

    const captureTick = () => {
      const s = simRef.current;
      if (!s.isPlaying || s.breachTriggered) return;

      const flashNorm = Math.max(
        0,
        Math.min(1, s.flashRemaining / FLASH_DURATION_SECONDS)
      );
      const flashGlow = !s.cameraOpen && flashNorm > 0 ? Math.pow(flashNorm, 0.65) : 0;
      const hallThreats = s.threats
        .filter(
          (
            t
          ): t is Night6ThreatState & {
            node: 'HALL_FAR' | 'HALL_MID' | 'HALL_NEAR';
          } =>
            t.aggression > 0 &&
            (t.node === 'HALL_FAR' ||
              t.node === 'HALL_MID' ||
              t.node === 'HALL_NEAR')
        )
        .map((t) => ({ id: t.id, node: t.node }));

      const camThreats = s.threats
        .filter(
          (
            t
          ): t is Night6ThreatState & {
            node: Night6CameraId;
          } =>
            t.aggression > 0 &&
            t.node !== 'HALL_FAR' &&
            t.node !== 'HALL_MID' &&
            t.node !== 'HALL_NEAR'
        )
        .map((t) => ({ id: t.id, node: t.node }));

      const activePhone = s.phones[s.activeCamera];
      const cheongVisibleInCam =
        (s.cheong.phase === 'SPOTTED' && s.cheong.room === s.activeCamera) ||
        (s.cheong.phase === 'LOCKED_OUT' &&
          s.cheong.glitchActive &&
          s.cheong.room === s.activeCamera);

      gameplayReplayStore.recordFrame('night6', {
        t: Date.now(),
        pan: panRef.current,
        flashGlow,
        cameraOpen: s.cameraOpen,
        activeCamera: s.activeCamera,
        hourLabel: hourLabelRef.current,
        hallThreats,
        camThreats,
        keele: {
          phase: s.keele.phase,
          room: s.keele.room,
          frame: s.keele.frame,
        },
        cheongVisibleInCam,
        phoneRinging: Boolean(
          activePhone && (activePhone.cueing || activePhone.ringFlashRemaining > 0)
        ),
        shadowWynceVariant: shadowWynceVariantRef.current,
        shadowWynceSeenInHall: shadowWynceHallPhaseRef.current === 'SEEN',
      });
    };

    captureTick();
    const id = window.setInterval(captureTick, REPLAY_CAPTURE_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const translatePercent = -((pan + 1) / 2) * 28;
  const awakeThreats = threats.filter((t) => t.aggression > 0);
  const hallwayVisibleThreats = awakeThreats.filter(
    (t) => t.id !== jumpscareAttacker
  );
  const hallFarThreats = hallwayVisibleThreats.filter((t) => t.node === 'HALL_FAR');
  const hallMidThreats = hallwayVisibleThreats.filter((t) => t.node === 'HALL_MID');
  const hallNearThreats = hallwayVisibleThreats.filter((t) => t.node === 'HALL_NEAR');
  const centerHallGlow = !cameraOpen ? flashCurve : 0;

  return (
    <div className="relative w-full h-full bg-black overflow-hidden select-none">
      {/* === 2D ARCHIVE BASEMENT STAGE WRAPPED IN CYLINDRICAL 2.5D PROJECTION === */}
      <div
        className={monitorFlip.showCameraFeed ? 'hidden' : 'relative w-full h-full overflow-hidden touch-none'}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      >
        <CylindricalStage
          curveStrength={DEFAULT_CURVE_STRENGTH}
          horizontalFov={DEFAULT_HORIZONTAL_FOV}
          enabled={!monitorFlip.showCameraFeed}
        >
          <div
            className="relative -top-[2px] h-[calc(100%+4px)] transition-transform duration-200 ease-out"
            style={{
              left: '-2px',
              width: 'calc(139% + 6px)',
              transform: `translate3d(${translatePercent}%, 0, 0)`,
              filter: 'saturate(0.24) contrast(1.08)',
            }}
          >
            {/* Base Concrete Basement Walls & Cinderblock Texture Across Panoramic Width */}
            <div
              className="absolute -inset-[2px]"
              style={{
                background:
                  'radial-gradient(ellipse 46% 52% at 50% 35%, #232a32 0%, #14191f 48%, #07090d 100%)',
              }}
            >
              <div
                className="absolute -inset-[2px] opacity-30"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(4,6,8,0.88) 1px, rgba(255,255,255,0.04) 2px, transparent 3px), linear-gradient(to bottom, rgba(4,6,8,0.88) 1px, rgba(255,255,255,0.03) 2px, transparent 3px)',
                  backgroundSize: '78px 38px',
                }}
              />
            </div>

            {/* Overhead Industrial Steel Conduit Pipes Across Side Walls */}
            <div
              className="absolute top-6 inset-x-0 h-4 border-y border-black/85 pointer-events-none"
              style={{
                background:
                  'linear-gradient(to bottom, #1e252e 0%, #64748b 30%, #334155 62%, #0f141a 100%)',
                boxShadow: '0 8px 16px rgba(0,0,0,0.8)',
              }}
            />
            <div
              className="absolute top-12 inset-x-0 h-2.5 border-y border-black/85 pointer-events-none"
              style={{
                background:
                  'linear-gradient(to bottom, #1f242b 0%, #475569 35%, #1e293b 80%, #090d12 100%)',
              }}
            />

            {/* Left Archive Wall Wing */}
            <div className="absolute inset-y-0 left-0 w-[14%] overflow-hidden pointer-events-none">
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse 80% 70% at 65% 48%, rgba(148, 163, 184, 0.12) 0%, rgba(15, 23, 42, 0.4) 55%, rgba(2, 3, 5, 0.9) 100%)',
                }}
              />
              <div
                className="absolute bottom-0 inset-x-0 h-[18%] border-t-2 border-black"
                style={{
                  background: 'linear-gradient(to bottom, #161b22 0%, #07090d 100%)',
                }}
              />
            </div>

            {/* Right Archive Wall Wing */}
            <div className="absolute inset-y-0 right-0 w-[14%] overflow-hidden pointer-events-none">
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse 80% 70% at 35% 48%, rgba(148, 163, 184, 0.12) 0%, rgba(15, 23, 42, 0.4) 55%, rgba(2, 3, 5, 0.9) 100%)',
                }}
              />
              <div
                className="absolute bottom-0 inset-x-0 h-[18%] border-t-2 border-black"
                style={{
                  background: 'linear-gradient(to bottom, #161b22 0%, #07090d 100%)',
                }}
              />
            </div>

          {/* === CENTER BAY: DEPTH-LIT ARCHIVE HALLWAY (FLASHED BY [Z]) === */}
          <div className="absolute inset-y-0 left-[14%] right-[14%] overflow-hidden border-x-4 border-stone-950 z-10">
            {/* 1. Deep Archive Room Scene + School Basement Props + Hallway Animatronics (z-10) */}
            <div className="absolute inset-0 bottom-[21%] overflow-hidden z-10">
              {/* Base Archive Room Backdrop */}
              <img
                src={archiveHallwayImg}
                alt="Axcel Academy Archive Basement"
                draggable={false}
                referrerPolicy="no-referrer"
                className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] object-fill pointer-events-none select-none"
                style={{ filter: 'brightness(1.32) contrast(1.12)' }}
              />

              {/* Axcel Academy School Basement Props */}

              {/* Right Leaning Wooden Broomstick + Janitor Bucket + Rolled Classroom Posters */}
              <div className="absolute bottom-[8%] right-[9%] flex items-end gap-2 pointer-events-none">
                <div className="relative w-10 h-28 flex items-end justify-center">
                  <div className="w-1.5 h-24 bg-[#6f4a27] border border-black/70 rotate-[9deg] origin-bottom" />
                  <div className="absolute bottom-0 left-1.5 w-7 h-5 bg-stone-400 border border-stone-900 rounded-xs" />
                </div>
                <div className="w-9 h-8 bg-slate-600 border-2 border-stone-950 rounded-b-sm" />
              </div>

              {/* Scattered Loose-Leaf Test Papers on Archive Floor */}
              <div className="absolute bottom-[3%] left-[39%] w-10 h-6 bg-slate-200/70 border border-slate-500 rotate-12 pointer-events-none" />
              <div className="absolute bottom-[5%] left-[54%] w-9 h-5 bg-amber-100/65 border border-stone-600 -rotate-12 pointer-events-none" />

              {/* HALL_FAR Stage 1 Dedicated Hallway Sprites (~1.45x shelving height, occluded behind left pillar & right 3D drawer) */}
              {hallFarThreats.map((threat, idx) => {
                const isWynceHidingBehindPillar =
                  hallFarThreats.length === 3 && threat.id === 'mr_wynce';
                const leftPct = isWynceHidingBehindPillar
                  ? 38.2
                  : 50 + (idx - (hallFarThreats.length - 1) / 2) * 12;
                const bottomPct = isWynceHidingBehindPillar ? 35 : 34;

                return (
                  <div
                    key={threat.id}
                    className="absolute -translate-x-1/2 h-[38%] pointer-events-none flex items-end justify-center z-10"
                    style={{
                      left: `${leftPct}%`,
                      bottom: `${bottomPct}%`,
                    }}
                  >
                    <div className="relative h-full w-auto flex items-end justify-center">
                      <Night6Sprite
                        id={threat.id}
                        mode="archive"
                        srcOverride={NIGHT6_HALLWAY_SPRITE_SRC[threat.id]}
                        filterOverride="brightness(0.42) contrast(1.42) saturate(0.68) drop-shadow(0 12px 20px rgba(0, 0, 0, 0.96))"
                        className="relative h-full w-auto max-w-none"
                      />
                    </div>
                  </div>
                );
              })}

              {/* Foreground Left Concrete Pillar Occlusion Layer (hides Mr. Wynce behind pillar when all 3 are at Stage 1) */}
              <img
                src={archiveHallwayImg}
                alt=""
                aria-hidden="true"
                draggable={false}
                referrerPolicy="no-referrer"
                className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] object-fill pointer-events-none select-none z-[15]"
                style={{
                  filter: 'brightness(1.32) contrast(1.12)',
                  clipPath: 'polygon(34.5% 15.0%, 39.3% 15.0%, 39.4% 65.4%, 34.6% 65.4%)',
                }}
              />

              {/* Foreground 3D Rolling Filing Drawer Occlusion Layer (keeps Stage 1 threats cleanly behind drawer) */}
              <img
                src={archiveHallwayImg}
                alt=""
                aria-hidden="true"
                draggable={false}
                referrerPolicy="no-referrer"
                className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] object-fill pointer-events-none select-none z-[15]"
                style={{
                  filter: 'brightness(1.32) contrast(1.12)',
                  clipPath:
                    'polygon(62.5% 54.8%, 72.4% 55.2%, 72.4% 70.6%, 69.2% 73.7%, 61.4% 71.0%, 60.7% 66.5%, 60.7% 62.0%, 62.5% 61.4%)',
                }}
              />

              {/* HALL_MID Stage 2 Dedicated Hallway Sprites (~2.3x, always solid under room darkness mask) */}
              {hallMidThreats.map((threat, idx) => (
                <div
                  key={threat.id}
                  className="absolute bottom-[16%] -translate-x-1/2 h-[62%] pointer-events-none flex items-end justify-center z-20"
                  style={{
                    left: `${51 + (idx - (hallMidThreats.length - 1) / 2) * 16}%`,
                  }}
                >
                  <div className="relative h-full w-auto flex items-end justify-center">
                    <Night6Sprite
                      id={threat.id}
                      mode="archive"
                      srcOverride={NIGHT6_HALLWAY_SPRITE_SRC[threat.id]}
                      filterOverride="brightness(0.48) contrast(1.38) saturate(0.74) drop-shadow(0 16px 24px rgba(0, 0, 0, 0.96))"
                      className="relative h-full w-auto max-w-none"
                    />
                  </div>
                </div>
              ))}

              {/* HALL_NEAR Stage 3 Dedicated Hallway Sprites (towering proportionately high over desk, always solid under room darkness mask) */}
              {shadowWynceHallPhase === 'SEEN' && (
                <div
                  className="absolute bottom-[-56%] -translate-x-1/2 h-[158%] pointer-events-none flex items-end justify-center z-[29]"
                  style={{
                    left: hallNearThreats.length > 0 ? '36%' : '50%',
                  }}
                >
                  <img
                    src={SHADOW_WYNCE_HALL_SRC}
                    alt="Shadow Wynce"
                    draggable={false}
                    className="relative h-full w-auto max-w-none object-contain pointer-events-none select-none"
                    style={{
                      filter:
                        'brightness(0.58) contrast(1.34) saturate(0.82) drop-shadow(0 20px 28px rgba(0, 0, 0, 0.98))',
                    }}
                  />
                </div>
              )}

              {hallNearThreats.map((threat, idx) => (
                <div
                  key={threat.id}
                  className="absolute bottom-[-56%] -translate-x-1/2 h-[158%] pointer-events-none flex items-end justify-center z-30"
                  style={{
                    left: `${50 + (idx - (hallNearThreats.length - 1) / 2) * 24}%`,
                  }}
                >
                  <div className="relative h-full w-auto flex items-end justify-center">
                    <Night6Sprite
                      id={threat.id}
                      mode="archive"
                      srcOverride={NIGHT6_HALLWAY_SPRITE_SRC[threat.id]}
                      filterOverride="brightness(0.54) contrast(1.34) saturate(0.78) drop-shadow(0 20px 28px rgba(0, 0, 0, 0.98))"
                      className="relative h-full w-auto max-w-none"
                    />
                  </div>
                </div>
              ))}

              {/* Hallway Radial Depth Darkness Mask (Same tunnel depth style as Nights 1-5 unlit doors, slightly more visible; lifted by [Z] flash) */}
              <div
                className="absolute -inset-[2px] pointer-events-none z-40"
                style={{
                  backgroundImage:
                    'radial-gradient(ellipse 44% 58% at 50% 44%, rgba(0, 0, 0, 0.94) 0%, rgba(0, 0, 0, 0.94) 34%, rgba(0, 0, 0, 0.82) 52%, rgba(0, 0, 0, 0.66) 69%, rgba(0, 0, 0, 0.57) 85%, rgba(0, 0, 0, 0.50) 100%)',
                  opacity: Math.max(0.05, 1 - centerHallGlow * 0.94),
                }}
              />

              {/* Z-Key Strobe Beam Bloom */}
              {centerHallGlow > 0.01 && (
                <div
                  className="absolute -inset-[2px] pointer-events-none z-40"
                  style={{
                    background:
                      'radial-gradient(ellipse 68% 66% at 50% 46%, rgba(241, 245, 249, 0.34) 0%, rgba(226, 232, 240, 0.12) 45%, transparent 78%)',
                    opacity: centerHallGlow,
                  }}
                />
              )}
            </div>
          </div>

            {/* 2. Extended Foreground Archive Desk + 5 Interactive Props (Spans wider across panoramic view, z-20) */}
            <div className="absolute bottom-0 inset-x-0 h-[31%] z-20 pointer-events-none">
              {/* Overhead Localized Desk Light Pool (centered, fading into deep shadow on sides) */}
              <div
                className="absolute -top-12 inset-x-[12%] h-28 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(ellipse 56% 72% at 50% 78%, rgba(203, 213, 225, 0.24) 0%, rgba(148, 163, 184, 0.08) 48%, transparent 78%)',
                }}
              />

              {/* Concrete Office Floor Under Desk */}
              <div
                className="absolute bottom-0 inset-x-0 h-[55%] border-t border-black"
                style={{
                  background:
                    'radial-gradient(ellipse 68% 90% at 50% 15%, #161c24 0%, #0c1016 58%, #040508 100%)',
                }}
              />

              {/* Extended Main Archive Desk Body */}
              <div className="relative mx-auto w-[74%] h-full flex flex-col justify-end pb-2">
                {/* Subtle Non-Clickable Background Cables behind Left Control Box & Cassette Deck */}
                <svg
                  viewBox="0 0 1000 90"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-[52%] inset-x-0 w-full h-16 z-10 overflow-visible"
                >
                  {/* Cable behind Left Control Box curving off the back edge */}
                  <path
                    d="M 104 68 C 96 42, 74 34, 60 66"
                    fill="none"
                    stroke="rgba(0, 0, 0, 0.72)"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 104 66 C 96 40, 74 32, 60 64"
                    fill="none"
                    stroke="#0d1117"
                    strokeWidth="3.8"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 102 64 C 95 40, 75 33, 62 61"
                    fill="none"
                    stroke={`rgba(148, 163, 184, ${(0.18 + centerHallGlow * 0.34).toFixed(2)})`}
                    strokeWidth="1"
                    strokeLinecap="round"
                  />

                  {/* Dual Dark Cables behind Center Cassette Deck */}
                  <path
                    d="M 465 66 C 452 30, 405 24, 388 68"
                    fill="none"
                    stroke="rgba(0, 0, 0, 0.78)"
                    strokeWidth="6.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 465 64 C 452 28, 405 22, 388 66"
                    fill="none"
                    stroke="#0b0f15"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 463 62 C 451 28, 406 23, 390 63"
                    fill="none"
                    stroke={`rgba(186, 200, 218, ${(0.22 + centerHallGlow * 0.42).toFixed(2)})`}
                    strokeWidth="1.1"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 522 65 C 538 35, 574 38, 592 69"
                    fill="none"
                    stroke="rgba(0, 0, 0, 0.75)"
                    strokeWidth="5.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 522 63 C 538 33, 574 36, 592 67"
                    fill="none"
                    stroke="#11161f"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 524 61 C 539 34, 573 37, 590 64"
                    fill="none"
                    stroke={`rgba(148, 163, 184, ${(0.16 + centerHallGlow * 0.36).toFixed(2)})`}
                    strokeWidth="0.9"
                    strokeLinecap="round"
                  />
                </svg>

                {/* Interactive Desk Props Surface Row (Exact Positions & Hitboxes Preserved) */}
                <div className="relative z-20 flex items-end justify-between px-10 -mb-1 pointer-events-auto">
                  {/* Non-Interactable Decorative Props: Small Coca-Cola Can + Simplified Maneki-Neko Cat */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute bottom-0 left-[61%] -translate-x-1/2 z-10 flex items-end gap-1.5"
                    style={{
                      filter: `brightness(${(0.76 + centerHallGlow * 0.28).toFixed(2)}) contrast(1.06) saturate(0.78)`,
                    }}
                  >
                    {/* Small Coca-Cola Can */}
                    <div className="relative w-6 h-9 flex flex-col items-center">
                      {/* Soft Dark Contact Shadow */}
                      <span
                        className="pointer-events-none absolute -bottom-1 -inset-x-1 h-2 rounded-full -z-10"
                        style={{
                          background:
                            'radial-gradient(ellipse at center, rgba(0,0,0,0.94) 0%, rgba(0,0,0,0.48) 58%, transparent 82%)',
                        }}
                      />
                      {/* Aluminum Top Rim & Pull Tab */}
                      <div
                        className="w-[22px] h-1 rounded-t-full border-x border-t border-stone-950 relative"
                        style={{
                          background:
                            'linear-gradient(90deg, #334155 0%, #94a3b8 42%, #cbd5e1 55%, #475569 80%, #1e293b 100%)',
                        }}
                      >
                        <span className="absolute left-1/2 -translate-x-1/2 -top-[1px] w-1.5 h-[2px] rounded-full bg-slate-900/75" />
                      </div>
                      {/* Cylindrical Red Can Body */}
                      <div
                        className="relative w-full flex-1 border-x border-stone-950 overflow-hidden"
                        style={{
                          background:
                            'linear-gradient(90deg, #2d0608 0%, #6f1015 26%, #9b1b22 46%, #7d1319 64%, #3c080b 86%, #1a0304 100%)',
                          boxShadow:
                            centerHallGlow > 0.01
                              ? `inset 0 2px 3px rgba(248,250,252,${(0.28 * centerHallGlow).toFixed(2)})`
                              : undefined,
                        }}
                      >
                        {/* Simplified Coca-Cola White Dynamic Ribbon & Script Mark */}
                        <svg viewBox="0 0 20 26" className="w-full h-full">
                          <path
                            d="M 0 18 Q 7 15, 13 17 T 20 15"
                            fill="none"
                            stroke="rgba(226, 232, 240, 0.72)"
                            strokeWidth="1.25"
                          />
                          <text
                            x="10"
                            y="13"
                            textAnchor="middle"
                            fill="rgba(241, 245, 249, 0.82)"
                            fontSize="4.6"
                            fontFamily="serif"
                            fontStyle="italic"
                            fontWeight="bold"
                            transform="rotate(-16 10 13)"
                          >
                            Coca-Cola
                          </text>
                        </svg>
                      </div>
                      {/* Aluminum Bottom Taper Rim */}
                      <div
                        className="w-[22px] h-[3px] rounded-b-xs border-x border-b border-stone-950"
                        style={{
                          background:
                            'linear-gradient(90deg, #1e293b 0%, #64748b 45%, #334155 80%, #0f172a 100%)',
                        }}
                      />
                    </div>

                    {/* Simplified Low-Detail Maneki-Neko Cat */}
                    <div className="relative w-11 h-14">
                      {/* Soft Dark Contact Shadow */}
                      <span
                        className="pointer-events-none absolute -bottom-1 inset-x-0.5 h-2 rounded-full -z-10"
                        style={{
                          background:
                            'radial-gradient(ellipse at center, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.52) 58%, transparent 82%)',
                        }}
                      />
                      <svg viewBox="0 0 40 48" className="w-full h-full drop-shadow-[0_3px_5px_rgba(0,0,0,0.88)]">
                        <defs>
                          <linearGradient id={`maneki-body-grad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#cfc9ba" />
                            <stop offset="58%" stopColor="#9d9686" />
                            <stop offset="100%" stopColor="#585348" />
                          </linearGradient>
                        </defs>

                        {/* Simple Flat Cushion Base */}
                        <rect x="7" y="40" width="26" height="6" rx="2" fill="#5c1619" stroke="#0c0a09" strokeWidth="1.4" />
                        <line x1="9" y1="42" x2="31" y2="42" stroke="#993236" strokeWidth="0.9" opacity="0.55" />

                        {/* Raised Left Beckoning Paw */}
                        <path
                          d="M 6 24 Q 3 13 9 11 Q 14 11 14 21 Z"
                          fill={`url(#maneki-body-grad-${uid})`}
                          stroke="#0c0a09"
                          strokeWidth="1.4"
                        />
                        <circle cx="9.5" cy="14.5" r="1.5" fill="#9a6b6b" opacity="0.65" />

                        {/* Rounded Simplified Cat Torso */}
                        <path
                          d="M 10 41 Q 9 25 14 22 L 26 22 Q 31 25 30 41 Z"
                          fill={`url(#maneki-body-grad-${uid})`}
                          stroke="#0c0a09"
                          strokeWidth="1.5"
                        />

                        {/* Ears */}
                        <polygon points="10,12 12,3 17,9" fill="#b4ae9f" stroke="#0c0a09" strokeWidth="1.3" />
                        <polygon points="12,10 13,5.5 16,9" fill="#8f3a3a" />
                        <polygon points="30,12 28,3 23,9" fill="#979183" stroke="#0c0a09" strokeWidth="1.3" />
                        <polygon points="28,10 27,5.5 24,9" fill="#7c3131" />

                        {/* Simple Round Head */}
                        <ellipse cx="20" cy="15" rx="10.5" ry="8.5" fill={`url(#maneki-body-grad-${uid})`} stroke="#0c0a09" strokeWidth="1.5" />

                        {/* Simple Happy Eyes, Nose, Mouth & Whiskers */}
                        <path d="M 14.5 14 Q 16 12.2 17.5 14" fill="none" stroke="#1c1917" strokeWidth="1.3" strokeLinecap="round" />
                        <path d="M 22.5 14 Q 24 12.2 25.5 14" fill="none" stroke="#1c1917" strokeWidth="1.3" strokeLinecap="round" />
                        <polygon points="19,16 21,16 20,17.4" fill="#7f1d1d" />
                        <path d="M 18.2 18.4 Q 20 19.6 21.8 18.4" fill="none" stroke="#1c1917" strokeWidth="1" strokeLinecap="round" />
                        <line x1="10.5" y1="15.5" x2="13.5" y2="16" stroke="#292524" strokeWidth="0.8" />
                        <line x1="10.5" y1="17.5" x2="13.5" y2="17.5" stroke="#292524" strokeWidth="0.8" />
                        <line x1="29.5" y1="15.5" x2="26.5" y2="16" stroke="#292524" strokeWidth="0.8" />
                        <line x1="29.5" y1="17.5" x2="26.5" y2="17.5" stroke="#292524" strokeWidth="0.8" />

                        {/* Red Collar & Gold Bell */}
                        <path d="M 13 22 Q 20 24.5 27 22" fill="none" stroke="#7f1d1d" strokeWidth="2.4" strokeLinecap="round" />
                        <circle cx="20" cy="24.2" r="2.2" fill="#a16207" stroke="#0c0a09" strokeWidth="1" />

                        {/* Simple Oval Gold Koban Coin */}
                        <ellipse cx="20" cy="32.5" rx="3.4" ry="4.6" fill="#9a7215" stroke="#0c0a09" strokeWidth="1.1" />
                        <line x1="18.2" y1="32.5" x2="21.8" y2="32.5" stroke="#422006" strokeWidth="0.9" />

                        {/* Resting Right Paw */}
                        <ellipse cx="27.5" cy="33" rx="2.8" ry="3.5" fill="#8f897b" stroke="#0c0a09" strokeWidth="1.2" />
                      </svg>
                    </div>
                  </div>
                  {/* Prop 1: Desk Power Strip */}
                  <button
                    type="button"
                    onClick={() => handlePropClick('power_strip')}
                    aria-label={PROP_LABELS.power_strip}
                    style={{
                      background:
                        'linear-gradient(174deg, #4b5564 0%, #2f3845 44%, #1b222c 84%, #0f141a 100%)',
                      boxShadow: `0 7px 14px rgba(0,0,0,0.95), 0 2px 3px rgba(0,0,0,0.98), inset 0 1px 1px rgba(226,232,240,${(
                        0.26 +
                        centerHallGlow * 0.34
                      ).toFixed(2)}), inset 0 -2px 4px rgba(0,0,0,0.88)`,
                    }}
                    className="group relative flex items-center gap-2 px-3 py-2 border-2 border-stone-950 rounded-xs cursor-pointer hover:brightness-110 data-[stage-hover=true]:brightness-110 active:scale-95 data-[stage-active=true]:scale-95 transition"
                  >
                    {/* Soft Dark Contact Shadow Under Control Box */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-2 -inset-x-1.5 h-2.5 rounded-full -z-10"
                      style={{
                        background:
                          'radial-gradient(ellipse at center, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.5) 55%, transparent 80%)',
                      }}
                    />
                    {/* Dynamic Flashlight Bounce Rim */}
                    {centerHallGlow > 0.01 && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-xs"
                        style={{
                          boxShadow: 'inset 0 2px 4px rgba(226, 232, 240, 0.32)',
                          opacity: centerHallGlow,
                        }}
                      />
                    )}
                    <span
                      className={`w-2.5 h-2.5 rounded-full border border-black ${
                        powerStripOn
                          ? 'bg-emerald-400 shadow-[0_0_8px_#34d399,inset_0_1px_1px_rgba(255,255,255,0.65)]'
                          : 'bg-slate-900 shadow-[inset_0_1px_2px_rgba(0,0,0,0.9)]'
                      }`}
                    />
                    <span className="flex gap-1.5">
                      <span className="w-2.5 h-2.5 bg-stone-950 border border-slate-500/45 shadow-[inset_0_1.5px_2.5px_rgba(0,0,0,0.95)]" />
                      <span className="w-2.5 h-2.5 bg-stone-950 border border-slate-500/45 shadow-[inset_0_1.5px_2.5px_rgba(0,0,0,0.95)]" />
                      <span className="w-2.5 h-2.5 bg-stone-950 border border-slate-500/45 shadow-[inset_0_1.5px_2.5px_rgba(0,0,0,0.95)]" />
                    </span>
                  </button>

                  {/* Prop 2: Crumpled Demerit Slips */}
                  <button
                    type="button"
                    onClick={() => handlePropClick('crumpled_slips')}
                    aria-label={PROP_LABELS.crumpled_slips}
                    className="group relative flex items-end gap-1.5 p-1 cursor-pointer hover:brightness-110 data-[stage-hover=true]:brightness-110 transition"
                  >
                    {/* Soft Dark Contact Shadow Under Crumpled Papers */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-1 inset-x-0 h-2.5 rounded-full -z-10"
                      style={{
                        background:
                          'radial-gradient(ellipse at center, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.45) 60%, transparent 82%)',
                      }}
                    />
                    <span
                      className="w-5 h-5 rounded-full border border-stone-950 rotate-12 shadow-[0_3px_5px_rgba(0,0,0,0.9)]"
                      style={{
                        background:
                          'radial-gradient(circle at 34% 28%, #d4dbe4 0%, #8b95a5 48%, #414954 100%)',
                        boxShadow:
                          centerHallGlow > 0.01
                            ? `0 3px 5px rgba(0,0,0,0.9), inset 0 1px 2px rgba(248,250,252,${(
                                0.35 * centerHallGlow
                              ).toFixed(2)})`
                            : undefined,
                      }}
                    />
                    <span
                      className="w-6 h-5 rounded-full border border-stone-950 -rotate-12 shadow-[0_3px_6px_rgba(0,0,0,0.92)]"
                      style={{
                        background:
                          'radial-gradient(circle at 36% 26%, #ded6c1 0%, #9b927d 52%, #4a453b 100%)',
                      }}
                    />
                    <span
                      className="w-4 h-4 rounded-full border border-stone-950 rotate-45 shadow-[0_3px_5px_rgba(0,0,0,0.9)]"
                      style={{
                        background:
                          'radial-gradient(circle at 35% 28%, #cfd6df 0%, #7d8796 52%, #39414b 100%)',
                      }}
                    />
                  </button>

                  {/* Prop 3: Archive Cassette Tape Recorder */}
                  <button
                    type="button"
                    onClick={() => handlePropClick('cassette_recorder')}
                    aria-label={PROP_LABELS.cassette_recorder}
                    style={{
                      background:
                        'linear-gradient(176deg, #3c4554 0%, #242b36 42%, #141921 86%, #0b0f14 100%)',
                      boxShadow: `0 8px 16px rgba(0,0,0,0.96), 0 2px 4px rgba(0,0,0,0.98), inset 0 1px 1px rgba(226,232,240,${(
                        0.28 +
                        centerHallGlow * 0.38
                      ).toFixed(2)}), inset 0 -2px 5px rgba(0,0,0,0.9)`,
                    }}
                    className="group relative w-24 h-12 border-2 border-stone-950 rounded-xs p-1.5 flex flex-col justify-between cursor-pointer hover:brightness-110 data-[stage-hover=true]:brightness-110 active:scale-95 data-[stage-active=true]:scale-95 transition"
                  >
                    {/* Soft Dark Contact Shadow Under Cassette Deck */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-2 -inset-x-2 h-3 rounded-full -z-10"
                      style={{
                        background:
                          'radial-gradient(ellipse at center, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.55) 56%, transparent 82%)',
                      }}
                    />
                    {/* Dynamic Flashlight Rim Highlight */}
                    {centerHallGlow > 0.01 && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-xs"
                        style={{
                          boxShadow:
                            'inset 0 2px 5px rgba(241, 245, 249, 0.34), inset 0 0 8px rgba(203, 213, 225, 0.14)',
                          opacity: centerHallGlow,
                        }}
                      />
                    )}
                    <div className="flex items-center justify-between px-1 bg-black/45 border border-stone-900/90 rounded-[1px] py-0.5 shadow-[inset_0_1.5px_4px_rgba(0,0,0,0.95)]">
                      <span
                        className={`w-4 h-4 rounded-full border-2 border-slate-400 bg-stone-950 flex items-center justify-center shadow-inner ${
                          cassetteSpinning ? 'animate-spin' : ''
                        }`}
                      >
                        <span className="w-1 h-2 bg-slate-300" />
                      </span>
                      <span className="text-[7px] font-mono text-amber-200/90 tracking-widest drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
                        #06
                      </span>
                      <span
                        className={`w-4 h-4 rounded-full border-2 border-slate-400 bg-stone-950 flex items-center justify-center shadow-inner ${
                          cassetteSpinning ? 'animate-spin' : ''
                        }`}
                      >
                        <span className="w-1 h-2 bg-slate-300" />
                      </span>
                    </div>
                    <div className="flex gap-1">
                      <span className="flex-1 h-2 bg-stone-950 border-t border-slate-700/40 shadow-[inset_0_1px_2px_rgba(0,0,0,0.95)]" />
                      <span className="w-3 h-2 bg-gradient-to-b from-red-500 to-red-900 border border-black/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]" />
                      <span className="w-3 h-2 bg-gradient-to-b from-slate-400 to-slate-700 border border-black/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]" />
                    </div>
                  </button>

                  {/* Prop 4: Disciplinary Case Files */}
                  <button
                    type="button"
                    onClick={() => handlePropClick('disciplinary_folders')}
                    aria-label={PROP_LABELS.disciplinary_folders}
                    className="group relative w-28 h-10 flex flex-col justify-end cursor-pointer hover:brightness-110 data-[stage-hover=true]:brightness-110 transition"
                  >
                    {/* Soft Dark Contact Shadow Under Stacked Books/Files */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-1.5 -inset-x-1 h-2.5 rounded-full -z-10"
                      style={{
                        background:
                          'radial-gradient(ellipse at center, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.52) 58%, transparent 82%)',
                      }}
                    />
                    <span
                      className="w-24 h-3 border border-stone-950 -rotate-2 translate-x-2 shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
                      style={{
                        background:
                          'linear-gradient(180deg, #cbb996 0%, #9b8969 65%, #665840 100%)',
                        boxShadow:
                          centerHallGlow > 0.01
                            ? `0 2px 4px rgba(0,0,0,0.85), inset 0 1px 1px rgba(254,243,199,${(
                                0.42 * centerHallGlow
                              ).toFixed(2)})`
                            : undefined,
                      }}
                    />
                    <span
                      className="w-26 h-3.5 border border-stone-950 rotate-1 shadow-[0_3px_5px_rgba(0,0,0,0.9)]"
                      style={{
                        background:
                          'linear-gradient(180deg, #9a6024 0%, #714316 55%, #42250b 100%)',
                      }}
                    />
                    <span
                      className="w-28 h-4 border-2 border-stone-950 px-1.5 flex items-center shadow-[0_4px_8px_rgba(0,0,0,0.92)]"
                      style={{
                        background:
                          'linear-gradient(180deg, #4b525c 0%, #2f353d 55%, #1b1f25 100%)',
                        boxShadow: `0 4px 8px rgba(0,0,0,0.92), inset 0 1px 0 rgba(226,232,240,${(
                          0.18 +
                          centerHallGlow * 0.28
                        ).toFixed(2)})`,
                      }}
                    >
                      <span className="text-[7px] font-mono font-bold text-slate-200 tracking-wider drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
                        FILES 011-016
                      </span>
                    </span>
                  </button>

                  {/* Prop 5: Desk-Side Paper Shredder */}
                  <button
                    type="button"
                    onClick={() => handlePropClick('paper_shredder')}
                    aria-label={PROP_LABELS.paper_shredder}
                    style={{
                      background:
                        'linear-gradient(162deg, #3c4553 0%, #242b36 45%, #12171f 85%, #090c11 100%)',
                      boxShadow: `0 10px 18px rgba(0,0,0,0.96), 0 2px 4px rgba(0,0,0,0.98), inset 0 1px 1px rgba(226,232,240,${(
                        0.24 +
                        centerHallGlow * 0.36
                      ).toFixed(2)}), inset 0 -3px 6px rgba(0,0,0,0.92)`,
                    }}
                    className="group relative w-16 h-16 border-2 border-stone-950 rounded-xs flex flex-col items-center pt-1.5 cursor-pointer hover:brightness-110 data-[stage-hover=true]:brightness-110 active:scale-95 data-[stage-active=true]:scale-95 transition"
                  >
                    {/* Soft Dark Contact Shadow Under Shredder */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-2 -inset-x-1.5 h-3 rounded-full -z-10"
                      style={{
                        background:
                          'radial-gradient(ellipse at center, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.55) 56%, transparent 82%)',
                      }}
                    />
                    {/* Dynamic Flashlight Rim Highlight */}
                    {centerHallGlow > 0.01 && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-xs"
                        style={{
                          boxShadow: 'inset 0 2px 4px rgba(226, 232, 240, 0.3)',
                          opacity: centerHallGlow,
                        }}
                      />
                    )}
                    <span
                      style={{
                        background:
                          'linear-gradient(180deg, #e2e8f0 0%, #cbd5e1 65%, #94a3b8 100%)',
                      }}
                      className={`w-8 border border-stone-700 shadow-[0_2px_4px_rgba(0,0,0,0.6)] transition-all duration-150 ${
                        shredderActive ? 'h-1.5 -mt-1' : 'h-4 -mt-3.5'
                      }`}
                    />
                    <span className="w-11 h-1.5 bg-black border border-slate-600/70 mt-1 shadow-[inset_0_1px_2px_rgba(0,0,0,1)]" />
                    <span className="mt-2 w-11 h-6 bg-stone-950 border border-stone-700/60 flex items-center justify-center shadow-[inset_0_2px_5px_rgba(0,0,0,0.95)]">
                      <span className="w-7 h-[2px] bg-red-500/85 shadow-[0_0_5px_rgba(239,68,68,0.65)]" />
                    </span>
                  </button>
                </div>

                {/* Desk Tabletop Plank — Weathered Dark Metal / Worn Laminate + Overhead Light Pool + Specular Front Rim */}
                <div
                  className="relative h-7 w-full border-2 border-stone-950 rounded-xs overflow-hidden shadow-[0_14px_28px_rgba(0,0,0,0.98)]"
                  style={{
                    background:
                      'linear-gradient(180deg, #3c4553 0%, #2a323e 26%, #1c222b 68%, #11161d 100%)',
                  }}
                >
                  {/* Soft Overhead Light Pool Centered in the Middle (Fading to Deep Shadow Left/Right) */}
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(ellipse 48% 130% at 50% 8%, rgba(203, 213, 225, 0.25) 0%, rgba(100, 116, 139, 0.1) 46%, rgba(3, 5, 8, 0.68) 100%)',
                    }}
                  />
                  {/* Subtle Surface Grime, Scuffs & Laminate Micro-Grain */}
                  <div
                    className="pointer-events-none absolute inset-0 opacity-30 mix-blend-overlay"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(90deg, transparent 0 18px, rgba(0,0,0,0.45) 18px 19px, transparent 19px 47px), repeating-linear-gradient(180deg, rgba(255,255,255,0.06) 0 1px, rgba(0,0,0,0.22) 1px 4px)',
                    }}
                  />
                  {/* Top Specular Edge Bevel + Worn Metallic Front Rim Highlight */}
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(148,163,184,0.06) 0%, rgba(148,163,184,0.28) 28%, rgba(226,232,240,0.48) 50%, rgba(148,163,184,0.28) 72%, rgba(148,163,184,0.06) 100%)',
                    }}
                  />
                  <div
                    className="pointer-events-none absolute inset-x-0 top-[46%] h-[2px]"
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(148,163,184,0.04) 0%, rgba(148,163,184,0.16) 32%, rgba(203,213,225,0.34) 50%, rgba(148,163,184,0.16) 68%, rgba(148,163,184,0.04) 100%)',
                    }}
                  />
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-2"
                    style={{
                      background: 'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.72) 100%)',
                    }}
                  />
                  {/* Dynamic [Z] Flashlight Bounce Rim Along Desk Surface */}
                  {centerHallGlow > 0.01 && (
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(226, 232, 240, 0.36) 0%, rgba(203, 213, 225, 0.14) 48%, rgba(254, 243, 199, 0.08) 100%)',
                        opacity: centerHallGlow,
                      }}
                    />
                  )}
                </div>

                {/* Desk Front Pedestals & Kneehole (Deep Side Shadow Falloff & Recessed Drawer Shading) */}
                <div className="relative flex justify-between px-4 h-[52%]">
                  {/* Left Drawer Pedestal (Darker Outer Edge Falloff) */}
                  <div
                    className="relative w-[24%] h-full border-x-2 border-b-2 border-stone-950 p-1.5 flex flex-col justify-between overflow-hidden"
                    style={{
                      background:
                        'linear-gradient(112deg, #090c11 0%, #141a22 52%, #222b37 100%)',
                      boxShadow:
                        'inset 0 12px 18px -4px rgba(0,0,0,0.94), inset 8px 0 18px rgba(0,0,0,0.82)',
                    }}
                  >
                    <div
                      className="h-5 border border-stone-950 flex items-center justify-center shadow-[inset_0_2px_5px_rgba(0,0,0,0.92),0_1px_0_rgba(148,163,184,0.08)]"
                      style={{
                        background:
                          'linear-gradient(180deg, #1b222c 0%, #11161e 100%)',
                      }}
                    >
                      <span className="w-5 h-1 rounded-full bg-gradient-to-b from-slate-300/70 to-slate-600/70 shadow-[0_2px_3px_rgba(0,0,0,0.95)]" />
                    </div>
                    <div
                      className="h-5 border border-stone-950 flex items-center justify-center shadow-[inset_0_2px_5px_rgba(0,0,0,0.92),0_1px_0_rgba(148,163,184,0.08)]"
                      style={{
                        background:
                          'linear-gradient(180deg, #181f28 0%, #0e1319 100%)',
                      }}
                    >
                      <span className="w-5 h-1 rounded-full bg-gradient-to-b from-slate-300/65 to-slate-600/65 shadow-[0_2px_3px_rgba(0,0,0,0.95)]" />
                    </div>
                    {centerHallGlow > 0.01 && (
                      <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(135deg, transparent 25%, rgba(203, 213, 225, 0.14) 100%)',
                          opacity: centerHallGlow,
                        }}
                      />
                    )}
                  </div>

                  {/* Center Kneehole Cavity */}
                  <div
                    className="relative flex-1 border-t-4 border-stone-950"
                    style={{
                      background:
                        'linear-gradient(180deg, #020305 0%, #070a0f 55%, #020304 100%)',
                      boxShadow:
                        'inset 0 14px 24px -4px rgba(0,0,0,0.98), inset 16px 0 20px -10px rgba(0,0,0,0.95), inset -16px 0 20px -10px rgba(0,0,0,0.95)',
                    }}
                  >
                    {centerHallGlow > 0.01 && (
                      <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background:
                            'radial-gradient(ellipse 60% 70% at 50% 65%, rgba(148, 163, 184, 0.1) 0%, transparent 72%)',
                          opacity: centerHallGlow,
                        }}
                      />
                    )}
                  </div>

                  {/* Right Drawer Pedestal (Darker Outer Edge Falloff) */}
                  <div
                    className="relative w-[24%] h-full border-x-2 border-b-2 border-stone-950 p-1.5 flex flex-col justify-between overflow-hidden"
                    style={{
                      background:
                        'linear-gradient(248deg, #090c11 0%, #141a22 52%, #222b37 100%)',
                      boxShadow:
                        'inset 0 12px 18px -4px rgba(0,0,0,0.94), inset -8px 0 18px rgba(0,0,0,0.82)',
                    }}
                  >
                    <div
                      className="h-5 border border-stone-950 flex items-center justify-center shadow-[inset_0_2px_5px_rgba(0,0,0,0.92),0_1px_0_rgba(148,163,184,0.08)]"
                      style={{
                        background:
                          'linear-gradient(180deg, #1b222c 0%, #11161e 100%)',
                      }}
                    >
                      <span className="w-5 h-1 rounded-full bg-gradient-to-b from-slate-300/70 to-slate-600/70 shadow-[0_2px_3px_rgba(0,0,0,0.95)]" />
                    </div>
                    <div
                      className="h-5 border border-stone-950 flex items-center justify-center shadow-[inset_0_2px_5px_rgba(0,0,0,0.92),0_1px_0_rgba(148,163,184,0.08)]"
                      style={{
                        background:
                          'linear-gradient(180deg, #181f28 0%, #0e1319 100%)',
                      }}
                    >
                      <span className="w-5 h-1 rounded-full bg-gradient-to-b from-slate-300/65 to-slate-600/65 shadow-[0_2px_3px_rgba(0,0,0,0.95)]" />
                    </div>
                    {centerHallGlow > 0.01 && (
                      <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(225deg, transparent 25%, rgba(203, 213, 225, 0.14) 100%)',
                          opacity: centerHallGlow,
                        }}
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CylindricalStage>
      </div>

      {/* Subtle Film Grain + Dark Peripheral Office Vignette Matching Nights 1-5 */}
      {!cameraOpen && (
        <>
          <svg
            className="pointer-events-none absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] opacity-[0.06] mix-blend-overlay z-10"
            aria-hidden="true"
          >
            <filter id={grainFilterId}>
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.82"
                numOctaves="2"
                stitchTiles="stitch"
              />
            </filter>
            <rect width="100%" height="100%" filter={`url(#${grainFilterId})`} />
          </svg>
          <div
            className="pointer-events-none absolute -inset-[2px] z-10"
            style={{
              background:
                'radial-gradient(ellipse 78% 72% at 50% 48%, transparent 50%, rgba(2, 4, 7, 0.56) 80%, rgba(0, 0, 0, 0.88) 100%)',
            }}
          />
        </>
      )}

      {/* FNaC 2-Style 2D CCTV Camera Monitor Overlay (hidden until flip-up locks in, hides instantly on close) */}
      {monitorFlip.showCameraFeed && (
        <Night6CctvOverlay
          activeCamera={activeCamera}
          phones={phones}
          threats={awakeThreats}
          keele={keele}
          cheong={cheong}
          onSelectCamera={handleSelectCamera}
          onRingPhone={handleRingPhone}
          onRepairPhone={handleRepairPhone}
          staticBurstAlpha={staticBurstAlpha}
          movementStaticUntilByCameraRef={cctvStaticUntilRef}
          shadowWynceVariant={shadowWynceVariant}
          onShadowWyncePosterClick={handleShadowWyncePosterClick}
        />
      )}

      {/* FNaF 1-style 3D Tablet Monitor Flip-Up (0.22s) / Flip-Down (0.18s) Transition */}
      {isPlaying && (
        <MonitorFlipOverlay phase={monitorFlip.phase} runId={monitorFlip.runId} />
      )}

      {/* Office-Only UI Controls (Z-Flash Cooldown & Prop Whisper) */}
      {!cameraOpen && isPlaying && (
        <>
          {/* Top-Left [Z] FLASH Control & Cooldown Bar */}
          <div className="absolute top-4 left-5 z-30 pointer-events-none flex flex-col items-start gap-1.5">
            <div className="font-mono text-xs text-white">
              [Z] FLASH
            </div>
            {flashCooldownRemaining > 0 && (
              <div className="w-24 h-1.5 bg-black/80 border border-white overflow-hidden mt-0.5">
                <div
                  className="h-full bg-white transition-all duration-100"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(
                        0,
                        ((FLASH_COOLDOWN_SECONDS - flashCooldownRemaining) /
                          FLASH_COOLDOWN_SECONDS) *
                          100
                      )
                    )}%`,
                  }}
                />
              </div>
            )}
          </div>

          {/* Subtle Interactive Desk Prop Feedback */}
          {propFeedback && (
            <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-30 pointer-events-none px-3 py-1 font-mono text-xs tracking-wider text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
              {propFeedback}
            </div>
          )}
        </>
      )}

      {/* Persistent Top-Right Shift Clock */}
      {isPlaying && (
        <div className="absolute top-4 right-5 z-30 pointer-events-none text-right">
          <div className="font-display text-4xl font-bold tracking-wider text-slate-100 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
            {hourLabel}
          </div>
          {night === 7 && (
            <div className="font-mono-tabular text-base text-slate-200 mt-0.5 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
              Night 7
            </div>
          )}
        </div>
      )}

      {/* Bottom-Center Camera Monitor Flip Bar (Click or Space Only) */}
      {isPlaying && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-40">
          <button
            type="button"
            onClick={handleToggleCamera}
            aria-label={cameraOpen ? 'Close Cameras (Space)' : 'Open Cameras (Space)'}
            title={cameraOpen ? 'Close Cameras (Space)' : 'Open Cameras (Space)'}
            className="w-[472px] h-10 px-4 rounded-[2px] border-2 border-white/85 bg-transparent hover:bg-white/10 active:scale-[0.99] flex items-center justify-center transition-all cursor-pointer shadow-[0_0_12px_rgba(0,0,0,0.65)]"
          >
            <svg
              viewBox="0 0 220 28"
              className="w-60 h-5 pointer-events-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
              aria-hidden="true"
            >
              <polygon
                points="10,2 110,9 210,2 210,7.5 110,14.5 10,7.5"
                fill="rgba(255,255,255,0.92)"
              />
              <polygon
                points="10,13.5 110,20.5 210,13.5 210,19 110,26 10,19"
                fill="rgba(255,255,255,0.92)"
              />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
};
