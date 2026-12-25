import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  preloadAllGameSpritesSequentially,
  preloadNight6Sprites,
  preloadNights1To5Sprites,
} from './assets/spritePreloader';
import { soundEngine } from './audio/soundEngine';
import { preloadAndPrimeTitleAudio } from './audio/titleAudio';
import { CameraMonitor } from './components/CameraMonitor';
import {
  GameOverCutscene,
  GameOverScreen,
  GoldenWynceWarningScreen,
  JumpscareOverlay,
  Night5CutsceneScreen,
  Night6CutsceneScreen,
  NightCompleteScreen,
  NightIntroScreen,
} from './components/EndScreens';
import { GameHud } from './components/GameHud';
import { Night1NewspaperScreen } from './components/Night1NewspaperScreen';
import { Night2CutsceneScreen } from './components/Night2CutsceneScreen';
import { Night3CutsceneScreen } from './components/Night3CutsceneScreen';
import { Night4CutsceneScreen } from './components/Night4CutsceneScreen';
import { Night6NeutralEndingScreen } from './components/Night6NeutralEndingScreen';
import { SecretEndingScreen } from './components/SecretEndingScreen';
import { ItsMeOverlay } from './components/ItsMeOverlay';
import {
  MonitorFlipOverlay,
  useMonitorFlipTransition,
} from './components/MonitorFlipTransition';
import { OfficeView } from './components/OfficeView';
import { StartupWarningScreen } from './components/StartupWarningScreen';
import { prewarmTitleHeadCrops, TitleScreen } from './components/TitleScreen';
import { ZeroZeroOneIntermission } from './components/ZeroZeroOneIntermission';
import { night6Audio } from './night6/night6Audio';
import { Night6HellView } from './night6/Night6HellView';
import {
  gameplayReplayStore,
  REPLAY_CAPTURE_INTERVAL_MS,
} from './replay/gameplayReplayStore';
import {
  CCTV_MOVEMENT_STATIC_DURATION_MS,
  useCctvMovementStatic,
} from './hooks/useCctvMovementStatic';
import {
  ANIMATRONIC_PATHS,
  BATTERY_DRAIN_BASE_PER_SEC,
  BATTERY_DRAIN_FAN_ON_PER_SEC,
  BATTERY_DRAIN_PER_EXTRA_BAR_SEC,
  CAMERAS,
  DEFAULT_CURVE_STRENGTH,
  DEFAULT_HORIZONTAL_FOV,
  getKeeleHeatConfig,
  getShiftDurationSeconds,
  KEELE_MAX_HEAT_GRACE_SECONDS,
  LOCATION_FOOTSTEP_VOLUME,
  NIGHT_CONFIGS,
  ROOM_TEMP_MIN,
  SHIFT_DURATION_SECONDS,
  TEMP_COOL_PER_SEC,
  TEMP_HEAT_PER_SEC,
} from './data/cameras';
import {
  DEFAULT_CUSTOM_CLASSIC_LEVELS,
  DEFAULT_CUSTOM_NIGHT6_LEVELS,
  type AnimatronicId,
  type AnimatronicState,
  type CameraId,
  type CustomClassicLevels,
  type CustomNight6Levels,
  type CustomNightMode,
  type GameState,
  type JumpscareId,
} from './types/game';

function isNight6EngineActive(night: number, customMode: CustomNightMode): boolean {
  return night === 6 || (night === 7 && customMode === 'night6');
}

function getShiftDurationForMode(night: number, customMode: CustomNightMode): number {
  return getShiftDurationSeconds(isNight6EngineActive(night, customMode) ? 6 : 1);
}

function getFuntimeNgCooldownSeconds(ai: number): number {
  const clamped = Math.max(1, Math.min(20, ai));
  return Math.round(60 - ((clamped - 1) / 19) * 42);
}

function getFuntimeNgArmedSeconds(ai: number): number {
  const clamped = Math.max(1, Math.min(20, ai));
  return Math.round(22 - ((clamped - 1) / 19) * 12);
}

function formatHour(
  elapsedSeconds: number,
  night: number,
  customMode: CustomNightMode = 'classic'
): string {
  const totalDuration = getShiftDurationForMode(night, customMode);
  const hourIndex = Math.min(5, Math.floor((elapsedSeconds / totalDuration) * 6));
  if (hourIndex === 0) return '12:00 AM';
  return `${hourIndex}:00 AM`;
}

function createInitialAnimatronics(
  night: number,
  customClassic?: CustomClassicLevels | null
): AnimatronicState[] {
  const isCustom = night === 7 && Boolean(customClassic);
  const cfg = NIGHT_CONFIGS[night - 1] ?? NIGHT_CONFIGS[0];
  const doorWait = isCustom ? 4.5 : cfg.doorWaitSeconds;
  const baseRoster: AnimatronicState[] = [
    {
      id: 'mr_ng',
      name: 'Mr. Ng',
      role: 'West Corridor Stalker',
      location: 'CAM_1A',
      baseLevel: customClassic ? customClassic.mr_ng : cfg.levels.mr_ng,
      doorSide: 'left',
      doorPatience: doorWait,
      spottedAtDoor: false,
    },
    {
      id: 'mr_tai',
      name: 'Mr. Tai',
      role: 'East Corridor Stalker',
      location: 'CAM_1A',
      baseLevel: customClassic ? customClassic.mr_tai : cfg.levels.mr_tai,
      doorSide: 'right',
      doorPatience: doorWait,
      spottedAtDoor: false,
    },
    {
      id: 'mr_wynce',
      name: 'Mr. Wynce',
      role: 'Stage Lead',
      location: 'CAM_1A',
      baseLevel: customClassic ? customClassic.mr_wynce : cfg.levels.mr_wynce,
      doorSide: 'right',
      doorPatience: doorWait,
      spottedAtDoor: false,
    },
  ];

  const includeKeele = customClassic ? customClassic.keele > 0 : night >= 2;
  if (includeKeele) {
    baseRoster.push({
      id: 'keele',
      name: 'Keele',
      role: 'Keele Room Heat Stalker',
      location: 'CAM_5',
      baseLevel: customClassic ? customClassic.keele : cfg.levels.keele,
      doorSide: 'right',
      doorPatience: doorWait,
      spottedAtDoor: false,
      heatStage: 0,
    });
  }

  return baseRoster;
}

const NIGHT_PROGRESS_KEY = 'wynce_island_night_progress';
const PLAYED_NIGHTS_KEY = 'wynce_island_played_nights';
const BEATEN_NIGHTS_KEY = 'wynce_island_beaten_nights';

function loadSavedNight(): number {
  if (typeof window === 'undefined') return 1;
  try {
    const raw = window.localStorage.getItem(NIGHT_PROGRESS_KEY);
    const parsed = raw ? Number(raw) : 1;
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 6) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return 1;
}

function saveNightProgress(night: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      NIGHT_PROGRESS_KEY,
      String(Math.max(1, Math.min(6, night)))
    );
  } catch {
    // ignore storage errors
  }
}

function loadPlayedNights(): Set<number> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(PLAYED_NIGHTS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(
        parsed.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= 6)
      );
    }
  } catch {
    // ignore storage errors
  }
  return new Set();
}

function savePlayedNights(nights: Set<number>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      PLAYED_NIGHTS_KEY,
      JSON.stringify(Array.from(nights).sort((a, b) => a - b))
    );
  } catch {
    // ignore storage errors
  }
}

function loadBeatenNights(): Set<number> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(BEATEN_NIGHTS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(
        parsed.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= 6)
      );
    }
  } catch {
    // ignore storage errors
  }
  return new Set();
}

function saveBeatenNights(nights: Set<number>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      BEATEN_NIGHTS_KEY,
      JSON.stringify(Array.from(nights).sort((a, b) => a - b))
    );
  } catch {
    // ignore storage errors
  }
}

const CUSTOM_NIGHT_BEATEN_KEY = 'wynce_island_custom_night_beaten';

function loadCustomNightBeaten(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(CUSTOM_NIGHT_BEATEN_KEY) === 'true';
  } catch {
    // ignore storage errors
  }
  return false;
}

function saveCustomNightBeaten(beaten: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_NIGHT_BEATEN_KEY, beaten ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

function getViewportScale(): number {
  if (typeof window === 'undefined') return 1;
  return Math.min(window.innerWidth / 1280, window.innerHeight / 720);
}

export default function App() {
  const [viewportScale, setViewportScale] = useState<number>(() => getViewportScale());
  const [gameState, setGameState] = useState<GameState>('STARTUP_WARNING');
  const [savedNight, setSavedNight] = useState<number>(() => loadSavedNight());
  const [selectedNight, setSelectedNight] = useState<number>(() => loadSavedNight());
  const [customNightBeaten, setCustomNightBeaten] = useState<boolean>(() =>
    loadCustomNightBeaten()
  );
  const [customNightMode, setCustomNightMode] = useState<CustomNightMode>('classic');
  const [customClassicLevels, setCustomClassicLevels] = useState<CustomClassicLevels>(
    () => ({ ...DEFAULT_CUSTOM_CLASSIC_LEVELS })
  );
  const [customNight6Levels, setCustomNight6Levels] = useState<CustomNight6Levels>(
    () => ({ ...DEFAULT_CUSTOM_NIGHT6_LEVELS })
  );
  const [beatenNights, setBeatenNights] = useState<Set<number>>(() => loadBeatenNights());
  const [newGameFadeActive, setNewGameFadeActive] = useState<boolean>(false);
  const [newGameFadeOpaque, setNewGameFadeOpaque] = useState<boolean>(false);
  const newGameFadeTimerRef = useRef<number | null>(null);
  const newGameFadeRafRef = useRef<number | null>(null);

  useEffect(() => {
    void preloadAllGameSpritesSequentially(savedNight);
    void prewarmTitleHeadCrops();
  }, [savedNight]);

  useEffect(() => {
    if (gameState !== 'STARTUP_WARNING') return;
    return preloadAndPrimeTitleAudio();
  }, [gameState]);

  useEffect(() => {
    return () => {
      if (newGameFadeTimerRef.current !== null) {
        window.clearTimeout(newGameFadeTimerRef.current);
      }
      if (newGameFadeRafRef.current !== null) {
        window.cancelAnimationFrame(newGameFadeRafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const updateScale = () => {
      setViewportScale(getViewportScale());
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    window.addEventListener('fullscreenchange', updateScale);
    return () => {
      window.removeEventListener('resize', updateScale);
      window.removeEventListener('fullscreenchange', updateScale);
    };
  }, []);

  // Office & Equipment State
  const [pan, setPan] = useState<number>(0);
  const [leftDoorClosed, setLeftDoorClosed] = useState<boolean>(false);
  const [rightDoorClosed, setRightDoorClosed] = useState<boolean>(false);
  const [leftLightOn, setLeftLightOn] = useState<boolean>(false);
  const [rightLightOn, setRightLightOn] = useState<boolean>(false);
  const [fanOn, setFanOn] = useState<boolean>(true);
  const [cameraOpen, setCameraOpen] = useState<boolean>(false);
  const [activeCamera, setActiveCamera] = useState<CameraId>('CAM_1A');
  const monitorFlip = useMonitorFlipTransition(
    cameraOpen,
    gameState === 'PLAYING' && !isNight6EngineActive(selectedNight, customNightMode)
  );

  // Shift Telemetry & AI
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [battery, setBattery] = useState<number>(100);
  const [temperature, setTemperature] = useState<number>(ROOM_TEMP_MIN);
  const [demerits, setDemerits] = useState<number>(0);
  const [goldenWynceActive, setGoldenWynceActive] = useState<boolean>(false);
  const [goldenWynceSlip, setGoldenWynceSlip] = useState<{ x: number; y: number } | null>(null);
  const [animatronics, setAnimatronics] = useState<AnimatronicState[]>(() =>
    createInitialAnimatronics(1)
  );
  const [attacker, setAttacker] = useState<JumpscareId>('mr_wynce');
  const [powerOutJumpscare, setPowerOutJumpscare] = useState<boolean>(false);
  const [isRepeatNightPlay, setIsRepeatNightPlay] = useState<boolean>(false);
  const [nightCallPlaying, setNightCallPlaying] = useState<boolean>(false);
  const [nightCallMuted, setNightCallMuted] = useState<boolean>(false);
  const [officeJumpscareShake, setOfficeJumpscareShake] = useState<{ x: number; y: number } | null>(
    null
  );
  const [cheongCamera, setCheongCamera] = useState<CameraId | null>(null);
  const [cam9UnlockedThisFlip, setCam9UnlockedThisFlip] = useState<boolean>(false);
  const [whiteTaiActive, setWhiteTaiActive] = useState<boolean>(false);
  const [doorsJammed, setDoorsJammed] = useState<boolean>(false);
  const [funtimeNgAtCam3, setFuntimeNgAtCam3] = useState<boolean>(true);
  const [night1FuntimeArmedActive, setNight1FuntimeArmedActive] = useState<boolean>(false);
  const [night1FuntimeGlitch, setNight1FuntimeGlitch] = useState<{
    flickerOpacity: number;
    invert: boolean;
    contrast: number;
    brightness: number;
    jitterX: number;
    jitterY: number;
    bars: Array<{
      topPct: number;
      heightPx: number;
      leftPct: number;
      widthPct: number;
      opacity: number;
      isDark?: boolean;
    }>;
  } | null>(null);
  const [itsMeActive, setItsMeActive] = useState<boolean>(false);
  const itsMeActiveRef = useRef<boolean>(false);
  const itsMeTimerRef = useRef<number | null>(null);
  const itsMeEndsAtRef = useRef<number | null>(null);
  const itsMeRemainingMsRef = useRef<number | null>(null);
  const [intermissionActive, setIntermissionActive] = useState<boolean>(false);
  const intermissionActiveRef = useRef<boolean>(false);
  const [memoItsMeKeele, setMemoItsMeKeele] = useState<boolean>(false);
  const [forFunPhase, setForFunPhase] = useState<0 | 1 | 2>(0);
  const forFunActiveRef = useRef<boolean>(false);
  const forFunPhaseTimerRef = useRef<number | null>(null);
  const forFunEndTimerRef = useRef<number | null>(null);
  const forFunKeyBufferRef = useRef<string>('');
  const night6CheatBufferRef = useRef<string>('');
  const playedNightsRef = useRef<Set<number>>(loadPlayedNights());

  // Refs for clean real-time simulation loop
  const stateRef = useRef({
    gameState,
    selectedNight,
    customNightMode,
    customClassicLevels,
    customNight6Levels,
    leftDoorClosed,
    rightDoorClosed,
    leftLightOn,
    rightLightOn,
    fanOn,
    cameraOpen,
    activeCamera,
    cheongCamera,
    cam9UnlockedThisFlip,
    whiteTaiActive,
    doorsJammed,
    isRepeatNightPlay,
    night1FuntimeArmedActive,
    elapsedSeconds,
    battery,
    temperature,
    demerits,
    goldenWynceActive,
    animatronics,
  });

  stateRef.current = {
    gameState,
    selectedNight,
    customNightMode,
    customClassicLevels,
    customNight6Levels,
    leftDoorClosed,
    rightDoorClosed,
    leftLightOn,
    rightLightOn,
    fanOn,
    cameraOpen,
    activeCamera,
    cheongCamera,
    cam9UnlockedThisFlip,
    whiteTaiActive,
    doorsJammed,
    isRepeatNightPlay,
    night1FuntimeArmedActive,
    elapsedSeconds,
    battery,
    temperature,
    demerits,
    goldenWynceActive,
    animatronics,
  };

  const moveCooldownRef = useRef<number>(0);
  const keeleAttackTimerRef = useRef<number>(0);
  const goldenWynceTimerRef = useRef<number>(0);
  const cheongRemainingRef = useRef<number>(0);
  const cheongStareRef = useRef<number>(0);
  const cheongSpawnCooldownRef = useRef<number>(0);
  const whiteTaiStareRef = useRef<number>(0);
  const whiteTaiRemainingRef = useRef<number>(0);
  const doorsJammedRef = useRef<number>(0);
  const funtimeAttackRef = useRef<{
    phase: 'COOLDOWN' | 'ARMED' | 'ATTACKING';
    timer: number;
    attackSide: 'left' | 'right' | null;
    doorClosedInTime: boolean;
    attackAudioEnded: boolean;
  }>({
    phase: 'COOLDOWN',
    timer: 35,
    attackSide: null,
    doorClosedInTime: false,
    attackAudioEnded: false,
  });
  const night1FuntimeDoneRef = useRef<boolean>(false);
  const night1FuntimeOpenedAfter3AmRef = useRef<boolean>(false);
  const night1FuntimeTimersRef = useRef<{
    glitchStartId: number | null;
    endId: number | null;
    frameIntervalId: number | null;
    glitchEndsAt: number | null;
    glitchRemainingMs: number | null;
    endEndsAt: number | null;
    endRemainingMs: number | null;
    inGlitchPhase: boolean;
  }>({
    glitchStartId: null,
    endId: null,
    frameIntervalId: null,
    glitchEndsAt: null,
    glitchRemainingMs: null,
    endEndsAt: null,
    endRemainingMs: null,
    inGlitchPhase: false,
  });
  const {
    staticUntilByCameraRef: cctvStaticUntilRef,
    startStaticForCameras: startCctvStatic,
    resetAllStatic: resetCctvStatic,
  } = useCctvMovementStatic();

  const usageBars = useMemo(() => {
    const active =
      1 +
      (leftDoorClosed ? 1 : 0) +
      (rightDoorClosed ? 1 : 0) +
      (leftLightOn ? 1 : 0) +
      (rightLightOn ? 1 : 0) +
      (fanOn ? 1 : 0) +
      (cameraOpen ? 1 : 0);
    return Math.min(5, active);
  }, [leftDoorClosed, rightDoorClosed, leftLightOn, rightLightOn, fanOn, cameraOpen]);

  const hourLabel = useMemo(
    () => formatHour(elapsedSeconds, selectedNight, customNightMode),
    [customNightMode, elapsedSeconds, selectedNight]
  );

  const leftDoorAnimatronic = useMemo(() => {
    const found = animatronics.find((a) => a.location === 'LEFT_DOOR');
    return found ? found.id : null;
  }, [animatronics]);

  const rightDoorAnimatronic = useMemo(() => {
    const found = animatronics.find((a) => a.location === 'RIGHT_DOOR');
    return found ? found.id : null;
  }, [animatronics]);

  const replaySnapRef = useRef({
    pan: 0,
    leftDoorClosed: false,
    rightDoorClosed: false,
    leftLightOn: false,
    rightLightOn: false,
    fanOn: true,
    powerOut: false,
    cameraOpen: false,
    activeCamera: 'CAM_1A' as CameraId,
    animatronics: [] as Array<{
      id: AnimatronicId;
      location: AnimatronicState['location'];
      heatStage?: AnimatronicState['heatStage'];
    }>,
    cheongCamera: null as CameraId | null,
    showFuntimeNg: false,
    showCam9: false,
    leftDoorAnimatronic: null as AnimatronicId | null,
    rightDoorAnimatronic: null as AnimatronicId | null,
    goldenWynceActive: false,
    whiteTaiActive: false,
    funtimeNgArmedActive: false,
    hourLabel: '12:00 AM',
    night: 1,
    keeleHeatStage: 0 as 0 | 1 | 2 | 3 | 4,
    showCheongInCam5: false,
  });

  const keeleEntry = animatronics.find((a) => a.id === 'keele');
  replaySnapRef.current = {
    pan,
    leftDoorClosed,
    rightDoorClosed,
    leftLightOn,
    rightLightOn,
    fanOn,
    powerOut: gameState === 'POWER_OUT',
    cameraOpen,
    activeCamera,
    animatronics: animatronics.map((a) => ({
      id: a.id,
      location: a.location,
      heatStage: a.heatStage,
    })),
    cheongCamera,
    showFuntimeNg:
      (selectedNight === 3 ||
        (selectedNight === 7 &&
          customNightMode === 'classic' &&
          customClassicLevels.funtime_ng > 0)) &&
      funtimeNgAtCam3,
    showCam9: cam9UnlockedThisFlip,
    leftDoorAnimatronic,
    rightDoorAnimatronic,
    goldenWynceActive,
    whiteTaiActive,
    funtimeNgArmedActive: night1FuntimeArmedActive,
    hourLabel,
    night: selectedNight,
    keeleHeatStage: (keeleEntry?.heatStage ?? 0) as 0 | 1 | 2 | 3 | 4,
    showCheongInCam5: cheongCamera === 'CAM_5',
  };

  useEffect(() => {
    if (gameState !== 'PLAYING' || isNight6EngineActive(selectedNight, customNightMode)) {
      return;
    }

    const captureTick = () => {
      if (intermissionActiveRef.current) return;
      const s = replaySnapRef.current;
      const now = Date.now();
      gameplayReplayStore.recordFrame('night1_5', {
        t: now,
        pan: s.pan,
        leftDoorClosed: s.leftDoorClosed,
        rightDoorClosed: s.rightDoorClosed,
        leftLightOn: s.leftLightOn,
        rightLightOn: s.rightLightOn,
        fanOn: s.fanOn,
        powerOut: s.powerOut,
        cameraOpen: s.cameraOpen,
        activeCamera: s.activeCamera,
        animatronics: s.animatronics,
        cheongCamera: s.cheongCamera,
        showFuntimeNg: s.showFuntimeNg,
        showCam9: s.showCam9,
        leftDoorAnimatronic: s.leftDoorAnimatronic,
        rightDoorAnimatronic: s.rightDoorAnimatronic,
        goldenWynceActive: s.goldenWynceActive,
        whiteTaiActive: s.whiteTaiActive,
        funtimeNgArmedActive: s.funtimeNgArmedActive,
        hourLabel: s.hourLabel,
        night: s.night,
      });

      if (s.cameraOpen && s.activeCamera === 'CAM_5') {
        gameplayReplayStore.recordFrame('cam8', {
          t: now,
          heatStage: s.keeleHeatStage,
          showCheong: s.showCheongInCam5,
          night: s.night,
        });
      }
    };

    captureTick();
    const id = window.setInterval(captureTick, REPLAY_CAPTURE_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [customNightMode, gameState, selectedNight]);

  const stopNight1FuntimeArmed = useCallback((resetTriggerFlags = false) => {
    const t = night1FuntimeTimersRef.current;
    if (t.glitchStartId !== null) {
      window.clearTimeout(t.glitchStartId);
      t.glitchStartId = null;
    }
    if (t.endId !== null) {
      window.clearTimeout(t.endId);
      t.endId = null;
    }
    if (t.frameIntervalId !== null) {
      window.clearInterval(t.frameIntervalId);
      t.frameIntervalId = null;
    }
    t.glitchEndsAt = null;
    t.glitchRemainingMs = null;
    t.endEndsAt = null;
    t.endRemainingMs = null;
    t.inGlitchPhase = false;
    if (resetTriggerFlags) {
      night1FuntimeDoneRef.current = false;
      night1FuntimeOpenedAfter3AmRef.current = false;
    }
    soundEngine.stopFuntimeTheme();
    soundEngine.stopGlitchSfx();
    setNight1FuntimeArmedActive(false);
    setNight1FuntimeGlitch(null);
  }, []);

  const stopItsMe = useCallback(() => {
    if (itsMeTimerRef.current !== null) {
      window.clearTimeout(itsMeTimerRef.current);
      itsMeTimerRef.current = null;
    }
    itsMeEndsAtRef.current = null;
    itsMeRemainingMsRef.current = null;
    itsMeActiveRef.current = false;
    soundEngine.stopItsMeSound();
    setItsMeActive(false);
  }, []);

  const triggerItsMe = useCallback(() => {
    if (stateRef.current.gameState !== 'PLAYING' || intermissionActiveRef.current) return;
    if (itsMeActiveRef.current) return;
    itsMeActiveRef.current = true;
    setItsMeActive(true);
    soundEngine.playItsMeSound();
    itsMeEndsAtRef.current = Date.now() + 3000;
    itsMeTimerRef.current = window.setTimeout(() => {
      itsMeTimerRef.current = null;
      itsMeEndsAtRef.current = null;
      itsMeActiveRef.current = false;
      soundEngine.stopItsMeSound();
      setItsMeActive(false);
    }, 3000);
  }, []);

  const rollItsMeChance = useCallback(() => {
    if (stateRef.current.gameState !== 'PLAYING' || intermissionActiveRef.current) return;
    if (itsMeActiveRef.current) return;
    if (Math.random() < 1 / 80) {
      triggerItsMe();
    }
  }, [triggerItsMe]);

  const stopForFunCutscene = useCallback(() => {
    if (forFunPhaseTimerRef.current !== null) {
      window.clearTimeout(forFunPhaseTimerRef.current);
      forFunPhaseTimerRef.current = null;
    }
    if (forFunEndTimerRef.current !== null) {
      window.clearTimeout(forFunEndTimerRef.current);
      forFunEndTimerRef.current = null;
    }
    forFunActiveRef.current = false;
    soundEngine.stopForFunCutsceneAudio();
    setForFunPhase(0);
  }, []);

  const triggerForFunCutscene = useCallback(() => {
    if (forFunActiveRef.current) return;
    forFunActiveRef.current = true;
    setForFunPhase(1);
    soundEngine.playForFunCutsceneAudio();
    forFunPhaseTimerRef.current = window.setTimeout(() => {
      forFunPhaseTimerRef.current = null;
      setForFunPhase(2);
    }, 3000);
    forFunEndTimerRef.current = window.setTimeout(() => {
      forFunEndTimerRef.current = null;
      if (forFunPhaseTimerRef.current !== null) {
        window.clearTimeout(forFunPhaseTimerRef.current);
        forFunPhaseTimerRef.current = null;
      }
      forFunActiveRef.current = false;
      soundEngine.stopForFunCutsceneAudio();
      setForFunPhase(0);
    }, 7000);
  }, []);

  const updateNight1FuntimeGlitchBars = useCallback(() => {
    const barCount = 7 + Math.floor(Math.random() * 9);
    const bars = [];
    for (let i = 0; i < barCount; i++) {
      const fullWidth = Math.random() < 0.45;
      bars.push({
        topPct: Math.random() * 96,
        heightPx: 2 + Math.floor(Math.random() * 24),
        leftPct: fullWidth ? 0 : Math.random() * 65,
        widthPct: fullWidth ? 100 : 25 + Math.random() * 75,
        opacity: 0.45 + Math.random() * 0.55,
        isDark: Math.random() < 0.18,
      });
    }
    setNight1FuntimeGlitch({
      flickerOpacity:
        Math.random() < 0.28 ? 0.18 + Math.random() * 0.35 : 0.72 + Math.random() * 0.28,
      invert: Math.random() < 0.26,
      contrast: Math.random() < 0.45 ? 1.85 : 1.15,
      brightness: Math.random() < 0.32 ? 1.7 : Math.random() < 0.28 ? 0.45 : 1.0,
      jitterX: Math.floor(Math.random() * 25) - 12,
      jitterY: Math.floor(Math.random() * 17) - 8,
      bars,
    });
  }, []);

  const triggerNight1FuntimeArmed = useCallback(() => {
    const snap = stateRef.current;
    if (
      snap.gameState !== 'PLAYING' ||
      intermissionActiveRef.current ||
      (snap.selectedNight !== 1 && snap.selectedNight !== 2)
    ) {
      return;
    }
    stopNight1FuntimeArmed(false);
    setNight1FuntimeArmedActive(true);
    setNight1FuntimeGlitch(null);
    soundEngine.playFuntimeTheme();

    const now = Date.now();
    night1FuntimeTimersRef.current.inGlitchPhase = false;
    night1FuntimeTimersRef.current.glitchEndsAt = now + 4000;
    night1FuntimeTimersRef.current.endEndsAt = now + 7000;

    night1FuntimeTimersRef.current.glitchStartId = window.setTimeout(() => {
      night1FuntimeTimersRef.current.glitchStartId = null;
      night1FuntimeTimersRef.current.glitchEndsAt = null;
      if (
        stateRef.current.gameState !== 'PLAYING' ||
        intermissionActiveRef.current ||
        (stateRef.current.selectedNight !== 1 && stateRef.current.selectedNight !== 2)
      ) {
        return;
      }
      night1FuntimeTimersRef.current.inGlitchPhase = true;
      soundEngine.stopFuntimeTheme();
      soundEngine.playGlitchSfx();
      updateNight1FuntimeGlitchBars();
      night1FuntimeTimersRef.current.frameIntervalId = window.setInterval(
        updateNight1FuntimeGlitchBars,
        45
      );
    }, 4000);

    night1FuntimeTimersRef.current.endId = window.setTimeout(() => {
      stopNight1FuntimeArmed(false);
    }, 7000);
  }, [stopNight1FuntimeArmed, updateNight1FuntimeGlitchBars]);

  const handleStartIntermission = useCallback(() => {
    const { gameState: curState, selectedNight: curNight, customNightMode: curMode } =
      stateRef.current;
    if (
      curState !== 'PLAYING' ||
      curNight < 1 ||
      curNight > 5 ||
      isNight6EngineActive(curNight, curMode) ||
      intermissionActiveRef.current
    ) {
      return;
    }

    intermissionActiveRef.current = true;
    setIntermissionActive(true);

    // Pause active IT'S ME timer
    if (itsMeTimerRef.current !== null && itsMeEndsAtRef.current !== null) {
      window.clearTimeout(itsMeTimerRef.current);
      itsMeTimerRef.current = null;
      itsMeRemainingMsRef.current = Math.max(0, itsMeEndsAtRef.current - Date.now());
      itsMeEndsAtRef.current = null;
    }

    // Pause active Night 1/2 Funtime Armed timers
    const ft = night1FuntimeTimersRef.current;
    const now = Date.now();
    if (ft.glitchStartId !== null && ft.glitchEndsAt !== null) {
      window.clearTimeout(ft.glitchStartId);
      ft.glitchStartId = null;
      ft.glitchRemainingMs = Math.max(0, ft.glitchEndsAt - now);
      ft.glitchEndsAt = null;
    }
    if (ft.endId !== null && ft.endEndsAt !== null) {
      window.clearTimeout(ft.endId);
      ft.endId = null;
      ft.endRemainingMs = Math.max(0, ft.endEndsAt - now);
      ft.endEndsAt = null;
    }
    if (ft.frameIntervalId !== null) {
      window.clearInterval(ft.frameIntervalId);
      ft.frameIntervalId = null;
    }

    soundEngine.pauseForIntermission();
  }, []);

  const handleCompleteIntermission = useCallback(() => {
    if (!intermissionActiveRef.current) return;
    intermissionActiveRef.current = false;
    setIntermissionActive(false);

    soundEngine.resumeAfterIntermission();

    // Resume IT'S ME timer if it was paused mid-flight
    if (itsMeRemainingMsRef.current !== null) {
      const remaining = itsMeRemainingMsRef.current;
      itsMeRemainingMsRef.current = null;
      if (remaining > 0 && stateRef.current.gameState === 'PLAYING') {
        itsMeEndsAtRef.current = Date.now() + remaining;
        itsMeTimerRef.current = window.setTimeout(() => {
          itsMeTimerRef.current = null;
          itsMeEndsAtRef.current = null;
          itsMeActiveRef.current = false;
          soundEngine.stopItsMeSound();
          setItsMeActive(false);
        }, remaining);
      } else {
        stopItsMe();
      }
    }

    // Resume Night 1/2 Funtime Armed timers if paused mid-flight
    const ft = night1FuntimeTimersRef.current;
    const now = Date.now();
    if (ft.glitchRemainingMs !== null) {
      const remaining = ft.glitchRemainingMs;
      ft.glitchRemainingMs = null;
      if (remaining > 0 && stateRef.current.gameState === 'PLAYING') {
        ft.glitchEndsAt = now + remaining;
        ft.glitchStartId = window.setTimeout(() => {
          ft.glitchStartId = null;
          ft.glitchEndsAt = null;
          if (
            stateRef.current.gameState !== 'PLAYING' ||
            intermissionActiveRef.current ||
            (stateRef.current.selectedNight !== 1 && stateRef.current.selectedNight !== 2)
          ) {
            return;
          }
          ft.inGlitchPhase = true;
          soundEngine.stopFuntimeTheme();
          soundEngine.playGlitchSfx();
          updateNight1FuntimeGlitchBars();
          ft.frameIntervalId = window.setInterval(updateNight1FuntimeGlitchBars, 45);
        }, remaining);
      } else if (stateRef.current.gameState === 'PLAYING') {
        ft.inGlitchPhase = true;
        soundEngine.stopFuntimeTheme();
        soundEngine.playGlitchSfx();
        updateNight1FuntimeGlitchBars();
        ft.frameIntervalId = window.setInterval(updateNight1FuntimeGlitchBars, 45);
      }
    } else if (ft.inGlitchPhase && ft.endRemainingMs !== null && ft.endRemainingMs > 0) {
      if (stateRef.current.gameState === 'PLAYING') {
        ft.frameIntervalId = window.setInterval(updateNight1FuntimeGlitchBars, 45);
      }
    }

    if (ft.endRemainingMs !== null) {
      const remaining = ft.endRemainingMs;
      ft.endRemainingMs = null;
      if (remaining > 0 && stateRef.current.gameState === 'PLAYING') {
        ft.endEndsAt = now + remaining;
        ft.endId = window.setTimeout(() => {
          stopNight1FuntimeArmed(false);
        }, remaining);
      } else {
        stopNight1FuntimeArmed(false);
      }
    }
  }, [stopItsMe, stopNight1FuntimeArmed, updateNight1FuntimeGlitchBars]);

  const triggerJumpscare = useCallback((who: JumpscareId, _reasonText: string) => {
    const fromPowerOut = stateRef.current.gameState === 'POWER_OUT';
    intermissionActiveRef.current = false;
    setIntermissionActive(false);
    stopNight1FuntimeArmed(true);
    stopItsMe();
    soundEngine.stopAmbience();
    soundEngine.stopCheongStatic();
    soundEngine.stopRandomAmbience();
    night6Audio.stopArchiveDrone();
    soundEngine.playJumpscare(
      who,
      isNight6EngineActive(stateRef.current.selectedNight, stateRef.current.customNightMode)
    );
    resetCctvStatic();
    goldenWynceTimerRef.current = 0;
    cheongRemainingRef.current = 0;
    cheongStareRef.current = 0;
    cheongSpawnCooldownRef.current = 0;
    whiteTaiStareRef.current = 0;
    whiteTaiRemainingRef.current = 0;
    doorsJammedRef.current = 0;
    funtimeAttackRef.current = {
      phase: 'COOLDOWN',
      timer: 35,
      attackSide: null,
      doorClosedInTime: false,
      attackAudioEnded: false,
    };
    stateRef.current.cam9UnlockedThisFlip = false;
    stateRef.current.whiteTaiActive = false;
    stateRef.current.doorsJammed = false;
    setDoorsJammed(false);
    setFuntimeNgAtCam3(true);
    setCheongCamera(null);
    setCam9UnlockedThisFlip(false);
    setWhiteTaiActive(false);
    setGoldenWynceActive(false);
    setGoldenWynceSlip(null);
    setCameraOpen(false);
    setLeftLightOn(false);
    setRightLightOn(false);
    setPowerOutJumpscare(fromPowerOut);
    setAttacker(who);
    setGameState('JUMPSCARE');
  }, [resetCctvStatic, stopItsMe, stopNight1FuntimeArmed]);

  const startCustomNight = useCallback(
    (mode: CustomNightMode, levels: CustomClassicLevels | CustomNight6Levels) => {
      if (mode === 'night6') {
        void preloadNight6Sprites();
      } else {
        void preloadNights1To5Sprites();
      }

      const classicSnapshot: CustomClassicLevels =
        mode === 'classic'
          ? { ...(levels as CustomClassicLevels) }
          : { ...stateRef.current.customClassicLevels };
      const night6Snapshot: CustomNight6Levels =
        mode === 'night6'
          ? { ...(levels as CustomNight6Levels) }
          : { ...stateRef.current.customNight6Levels };

      setCustomNightMode(mode);
      setCustomClassicLevels(classicSnapshot);
      setCustomNight6Levels(night6Snapshot);
      stateRef.current.customNightMode = mode;
      stateRef.current.customClassicLevels = classicSnapshot;
      stateRef.current.customNight6Levels = night6Snapshot;

      setIsRepeatNightPlay(false);
      setNightCallPlaying(false);
      setNightCallMuted(false);

      intermissionActiveRef.current = false;
      setIntermissionActive(false);
      stopNight1FuntimeArmed(true);
      stopItsMe();
      soundEngine.stopAmbience();
      soundEngine.stopCheongStatic();
      soundEngine.stopRandomAmbience();
      night6Audio.stopArchiveDrone();

      setSelectedNight(7);
      stateRef.current.selectedNight = 7;
      setPan(0);
      setLeftDoorClosed(false);
      setRightDoorClosed(false);
      setLeftLightOn(false);
      setRightLightOn(false);
      setFanOn(true);
      setCameraOpen(false);
      setActiveCamera('CAM_1A');
      setElapsedSeconds(0);
      setBattery(100);
      setTemperature(ROOM_TEMP_MIN);
      setDemerits(0);
      setGoldenWynceActive(false);
      setGoldenWynceSlip(null);
      setPowerOutJumpscare(false);
      setCheongCamera(null);
      setCam9UnlockedThisFlip(false);
      setWhiteTaiActive(false);
      setDoorsJammed(false);
      setFuntimeNgAtCam3(mode === 'classic' ? classicSnapshot.funtime_ng > 0 : true);
      setAnimatronics(
        createInitialAnimatronics(7, mode === 'classic' ? classicSnapshot : null)
      );
      resetCctvStatic();
      moveCooldownRef.current = 0;
      keeleAttackTimerRef.current = 0;
      goldenWynceTimerRef.current = 0;
      cheongRemainingRef.current = 0;
      cheongStareRef.current = 0;
      cheongSpawnCooldownRef.current = 0;
      whiteTaiStareRef.current = 0;
      whiteTaiRemainingRef.current = 0;
      doorsJammedRef.current = 0;
      funtimeAttackRef.current = {
        phase: 'COOLDOWN',
        timer:
          mode === 'classic' && classicSnapshot.funtime_ng > 0
            ? getFuntimeNgCooldownSeconds(classicSnapshot.funtime_ng)
            : 35,
        attackSide: null,
        doorClosedInTime: false,
        attackAudioEnded: false,
      };
      stateRef.current.cheongCamera = null;
      stateRef.current.cam9UnlockedThisFlip = false;
      stateRef.current.whiteTaiActive = false;
      stateRef.current.doorsJammed = false;

      setGameState('NIGHT_INTRO');
      soundEngine.playNightIntro();
    },
    [resetCctvStatic, stopItsMe, stopNight1FuntimeArmed]
  );

  const startNight = useCallback((nightToStart: number) => {
    if (nightToStart === 7) {
      const mode = stateRef.current.customNightMode;
      startCustomNight(
        mode,
        mode === 'classic'
          ? stateRef.current.customClassicLevels
          : stateRef.current.customNight6Levels
      );
      return;
    }

    const clampedNight = Math.max(1, Math.min(6, nightToStart));
    if (clampedNight === 6) {
      void preloadNight6Sprites();
    } else {
      void preloadNights1To5Sprites();
    }
    const alreadyPlayedBefore = playedNightsRef.current.has(clampedNight);
    setIsRepeatNightPlay(alreadyPlayedBefore);
    if (!alreadyPlayedBefore) {
      playedNightsRef.current.add(clampedNight);
      savePlayedNights(playedNightsRef.current);
    }
    setNightCallPlaying(false);
    setNightCallMuted(false);

    intermissionActiveRef.current = false;
    setIntermissionActive(false);
    stopNight1FuntimeArmed(true);
    stopItsMe();
    soundEngine.stopAmbience();
    soundEngine.stopCheongStatic();
    soundEngine.stopRandomAmbience();
    setSelectedNight(clampedNight);
    setSavedNight(clampedNight);
    saveNightProgress(clampedNight);
    setPan(0);
    setLeftDoorClosed(false);
    setRightDoorClosed(false);
    setLeftLightOn(false);
    setRightLightOn(false);
    setFanOn(true);
    setCameraOpen(false);
    setActiveCamera('CAM_1A');
    setElapsedSeconds(0);
    setBattery(100);
    setTemperature(ROOM_TEMP_MIN);
    setDemerits(0);
    setGoldenWynceActive(false);
    setGoldenWynceSlip(null);
    setPowerOutJumpscare(false);
    setCheongCamera(null);
    setCam9UnlockedThisFlip(false);
    setWhiteTaiActive(false);
    setDoorsJammed(false);
    setFuntimeNgAtCam3(true);
    setAnimatronics(createInitialAnimatronics(clampedNight));
    resetCctvStatic();
    moveCooldownRef.current = 0;
    keeleAttackTimerRef.current = 0;
    goldenWynceTimerRef.current = 0;
    cheongRemainingRef.current = 0;
    cheongStareRef.current = 0;
    cheongSpawnCooldownRef.current = 0;
    whiteTaiStareRef.current = 0;
    whiteTaiRemainingRef.current = 0;
    doorsJammedRef.current = 0;
    funtimeAttackRef.current = {
      phase: 'COOLDOWN',
      timer: 35,
      attackSide: null,
      doorClosedInTime: false,
      attackAudioEnded: false,
    };
    stateRef.current.cheongCamera = null;
    stateRef.current.cam9UnlockedThisFlip = false;
    stateRef.current.whiteTaiActive = false;
    stateRef.current.doorsJammed = false;

    setGameState('NIGHT_INTRO');
    soundEngine.playNightIntro();
  }, [resetCctvStatic, startCustomNight, stopItsMe, stopNight1FuntimeArmed]);

  const exitToMenu = useCallback(() => {
    intermissionActiveRef.current = false;
    setIntermissionActive(false);
    stopNight1FuntimeArmed(true);
    stopItsMe();
    soundEngine.stopAmbience();
    soundEngine.stopCheongStatic();
    soundEngine.stopRandomAmbience();
    night6Audio.stopArchiveDrone();
    resetCctvStatic();
    goldenWynceTimerRef.current = 0;
    cheongRemainingRef.current = 0;
    cheongStareRef.current = 0;
    cheongSpawnCooldownRef.current = 0;
    whiteTaiStareRef.current = 0;
    whiteTaiRemainingRef.current = 0;
    doorsJammedRef.current = 0;
    funtimeAttackRef.current = {
      phase: 'COOLDOWN',
      timer: 35,
      attackSide: null,
      doorClosedInTime: false,
      attackAudioEnded: false,
    };
    stateRef.current.cam9UnlockedThisFlip = false;
    stateRef.current.whiteTaiActive = false;
    stateRef.current.doorsJammed = false;
    setDoorsJammed(false);
    setFuntimeNgAtCam3(true);
    setCheongCamera(null);
    setCam9UnlockedThisFlip(false);
    setWhiteTaiActive(false);
    setGoldenWynceActive(false);
    setGoldenWynceSlip(null);
    setPowerOutJumpscare(false);
    setNightCallPlaying(false);
    setNightCallMuted(false);
    setCameraOpen(false);
    setLeftLightOn(false);
    setRightLightOn(false);
    setSelectedNight(savedNight);
    setGameState('TITLE_MENU');
  }, [resetCctvStatic, savedNight, stopNight1FuntimeArmed]);

  const completeNight = useCallback((completedNight: number) => {
    intermissionActiveRef.current = false;
    setIntermissionActive(false);
    stopNight1FuntimeArmed(true);
    stopItsMe();
    soundEngine.stopAmbience();
    soundEngine.stopCheongStatic();
    soundEngine.stopRandomAmbience();
    night6Audio.stopArchiveDrone();
    soundEngine.stopLightBuzz();
    soundEngine.playSixAM();
    resetCctvStatic();
    goldenWynceTimerRef.current = 0;
    cheongRemainingRef.current = 0;
    cheongStareRef.current = 0;
    cheongSpawnCooldownRef.current = 0;
    whiteTaiStareRef.current = 0;
    whiteTaiRemainingRef.current = 0;
    doorsJammedRef.current = 0;
    funtimeAttackRef.current = {
      phase: 'COOLDOWN',
      timer: 35,
      attackSide: null,
      doorClosedInTime: false,
      attackAudioEnded: false,
    };
    stateRef.current.cam9UnlockedThisFlip = false;
    stateRef.current.whiteTaiActive = false;
    stateRef.current.doorsJammed = false;
    setDoorsJammed(false);
    setFuntimeNgAtCam3(true);
    setCheongCamera(null);
    setCam9UnlockedThisFlip(false);
    setWhiteTaiActive(false);
    setGoldenWynceActive(false);
    setGoldenWynceSlip(null);
    setNightCallPlaying(false);
    setNightCallMuted(false);
    setElapsedSeconds(
      getShiftDurationForMode(completedNight, stateRef.current.customNightMode)
    );
    setCameraOpen(false);
    setLeftLightOn(false);
    setRightLightOn(false);
    if (completedNight === 7) {
      setCustomNightBeaten(true);
      saveCustomNightBeaten(true);
    } else {
      setBeatenNights((prev) => {
        if (prev.has(completedNight)) return prev;
        const next = new Set(prev);
        next.add(completedNight);
        saveBeatenNights(next);
        return next;
      });
      const nextNight = completedNight >= 5 ? completedNight : completedNight + 1;
      setSavedNight(nextNight);
      saveNightProgress(nextNight);
    }
    setGameState('NIGHT_COMPLETE');
  }, [resetCctvStatic, stopItsMe, stopNight1FuntimeArmed]);

  const handleMuteCall = useCallback(() => {
    if (stateRef.current.gameState !== 'PLAYING' || intermissionActiveRef.current) return;
    soundEngine.setCallMuted(true);
    setNightCallMuted(true);
  }, []);

  const handleSkipNight = useCallback(() => {
    const { gameState: curState, selectedNight: curNight } = stateRef.current;
    if (curState !== 'PLAYING' || intermissionActiveRef.current || curNight < 1 || curNight > 5) return;
    soundEngine.playCameraSwitch();
    setBeatenNights((prev) => {
      if (prev.has(curNight)) return prev;
      const next = new Set(prev);
      next.add(curNight);
      saveBeatenNights(next);
      return next;
    });
    startNight(curNight + 1);
  }, [startNight]);

  const triggerPowerOut = useCallback(() => {
    if (stateRef.current.gameState !== 'PLAYING' || intermissionActiveRef.current) return;
    stopNight1FuntimeArmed(true);
    stopItsMe();
    soundEngine.stopAmbience();
    soundEngine.stopCheongStatic();
    soundEngine.stopRandomAmbience();
    soundEngine.playPowerOutage();
    goldenWynceTimerRef.current = 0;
    cheongRemainingRef.current = 0;
    cheongStareRef.current = 0;
    cheongSpawnCooldownRef.current = 0;
    whiteTaiStareRef.current = 0;
    whiteTaiRemainingRef.current = 0;
    doorsJammedRef.current = 0;
    funtimeAttackRef.current = {
      phase: 'COOLDOWN',
      timer: 35,
      attackSide: null,
      doorClosedInTime: false,
      attackAudioEnded: false,
    };
    stateRef.current.cam9UnlockedThisFlip = false;
    stateRef.current.whiteTaiActive = false;
    stateRef.current.doorsJammed = false;
    setDoorsJammed(false);
    setFuntimeNgAtCam3(true);
    setCheongCamera(null);
    setCam9UnlockedThisFlip(false);
    setWhiteTaiActive(false);
    setGoldenWynceActive(false);
    setGoldenWynceSlip(null);
    setBattery(0);
    setLeftDoorClosed(false);
    setRightDoorClosed(false);
    setLeftLightOn(false);
    setRightLightOn(false);
    setCameraOpen(false);
    setGameState('POWER_OUT');
  }, [stopNight1FuntimeArmed]);

  const launchFuntimeNgAttack = useCallback(() => {
    const snap = stateRef.current;
    const funtimeEnabled =
      snap.selectedNight === 3 ||
      (snap.selectedNight === 7 &&
        snap.customNightMode === 'classic' &&
        snap.customClassicLevels.funtime_ng > 0);
    if (snap.gameState !== 'PLAYING' || intermissionActiveRef.current || !funtimeEnabled) return;
    if (funtimeAttackRef.current.phase === 'ATTACKING') return;

    const side: 'left' | 'right' = Math.random() < 0.5 ? 'left' : 'right';
    const alreadyClosed =
      side === 'left' ? snap.leftDoorClosed : snap.rightDoorClosed;

    funtimeAttackRef.current = {
      phase: 'ATTACKING',
      timer: 0,
      attackSide: side,
      doorClosedInTime: alreadyClosed,
      attackAudioEnded: false,
    };

    setFuntimeNgAtCam3(false);
    startCctvStatic(['CAM_3'], 1000);

    soundEngine.playFuntimeAttack(side, () => {
      if (funtimeAttackRef.current.phase === 'ATTACKING') {
        funtimeAttackRef.current.attackAudioEnded = true;
      }
    });
  }, [startCctvStatic]);

  const handleToggleFan = useCallback(() => {
    if (stateRef.current.gameState !== 'PLAYING' || intermissionActiveRef.current) return;
    setFanOn((prev) => {
      const next = !prev;
      soundEngine.setFanEnabled(next);
      return next;
    });
  }, []);

  const handleToggleLeftDoor = useCallback(() => {
    if (stateRef.current.gameState !== 'PLAYING' || intermissionActiveRef.current) return;
    if (stateRef.current.doorsJammed) {
      soundEngine.playDoorError();
      return;
    }
    const next = !stateRef.current.leftDoorClosed;
    const ft = funtimeAttackRef.current;
    const funtimeActiveLeft =
      stateRef.current.selectedNight === 3 ||
      (stateRef.current.selectedNight === 7 &&
        stateRef.current.customNightMode === 'classic' &&
        stateRef.current.customClassicLevels.funtime_ng > 0);
    if (
      funtimeActiveLeft &&
      ft.phase === 'ATTACKING' &&
      ft.attackSide === 'left' &&
      !ft.attackAudioEnded
    ) {
      if (next) {
        if (ft.timer <= 2.5) {
          ft.doorClosedInTime = true;
        }
      } else if (ft.doorClosedInTime) {
        triggerJumpscare(
          'funtime_ng',
          'You opened the left door before Funtime Ng left.'
        );
        return;
      }
    }
    soundEngine.playDoorToggle(next);
    setLeftDoorClosed(next);
  }, [triggerJumpscare]);

  const handleToggleRightDoor = useCallback(() => {
    if (stateRef.current.gameState !== 'PLAYING' || intermissionActiveRef.current) return;
    if (stateRef.current.doorsJammed) {
      soundEngine.playDoorError();
      return;
    }
    const next = !stateRef.current.rightDoorClosed;
    const ft = funtimeAttackRef.current;
    const funtimeActiveRight =
      stateRef.current.selectedNight === 3 ||
      (stateRef.current.selectedNight === 7 &&
        stateRef.current.customNightMode === 'classic' &&
        stateRef.current.customClassicLevels.funtime_ng > 0);
    if (
      funtimeActiveRight &&
      ft.phase === 'ATTACKING' &&
      ft.attackSide === 'right' &&
      !ft.attackAudioEnded
    ) {
      if (next) {
        if (ft.timer <= 2.5) {
          ft.doorClosedInTime = true;
        }
      } else if (ft.doorClosedInTime) {
        triggerJumpscare(
          'funtime_ng',
          'You opened the right door before Funtime Ng left.'
        );
        return;
      }
    }
    soundEngine.playDoorToggle(next);
    setRightDoorClosed(next);
  }, [triggerJumpscare]);

  const handleToggleLeftLight = useCallback(() => {
    if (
      stateRef.current.gameState !== 'PLAYING' ||
      intermissionActiveRef.current ||
      stateRef.current.cameraOpen
    ) return;
    if (stateRef.current.doorsJammed) {
      soundEngine.playDoorError();
      return;
    }
    setLeftLightOn((prev) => {
      const next = !prev;
      if (next) {
        setRightLightOn(false);
        soundEngine.startLightBuzz();
        const atDoor = stateRef.current.animatronics.find(
          (a) => a.location === 'LEFT_DOOR'
        );
        if (atDoor && !atDoor.spottedAtDoor) {
          soundEngine.playWindowScare();
          setAnimatronics((list) =>
            list.map((a) =>
              a.id === atDoor.id ? { ...a, spottedAtDoor: true } : a
            )
          );
        }
      } else {
        soundEngine.stopLightBuzz();
      }
      return next;
    });
  }, []);

  const handleToggleRightLight = useCallback(() => {
    if (
      stateRef.current.gameState !== 'PLAYING' ||
      intermissionActiveRef.current ||
      stateRef.current.cameraOpen
    ) return;
    if (stateRef.current.doorsJammed) {
      soundEngine.playDoorError();
      return;
    }
    setRightLightOn((prev) => {
      const next = !prev;
      if (next) {
        setLeftLightOn(false);
        soundEngine.startLightBuzz();
        const atDoor = stateRef.current.animatronics.find(
          (a) => a.location === 'RIGHT_DOOR'
        );
        if (atDoor && !atDoor.spottedAtDoor) {
          soundEngine.playWindowScare();
          setAnimatronics((list) =>
            list.map((a) =>
              a.id === atDoor.id ? { ...a, spottedAtDoor: true } : a
            )
          );
        }
      } else {
        soundEngine.stopLightBuzz();
      }
      return next;
    });
  }, []);

  const handleToggleCamera = useCallback(() => {
    if (stateRef.current.gameState !== 'PLAYING' || intermissionActiveRef.current) return;
    const next = !stateRef.current.cameraOpen;
    if (next && stateRef.current.whiteTaiActive) {
      soundEngine.playDoorError();
      return;
    }
    soundEngine.playCameraFlip(next);
    cheongStareRef.current = 0;
    whiteTaiStareRef.current = 0;
    if (next) {
      const rolledCam9 = Math.random() < 1 / 50;
      stateRef.current.cam9UnlockedThisFlip = rolledCam9;
      setCam9UnlockedThisFlip(rolledCam9);
      if (!rolledCam9 && stateRef.current.activeCamera === 'CAM_9') {
        stateRef.current.activeCamera = 'CAM_1A';
        setActiveCamera('CAM_1A');
      }
    } else {
      stateRef.current.cam9UnlockedThisFlip = false;
      setCam9UnlockedThisFlip(false);
      if (stateRef.current.activeCamera === 'CAM_9') {
        stateRef.current.activeCamera = 'CAM_1A';
        setActiveCamera('CAM_1A');
      }
    }
    setCameraOpen(next);
    if (next) {
      rollItsMeChance();
      if (
        stateRef.current.selectedNight === 1 &&
        !stateRef.current.isRepeatNightPlay &&
        !night1FuntimeDoneRef.current &&
        stateRef.current.elapsedSeconds >= SHIFT_DURATION_SECONDS / 3
      ) {
        night1FuntimeOpenedAfter3AmRef.current = true;
      }
      const funtimeEnabled =
        stateRef.current.selectedNight === 3 ||
        (stateRef.current.selectedNight === 7 &&
          stateRef.current.customNightMode === 'classic' &&
          stateRef.current.customClassicLevels.funtime_ng > 0);
      if (funtimeEnabled && funtimeAttackRef.current.phase === 'ARMED') {
        launchFuntimeNgAttack();
      }
      setLeftLightOn(false);
      setRightLightOn(false);
      soundEngine.stopLightBuzz();
    } else {
      if (stateRef.current.selectedNight >= 1 && stateRef.current.selectedNight <= 5) {
        setMemoItsMeKeele(Math.random() < 1 / 15);
      }
      if (
        stateRef.current.selectedNight === 1 &&
        !stateRef.current.isRepeatNightPlay &&
        !night1FuntimeDoneRef.current &&
        night1FuntimeOpenedAfter3AmRef.current
      ) {
        night1FuntimeDoneRef.current = true;
        night1FuntimeOpenedAfter3AmRef.current = false;
        triggerNight1FuntimeArmed();
      } else if (
        stateRef.current.selectedNight === 2 &&
        !stateRef.current.night1FuntimeArmedActive &&
        Math.random() < 1 / 30
      ) {
        triggerNight1FuntimeArmed();
      }
      const goldenAi =
        stateRef.current.selectedNight === 7 &&
        stateRef.current.customNightMode === 'classic'
          ? stateRef.current.customClassicLevels.golden_wynce
          : stateRef.current.selectedNight === 5
          ? 20
          : 0;
      if (goldenAi > 0 && !stateRef.current.goldenWynceActive) {
        const spawnChance =
          stateRef.current.selectedNight === 7
            ? 0.08 + 0.77 * (goldenAi / 20)
            : 0.6;
        const countdownSeconds =
          stateRef.current.selectedNight === 7
            ? 4.8 - (goldenAi / 20) * 2.0
            : 3.5;
        if (Math.random() < spawnChance) {
          // Full office range: from left door (7%) to right door (93%), and up to upper top middle (5%)
          const slipX = 7 + Math.random() * 86;
          let minY = 5;
          let maxY = 80;
          if (slipX < 26) {
            // Left door area: clear of top-left Skip buttons and bottom-left Battery HUD
            minY = 13;
            maxY = 72;
          } else if (slipX > 74) {
            // Right door area: clear of top-right Clock and bottom-right Demerits/Quit HUD
            minY = 14;
            maxY = 76;
          } else if (slipX < 35) {
            // Near left edge of desk: clear of bottom-left Battery HUD
            minY = 5;
            maxY = 74;
          }
          const slipY = minY + Math.random() * (maxY - minY);
          goldenWynceTimerRef.current = countdownSeconds;
          setGoldenWynceActive(true);
          setGoldenWynceSlip({ x: slipX, y: slipY });
          soundEngine.playXorSound();
        }
      }
    }
  }, [launchFuntimeNgAttack, rollItsMeChance, triggerNight1FuntimeArmed]);

  const handleCollectGoldenWynceSlip = useCallback(() => {
    if (
      stateRef.current.gameState !== 'PLAYING' ||
      intermissionActiveRef.current ||
      !stateRef.current.goldenWynceActive
    ) {
      return;
    }
    goldenWynceTimerRef.current = 0;
    setGoldenWynceActive(false);
    setGoldenWynceSlip(null);
    soundEngine.stopXorSound();
    soundEngine.playSlipClick();
  }, []);

  const handleSelectCamera = useCallback((camId: CameraId) => {
    if (
      stateRef.current.gameState !== 'PLAYING' ||
      intermissionActiveRef.current ||
      !stateRef.current.cameraOpen
    ) return;
    if (camId === 'CAM_9' && !stateRef.current.cam9UnlockedThisFlip) return;
    soundEngine.playCameraSwitch();
    cheongStareRef.current = 0;
    setActiveCamera(camId);
  }, []);

  // Night Intro -> Playing transition once the intro audio ends
  useEffect(() => {
    if (gameState !== 'NIGHT_INTRO') return;
    return soundEngine.subscribeNightIntroEnd(() => {
      if (stateRef.current.gameState !== 'NIGHT_INTRO') return;
      setGameState('PLAYING');
      if (
        isNight6EngineActive(stateRef.current.selectedNight, stateRef.current.customNightMode)
      ) {
        return;
      }
      soundEngine.startAmbience(true);
      const started = soundEngine.playNightCall(stateRef.current.selectedNight);
      setNightCallMuted(false);
      setNightCallPlaying(started);
    });
  }, [gameState]);

  // Hide Mute Call button as soon as the active call finishes or gameplay leaves PLAYING
  useEffect(() => {
    if (gameState !== 'PLAYING') {
      setNightCallPlaying(false);
      setNightCallMuted(false);
      return;
    }
    if (!nightCallPlaying) return;
    return soundEngine.subscribeNightCallEnd(selectedNight, () => {
      setNightCallPlaying(false);
    });
  }, [gameState, nightCallPlaying, selectedNight]);

  // Power Out -> Exact 10s countdown before Mr. Wynce cuts off the lullaby and jumpscares
  useEffect(() => {
    if (gameState !== 'POWER_OUT') return;
    const timerId = window.setTimeout(() => {
      if (stateRef.current.gameState !== 'POWER_OUT') return;
      triggerJumpscare('mr_wynce', 'Your battery hit 0% and Mr. Wynce reached the office.');
    }, 10000);
    return () => window.clearTimeout(timerId);
  }, [gameState, triggerJumpscare]);

  // Clear office shake & power-out jumpscare flag when leaving JUMPSCARE state
  useEffect(() => {
    if (gameState !== 'JUMPSCARE') {
      setOfficeJumpscareShake(null);
      setPowerOutJumpscare(false);
    }
  }, [gameState]);

  // Random-Tick Ambient Sound System (Nights 1-6; paused during menus, cutscenes, power-out, and 6:00 AM)
  useEffect(() => {
    if (gameState !== 'PLAYING') {
      soundEngine.stopNightAmbience();
      soundEngine.stopRandomAmbience();
      return;
    }

    soundEngine.preloadRandomAmbience();
    const intervalId = window.setInterval(() => {
      if (intermissionActiveRef.current) return;
      const snap = stateRef.current;
      if (snap.gameState !== 'PLAYING') return;
      if (snap.selectedNight < 1 || snap.selectedNight > 7) return;
      if (soundEngine.isRandomAmbientPlaying()) return;

      const chance =
        snap.selectedNight >= 3 && snap.selectedNight <= 5 ? 1 / 12 : 1 / 7;
      if (Math.random() < chance) {
        soundEngine.playRandomAmbientClip();
      }
    }, 5000);

    return () => {
      window.clearInterval(intervalId);
      soundEngine.stopNightAmbience();
      soundEngine.stopRandomAmbience();
    };
  }, [gameState]);

  // Rare 1/80 IT'S ME hallucination roll every 30s during active nights (Nights 1-6)
  useEffect(() => {
    if (gameState !== 'PLAYING') {
      stopItsMe();
      setMemoItsMeKeele(false);
      return;
    }

    soundEngine.preloadItsMeSound();
    const intervalId = window.setInterval(() => {
      if (intermissionActiveRef.current) return;
      rollItsMeChance();
    }, 30000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [gameState, rollItsMeChance, stopItsMe]);

  // Global secret word listener: typing "axcel" triggers the 7-second cutscene
  useEffect(() => {
    const TARGET_WORD = 'axcel';
    soundEngine.preloadForFunCutsceneAudio();
    soundEngine.preloadGameOverBreathing();

    const onKeyDown = (e: KeyboardEvent) => {
      if (intermissionActiveRef.current) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key.length !== 1 || !/^[a-z]$/i.test(e.key)) return;

      const nextBuffer = (forFunKeyBufferRef.current + e.key.toLowerCase()).slice(
        -TARGET_WORD.length
      );
      forFunKeyBufferRef.current = nextBuffer;

      if (nextBuffer === TARGET_WORD && !forFunActiveRef.current) {
        forFunKeyBufferRef.current = '';
        triggerForFunCutscene();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      stopForFunCutscene();
    };
  }, [stopForFunCutscene, triggerForFunCutscene]);

  // Main menu secret code listener: typing "ezripisthebest" (case-sensitive) starts Night 6 immediately
  useEffect(() => {
    const TARGET_CODE = 'ezripisthebest';
    night6CheatBufferRef.current = '';

    const onKeyDown = (e: KeyboardEvent) => {
      if (stateRef.current.gameState !== 'TITLE_MENU') {
        night6CheatBufferRef.current = '';
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key.length !== 1) return;

      const nextBuffer = (night6CheatBufferRef.current + e.key).slice(-TARGET_CODE.length);
      night6CheatBufferRef.current = nextBuffer;

      if (nextBuffer === TARGET_CODE) {
        night6CheatBufferRef.current = '';
        startNight(6);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [startNight]);

  // Cleanup audio & timers on unmount
  useEffect(() => {
    return () => {
      stopNight1FuntimeArmed(true);
      stopItsMe();
      stopForFunCutscene();
      soundEngine.stopAmbience();
      soundEngine.stopRandomAmbience();
    };
  }, [stopForFunCutscene, stopItsMe, stopNight1FuntimeArmed]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (stateRef.current.gameState !== 'PLAYING' || intermissionActiveRef.current) return;
      if (
        isNight6EngineActive(stateRef.current.selectedNight, stateRef.current.customNightMode)
      ) {
        return;
      }
      const key = e.key.toLowerCase();

      if (key === ' ') {
        e.preventDefault();
        handleToggleCamera();
        return;
      }

      if (stateRef.current.cameraOpen) {
        const visibleCams = CAMERAS.filter(
          (c) =>
            (c.minNight ?? 1) <= stateRef.current.selectedNight &&
            (c.id !== 'CAM_9' || stateRef.current.cam9UnlockedThisFlip)
        );
        const idx = Number(key) - 1;
        if (idx >= 0 && idx < visibleCams.length) {
          handleSelectCamera(visibleCams[idx].id);
        } else if (key === '9' && visibleCams.some((c) => c.id === 'CAM_9')) {
          handleSelectCamera('CAM_9');
        }
        return;
      }

      if (key === 'a' || e.key === 'ArrowLeft') {
        setPan(-1);
      } else if (key === 'd' || e.key === 'ArrowRight') {
        setPan(1);
      } else if (key === 's') {
        setPan(0);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSelectCamera, handleToggleCamera]);

  // Main Fixed-Step Simulation Loop (100ms tick)
  useEffect(() => {
    if (gameState !== 'PLAYING' && gameState !== 'POWER_OUT') return;

    const intervalId = window.setInterval(() => {
      if (intermissionActiveRef.current) return;
      const dt = 0.1;
      const snap = stateRef.current;
      const customClassic =
        snap.selectedNight === 7 && snap.customNightMode === 'classic'
          ? snap.customClassicLevels
          : null;
      const isNight6Loop = isNight6EngineActive(snap.selectedNight, snap.customNightMode);
      const cfg = NIGHT_CONFIGS[snap.selectedNight - 1] ?? NIGHT_CONFIGS[0];
      const moveIntervalSeconds = customClassic ? 4.0 : cfg.moveIntervalSeconds;
      const doorWaitSeconds = customClassic ? 4.5 : cfg.doorWaitSeconds;

      // 1. Advance Shift Clock
      const nextElapsed = snap.elapsedSeconds + dt;
      if (nextElapsed >= getShiftDurationForMode(snap.selectedNight, snap.customNightMode)) {
        completeNight(snap.selectedNight);
        return;
      }
      setElapsedSeconds(nextElapsed);

      // Night 6 (and Night 7 Night-6 mode) runs its own simulation loop
      if (isNight6Loop) {
        return;
      }

      // 2. If in POWER_OUT state, wait for the exact 10s power-out timer
      if (snap.gameState === 'POWER_OUT') {
        return;
      }

      // 3. Drain Battery based on active systems + fan (+0.22%/s when ON, 0 when OFF)
      const extraSystemBars =
        (snap.leftDoorClosed ? 1 : 0) +
        (snap.rightDoorClosed ? 1 : 0) +
        (snap.leftLightOn ? 1 : 0) +
        (snap.rightLightOn ? 1 : 0) +
        (snap.cameraOpen ? 1 : 0);

      const fanDrainPerSec = snap.fanOn ? BATTERY_DRAIN_FAN_ON_PER_SEC : 0;
      const drainPerSec =
        BATTERY_DRAIN_BASE_PER_SEC +
        extraSystemBars * BATTERY_DRAIN_PER_EXTRA_BAR_SEC +
        fanDrainPerSec;
      const nextBattery = Math.max(0, snap.battery - drainPerSec * dt);
      setBattery(nextBattery);

      // 3b. Update Night 2+ / Custom Keele Room Temperature (rises when fan is OFF, cools to 60°C when fan is ON)
      const keeleEnabled = customClassic ? customClassic.keele > 0 : snap.selectedNight >= 2;
      const heatCfg = getKeeleHeatConfig(customClassic ? 5 : snap.selectedNight);
      const heatRate = customClassic
        ? TEMP_HEAT_PER_SEC * (0.45 + 0.9 * (customClassic.keele / 20))
        : TEMP_HEAT_PER_SEC;
      let nextTemp = snap.temperature;
      if (keeleEnabled) {
        nextTemp = snap.fanOn
          ? Math.max(ROOM_TEMP_MIN, snap.temperature - TEMP_COOL_PER_SEC * dt)
          : Math.min(heatCfg.maxTemp, snap.temperature + heatRate * dt);
        setTemperature(nextTemp);
      }

      if (nextBattery <= 0) {
        triggerPowerOut();
        return;
      }

      // 3f. Night 3 / Custom Funtime Ng
      const funtimeEnabled = customClassic
        ? customClassic.funtime_ng > 0
        : snap.selectedNight === 3;
      const funtimeCooldownSeconds = customClassic
        ? getFuntimeNgCooldownSeconds(customClassic.funtime_ng)
        : 35;
      const funtimeArmedSeconds = customClassic
        ? getFuntimeNgArmedSeconds(customClassic.funtime_ng)
        : 18;
      if (funtimeEnabled) {
        const ft = funtimeAttackRef.current;
        if (ft.phase === 'COOLDOWN') {
          ft.timer -= dt;
          if (ft.timer <= 0.001) {
            ft.phase = 'ARMED';
            ft.timer = funtimeArmedSeconds;
          }
        } else if (ft.phase === 'ARMED') {
          ft.timer -= dt;
          if (ft.timer <= 0.001) {
            launchFuntimeNgAttack();
          }
        } else if (ft.phase === 'ATTACKING') {
          ft.timer += dt;
          const targetDoorClosed =
            ft.attackSide === 'left' ? snap.leftDoorClosed : snap.rightDoorClosed;

          if (ft.doorClosedInTime && !targetDoorClosed) {
            triggerJumpscare(
              'funtime_ng',
              `You opened the ${ft.attackSide} door before Funtime Ng left.`
            );
            return;
          }

          if (!ft.doorClosedInTime) {
            if (targetDoorClosed && ft.timer <= 2.5) {
              ft.doorClosedInTime = true;
            } else if (ft.timer >= 2.5 - 0.001) {
              triggerJumpscare(
                'funtime_ng',
                `You did not close the ${ft.attackSide} door in time for Funtime Ng.`
              );
              return;
            }
          }

          if (ft.attackAudioEnded) {
            if (!targetDoorClosed) {
              triggerJumpscare(
                'funtime_ng',
                `You failed to keep the ${ft.attackSide} door closed for Funtime Ng.`
              );
              return;
            }
            const drainedBattery = Math.max(0, nextBattery - 3);
            setBattery(drainedBattery);
            snap.battery = drainedBattery;
            funtimeAttackRef.current = {
              phase: 'COOLDOWN',
              timer: funtimeCooldownSeconds,
              attackSide: null,
              doorClosedInTime: false,
              attackAudioEnded: false,
            };
            setFuntimeNgAtCam3(true);
            startCctvStatic(['CAM_3'], 1000);
            if (drainedBattery <= 0) {
              triggerPowerOut();
              return;
            }
          }
        }
      }

      // 3c. Golden Wynce countdown (Night 5 / Custom Golden Wynce)
      const goldenEnabled = customClassic
        ? customClassic.golden_wynce > 0
        : snap.selectedNight === 5;
      if (goldenEnabled && snap.goldenWynceActive) {
        goldenWynceTimerRef.current -= dt;
        if (goldenWynceTimerRef.current <= 0) {
          goldenWynceTimerRef.current = 0;
          soundEngine.stopXorSound();
          setGoldenWynceActive(false);
          setGoldenWynceSlip(null);
          const nextDemerits = Math.min(3, snap.demerits + 1);
          setDemerits(nextDemerits);
          if (nextDemerits >= 3) {
            triggerJumpscare(
              'golden_wynce',
              'You received 3 demerits and Golden Wynce caught you.'
            );
            return;
          }
          soundEngine.playDemerit();
        }
      }

      // 3d. Cheong (Night 4 & 5 / Custom Cheong): auto-summon + stare dismissal + 5s door/light jam on failure
      if (doorsJammedRef.current > 0) {
        doorsJammedRef.current -= dt;
        if (doorsJammedRef.current <= 0.001) {
          doorsJammedRef.current = 0;
          snap.doorsJammed = false;
          setDoorsJammed(false);
        }
      }

      const cheongEnabled = customClassic
        ? customClassic.cheong > 0
        : snap.selectedNight === 4 || snap.selectedNight === 5;
      if (cheongEnabled) {
        const spawnInterval = customClassic
          ? 42 - ((Math.max(1, Math.min(20, customClassic.cheong)) - 1) / 19) * 30
          : snap.selectedNight === 5
          ? 20
          : 30;
        const spawnChance = customClassic
          ? 0.25 + 0.7 * (Math.max(1, Math.min(20, customClassic.cheong)) / 20)
          : 0.8;
        cheongSpawnCooldownRef.current += dt;
        if (cheongSpawnCooldownRef.current >= spawnInterval - 0.001) {
          cheongSpawnCooldownRef.current = 0;
          if (!snap.cheongCamera && Math.random() < spawnChance) {
            const eligible = CAMERAS.filter(
              (c) => (c.minNight ?? 1) <= snap.selectedNight && c.id !== 'CAM_9'
            );
            if (eligible.length > 0) {
              const picked = eligible[Math.floor(Math.random() * eligible.length)];
              const cheongHourIdx = Math.floor(
                (nextElapsed / getShiftDurationForMode(snap.selectedNight, snap.customNightMode)) * 6
              );
              const findDuration = customClassic
                ? customClassic.cheong > 10
                  ? 10.0
                  : 12.0
                : snap.selectedNight === 5 && cheongHourIdx >= 3
                ? 12.0
                : 10.0;
              cheongRemainingRef.current = findDuration;
              cheongStareRef.current = 0;
              snap.cheongCamera = picked.id;
              setCheongCamera(picked.id);
              soundEngine.playCheongStatic(findDuration * 1000);
            }
          }
        }
      }

      if (snap.cheongCamera) {
        cheongRemainingRef.current -= dt;
        if (snap.cameraOpen && snap.activeCamera === snap.cheongCamera) {
          cheongStareRef.current += dt;
        } else {
          cheongStareRef.current = 0;
        }

        const foundEarly = cheongStareRef.current >= 0.5 - 0.001;
        const timedOut = cheongRemainingRef.current <= 0.001;

        if (foundEarly || timedOut) {
          const vanishedCam = snap.cheongCamera;
          cheongRemainingRef.current = 0;
          cheongStareRef.current = 0;
          snap.cheongCamera = null;
          setCheongCamera(null);
          soundEngine.stopCheongStatic();

          if (foundEarly) {
            const staticHandle = startCctvStatic([vanishedCam], 2000);
            soundEngine.playFootsteps(LOCATION_FOOTSTEP_VOLUME[vanishedCam], {
              onDurationKnown: (ms) => staticHandle.setDurationMs(ms),
              onEnded: () => staticHandle.stop(),
            });
          } else {
            startCctvStatic([vanishedCam], CCTV_MOVEMENT_STATIC_DURATION_MS);
            soundEngine.playFailedCheong();
            doorsJammedRef.current = 5.0;
            snap.doorsJammed = true;
            setDoorsJammed(true);
            if (snap.leftDoorClosed || snap.rightDoorClosed) {
              soundEngine.playDoorToggle(false);
            }
            snap.leftDoorClosed = false;
            snap.rightDoorClosed = false;
            snap.leftLightOn = false;
            snap.rightLightOn = false;
            setLeftDoorClosed(false);
            setRightDoorClosed(false);
            setLeftLightOn(false);
            setRightLightOn(false);
            soundEngine.stopLightBuzz();
          }
        }
      }

      // 3e. CAM 9 ("???") 2-second stare -> auto drop camera -> White Tai in office 3s -> special jumpscare
      if (!snap.whiteTaiActive) {
        if (snap.cameraOpen && snap.cam9UnlockedThisFlip && snap.activeCamera === 'CAM_9') {
          whiteTaiStareRef.current += dt;
          if (whiteTaiStareRef.current >= 2.0 - 0.001) {
            whiteTaiStareRef.current = 0;
            snap.cameraOpen = false;
            snap.cam9UnlockedThisFlip = false;
            snap.activeCamera = 'CAM_1A';
            setCameraOpen(false);
            setCam9UnlockedThisFlip(false);
            setActiveCamera('CAM_1A');
            soundEngine.playCameraFlip(false);
            whiteTaiRemainingRef.current = 3.0;
            snap.whiteTaiActive = true;
            setWhiteTaiActive(true);
          }
        } else {
          whiteTaiStareRef.current = 0;
        }
      } else {
        whiteTaiRemainingRef.current -= dt;
        if (whiteTaiRemainingRef.current <= 0.001) {
          whiteTaiRemainingRef.current = 0;
          snap.whiteTaiActive = false;
          setWhiteTaiActive(false);
          triggerJumpscare('white_tai', 'You stared into CAM 9.');
          return;
        }
      }

      // 4. Update Keele Heat Progression (Night 2+, CAM_5 only), Doorway Timers & AI Movement
      const currentHourIdx = Math.floor((nextElapsed / SHIFT_DURATION_SECONDS) * 6);
      const hourBonus = currentHourIdx >= 4 ? 2 : currentHourIdx >= 2 ? 1 : 0;

      const flooredTemp = Math.floor(nextTemp);
      const [t1, t2, t3, t4] = heatCfg.thresholds;
      const targetKeeleStage: 0 | 1 | 2 | 3 | 4 =
        flooredTemp >= t4
          ? 4
          : flooredTemp >= t3
          ? 3
          : flooredTemp >= t2
          ? 2
          : flooredTemp >= t1
          ? 1
          : 0;

      if (keeleEnabled && targetKeeleStage === 4) {
        keeleAttackTimerRef.current += dt;
      } else {
        keeleAttackTimerRef.current = 0;
      }

      moveCooldownRef.current += dt;
      const shouldRollMove = moveCooldownRef.current >= moveIntervalSeconds;
      if (shouldRollMove) {
        moveCooldownRef.current = 0;
      }

      let breachWho: AnimatronicId | null = null;
      let breachMsg = '';
      let knockedThisTick = false;
      const movedAnimatronics: Array<{
        id: Exclude<AnimatronicId, 'keele'>;
        volume: number;
        prevLoc: AnimatronicState['location'];
        nextLoc: AnimatronicState['location'];
      }> = [];
      let keeleMovedThisTick = false;

      const updatedAnimatronics = snap.animatronics.map((anim) => {
        // Keele strictly stays in CAM_5 and moves ONLY by room heat (4 moves -> 5th move jumpscare)
        if (anim.id === 'keele') {
          if (
            keeleEnabled &&
            targetKeeleStage === 4 &&
            keeleAttackTimerRef.current >= KEELE_MAX_HEAT_GRACE_SECONDS
          ) {
            breachWho = 'keele';
            breachMsg = `Keele overheated the room to ${heatCfg.maxTemp}°C and caught you.`;
            return anim;
          }
          if ((anim.heatStage ?? 0) !== targetKeeleStage) {
            keeleMovedThisTick = true;
            return {
              ...anim,
              location: 'CAM_5' as AnimatronicState['location'],
              heatStage: targetKeeleStage,
            };
          }
          return anim;
        }

        const isAtDoor = anim.location === 'LEFT_DOOR' || anim.location === 'RIGHT_DOOR';

        if (isAtDoor) {
          const isDoorSealed =
            anim.location === 'LEFT_DOOR' ? snap.leftDoorClosed : snap.rightDoorClosed;
          const nextPatience = anim.doorPatience - dt;

          if (nextPatience <= 0) {
            if (isDoorSealed) {
              // Door successfully blocked the animatronic! Knock & retreat
              knockedThisTick = true;
              const retreatLoc = 'CAM_1B' as AnimatronicState['location'];
              movedAnimatronics.push({
                id: anim.id,
                volume: LOCATION_FOOTSTEP_VOLUME[retreatLoc],
                prevLoc: anim.location,
                nextLoc: retreatLoc,
              });
              return {
                ...anim,
                location: retreatLoc,
                doorPatience: doorWaitSeconds,
                spottedAtDoor: false,
              };
            } else {
              // Door was left open too long -> Jumpscare!
              breachWho = anim.id;
              breachMsg = `${anim.name} slipped through the open ${anim.doorSide} door.`;
              return anim;
            }
          }

          return { ...anim, doorPatience: nextPatience };
        }

        // Not at door: roll movement opportunity (AI 0 stays dormant in Custom Night)
        if (shouldRollMove) {
          const effectiveLevel = customClassic
            ? anim.baseLevel
            : Math.min(20, anim.baseLevel + hourBonus);
          if (effectiveLevel <= 0) {
            return anim;
          }
          const roll = Math.random() * 20;
          if (roll < effectiveLevel) {
            const path = ANIMATRONIC_PATHS[anim.id];
            const idx = path.indexOf(anim.location);
            if (idx >= 0 && idx < path.length - 1) {
              const nextLoc = path[idx + 1];
              // Avoid stacking two animatronics at the same doorway simultaneously
              const doorOccupied =
                (nextLoc === 'LEFT_DOOR' || nextLoc === 'RIGHT_DOOR') &&
                snap.animatronics.some((other) => other.id !== anim.id && other.location === nextLoc);
              if (!doorOccupied) {
                movedAnimatronics.push({
                  id: anim.id,
                  volume: LOCATION_FOOTSTEP_VOLUME[nextLoc],
                  prevLoc: anim.location,
                  nextLoc,
                });
                return {
                  ...anim,
                  location: nextLoc,
                  doorPatience: doorWaitSeconds,
                  spottedAtDoor: false,
                };
              }
            }
          }
        }

        return anim;
      });

      if (knockedThisTick) {
        soundEngine.playDoorKnock();
      }

      for (const moved of movedAnimatronics) {
        const staticHandle = startCctvStatic(
          [moved.prevLoc, moved.nextLoc],
          2500
        );
        const callbacks = {
          onDurationKnown: (ms: number) => staticHandle.setDurationMs(ms),
          onEnded: () => staticHandle.stop(),
        };
        if (moved.id === 'mr_ng') {
          soundEngine.playMrNgFootsteps(moved.volume, callbacks);
        } else {
          soundEngine.playFootsteps(moved.volume, callbacks);
        }
      }

      if (keeleMovedThisTick) {
        const staticHandle = startCctvStatic(['CAM_5'], 2600);
        soundEngine.playKeeleMove({
          onDurationKnown: (ms) => staticHandle.setDurationMs(ms),
          onEnded: () => staticHandle.stop(),
        });
      }

      if (breachWho) {
        triggerJumpscare(breachWho, breachMsg);
        return;
      }

      setAnimatronics(updatedAnimatronics);
    }, 100);

    return () => window.clearInterval(intervalId);
  }, [completeNight, gameState, launchFuntimeNgAttack, startCctvStatic, triggerJumpscare, triggerPowerOut]);

  const handleProceedToNight2 = useCallback(() => {
    startNight(2);
  }, [startNight]);

  const handleProceedToNight3 = useCallback(() => {
    startNight(3);
  }, [startNight]);

  const handleProceedToNight4 = useCallback(() => {
    startNight(4);
  }, [startNight]);

  const handleProceedToNight5 = useCallback(() => {
    startNight(5);
  }, [startNight]);

  const handleProceedToNight6 = useCallback(() => {
    startNight(6);
  }, [startNight]);

  const triggerNight2Cutscene = useCallback(() => {
    soundEngine.stopAmbience();
    soundEngine.stopRandomAmbience();
    setGameState('NIGHT_2_CUTSCENE');
  }, []);

  const triggerNight3Cutscene = useCallback(() => {
    soundEngine.stopAmbience();
    soundEngine.stopRandomAmbience();
    setGameState('NIGHT_3_CUTSCENE');
  }, []);

  const triggerNight4Cutscene = useCallback(() => {
    soundEngine.stopAmbience();
    soundEngine.stopRandomAmbience();
    setGameState('NIGHT_4_CUTSCENE');
  }, []);

  const triggerNight1Newspaper = useCallback(() => {
    if (newGameFadeTimerRef.current !== null) {
      window.clearTimeout(newGameFadeTimerRef.current);
      newGameFadeTimerRef.current = null;
    }
    if (newGameFadeRafRef.current !== null) {
      window.cancelAnimationFrame(newGameFadeRafRef.current);
      newGameFadeRafRef.current = null;
    }

    soundEngine.stopAmbience();
    soundEngine.stopRandomAmbience();
    setSavedNight(1);
    setSelectedNight(1);
    saveNightProgress(1);

    const newspaperImg = new Image();
    newspaperImg.src = '/assets/aistudio/night_1_newspaper_b366fe10.webp';

    setNewGameFadeActive(true);
    setNewGameFadeOpaque(false);

    newGameFadeRafRef.current = window.requestAnimationFrame(() => {
      newGameFadeRafRef.current = window.requestAnimationFrame(() => {
        setNewGameFadeOpaque(true);
      });
    });

    newGameFadeTimerRef.current = window.setTimeout(() => {
      newGameFadeTimerRef.current = null;
      setGameState('NIGHT_1_NEWSPAPER');
      setNewGameFadeActive(false);
      setNewGameFadeOpaque(false);
    }, 2000);
  }, []);

  const triggerNight6Cutscene = useCallback(() => {
    soundEngine.stopAmbience();
    soundEngine.stopRandomAmbience();
    setGameState('NIGHT_6_CUTSCENE');
  }, []);

  const isLiveOfficeJumpscare = gameState === 'JUMPSCARE' && attacker !== 'white_tai';

  const earnedStars =
    (beatenNights.has(4) || savedNight >= 6 ? 1 : 0) +
    (beatenNights.has(5) || savedNight >= 6 ? 1 : 0) +
    (beatenNights.has(6) ? 1 : 0);

  let stageContent: React.ReactNode;
  if (gameState === 'STARTUP_WARNING') {
    stageContent = (
      <StartupWarningScreen onComplete={() => setGameState('TITLE_MENU')} />
    );
  } else if (gameState === 'TITLE_MENU') {
    stageContent = (
      <TitleScreen
        currentNight={savedNight}
        earnedStars={earnedStars}
        customNightBeaten={customNightBeaten}
        extrasUnlocked={beatenNights.has(6)}
        onStartGame={() => {
          if (savedNight === 1) {
            triggerNight1Newspaper();
          } else {
            startNight(savedNight);
          }
        }}
        onNewGame={triggerNight1Newspaper}
        onStartCustomNight={startCustomNight}
        initialClassicLevels={customClassicLevels}
        initialNight6Levels={customNight6Levels}
        audioPaused={forFunPhase > 0}
        onOpenSecretEnding={() => {
          soundEngine.stopAmbience();
          soundEngine.stopRandomAmbience();
          setGameState('SECRET_ENDING');
        }}
        onGoToNight3Cutscene={triggerNight3Cutscene}
      />
    );
  } else if (gameState === 'NIGHT_1_NEWSPAPER') {
    stageContent = <Night1NewspaperScreen onComplete={() => startNight(1)} />;
  } else if (gameState === 'NIGHT_2_CUTSCENE') {
    stageContent = <Night2CutsceneScreen onComplete={handleProceedToNight2} />;
  } else if (gameState === 'NIGHT_3_CUTSCENE') {
    stageContent = (
      <Night3CutsceneScreen
        onComplete={() => {
          soundEngine.stopAmbience();
          setGameState('GOLDEN_WYNCE_WARNING');
        }}
      />
    );
  } else if (gameState === 'GOLDEN_WYNCE_WARNING') {
    stageContent = <GoldenWynceWarningScreen onComplete={handleProceedToNight3} />;
  } else if (gameState === 'NIGHT_4_CUTSCENE') {
    stageContent = <Night4CutsceneScreen onComplete={handleProceedToNight4} />;
  } else if (gameState === 'NIGHT_5_CUTSCENE') {
    stageContent = <Night5CutsceneScreen onComplete={handleProceedToNight5} />;
  } else if (gameState === 'NIGHT_6_CUTSCENE') {
    stageContent = <Night6CutsceneScreen onComplete={handleProceedToNight6} />;
  } else if (gameState === 'NIGHT_INTRO') {
    stageContent = <NightIntroScreen night={selectedNight} />;
  } else if (gameState === 'GAME_OVER_CUTSCENE') {
    stageContent = (
      <GameOverCutscene onComplete={() => setGameState('GAME_OVER')} />
    );
  } else if (gameState === 'GAME_OVER') {
    stageContent = (
      <GameOverScreen
        onRetry={() => startNight(selectedNight)}
        onMenu={exitToMenu}
      />
    );
  } else if (gameState === 'NIGHT_COMPLETE') {
    stageContent = (
      <NightCompleteScreen
        night={selectedNight}
        onNextNight={() => {
          if (selectedNight === 1) {
            triggerNight2Cutscene();
          } else if (selectedNight === 2) {
            triggerNight3Cutscene();
          } else if (selectedNight === 3) {
            triggerNight4Cutscene();
          } else if (selectedNight === 4) {
            soundEngine.stopAmbience();
            setGameState('NIGHT_5_CUTSCENE');
          } else if (selectedNight === 5) {
            triggerNight6Cutscene();
          } else if (selectedNight === 6) {
            soundEngine.stopAmbience();
            soundEngine.stopRandomAmbience();
            setGameState('NIGHT_6_ENDING');
          } else {
            startNight(Math.min(5, selectedNight + 1));
          }
        }}
        onMenu={exitToMenu}
      />
    );
  } else if (gameState === 'NIGHT_6_ENDING') {
    stageContent = <Night6NeutralEndingScreen onComplete={exitToMenu} />;
  } else if (gameState === 'SECRET_ENDING') {
    stageContent = <SecretEndingScreen onReturnToTitle={exitToMenu} />;
  } else {
    const isNight6View = isNight6EngineActive(selectedNight, customNightMode);
    const isCustomClassic = selectedNight === 7 && customNightMode === 'classic';
    const showFuntimeNgOnCam =
      (selectedNight === 3 ||
        (isCustomClassic && customClassicLevels.funtime_ng > 0)) &&
      funtimeNgAtCam3;
    const showTemperatureHud = isCustomClassic
      ? customClassicLevels.keele > 0
      : selectedNight >= 2;
    const showDemeritsHud = isCustomClassic
      ? customClassicLevels.golden_wynce > 0
      : selectedNight === 5;
    const hideOfficeUnderlay =
      (!isNight6View && monitorFlip.showCameraFeed) ||
      (gameState === 'JUMPSCARE' && attacker === 'white_tai');

    stageContent = (
      <main
        className={`relative w-full h-full bg-black overflow-hidden${
          !isNight6View ? ' brightness-[0.9]' : ''
        }`}
        style={
          night1FuntimeGlitch
            ? {
                opacity: night1FuntimeGlitch.flickerOpacity,
                filter: `${night1FuntimeGlitch.invert ? 'invert(1) ' : ''}contrast(${night1FuntimeGlitch.contrast}) brightness(${night1FuntimeGlitch.brightness})`,
              }
            : undefined
        }
      >
        {/* Night 6 / Custom Night-6 vs Nights 1-5 / Custom Classic 2.5D Office */}
        <div
          className={hideOfficeUnderlay ? 'hidden' : 'relative w-full h-full overflow-hidden bg-black'}
          style={
            isLiveOfficeJumpscare
              ? {
                  transform: officeJumpscareShake
                    ? `translate3d(${officeJumpscareShake.x}px, ${officeJumpscareShake.y}px, 0) scale(1.02)`
                    : 'scale(1.02)',
                }
              : night1FuntimeGlitch
              ? {
                  transform: `translate3d(${night1FuntimeGlitch.jitterX}px, ${night1FuntimeGlitch.jitterY}px, 0)`,
                }
              : undefined
          }
        >
          {isNight6View ? (
            <Night6HellView
              night={selectedNight}
              customAiLevels={selectedNight === 7 ? customNight6Levels : null}
              hourLabel={hourLabel}
              isPlaying={gameState === 'PLAYING'}
              jumpscareAttacker={gameState === 'JUMPSCARE' ? attacker : null}
              onJumpscare={triggerJumpscare}
              onCameraOpen={rollItsMeChance}
            />
          ) : (
            <OfficeView
              pan={pan}
              onPanChange={setPan}
              leftDoorClosed={leftDoorClosed}
              rightDoorClosed={rightDoorClosed}
              leftLightOn={leftLightOn}
              rightLightOn={rightLightOn}
              fanOn={fanOn}
              powerOut={gameState === 'POWER_OUT' || (gameState === 'JUMPSCARE' && powerOutJumpscare)}
              doorsJammed={doorsJammed}
              showPowerOutEyes={gameState === 'POWER_OUT'}
              leftDoorAnimatronic={leftDoorAnimatronic}
              rightDoorAnimatronic={rightDoorAnimatronic}
              onToggleLeftDoor={handleToggleLeftDoor}
              onToggleRightDoor={handleToggleRightDoor}
              onToggleLeftLight={handleToggleLeftLight}
              onToggleRightLight={handleToggleRightLight}
              onToggleFan={handleToggleFan}
              onPosterHonk={() => soundEngine.playHonk()}
              hourLabel={hourLabel}
              night={selectedNight}
              goldenWynceActive={goldenWynceActive}
              goldenWynceSlip={goldenWynceSlip}
              whiteTaiActive={whiteTaiActive}
              funtimeNgArmedActive={night1FuntimeArmedActive}
              memoItsMeKeele={memoItsMeKeele}
              onCollectGoldenWynceSlip={handleCollectGoldenWynceSlip}
              cameraCount={selectedNight >= 2 ? 8 : 7}
              curveStrength={DEFAULT_CURVE_STRENGTH}
              horizontalFov={DEFAULT_HORIZONTAL_FOV}
              projectionEnabled={!monitorFlip.showCameraFeed}
            />
          )}
        </div>

        {/* Functional Surveillance Overlay (Nights 1-5 & Custom Night Classic) */}
        {!isNight6View && monitorFlip.showCameraFeed && (
          <div className="absolute -inset-[2px] z-20 overflow-hidden bg-black">
            <CameraMonitor
              night={selectedNight}
              activeCamera={activeCamera}
              onSelectCamera={handleSelectCamera}
              animatronics={animatronics}
              cheongCamera={cheongCamera}
              showFuntimeNg={showFuntimeNgOnCam}
              showCam9={cam9UnlockedThisFlip}
              curveStrength={DEFAULT_CURVE_STRENGTH}
              horizontalFov={DEFAULT_HORIZONTAL_FOV}
              movementStaticUntilByCameraRef={cctvStaticUntilRef}
            />
          </div>
        )}

        {/* FNaF 1-style 3D Tablet Monitor Flip-Up (0.22s) / Flip-Down (0.18s) Transition */}
        {!isNight6View && gameState === 'PLAYING' && (
          <MonitorFlipOverlay phase={monitorFlip.phase} runId={monitorFlip.runId} />
        )}

        {/* Night 1 & Night 2: White Bar Glitch Overlay during final 3 seconds of Funtime Ng Armed */}
        {(selectedNight === 1 || selectedNight === 2) && gameState === 'PLAYING' && night1FuntimeGlitch && (
          <div className="absolute -inset-[2px] z-40 pointer-events-none overflow-hidden">
            {night1FuntimeGlitch.bars.map((bar, idx) => (
              <div
                key={idx}
                className={bar.isDark ? 'absolute bg-black' : 'absolute bg-white'}
                style={{
                  top: `${bar.topPct}%`,
                  left: `${bar.leftPct}%`,
                  width: `${bar.widthPct}%`,
                  height: `${bar.heightPx}px`,
                  opacity: bar.opacity,
                  boxShadow: bar.isDark ? undefined : '0 0 12px rgba(255,255,255,0.85)',
                }}
              />
            ))}
          </div>
        )}

        {/* Top-Left Utility Buttons (Skip Night & 001 Cutscene on N1-5, Mute Call on repeat N1-4) */}
        {gameState === 'PLAYING' &&
          !isNight6View &&
          !intermissionActive &&
          selectedNight >= 1 &&
          selectedNight <= 5 &&
          !cameraOpen && (
            <div className="absolute top-4 left-4 z-[70] flex items-center gap-2">
              <button
                type="button"
                onClick={handleSkipNight}
                className="px-3.5 py-1.5 rounded-xs border border-white bg-transparent text-white hover:opacity-80 active:scale-95 font-display tracking-wider text-base transition-all cursor-pointer"
              >
                Skip Night
              </button>
              <button
                type="button"
                onClick={handleStartIntermission}
                className="px-3.5 py-1.5 rounded-xs border border-white bg-transparent text-white hover:opacity-80 active:scale-95 font-display tracking-wider text-base transition-all cursor-pointer"
              >
                001 Cutscene
              </button>
              {selectedNight <= 4 &&
                isRepeatNightPlay &&
                nightCallPlaying &&
                !nightCallMuted && (
                  <button
                    type="button"
                    onClick={handleMuteCall}
                    className="px-3.5 py-1.5 rounded-xs border border-white bg-transparent text-white hover:opacity-80 active:scale-95 font-display tracking-wider text-base transition-all cursor-pointer"
                  >
                    Mute Call
                  </button>
                )}
            </div>
          )}

        {/* Rare Non-Blocking Fullscreen IT'S ME Hallucination Overlay */}
        {gameState === 'PLAYING' && <ItsMeOverlay active={itsMeActive} />}

        {/* Persistent Game HUD (Nights 1-5 & Custom Night Classic) */}
        {!isNight6View && (gameState === 'PLAYING' || gameState === 'POWER_OUT') && (
          <GameHud
            night={selectedNight}
            hourLabel={hourLabel}
            battery={battery}
            usageBars={usageBars}
            temperature={temperature}
            demerits={demerits}
            showTemperature={showTemperatureHud}
            showDemerits={showDemeritsHud}
            cameraOpen={cameraOpen}
            powerOut={gameState === 'POWER_OUT'}
            onToggleCamera={handleToggleCamera}
          />
        )}

        {/* Jumpscare Overlay */}
        {gameState === 'JUMPSCARE' && (
          <JumpscareOverlay
            attacker={attacker}
            isPowerOut={powerOutJumpscare}
            isWitheredNight6={isNight6View}
            onOfficeShakeChange={setOfficeJumpscareShake}
            subscribeAudioEnd={(onEnded) =>
              soundEngine.subscribeJumpscareEnd(onEnded, attacker, isNight6View)
            }
            onStaticPhaseStart={() => {
              soundEngine.stopJumpscare();
              soundEngine.playStaticBurst(2.8);
            }}
            onComplete={() =>
              setGameState(Math.random() < 1 / 9 ? 'GAME_OVER_CUTSCENE' : 'GAME_OVER')
            }
          />
        )}
      </main>
    );
  }

  return (
    <div
      className="w-screen h-screen bg-black flex items-center justify-center overflow-hidden select-none"
      style={{
        margin: 0,
        padding: 0,
        backgroundColor: '#000000',
        overflow: 'hidden',
      }}
    >
      <div
        id="game-wrapper"
        style={{
          width: '1280px',
          height: '720px',
          position: 'relative',
          overflow: 'hidden',
          flexShrink: 0,
          backgroundColor: '#000000',
          transform: `scale(${viewportScale})`,
          transformOrigin: 'center center',
        }}
      >
        {stageContent}
        {intermissionActive && (
          <ZeroZeroOneIntermission onComplete={handleCompleteIntermission} />
        )}
        {forFunPhase > 0 && (
          <div className="absolute inset-0 z-[110] bg-black pointer-events-auto overflow-hidden">
            <img
              src="/assets/aistudio/for_fun_1_d1043ea0.jpg"
              alt=""
              draggable={false}
              className="absolute inset-0 w-full h-full object-cover select-none"
              style={{ visibility: forFunPhase === 1 ? 'visible' : 'hidden' }}
            />
            <img
              src="/assets/aistudio/for_fun_2_bc3015dc.jpg"
              alt=""
              draggable={false}
              className="absolute inset-0 w-full h-full object-cover select-none"
              style={{ visibility: forFunPhase === 2 ? 'visible' : 'hidden' }}
            />
          </div>
        )}
        {newGameFadeActive && (
          <div
            className={`absolute -inset-[2px] z-[120] bg-black pointer-events-auto transition-opacity duration-[2000ms] ease-in-out ${
              newGameFadeOpaque ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}
      </div>
    </div>
  );
}
