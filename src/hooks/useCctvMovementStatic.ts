import { useCallback, useRef } from 'react';
import type React from 'react';

export const CCTV_MOVEMENT_STATIC_DURATION_MS = 1000;
const CCTV_MOVEMENT_STATIC_FADE_MS = 180;

export interface CctvStaticHandle {
  /** Updates the safety expiration bound (in ms from now) once audio metadata/delay is known. */
  setDurationMs: (durationMs: number) => void;
  /** Stops this movement's static burst immediately (leaving other active bursts on the camera intact). */
  stop: () => void;
}

export interface CctvStaticTracker {
  /**
   * Maps each camera/node ID to the performance.now() timestamp when its
   * active static burst expires. Mutated in-place so the active canvas loop
   * reads updates immediately without extra React re-renders or duplicate layers.
   */
  staticUntilByCameraRef: React.MutableRefObject<Record<string, number>>;
  /**
   * Starts a tracked static burst across the given camera IDs and returns a
   * handle to refine its safety duration and stop it the instant the audio ends.
   */
  startStaticForCameras: (
    cameras: readonly string[],
    durationMs?: number
  ) => CctvStaticHandle;
  /**
   * Detects whenever any character changes location (prevLoc !== nextLoc,
   * including doorways and vents) and triggers a default-duration static burst
   * on both prevLoc and nextLoc.
   */
  recordLocationChanges: <T extends { id: string }>(
    prevCharacters: readonly T[],
    nextCharacters: readonly T[],
    getLocation: (char: T) => string
  ) => void;
  /** Clears all active static timers. */
  resetAllStatic: () => void;
}

export function useCctvMovementStatic(): CctvStaticTracker {
  const staticUntilByCameraRef = useRef<Record<string, number>>({});
  const tokensByCameraRef = useRef<Record<string, Map<number, number>>>({});
  const nextTokenIdRef = useRef<number>(1);

  const syncCameraExpiry = useCallback((camId: string) => {
    const tokenMap = tokensByCameraRef.current[camId];
    if (!tokenMap || tokenMap.size === 0) {
      delete tokensByCameraRef.current[camId];
      staticUntilByCameraRef.current[camId] = 0;
      return;
    }

    const now = performance.now();
    let maxExpiry = 0;
    for (const [id, expiry] of tokenMap.entries()) {
      if (expiry <= now) {
        tokenMap.delete(id);
      } else if (expiry > maxExpiry) {
        maxExpiry = expiry;
      }
    }

    if (tokenMap.size === 0) {
      delete tokensByCameraRef.current[camId];
      staticUntilByCameraRef.current[camId] = 0;
    } else {
      staticUntilByCameraRef.current[camId] = maxExpiry;
    }
  }, []);

  const startStaticForCameras = useCallback(
    (
      cameras: readonly string[],
      durationMs: number = CCTV_MOVEMENT_STATIC_DURATION_MS
    ): CctvStaticHandle => {
      const uniqueCameras = Array.from(new Set(cameras.filter(Boolean)));
      const tokenId = nextTokenIdRef.current++;
      let stopped = false;

      const applyDuration = (ms: number, padFadeMs: number) => {
        if (stopped) return;
        const safeMs = Math.max(50, ms);
        const expiresAt = performance.now() + safeMs + padFadeMs;
        for (const camId of uniqueCameras) {
          let tokenMap = tokensByCameraRef.current[camId];
          if (!tokenMap) {
            tokenMap = new Map<number, number>();
            tokensByCameraRef.current[camId] = tokenMap;
          }
          tokenMap.set(tokenId, expiresAt);
          syncCameraExpiry(camId);
        }
      };

      // Pad by fade window while playing so intensity stays full until stop() is called on audio end
      applyDuration(durationMs, CCTV_MOVEMENT_STATIC_FADE_MS);

      return {
        setDurationMs: (nextDurationMs: number) => {
          applyDuration(nextDurationMs, CCTV_MOVEMENT_STATIC_FADE_MS);
        },
        stop: () => {
          if (stopped) return;
          stopped = true;
          for (const camId of uniqueCameras) {
            const tokenMap = tokensByCameraRef.current[camId];
            if (tokenMap) {
              tokenMap.delete(tokenId);
            }
            syncCameraExpiry(camId);
          }
        },
      };
    },
    [syncCameraExpiry]
  );

  const recordLocationChanges = useCallback(
    <T extends { id: string }>(
      prevCharacters: readonly T[],
      nextCharacters: readonly T[],
      getLocation: (char: T) => string
    ) => {
      if (prevCharacters.length === 0 || nextCharacters.length === 0) return;

      const prevLocById = new Map<string, string>();
      for (const prev of prevCharacters) {
        prevLocById.set(prev.id, getLocation(prev));
      }

      const affectedCameras: string[] = [];
      for (const next of nextCharacters) {
        const prevLoc = prevLocById.get(next.id);
        if (prevLoc === undefined) continue;
        const nextLoc = getLocation(next);
        if (prevLoc !== nextLoc) {
          affectedCameras.push(prevLoc, nextLoc);
        }
      }

      if (affectedCameras.length > 0) {
        const tokenId = nextTokenIdRef.current++;
        const expiresAt = performance.now() + CCTV_MOVEMENT_STATIC_DURATION_MS;
        for (const camId of new Set(affectedCameras)) {
          let tokenMap = tokensByCameraRef.current[camId];
          if (!tokenMap) {
            tokenMap = new Map<number, number>();
            tokensByCameraRef.current[camId] = tokenMap;
          }
          tokenMap.set(tokenId, expiresAt);
          syncCameraExpiry(camId);
        }
      }
    },
    [syncCameraExpiry]
  );

  const resetAllStatic = useCallback(() => {
    tokensByCameraRef.current = {};
    staticUntilByCameraRef.current = {};
  }, []);

  return {
    staticUntilByCameraRef,
    startStaticForCameras,
    recordLocationChanges,
    resetAllStatic,
  };
}

export function computeMovementStaticIntensity(
  staticUntilMs: number | undefined,
  nowMs: number
): number {
  if (!staticUntilMs) return 0;
  const remaining = staticUntilMs - nowMs;
  if (remaining <= 0) return 0;
  return Math.min(1, remaining / CCTV_MOVEMENT_STATIC_FADE_MS);
}

interface DrawStaticFrameOptions {
  baseGrainAlpha: number;
  switchBurstAlpha: number;
  movementIntensity: number;
}

/**
 * Draws one frame of CCTV static onto a pre-allocated ImageData buffer so
 * neither idle grain nor 1000ms movement bursts allocate per-frame memory.
 */
export function drawCctvStaticFrame(
  ctx: CanvasRenderingContext2D,
  imgData: ImageData,
  seedRef: React.MutableRefObject<number>,
  options: DrawStaticFrameOptions
): void {
  const { width: w, height: h, data } = imgData;
  const { baseGrainAlpha, switchBurstAlpha, movementIntensity } = options;

  let seed = seedRef.current || 0x9e3779b9;
  const nextRand = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };

  if (movementIntensity > 0.01) {
    // High-intensity animated white/grey static snow during 1000ms movement burst
    const alpha = Math.round(
      baseGrainAlpha + (242 - baseGrainAlpha) * movementIntensity
    );

    for (let i = 0; i < data.length; i += 4) {
      const r = nextRand();
      const v =
        r < 0.24
          ? 22 + Math.floor(nextRand() * 48)
          : r < 0.68
          ? 125 + Math.floor(nextRand() * 75)
          : 210 + Math.floor(nextRand() * 45);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = alpha;
    }

    ctx.putImageData(imgData, 0, 0);

    // Animated horizontal white & dark-grey interference bands
    const bandCount = 5 + Math.floor(nextRand() * 6);
    for (let b = 0; b < bandCount; b++) {
      const y = Math.floor(nextRand() * h);
      const bh = 1 + Math.floor(nextRand() * 8);
      const isBright = nextRand() < 0.62;
      const bandAlpha = (0.35 + nextRand() * 0.5) * movementIntensity;
      ctx.fillStyle = isBright
        ? `rgba(248, 250, 252, ${bandAlpha.toFixed(3)})`
        : `rgba(55, 65, 81, ${bandAlpha.toFixed(3)})`;
      ctx.fillRect(0, y, w, bh);
    }
  } else {
    const burst = Math.max(0, Math.min(1, switchBurstAlpha));
    const alpha = Math.round(baseGrainAlpha + 96 * burst);

    for (let i = 0; i < data.length; i += 4) {
      const v = Math.floor(nextRand() * 255);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = alpha;
    }

    ctx.putImageData(imgData, 0, 0);

    const tearChance = burst > 0.15 ? 0.85 : 0.26;
    if (nextRand() < tearChance) {
      const y = Math.floor(nextRand() * h);
      const bh = 2 + Math.floor(nextRand() * 6);
      ctx.fillStyle =
        nextRand() < 0.5
          ? 'rgba(226, 232, 240, 0.2)'
          : 'rgba(10, 12, 16, 0.35)';
      ctx.fillRect(0, y, w, bh);
    }
  }

  seedRef.current = seed;
}
