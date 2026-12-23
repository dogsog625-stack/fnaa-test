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
import { OfficeView } from './components/OfficeView';
import { StartupWarningScreen } from './components/StartupWarningScreen';
import { prewarmTitleHeadCrops, TitleScreen } from './components/TitleScreen';
import { night6Audio } from './night6/night6Audio';
import { Night6HellView } from './night6/Night6HellView';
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
import type {
  AnimatronicId,
  AnimatronicState,
  CameraId,
  GameState,
  JumpscareId,
} from './types/game';

function formatHour(elapsedSeconds: number, night: number): string {
  const totalDuration = getShiftDurationSeconds(night);
  const hourIndex = Math.min(5, Math.floor((elapsedSeconds / totalDuration) * 6));
  if (hourIndex === 0) return '12:00 AM';
  return `${hourIndex}:00 AM`;
}

function createInitialAnimatronics(night: number): AnimatronicState[] {
  const cfg = NIGHT_CONFIGS[night - 1] ?? NIGHT_CONFIGS[0];
  const baseRoster: AnimatronicState[] = [
    {
      id: 'mr_ng',
      name: 'Mr. Ng',
      role: 'West Corridor Stalker',
      location: 'CAM_1A',
      baseLevel: cfg.levels.mr_ng,
      doorSide: 'left',
      doorPatience: cfg.doorWaitSeconds,
      spottedAtDoor: false,
    },
    {
      id: 'mr_tai',
      name: 'Mr. Tai',
      role: 'East Corridor Stalker',
      location: 'CAM_1A',
      baseLevel: cfg.levels.mr_tai,
      doorSide: 'right',
      doorPatience: cfg.doorWaitSeconds,
      spottedAtDoor: false,
    },
    {
      id: 'mr_wynce',
      name: 'Mr. Wynce',
      role: 'Stage Lead',
      location: 'CAM_1A',
      baseLevel: cfg.levels.mr_wynce,
      doorSide: 'right',
      doorPatience: cfg.doorWaitSeconds,
      spottedAtDoor: false,
    },
  ];

  if (night >= 2) {
    baseRoster.push({
      id: 'keele',
      name: 'Keele',
      role: 'Keele Room Heat Stalker',
      location: 'CAM_5',
      baseLevel: cfg.levels.keele,
      doorSide: 'right',
      doorPatience: cfg.doorWaitSeconds,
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

function getViewportScale(): number {
  if (typeof window === 'undefined') return 1;
  return Math.min(window.innerWidth / 1280, window.innerHeight / 720);
}

export default function App() {
  const [viewportScale, setViewportScale] = useState<number>(() => getViewportScale());
  const [gameState, setGameState] = useState<GameState>('STARTUP_WARNING');
  const [savedNight, setSavedNight] = useState<number>(() => loadSavedNight());
  const [selectedNight, setSelectedNight] = useState<number>(() => loadSavedNight());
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
  const playedNightsRef = useRef<Set<number>>(loadPlayedNights());

  // Refs for clean real-time simulation loop
  const stateRef = useRef({
    gameState,
    selectedNight,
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
  }>({
    glitchStartId: null,
    endId: null,
    frameIntervalId: null,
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
    () => formatHour(elapsedSeconds, selectedNight),
    [elapsedSeconds, selectedNight]
  );

  const leftDoorAnimatronic = useMemo(() => {
    const found = animatronics.find((a) => a.location === 'LEFT_DOOR');
    return found ? found.id : null;
  }, [animatronics]);

  const rightDoorAnimatronic = useMemo(() => {
    const found = animatronics.find((a) => a.location === 'RIGHT_DOOR');
    return found ? found.id : null;
  }, [animatronics]);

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
    if (resetTriggerFlags) {
      night1FuntimeDoneRef.current = false;
      night1FuntimeOpenedAfter3AmRef.current = false;
    }
    soundEngine.stopFuntimeTheme();
    soundEngine.stopGlitchSfx();
    setNight1FuntimeArmedActive(false);
    setNight1FuntimeGlitch(null);
  }, []);

  const triggerNight1FuntimeArmed = useCallback(() => {
    const snap = stateRef.current;
    if (
      snap.gameState !== 'PLAYING' ||
      (snap.selectedNight !== 1 && snap.selectedNight !== 2)
    ) {
      return;
    }
    stopNight1FuntimeArmed(false);
    setNight1FuntimeArmedActive(true);
    setNight1FuntimeGlitch(null);
    soundEngine.playFuntimeTheme();

    night1FuntimeTimersRef.current.glitchStartId = window.setTimeout(() => {
      night1FuntimeTimersRef.current.glitchStartId = null;
      if (
        stateRef.current.gameState !== 'PLAYING' ||
        (stateRef.current.selectedNight !== 1 && stateRef.current.selectedNight !== 2)
      ) {
        return;
      }
      soundEngine.stopFuntimeTheme();
      soundEngine.playGlitchSfx();

      const updateBars = () => {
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
      };

      updateBars();
      night1FuntimeTimersRef.current.frameIntervalId = window.setInterval(updateBars, 45);
    }, 4000);

    night1FuntimeTimersRef.current.endId = window.setTimeout(() => {
      stopNight1FuntimeArmed(false);
    }, 7000);
  }, [stopNight1FuntimeArmed]);

  const triggerJumpscare = useCallback((who: JumpscareId, _reasonText: string) => {
    const fromPowerOut = stateRef.current.gameState === 'POWER_OUT';
    stopNight1FuntimeArmed(true);
    soundEngine.stopAmbience();
    soundEngine.stopCheongStatic();
    soundEngine.stopRandomAmbience();
    night6Audio.stopArchiveDrone();
    soundEngine.playJumpscare(who, stateRef.current.selectedNight === 6);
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
  }, [resetCctvStatic, stopNight1FuntimeArmed]);

  const startNight = useCallback((nightToStart: number) => {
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

    stopNight1FuntimeArmed(true);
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
  }, [resetCctvStatic, stopNight1FuntimeArmed]);

  const exitToMenu = useCallback(() => {
    stopNight1FuntimeArmed(true);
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
    stopNight1FuntimeArmed(true);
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
    setElapsedSeconds(getShiftDurationSeconds(completedNight));
    setCameraOpen(false);
    setLeftLightOn(false);
    setRightLightOn(false);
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
    setGameState('NIGHT_COMPLETE');
  }, [resetCctvStatic, stopNight1FuntimeArmed]);

  const handleMuteCall = useCallback(() => {
    if (stateRef.current.gameState !== 'PLAYING') return;
    soundEngine.setCallMuted(true);
    setNightCallMuted(true);
  }, []);

  const triggerPowerOut = useCallback(() => {
    if (stateRef.current.gameState !== 'PLAYING') return;
    stopNight1FuntimeArmed(true);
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
    if (snap.gameState !== 'PLAYING' || snap.selectedNight !== 3) return;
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
    if (stateRef.current.gameState !== 'PLAYING') return;
    setFanOn((prev) => {
      const next = !prev;
      soundEngine.setFanEnabled(next);
      return next;
    });
  }, []);

  const handleToggleLeftDoor = useCallback(() => {
    if (stateRef.current.gameState !== 'PLAYING') return;
    if (stateRef.current.doorsJammed) {
      soundEngine.playDoorError();
      return;
    }
    const next = !stateRef.current.leftDoorClosed;
    const ft = funtimeAttackRef.current;
    if (
      stateRef.current.selectedNight === 3 &&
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
    if (stateRef.current.gameState !== 'PLAYING') return;
    if (stateRef.current.doorsJammed) {
      soundEngine.playDoorError();
      return;
    }
    const next = !stateRef.current.rightDoorClosed;
    const ft = funtimeAttackRef.current;
    if (
      stateRef.current.selectedNight === 3 &&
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
    if (stateRef.current.gameState !== 'PLAYING' || stateRef.current.cameraOpen) return;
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
    if (stateRef.current.gameState !== 'PLAYING' || stateRef.current.cameraOpen) return;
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
    if (stateRef.current.gameState !== 'PLAYING') return;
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
      if (
        stateRef.current.selectedNight === 1 &&
        !stateRef.current.isRepeatNightPlay &&
        !night1FuntimeDoneRef.current &&
        stateRef.current.elapsedSeconds >= SHIFT_DURATION_SECONDS / 3
      ) {
        night1FuntimeOpenedAfter3AmRef.current = true;
      }
      if (
        stateRef.current.selectedNight === 3 &&
        funtimeAttackRef.current.phase === 'ARMED'
      ) {
        launchFuntimeNgAttack();
      }
      setLeftLightOn(false);
      setRightLightOn(false);
      soundEngine.stopLightBuzz();
    } else {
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
      if (
        stateRef.current.selectedNight === 5 &&
        !stateRef.current.goldenWynceActive
      ) {
        // 60% chance when pulling monitor DOWN on Night 5
        if (Math.random() < 0.6) {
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
          goldenWynceTimerRef.current = 3.5;
          setGoldenWynceActive(true);
          setGoldenWynceSlip({ x: slipX, y: slipY });
          soundEngine.playXorSound();
        }
      }
    }
  }, [launchFuntimeNgAttack, triggerNight1FuntimeArmed]);

  const handleCollectGoldenWynceSlip = useCallback(() => {
    if (
      stateRef.current.gameState !== 'PLAYING' ||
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
    if (stateRef.current.gameState !== 'PLAYING' || !stateRef.current.cameraOpen) return;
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
      if (stateRef.current.selectedNight === 6) {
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
      const snap = stateRef.current;
      if (snap.gameState !== 'PLAYING') return;
      if (snap.selectedNight < 1 || snap.selectedNight > 6) return;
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

  // Cleanup audio & timers on unmount
  useEffect(() => {
    return () => {
      stopNight1FuntimeArmed(true);
      soundEngine.stopAmbience();
      soundEngine.stopRandomAmbience();
    };
  }, [stopNight1FuntimeArmed]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (stateRef.current.gameState !== 'PLAYING') return;
      if (stateRef.current.selectedNight === 6) return;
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
      const dt = 0.1;
      const snap = stateRef.current;
      const cfg = NIGHT_CONFIGS[snap.selectedNight - 1] ?? NIGHT_CONFIGS[0];

      // 1. Advance Shift Clock
      const nextElapsed = snap.elapsedSeconds + dt;
      if (nextElapsed >= getShiftDurationSeconds(snap.selectedNight)) {
        completeNight(snap.selectedNight);
        return;
      }
      setElapsedSeconds(nextElapsed);

      // Night 6: HELL runs its own 3D Three.js threat & vent simulation loop
      if (snap.selectedNight === 6) {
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

      // 3b. Update Night 2+ Room Temperature (rises when fan is OFF, cools to 60°C when fan is ON)
      const heatCfg = getKeeleHeatConfig(snap.selectedNight);
      let nextTemp = snap.temperature;
      if (snap.selectedNight >= 2) {
        nextTemp = snap.fanOn
          ? Math.max(ROOM_TEMP_MIN, snap.temperature - TEMP_COOL_PER_SEC * dt)
          : Math.min(heatCfg.maxTemp, snap.temperature + TEMP_HEAT_PER_SEC * dt);
        setTemperature(nextTemp);
      }

      if (nextBattery <= 0) {
        triggerPowerOut();
        return;
      }

      // 3f. Night 3 Exclusive: Funtime Ng (35s hidden cooldown -> 18s camera-check window -> 50/50 left/right door attack)
      if (snap.selectedNight === 3) {
        const ft = funtimeAttackRef.current;
        if (ft.phase === 'COOLDOWN') {
          ft.timer -= dt;
          if (ft.timer <= 0.001) {
            ft.phase = 'ARMED';
            ft.timer = 18;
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
              timer: 35,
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

      // 3c. Golden Wynce 3.5s countdown (Night 5 only, keeps ticking even if cameras flip back up)
      if (snap.selectedNight === 5 && snap.goldenWynceActive) {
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

      // 3d. Cheong (Night 4 & 5 exclusive): auto-summon + stare dismissal + 5s door/light jam on failure
      if (doorsJammedRef.current > 0) {
        doorsJammedRef.current -= dt;
        if (doorsJammedRef.current <= 0.001) {
          doorsJammedRef.current = 0;
          snap.doorsJammed = false;
          setDoorsJammed(false);
        }
      }

      if (snap.selectedNight === 4 || snap.selectedNight === 5) {
        const spawnInterval = snap.selectedNight === 5 ? 20 : 30;
        cheongSpawnCooldownRef.current += dt;
        if (cheongSpawnCooldownRef.current >= spawnInterval - 0.001) {
          cheongSpawnCooldownRef.current = 0;
          if (!snap.cheongCamera && Math.random() < 0.8) {
            const eligible = CAMERAS.filter(
              (c) => (c.minNight ?? 1) <= snap.selectedNight && c.id !== 'CAM_9'
            );
            if (eligible.length > 0) {
              const picked = eligible[Math.floor(Math.random() * eligible.length)];
              const cheongHourIdx = Math.floor(
                (nextElapsed / getShiftDurationSeconds(snap.selectedNight)) * 6
              );
              const findDuration =
                snap.selectedNight === 5 && cheongHourIdx >= 3 ? 12.0 : 10.0;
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

      if (snap.selectedNight >= 2 && targetKeeleStage === 4) {
        keeleAttackTimerRef.current += dt;
      } else {
        keeleAttackTimerRef.current = 0;
      }

      moveCooldownRef.current += dt;
      const shouldRollMove = moveCooldownRef.current >= cfg.moveIntervalSeconds;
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
            snap.selectedNight >= 2 &&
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
                doorPatience: cfg.doorWaitSeconds,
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

        // Not at door: roll movement opportunity
        if (shouldRollMove) {
          const effectiveLevel = Math.min(20, anim.baseLevel + hourBonus);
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
                  doorPatience: cfg.doorWaitSeconds,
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
    (beatenNights.has(4) ? 1 : 0) +
    (beatenNights.has(5) ? 1 : 0) +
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
        onStartGame={() => {
          if (savedNight === 1) {
            triggerNight1Newspaper();
          } else {
            startNight(savedNight);
          }
        }}
        onNewGame={triggerNight1Newspaper}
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
  } else {
    const hideOfficeUnderlay =
      (selectedNight !== 6 && cameraOpen && gameState === 'PLAYING') ||
      (gameState === 'JUMPSCARE' && attacker === 'white_tai');

    stageContent = (
      <main
        className={`relative w-full h-full bg-black overflow-hidden${
          selectedNight !== 6 ? ' brightness-[0.9]' : ''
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
        {/* Night 6: HELL vs Nights 1-5 2.5D Office (hidden while camera feed or fullscreen White Tai jumpscare covers it) */}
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
          {selectedNight === 6 ? (
            <Night6HellView
              hourLabel={hourLabel}
              isPlaying={gameState === 'PLAYING'}
              jumpscareAttacker={gameState === 'JUMPSCARE' ? attacker : null}
              onJumpscare={triggerJumpscare}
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
              onCollectGoldenWynceSlip={handleCollectGoldenWynceSlip}
              cameraCount={selectedNight >= 2 ? 8 : 7}
              curveStrength={DEFAULT_CURVE_STRENGTH}
              horizontalFov={DEFAULT_HORIZONTAL_FOV}
              projectionEnabled={!cameraOpen}
            />
          )}
        </div>

        {/* Functional Surveillance Overlay (Nights 1-5) */}
        {selectedNight !== 6 && cameraOpen && gameState === 'PLAYING' && (
          <div className="absolute -inset-[2px] z-20 overflow-hidden bg-black">
            <CameraMonitor
              night={selectedNight}
              activeCamera={activeCamera}
              onSelectCamera={handleSelectCamera}
              animatronics={animatronics}
              cheongCamera={cheongCamera}
              showFuntimeNg={funtimeNgAtCam3}
              showCam9={cam9UnlockedThisFlip}
              curveStrength={DEFAULT_CURVE_STRENGTH}
              horizontalFov={DEFAULT_HORIZONTAL_FOV}
              movementStaticUntilByCameraRef={cctvStaticUntilRef}
            />
          </div>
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

        {/* Top-Left Mute Call (Nights 1-4 Repeat) */}
        {selectedNight >= 1 &&
          selectedNight <= 4 &&
          gameState === 'PLAYING' &&
          isRepeatNightPlay &&
          nightCallPlaying &&
          !nightCallMuted &&
          !cameraOpen && (
            <div className="absolute top-4 left-4 z-50 flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleMuteCall}
                className="px-3.5 py-1.5 rounded-xs border border-white bg-transparent text-white hover:opacity-80 active:scale-95 font-display tracking-wider text-base transition-all cursor-pointer"
              >
                Mute Call
              </button>
            </div>
          )}

        {/* Persistent Game HUD (Nights 1-5) */}
        {selectedNight !== 6 && (gameState === 'PLAYING' || gameState === 'POWER_OUT') && (
          <GameHud
            night={selectedNight}
            hourLabel={hourLabel}
            battery={battery}
            usageBars={usageBars}
            temperature={temperature}
            demerits={demerits}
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
            isWitheredNight6={selectedNight === 6}
            onOfficeShakeChange={setOfficeJumpscareShake}
            subscribeAudioEnd={(onEnded) =>
              soundEngine.subscribeJumpscareEnd(onEnded, attacker, selectedNight === 6)
            }
            onStaticPhaseStart={() => {
              soundEngine.stopJumpscare();
              soundEngine.playStaticBurst(2.8);
            }}
            onComplete={() => setGameState('GAME_OVER')}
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
