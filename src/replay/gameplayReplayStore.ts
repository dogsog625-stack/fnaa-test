import { useEffect, useState } from 'react';
import type { AnimatronicId, CameraId, JumpscareId, LocationId } from '../types/game';
import type {
  Night6CameraId,
  Night6KeeleState,
  Night6ThreatId,
  Night6ThreatNode,
} from '../night6/types';

export type ReplayBucket = 'night1_5' | 'night6' | 'cam8';

export const REPLAY_MAX_FRAMES_PER_BUCKET = 180;
export const REPLAY_MAX_DURATION_MS = 90_000;
export const REPLAY_CAPTURE_INTERVAL_MS = 250;

export interface Night15AnimatronicSnapshot {
  id: AnimatronicId;
  location: LocationId;
  heatStage?: 0 | 1 | 2 | 3 | 4;
}

export interface Night15ReplayFrame {
  t: number; // ms timestamp (performance.now or Date.now)
  pan: number;
  leftDoorClosed: boolean;
  rightDoorClosed: boolean;
  leftLightOn: boolean;
  rightLightOn: boolean;
  fanOn: boolean;
  powerOut: boolean;
  cameraOpen: boolean;
  activeCamera: CameraId;
  animatronics: Night15AnimatronicSnapshot[];
  cheongCamera: CameraId | null;
  showFuntimeNg: boolean;
  showCam9: boolean;
  leftDoorAnimatronic: AnimatronicId | null;
  rightDoorAnimatronic: AnimatronicId | null;
  goldenWynceActive: boolean;
  whiteTaiActive: boolean;
  funtimeNgArmedActive: boolean;
  hourLabel: string;
  night: number;
}

export interface Night6HallThreatSnapshot {
  id: Night6ThreatId;
  node: Extract<Night6ThreatNode, 'HALL_FAR' | 'HALL_MID' | 'HALL_NEAR'>;
}

export interface Night6CamThreatSnapshot {
  id: Night6ThreatId;
  node: Night6CameraId;
}

export interface Night6ReplayFrame {
  t: number;
  pan: number;
  flashGlow: number; // 0..1
  cameraOpen: boolean;
  activeCamera: Night6CameraId;
  hourLabel: string;
  hallThreats: Night6HallThreatSnapshot[];
  camThreats: Night6CamThreatSnapshot[];
  keele: Pick<Night6KeeleState, 'phase' | 'room' | 'frame'>;
  cheongVisibleInCam: boolean;
  phoneRinging: boolean;
  shadowWynceVariant: 0 | 1 | null;
  shadowWynceSeenInHall: boolean;
}

export interface Cam8ReplayFrame {
  t: number;
  heatStage: 0 | 1 | 2 | 3 | 4;
  showCheong: boolean;
  night: number;
}

export interface ReplayBucketMap {
  night1_5: Night15ReplayFrame;
  night6: Night6ReplayFrame;
  cam8: Cam8ReplayFrame;
}

export interface ReplayConfigSnapshot {
  captureEnabled: boolean;
  forceFallback: boolean;
  counts: Record<ReplayBucket, number>;
  maxFramesPerBucket: number;
  maxDurationMs: number;
  approxBytes: number;
}

type Listener = () => void;

class GameplayReplayStore {
  private buckets: { [K in ReplayBucket]: ReplayBucketMap[K][] } = {
    night1_5: [],
    night6: [],
    cam8: [],
  };
  private captureEnabled = true;
  private forceFallback = false;
  private lastCaptureAt: Record<ReplayBucket, number> = {
    night1_5: 0,
    night6: 0,
    cam8: 0,
  };
  private listeners = new Set<Listener>();

  private notify() {
    for (const fn of this.listeners) {
      try {
        fn();
      } catch {
        // never break gameplay loop on subscriber error
      }
    }
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public isCaptureEnabled(): boolean {
    return this.captureEnabled;
  }

  public setCaptureEnabled(enabled: boolean): void {
    if (this.captureEnabled === enabled) return;
    this.captureEnabled = enabled;
    this.notify();
  }

  public isForceFallback(): boolean {
    return this.forceFallback;
  }

  public setForceFallback(force: boolean): void {
    if (this.forceFallback === force) return;
    this.forceFallback = force;
    this.notify();
  }

  public shouldThrottle(bucket: ReplayBucket, nowMs = Date.now()): boolean {
    return nowMs - this.lastCaptureAt[bucket] < REPLAY_CAPTURE_INTERVAL_MS;
  }

  public recordFrame<K extends ReplayBucket>(
    bucket: K,
    frame: ReplayBucketMap[K],
    options?: { bypassThrottle?: boolean }
  ): void {
    if (!this.captureEnabled) return;
    try {
      const now = frame.t || Date.now();
      if (!options?.bypassThrottle && now - this.lastCaptureAt[bucket] < REPLAY_CAPTURE_INTERVAL_MS) {
        return;
      }
      this.lastCaptureAt[bucket] = now;

      const list = this.buckets[bucket] as ReplayBucketMap[K][];
      list.push(frame);

      // Enforce duration window cap (relative to newest captured frame)
      const cutoff = now - REPLAY_MAX_DURATION_MS;
      let dropCount = 0;
      while (dropCount < list.length && list[dropCount].t < cutoff) {
        dropCount++;
      }
      if (dropCount > 0) {
        list.splice(0, dropCount);
      }

      // Enforce ring-buffer frame count cap
      if (list.length > REPLAY_MAX_FRAMES_PER_BUCKET) {
        list.splice(0, list.length - REPLAY_MAX_FRAMES_PER_BUCKET);
      }
    } catch {
      // Never throw into active gameplay loop
    }
  }

  public getFrames<K extends ReplayBucket>(bucket: K): readonly ReplayBucketMap[K][] {
    if (this.forceFallback) return [];
    return this.buckets[bucket];
  }

  public clearBucket(bucket: ReplayBucket): void {
    this.buckets[bucket] = [];
    this.lastCaptureAt[bucket] = 0;
    this.notify();
  }

  public clearAll(): void {
    this.buckets.night1_5 = [];
    this.buckets.night6 = [];
    this.buckets.cam8 = [];
    this.lastCaptureAt.night1_5 = 0;
    this.lastCaptureAt.night6 = 0;
    this.lastCaptureAt.cam8 = 0;
    this.notify();
  }

  public getSnapshot(): ReplayConfigSnapshot {
    const n15 = this.buckets.night1_5.length;
    const n6 = this.buckets.night6.length;
    const c8 = this.buckets.cam8.length;
    // Lightweight approximate memory estimate without JSON.stringify overhead
    const approxBytes = n15 * 210 + n6 * 200 + c8 * 80;
    return {
      captureEnabled: this.captureEnabled,
      forceFallback: this.forceFallback,
      counts: {
        night1_5: n15,
        night6: n6,
        cam8: c8,
      },
      maxFramesPerBucket: REPLAY_MAX_FRAMES_PER_BUCKET,
      maxDurationMs: REPLAY_MAX_DURATION_MS,
      approxBytes,
    };
  }
}

export const gameplayReplayStore = new GameplayReplayStore();

export function useReplayConfigSnapshot(): ReplayConfigSnapshot {
  const [snap, setSnap] = useState<ReplayConfigSnapshot>(() =>
    gameplayReplayStore.getSnapshot()
  );

  useEffect(() => {
    const sync = () => setSnap(gameplayReplayStore.getSnapshot());
    sync();
    return gameplayReplayStore.subscribe(sync);
  }, []);

  return snap;
}

export type { JumpscareId };
