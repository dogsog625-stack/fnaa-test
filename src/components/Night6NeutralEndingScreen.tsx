import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { DEFAULT_CURVE_STRENGTH, DEFAULT_HORIZONTAL_FOV } from '../data/cameras';
import { CylindricalStage } from './CylindricalStage';

interface Night6NeutralEndingScreenProps {
  onComplete: () => void;
}

type EndingPhase =
  | 'intro_fade_out'
  | 'intro_black_hold'
  | 'living_room'
  | 'walk_to_door'
  | 'front_door'
  | 'ending_black'
  | 'ending_reveal';

type TvStage =
  | 'static_initial'
  | 'video'
  | 'static_after'
  | 'knocking'
  | 'investigate_ready';

type DoorStage = 'closed' | 'outside_wait' | 'stepping_in';

interface PopcornKernel {
  id: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  arcPeak: number;
  spinStart: number;
  spinSpeed: number;
  size: number;
  age: number;
  duration: number;
}

const POPCORN_SRC = '/assets/aistudio/popcorn_9eb9d47d.webp';
const EAT_SFX_SRC = '/assets/aistudio/freesound_community-eating-chips-81092_81f21dba.mp3';
const TV_VIDEO_SRC =
  '/assets/aistudio/Tom_and_Jerry__Full_Episode_Mega_Compilation__Vol._50__Warner_Classics__1__eeb62910.mp4';
const KNOCKING_SFX_SRC = '/assets/aistudio/New_Project_-_knocking_ending_1f8834d1.wav';
const WALKING_SFX_SRC = '/assets/aistudio/New_Project_-_walking_ending_1f90651f.wav';
const DOOR_OPEN_SFX_SRC = '/assets/aistudio/New_Project_-_door_open_c9fbbb4d.wav';
const OUTSIDE_SPRITE_SRC = '/assets/aistudio/17bp001_ae276043.webp';
const ON_DOOR_SPRITE_SRC = '/assets/aistudio/17bp001_on_door_78105fad.webp';
const FOOTSTEP_SFX_SRC = '/assets/aistudio/New_Project_-_17_footstep_f7bb457e.wav';
const ENDING_SONG_SRC = '/assets/aistudio/FNaF_3_Good_Ending_Song_Don_t_Go_0ddd9e81.mp3';
const NEUTRAL_ENDING_IMG_SRC = '/assets/aistudio/neutral_ending_061cf1fe.webp';

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export const Night6NeutralEndingScreen: React.FC<Night6NeutralEndingScreenProps> = ({
  onComplete,
}) => {
  const [phase, setPhase] = useState<EndingPhase>('intro_fade_out');
  const [introCurtainOpaque, setIntroCurtainOpaque] = useState(false);
  const [roomCurtainOpaque, setRoomCurtainOpaque] = useState(true);
  const [walkCurtainOpaque, setWalkCurtainOpaque] = useState(false);
  const [doorCurtainOpaque, setDoorCurtainOpaque] = useState(true);
  const [endingVisible, setEndingVisible] = useState(false);

  const [tvStage, setTvStage] = useState<TvStage>('static_initial');
  const [pan, setPan] = useState(0);
  const [popcornBounce, setPopcornBounce] = useState(false);
  const [kernels, setKernels] = useState<PopcornKernel[]>([]);

  const [doorStage, setDoorStage] = useState<DoorStage>('closed');
  const [showReturnButton, setShowReturnButton] = useState(false);

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const tvCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const touchDragRef = useRef<{ startX: number; startPan: number; dragging: boolean } | null>(null);
  const keysPressedRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const activeAudiosRef = useRef<Set<HTMLAudioElement>>(new Set());
  const nextKernelIdRef = useRef(1);
  const bounceTimerRef = useRef<number | null>(null);

  const trackAudio = useCallback((audio: HTMLAudioElement) => {
    activeAudiosRef.current.add(audio);
    return () => {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // ignore
      }
      activeAudiosRef.current.delete(audio);
    };
  }, []);

  // Preload key ending assets and run global unmount cleanup
  useEffect(() => {
    const imgs = [POPCORN_SRC, OUTSIDE_SPRITE_SRC, ON_DOOR_SPRITE_SRC, NEUTRAL_ENDING_IMG_SRC];
    imgs.forEach((src) => {
      const img = new Image();
      img.src = src;
    });

    const audioSrcs = [
      EAT_SFX_SRC,
      KNOCKING_SFX_SRC,
      WALKING_SFX_SRC,
      DOOR_OPEN_SFX_SRC,
      FOOTSTEP_SFX_SRC,
      ENDING_SONG_SRC,
    ];
    audioSrcs.forEach((src) => {
      const a = new Audio(src);
      a.preload = 'auto';
    });

    const audiosSet = activeAudiosRef.current;
    return () => {
      if (bounceTimerRef.current !== null) {
        window.clearTimeout(bounceTimerRef.current);
      }
      audiosSet.forEach((a) => {
        try {
          a.pause();
          a.currentTime = 0;
        } catch {
          // ignore
        }
      });
      audiosSet.clear();
    };
  }, []);

  // Phase 0 -> 1 -> 2: 2s fade out -> 2s black hold -> enter living room
  useEffect(() => {
    if (phase === 'intro_fade_out') {
      setIntroCurtainOpaque(false);
      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setIntroCurtainOpaque(true);
        });
      });
      const t = window.setTimeout(() => {
        setPhase('intro_black_hold');
      }, 2000);
      return () => {
        window.cancelAnimationFrame(raf1);
        window.cancelAnimationFrame(raf2);
        window.clearTimeout(t);
      };
    }

    if (phase === 'intro_black_hold') {
      const t = window.setTimeout(() => {
        setTvStage('static_initial');
        setRoomCurtainOpaque(true);
        setPhase('living_room');
      }, 2000);
      return () => window.clearTimeout(t);
    }
  }, [phase]);

  // Living Room 2s fade-in + 3s initial TV static (2s fade-in + 1s)
  useEffect(() => {
    if (phase !== 'living_room') return;

    setRoomCurtainOpaque(true);
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setRoomCurtainOpaque(false);
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [phase]);

  // Continuous TV static audio whenever TV static is showing in Living Room
  // Stops when Tom & Jerry video plays, resumes after video, and continues until "Go investigate" is clicked.
  const isTvStaticVisual =
    phase === 'living_room' &&
    (tvStage === 'static_initial' ||
      tvStage === 'static_after' ||
      tvStage === 'knocking' ||
      tvStage === 'investigate_ready');

  useEffect(() => {
    if (!isTvStaticVisual) return;
    if (typeof window === 'undefined') return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    let closed = false;
    const ctx = new AudioCtx();
    const durationSec = 2.5;
    const bufferSize = Math.floor(ctx.sampleRate * durationSec);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const channelData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      channelData[i] = Math.random() * 2 - 1;
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;
    noiseSrc.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 1650;
    bandpass.Q.value = 0.52;

    const highShelf = ctx.createBiquadFilter();
    highShelf.type = 'lowpass';
    highShelf.frequency.value = 5400;

    const gain = ctx.createGain();
    gain.gain.value = soundEngine.getMuted() ? 0 : 0.14;

    noiseSrc.connect(bandpass);
    bandpass.connect(highShelf);
    highShelf.connect(gain);
    gain.connect(ctx.destination);

    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    noiseSrc.start();

    const muteSync = window.setInterval(() => {
      if (closed) return;
      const target = soundEngine.getMuted() ? 0 : 0.14;
      gain.gain.setTargetAtTime(target, ctx.currentTime, 0.03);
    }, 150);

    return () => {
      closed = true;
      window.clearInterval(muteSync);
      try {
        noiseSrc.stop();
        noiseSrc.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
      void ctx.close().catch(() => {});
    };
  }, [isTvStaticVisual]);

  // TV State Machine inside Living Room
  useEffect(() => {
    if (phase !== 'living_room') return;

    if (tvStage === 'static_initial') {
      const t = window.setTimeout(() => {
        setTvStage('video');
      }, 3000);
      return () => window.clearTimeout(t);
    }

    if (tvStage === 'video') {
      const video = videoRef.current;
      if (!video) return;
      video.currentTime = 0;
      video.muted = soundEngine.getMuted();
      video.volume = soundEngine.getMuted() ? 0 : 0.88;
      void video.play().catch(() => {
        // Fallback if browser blocks unmuted video playback
        video.muted = true;
        void video.play().catch(() => {});
      });

      const handleEnterPip = () => {
        if (document.pictureInPictureElement && typeof document.exitPictureInPicture === 'function') {
          void document.exitPictureInPicture().catch(() => {});
        }
      };
      video.addEventListener('enterpictureinpicture', handleEnterPip);

      const muteSync = window.setInterval(() => {
        const muted = soundEngine.getMuted();
        if (video.muted !== muted) {
          video.muted = muted;
        }
        video.volume = muted ? 0 : 0.88;
      }, 200);

      return () => {
        window.clearInterval(muteSync);
        video.removeEventListener('enterpictureinpicture', handleEnterPip);
        if (document.pictureInPictureElement === video && typeof document.exitPictureInPicture === 'function') {
          void document.exitPictureInPicture().catch(() => {});
        }
      };
    }

    if (tvStage === 'static_after') {
      const t = window.setTimeout(() => {
        setTvStage('knocking');
      }, 5000);
      return () => window.clearTimeout(t);
    }

    if (tvStage === 'knocking') {
      const audio = new Audio(KNOCKING_SFX_SRC);
      audio.preload = 'auto';
      audio.loop = false;
      audio.volume = soundEngine.getMuted() ? 0 : 0.95;
      const untrack = trackAudio(audio);

      let completed = false;
      const finishKnocking = () => {
        if (completed) return;
        completed = true;
        setTvStage('investigate_ready');
      };

      const onEnded = () => finishKnocking();
      audio.addEventListener('ended', onEnded);

      // Safety fallback in case audio playback fails or stalls (knocking wav is ~4.225s)
      const fallbackTimer = window.setTimeout(finishKnocking, 6500);

      void audio.play().catch(() => {
        window.setTimeout(finishKnocking, 4300);
      });

      const muteSync = window.setInterval(() => {
        audio.volume = soundEngine.getMuted() ? 0 : 0.95;
      }, 150);

      return () => {
        window.clearTimeout(fallbackTimer);
        window.clearInterval(muteSync);
        audio.removeEventListener('ended', onEnded);
        untrack();
      };
    }
  }, [phase, tvStage, trackAudio]);

  // Animated TV snow on the CRT canvas ONLY during TV static phases
  useEffect(() => {
    if (!isTvStaticVisual) return;

    const canvas = tvCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastDraw = 0;
    const imgData = ctx.createImageData(canvas.width, canvas.height);
    const data = imgData.data;

    const draw = (now: number) => {
      if (now - lastDraw >= 36) {
        lastDraw = now;
        const w = canvas.width;
        const h = canvas.height;
        const bandShift = Math.floor(Math.random() * h);
        for (let y = 0; y < h; y++) {
          const isBand = Math.abs(y - bandShift) < 6;
          const streakBias = Math.random() < 0.25 ? (Math.random() - 0.5) * 45 : 0;
          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            const base = 30 + Math.random() * 195 + streakBias + (isBand ? 45 : 0);
            const v = clamp(Math.round(base), 0, 255);
            data[idx] = v;
            data[idx + 1] = clamp(v + 3, 0, 255);
            data[idx + 2] = clamp(v + 8, 0, 255);
            data[idx + 3] = 255;
          }
        }
        ctx.putImageData(imgData, 0, 0);
      }
      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [isTvStaticVisual]);

  // Keyboard panning support for Living Room only
  useEffect(() => {
    if (phase !== 'living_room') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keysPressedRef.current.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keysPressedRef.current.right = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keysPressedRef.current.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keysPressedRef.current.right = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let rafId = 0;
    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const dir =
        (keysPressedRef.current.right ? 1 : 0) - (keysPressedRef.current.left ? 1 : 0);
      if (dir !== 0) {
        setPan((prev) => clamp(prev + dir * dt * 1.45, -1, 1));
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.cancelAnimationFrame(rafId);
      keysPressedRef.current = { left: false, right: false };
    };
  }, [phase]);

  // Animate flying popcorn kernels toward the viewer's mouth at bottom-center above the bucket
  useEffect(() => {
    if (kernels.length === 0) return;

    let rafId = 0;
    let lastTs = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      setKernels((prev) =>
        prev
          .map((k) => ({ ...k, age: k.age + dt }))
          .filter((k) => k.age < k.duration)
      );
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [kernels.length]);

  const handleEatPopcorn = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      const sfx = new Audio(EAT_SFX_SRC);
      sfx.volume = soundEngine.getMuted() ? 0 : 0.85;
      activeAudiosRef.current.add(sfx);
      sfx.addEventListener('ended', () => activeAudiosRef.current.delete(sfx), { once: true });
      void sfx.play().catch(() => {});

      setPopcornBounce(true);
      if (bounceTimerRef.current !== null) {
        window.clearTimeout(bounceTimerRef.current);
      }
      bounceTimerRef.current = window.setTimeout(() => {
        setPopcornBounce(false);
        bounceTimerRef.current = null;
      }, 140);

      const batch: PopcornKernel[] = Array.from({ length: 6 }, () => ({
        id: nextKernelIdRef.current++,
        startX: 640 + (Math.random() - 0.5) * 145,
        startY: 615 + (Math.random() - 0.5) * 34,
        targetX: 640 + (Math.random() - 0.5) * 44,
        targetY: 538 + (Math.random() - 0.5) * 26,
        arcPeak: 55 + Math.random() * 55,
        spinStart: Math.random() * 360,
        spinSpeed: (Math.random() - 0.5) * 520,
        size: 20 + Math.random() * 10,
        age: 0,
        duration: 0.36 + Math.random() * 0.14,
      }));
      setKernels((prev) => [...prev.slice(-24), ...batch]);
    },
    []
  );

  // Walking transition after clicking "Go investigate":
  // 1s fade out + play walking_ending until it finishes -> fade in 1s at front door
  useEffect(() => {
    if (phase !== 'walk_to_door') return;

    setWalkCurtainOpaque(false);
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setWalkCurtainOpaque(true);
      });
    });

    const walkAudio = new Audio(WALKING_SFX_SRC);
    walkAudio.preload = 'auto';
    walkAudio.loop = false;
    walkAudio.volume = soundEngine.getMuted() ? 0 : 0.92;
    const untrack = trackAudio(walkAudio);

    let fadeOutDone = false;
    let audioEnded = false;
    let advanced = false;

    const tryAdvance = () => {
      if (advanced) return;
      if (fadeOutDone && audioEnded) {
        advanced = true;
        setDoorStage('closed');
        setDoorCurtainOpaque(true);
        setPhase('front_door');
      }
    };

    const fadeTimer = window.setTimeout(() => {
      fadeOutDone = true;
      tryAdvance();
    }, 1000);

    const onEnded = () => {
      audioEnded = true;
      tryAdvance();
    };
    walkAudio.addEventListener('ended', onEnded);

    const safetyTimer = window.setTimeout(() => {
      fadeOutDone = true;
      audioEnded = true;
      tryAdvance();
    }, 3600);

    void walkAudio.play().catch(() => {
      window.setTimeout(() => {
        audioEnded = true;
        tryAdvance();
      }, 1825);
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(safetyTimer);
      walkAudio.removeEventListener('ended', onEnded);
      untrack();
    };
  }, [phase, trackAudio]);

  // Front Door 1s fade-in when entering front_door
  useEffect(() => {
    if (phase !== 'front_door') return;

    setDoorCurtainOpaque(true);
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setDoorCurtainOpaque(false);
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [phase]);

  // Door Open Sequence Part 1:
  // Click door -> cue door_open.wav + door swings inward right + 17bp001 outside for 5s
  useEffect(() => {
    if (phase !== 'front_door') return;
    if (doorStage !== 'outside_wait') return;

    const openAudio = new Audio(DOOR_OPEN_SFX_SRC);
    openAudio.preload = 'auto';
    openAudio.volume = soundEngine.getMuted() ? 0 : 0.92;
    const untrackOpen = trackAudio(openAudio);
    void openAudio.play().catch(() => {});

    const stepInTimer = window.setTimeout(() => {
      setDoorStage('stepping_in');
    }, 5000);

    return () => {
      window.clearTimeout(stepInTimer);
      untrackOpen();
    };
  }, [phase, doorStage, trackAudio]);

  // Door Open Sequence Part 2:
  // At 5s -> switch to 17bp001_on_door + cue 17_footstep.wav for 1s -> instant cut to black
  useEffect(() => {
    if (phase !== 'front_door') return;
    if (doorStage !== 'stepping_in') return;

    const footstep = new Audio(FOOTSTEP_SFX_SRC);
    footstep.preload = 'auto';
    footstep.volume = soundEngine.getMuted() ? 0 : 0.95;
    const untrackFootstep = trackAudio(footstep);
    void footstep.play().catch(() => {});

    const cutTimer = window.setTimeout(() => {
      setPhase('ending_black');
    }, 1000);

    return () => {
      window.clearTimeout(cutTimer);
      untrackFootstep();
    };
  }, [phase, doorStage, trackAudio]);

  // 3 seconds pure black cut before NEUTRAL ENDING screen
  useEffect(() => {
    if (phase !== 'ending_black') return;
    const t = window.setTimeout(() => {
      setEndingVisible(false);
      setShowReturnButton(false);
      setPhase('ending_reveal');
    }, 3000);
    return () => window.clearTimeout(t);
  }, [phase]);

  // Neutral Ending Reveal:
  // 3s fade-in of "NEUTRAL ENDING" + neutral_ending.webp + play FNaF 3 Good Ending Song
  // When song ends -> reveal "Return to Title Menu" underneath "NEUTRAL ENDING" and loop song via ended listener
  useEffect(() => {
    if (phase !== 'ending_reveal') return;

    setEndingVisible(false);
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setEndingVisible(true);
      });
    });

    const song = new Audio(ENDING_SONG_SRC);
    song.preload = 'auto';
    song.loop = false;
    song.volume = soundEngine.getMuted() ? 0 : 0.85;
    const untrackSong = trackAudio(song);

    const handleEnded = () => {
      setShowReturnButton(true);
      try {
        song.currentTime = 0;
        song.volume = soundEngine.getMuted() ? 0 : 0.85;
        void song.play().catch(() => {});
      } catch {
        // ignore
      }
    };
    song.addEventListener('ended', handleEnded);

    const muteSync = window.setInterval(() => {
      song.volume = soundEngine.getMuted() ? 0 : 0.85;
    }, 200);

    void song.play().catch(() => {});

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearInterval(muteSync);
      song.removeEventListener('ended', handleEnded);
      untrackSong();
    };
  }, [phase, trackAudio]);

  // Living room panning handlers
  const handleRoomPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== 'living_room' || e.pointerType === 'mouse') return;
    touchDragRef.current = {
      startX: e.clientX,
      startPan: pan,
      dragging: false,
    };
  };

  const handleRoomPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== 'living_room') return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;

    if (e.pointerType === 'mouse') {
      const relX = (e.clientX - rect.left) / rect.width;
      setPan(clamp((relX - 0.5) * 2.5, -1, 1));
      return;
    }

    const drag = touchDragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    if (Math.abs(dx) > 8) drag.dragging = true;
    if (drag.dragging) {
      setPan(clamp(drag.startPan - (dx / rect.width) * 2.2, -1, 1));
    }
  };

  const handleRoomPointerEnd = () => {
    touchDragRef.current = null;
  };

  // === RENDERING BY PHASE ===

  if (phase === 'intro_fade_out' || phase === 'intro_black_hold') {
    return (
      <div className="absolute -inset-[2px] z-50 bg-black overflow-hidden select-none">
        {phase === 'intro_fade_out' && (
          <h2 className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-display font-bold text-white tracking-wider leading-none whitespace-nowrap text-[192px]">
            6:00 AM
          </h2>
        )}
        <div
          className={`absolute inset-0 bg-black pointer-events-none transition-opacity duration-[2000ms] ease-linear ${
            phase === 'intro_black_hold' || introCurtainOpaque ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>
    );
  }

  if (phase === 'living_room' || phase === 'walk_to_door') {
    const translatePercent = -((pan + 1) / 2) * 20.6;
    const isTvStatic = isTvStaticVisual;
    const isTvVideo = phase === 'living_room' && tvStage === 'video';

    return (
      <div
        className="absolute -inset-[2px] z-50 bg-black overflow-hidden select-none touch-none"
        onPointerDown={handleRoomPointerDown}
        onPointerMove={handleRoomPointerMove}
        onPointerUp={handleRoomPointerEnd}
        onPointerCancel={handleRoomPointerEnd}
      >
        {/* Cylindrical Perspective Pannable Living Room (NO fullscreen static overlay) */}
        <CylindricalStage
          curveStrength={DEFAULT_CURVE_STRENGTH}
          horizontalFov={DEFAULT_HORIZONTAL_FOV}
          interactive={false}
        >
          <div
            className="relative -top-[2px] h-[calc(100%+4px)] transition-transform duration-150 ease-out will-change-transform"
            style={{
              left: '-2px',
              width: 'calc(126% + 6px)',
              transform: `translate3d(${translatePercent}%, 0, 0)`,
            }}
          >
            {/* Room Architecture & Props matching Sister Location Fake Ending Room */}
            <svg
              viewBox="0 0 1612 720"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              <defs>
                {/* Dark Teal-Slate Vertical Striped Wallpaper */}
                <pattern id="sl-wallpaper" width="44" height="720" patternUnits="userSpaceOnUse">
                  <rect x="0" y="0" width="22" height="720" fill="#0d2326" />
                  <rect x="22" y="0" width="22" height="720" fill="#08171a" />
                  <rect x="21" y="0" width="2" height="720" fill="#133136" opacity="0.45" />
                </pattern>

                {/* Lower Wood Wainscoting Ribs */}
                <pattern id="sl-wainscot" width="28" height="280" patternUnits="userSpaceOnUse">
                  <rect x="0" y="0" width="28" height="280" fill="#120c08" />
                  <rect x="2" y="0" width="9" height="280" fill="#1d140d" opacity="0.65" />
                  <rect x="25" y="0" width="3" height="280" fill="#060403" opacity="0.9" />
                </pattern>

                {/* TV Screen Subtle Glow */}
                <radialGradient id="sl-tv-ambient" cx="50%" cy="48%" r="48%">
                  <stop
                    offset="0%"
                    stopColor={isTvVideo ? '#d8e8ff' : '#9fb8c2'}
                    stopOpacity={isTvStatic || isTvVideo ? '0.22' : '0.04'}
                  />
                  <stop offset="65%" stopColor="#1b2b30" stopOpacity="0.08" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                </radialGradient>

                {/* Warm Orange Table Lamp Glow */}
                <radialGradient id="sl-lamp-wall-glow" cx="50%" cy="52%" r="50%">
                  <stop offset="0%" stopColor="#fb923c" stopOpacity="0.58" />
                  <stop offset="35%" stopColor="#d97706" stopOpacity="0.28" />
                  <stop offset="75%" stopColor="#92400e" stopOpacity="0.09" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                </radialGradient>

                <radialGradient id="sl-lamp-shade" cx="50%" cy="45%" r="65%">
                  <stop offset="0%" stopColor="#fcd34d" />
                  <stop offset="52%" stopColor="#b45309" />
                  <stop offset="100%" stopColor="#451a03" />
                </radialGradient>

                <radialGradient id="sl-lamp-base" cx="42%" cy="35%" r="65%">
                  <stop offset="0%" stopColor="#fde68a" />
                  <stop offset="32%" stopColor="#d97706" />
                  <stop offset="72%" stopColor="#78350f" />
                  <stop offset="100%" stopColor="#261105" />
                </radialGradient>

                {/* Room Vignette Shadow */}
                <linearGradient id="sl-side-vignette" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#010203" stopOpacity="0.96" />
                  <stop offset="18%" stopColor="#020506" stopOpacity="0.68" />
                  <stop offset="50%" stopColor="#000000" stopOpacity="0.06" />
                  <stop offset="86%" stopColor="#020405" stopOpacity="0.42" />
                  <stop offset="100%" stopColor="#010203" stopOpacity="0.88" />
                </linearGradient>

                <linearGradient id="sl-top-vignette" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#000000" stopOpacity="0.88" />
                  <stop offset="28%" stopColor="#000000" stopOpacity="0.12" />
                  <stop offset="80%" stopColor="#000000" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0.88" />
                </linearGradient>

                <linearGradient id="sl-tv-cabinet" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#4b5659" />
                  <stop offset="55%" stopColor="#31393b" />
                  <stop offset="100%" stopColor="#1a2022" />
                </linearGradient>

                <linearGradient id="sl-wood-table" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3a2f1d" />
                  <stop offset="38%" stopColor="#1f180e" />
                  <stop offset="100%" stopColor="#0a0704" />
                </linearGradient>
              </defs>

              {/* Upper Striped Wall */}
              <rect x="0" y="0" width="1612" height="462" fill="url(#sl-wallpaper)" />

              {/* Lower Wood Wainscoting */}
              <rect x="0" y="462" width="1612" height="258" fill="url(#sl-wainscot)" />

              {/* Wainscoting Chair Rail Trim */}
              <rect x="0" y="454" width="1612" height="12" fill="#1a130b" />
              <line x1="0" y1="455" x2="1612" y2="455" stroke="#4d3d28" strokeWidth="2" opacity="0.65" />

              {/* Left Wall Recessed Shadow & Blurry Framed Poster */}
              <rect x="0" y="0" width="465" height="720" fill="#030708" opacity="0.62" />
              <g opacity="0.72">
                <rect x="255" y="45" width="114" height="156" fill="#080e12" stroke="#182228" strokeWidth="5" />
                <rect x="266" y="56" width="92" height="134" fill="#0f1d2c" />
                <circle cx="312" cy="108" r="24" fill="#334c66" opacity="0.45" />
                <path d="M278,175 Q312,115 346,175 Z" fill="#23374d" opacity="0.65" />
                <rect x="282" y="142" width="60" height="8" fill="#4f6d8f" opacity="0.35" />
              </g>

              {/* Soft Wall Ambient Glow from TV & Right Lamp */}
              <ellipse cx="810" cy="340" rx="420" ry="300" fill="url(#sl-tv-ambient)" />
              <ellipse cx="1390" cy="400" rx="340" ry="300" fill="url(#sl-lamp-wall-glow)" />

              {/* Gold Starburst Mirror / Decor Upper-Right */}
              <g transform="translate(1235, 36)">
                {Array.from({ length: 18 }).map((_, idx) => {
                  const angle = (idx * 20 * Math.PI) / 180;
                  const rOuter = idx % 2 === 0 ? 150 : 108;
                  const x2 = Math.cos(angle) * rOuter;
                  const y2 = Math.sin(angle) * rOuter;
                  const x1 = Math.cos(angle - 0.04) * 34;
                  const y1 = Math.sin(angle - 0.04) * 34;
                  const x3 = Math.cos(angle + 0.04) * 34;
                  const y3 = Math.sin(angle + 0.04) * 34;
                  return (
                    <polygon
                      key={idx}
                      points={`${x1},${y1} ${x2},${y2} ${x3},${y3}`}
                      fill="#916823"
                      opacity={y2 > -10 ? 0.85 : 0.45}
                    />
                  );
                })}
                <circle cx="0" cy="0" r="44" fill="#3b2c12" stroke="#9e762d" strokeWidth="6" />
                <circle cx="0" cy="0" r="32" fill="#181c1e" opacity="0.85" />
              </g>

              {/* Wooden Table Stand Under TV */}
              <ellipse cx="806" cy="548" rx="285" ry="26" fill="url(#sl-wood-table)" />
              <path
                d="M521,548 L536,574 C600,590 1012,590 1076,574 L1091,548 Z"
                fill="#140f09"
              />
              <ellipse
                cx="806"
                cy="542"
                rx="265"
                ry="12"
                fill="none"
                stroke="#6b5c3e"
                strokeWidth="2"
                opacity="0.45"
              />
              <rect x="575" y="572" width="462" height="148" fill="#070503" />

              {/* TV Shadow Drop onto Wall & Stand */}
              <rect x="562" y="198" width="445" height="338" rx="6" fill="#030607" opacity="0.88" />

              {/* TV Bunny-Ear Antennas */}
              <ellipse cx="732" cy="196" rx="28" ry="6" fill="#171d1f" />
              <line x1="726" y1="194" x2="625" y2="2" stroke="#64748b" strokeWidth="3.2" />
              <line x1="740" y1="194" x2="740" y2="2" stroke="#788896" strokeWidth="3.2" />

              {/* Exotic Butters Basket with Red Ribbon sitting on top of TV */}
              <g transform="translate(808, 42)">
                {/* Butter Sticks */}
                <g transform="rotate(-12 62 45)">
                  <rect x="34" y="18" width="38" height="62" rx="3" fill="#84a93c" />
                  <polygon points="34,18 46,8 84,8 72,18" fill="#b4d465" />
                  <polygon points="72,18 84,8 84,70 72,80" fill="#5e7c24" />
                </g>
                <g transform="rotate(4 96 42)">
                  <rect x="74" y="6" width="42" height="72" rx="3" fill="#9bc248" />
                  <polygon points="74,6 88,-5 130,-5 116,6" fill="#c7e47d" />
                  <polygon points="116,6 130,-5 130,67 116,78" fill="#6d8f2d" />
                </g>
                <g transform="rotate(14 140 50)">
                  <rect x="116" y="16" width="38" height="62" rx="3" fill="#89aa4e" />
                  <polygon points="116,16 128,7 166,7 154,16" fill="#b7d282" />
                  <polygon points="154,16 166,7 166,69 154,78" fill="#607c34" />
                </g>
                <g transform="rotate(24 176 58)">
                  <rect x="152" y="26" width="34" height="58" rx="3" fill="#7c9638" />
                  <polygon points="152,26 162,18 196,18 186,26" fill="#a7c459" />
                </g>

                {/* Woven Basket Body */}
                <path
                  d="M12,68 C16,125 36,154 114,154 C192,154 212,125 216,68 Z"
                  fill="#64748b"
                  stroke="#334155"
                  strokeWidth="2"
                />
                <ellipse cx="114" cy="68" rx="103" ry="12" fill="#94a3b8" stroke="#475569" strokeWidth="3" />
                {/* Basket Weave Horizontal Bands */}
                <path d="M18,92 Q114,106 210,92" fill="none" stroke="#334155" strokeWidth="3" opacity="0.65" />
                <path d="M26,114 Q114,128 202,114" fill="none" stroke="#334155" strokeWidth="3" opacity="0.65" />
                <path d="M40,136 Q114,148 188,136" fill="none" stroke="#1e293b" strokeWidth="3" opacity="0.7" />
                {/* Red Ribbon Band & Bow */}
                <path d="M14,82 Q114,96 214,82 L212,95 Q114,109 16,95 Z" fill="#991b1b" />
                <g transform="translate(154, 92)">
                  <path d="M0,0 L-36,-18 L-28,16 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.5" />
                  <path d="M0,0 L42,-22 L38,14 Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.5" />
                  <path d="M-2,6 L-28,38 L-14,42 Z" fill="#b91c1c" />
                  <path d="M6,6 L28,36 L14,40 Z" fill="#991b1b" />
                  <circle cx="2" cy="1" r="9" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="1.5" />
                </g>
              </g>

              {/* Vintage Box CRT TV Housing */}
              <rect x="618" y="196" width="446" height="316" rx="4" fill="url(#sl-tv-cabinet)" stroke="#1e2526" strokeWidth="4" />
              <rect x="625" y="512" width="432" height="22" fill="#171d1f" />
              {/* CRT Screen Recess Frame */}
              <rect x="638" y="216" width="318" height="278" rx="6" fill="#0d1213" stroke="#222a2c" strokeWidth="3" />

              {/* TV Right Control Panel (Dials & Speaker Louvers) */}
              <rect x="968" y="216" width="80" height="170" rx="2" fill="#1e272a" stroke="#536267" strokeWidth="2.5" />
              {/* Upper Rotary Dial */}
              <circle cx="1008" cy="252" r="24" fill="#64748b" stroke="#0f172a" strokeWidth="3" />
              <circle cx="1008" cy="252" r="18" fill="#475569" stroke="#94a3b8" strokeWidth="1.5" />
              <rect x="1004" y="233" width="8" height="38" rx="2" transform="rotate(-38 1008 252)" fill="#94a3b8" stroke="#1e293b" strokeWidth="1.5" />
              {/* Lower Rotary Dial */}
              <circle cx="1008" cy="316" r="24" fill="#64748b" stroke="#0f172a" strokeWidth="3" />
              <circle cx="1008" cy="316" r="18" fill="#475569" stroke="#94a3b8" strokeWidth="1.5" />
              <rect x="1004" y="297" width="8" height="38" rx="2" transform="rotate(64 1008 316)" fill="#94a3b8" stroke="#1e293b" strokeWidth="1.5" />
              {/* Two Small Knobs */}
              <circle cx="990" cy="364" r="9" fill="#64748b" stroke="#0f172a" strokeWidth="2.5" />
              <circle cx="1026" cy="364" r="9" fill="#64748b" stroke="#0f172a" strokeWidth="2.5" />
              {/* Speaker Grille */}
              <rect x="968" y="394" width="80" height="100" rx="2" fill="#141a1c" stroke="#475569" strokeWidth="2" />
              {Array.from({ length: 8 }).map((_, i) => (
                <rect key={i} x="976" y={403 + i * 11} width="64" height="5" rx="1.5" fill="#070a0b" />
              ))}

              {/* Right Round Side Table + Warm Glowing Orange Table Lamp */}
              <g transform="translate(1225, 200)">
                {/* Side Table */}
                <ellipse cx="182" cy="378" rx="165" ry="26" fill="#2c2419" stroke="#4a3c29" strokeWidth="2" />
                <path d="M22,380 L40,404 C115,420 250,420 324,404 L342,380 Z" fill="#17120c" />
                <rect x="155" y="405" width="55" height="120" fill="#110c07" />

                {/* Lamp Base Ceramic Pot */}
                <ellipse cx="176" cy="368" rx="68" ry="15" fill="#2e1808" />
                <path
                  d="M114,322 C104,358 134,376 176,376 C218,376 248,358 238,322 C232,294 214,258 196,246 L156,246 C138,258 120,294 114,322 Z"
                  fill="url(#sl-lamp-base)"
                />
                {/* Lamp Pull Chain & Brass Neck */}
                <rect x="164" y="218" width="24" height="28" fill="#5c3614" />
                <line x1="126" y1="210" x2="126" y2="255" stroke="#ca8a04" strokeWidth="2.5" />
                <circle cx="126" cy="259" r="6" fill="#eab308" />

                {/* Tapered Wood-Grain Dimly Lit Orange Lampshade */}
                <polygon
                  points="86,18 266,18 296,214 56,214"
                  fill="url(#sl-lamp-shade)"
                  stroke="#3b1d06"
                  strokeWidth="3"
                />
                {/* Vertical Shade Ribs */}
                {[98, 126, 155, 185, 214, 242].map((rx, idx) => (
                  <line
                    key={idx}
                    x1={rx}
                    y1={20}
                    x2={rx + (rx - 176) * 0.25}
                    y2={212}
                    stroke="#3f1e08"
                    strokeWidth="3"
                    opacity="0.34"
                  />
                ))}
                {/* Shade Top & Bottom Warm Light Spill */}
                <ellipse cx="176" cy="214" rx="115" ry="12" fill="#f59e0b" opacity="0.28" />
              </g>

              {/* Soft Room Shadows & Vignette */}
              <rect x="0" y="0" width="1612" height="720" fill="url(#sl-side-vignette)" />
              <rect x="0" y="0" width="1612" height="720" fill="url(#sl-top-vignette)" />
            </svg>

            {/* CRT Screen Viewport (positioned cleanly inside the SVG TV bezel: x 646..948, y 224..486 of 1612x720) */}
            <div
              className="absolute overflow-hidden rounded-[6px] bg-[#06090a] pointer-events-none select-none"
              style={{
                left: `${(646 / 1612) * 100}%`,
                top: `${(224 / 720) * 100}%`,
                width: `${(302 / 1612) * 100}%`,
                height: `${(262 / 720) * 100}%`,
                boxShadow: 'inset 0 0 22px rgba(0,0,0,0.9)',
              }}
            >
              {/* Static Snow inside CRT screen only */}
              {isTvStatic && (
                <canvas
                  ref={tvCanvasRef}
                  width={180}
                  height={135}
                  className="w-full h-full object-cover"
                />
              )}

              {/* Tom & Jerry MP4 inside CRT screen only (no PiP, controls, or overlays) */}
              <video
                ref={videoRef}
                src={TV_VIDEO_SRC}
                playsInline
                controls={false}
                disablePictureInPicture
                disableRemotePlayback
                controlsList="nodownload nofullscreen noremoteplayback"
                tabIndex={-1}
                aria-hidden="true"
                preload="auto"
                onContextMenu={(e) => e.preventDefault()}
                onEnded={() => {
                  setTvStage('static_after');
                }}
                onError={() => {
                  setTvStage('static_after');
                }}
                className={`w-full h-full object-cover pointer-events-none select-none ${isTvVideo ? 'block' : 'hidden'}`}
              />

              {/* Subtle CRT Scanlines & Glass Reflection strictly inside TV screen */}
              <div
                className="crt-scanlines absolute inset-0 pointer-events-none"
                style={{ opacity: isTvStatic || isTvVideo ? 0.38 : 0.15 }}
              />
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(ellipse 90% 85% at 50% 50%, transparent 55%, rgba(0,0,0,0.68) 100%)',
                }}
              />
            </div>
          </div>
        </CylindricalStage>

        {/* Flying Popcorn Kernels (arcing into player's mouth at bottom-center above bucket) */}
        <div className="absolute inset-0 z-30 pointer-events-none overflow-hidden">
          {kernels.map((k) => {
            const t = clamp(k.age / k.duration, 0, 1);
            const ease = 1 - Math.pow(1 - t, 2);
            const cx = lerp(k.startX, k.targetX, ease);
            const linearY = lerp(k.startY, k.targetY, ease);
            const arcOffset = -Math.sin(t * Math.PI) * k.arcPeak;
            const cy = linearY + arcOffset;
            const scale = lerp(0.75, 2.85, Math.pow(t, 1.3));
            const opacity = t < 0.78 ? 1 : clamp((1 - t) / 0.22, 0, 1);
            const rot = k.spinStart + k.spinSpeed * k.age;

            return (
              <svg
                key={k.id}
                viewBox="0 0 32 32"
                className="absolute drop-shadow-[0_3px_6px_rgba(0,0,0,0.75)]"
                style={{
                  left: `${(cx / 1280) * 100}%`,
                  top: `${(cy / 720) * 100}%`,
                  width: `${k.size}px`,
                  height: `${k.size}px`,
                  opacity,
                  transform: `translate(-50%, -50%) scale(${scale}) rotate(${rot}deg)`,
                }}
              >
                <circle cx="16" cy="14" r="8" fill="#fef3c7" />
                <circle cx="10" cy="18" r="6" fill="#fde68a" />
                <circle cx="22" cy="18" r="6" fill="#fef08a" />
                <circle cx="15" cy="21" r="5.5" fill="#f59e0b" opacity="0.45" />
                <circle cx="14" cy="12" r="4" fill="#fffbeb" />
              </svg>
            );
          })}
        </div>

        {/* Popcorn Bucket Bottom-Center (only top half visible, fixed in foreground) */}
        <button
          type="button"
          onClick={handleEatPopcorn}
          aria-label="Eat popcorn"
          className="absolute bottom-0 left-1/2 -translate-x-1/2 z-30 w-[350px] h-[160px] overflow-hidden bg-transparent border-0 p-0 cursor-pointer focus:outline-none select-none"
        >
          <img
            src={POPCORN_SRC}
            alt="Popcorn"
            draggable={false}
            className="w-[350px] h-[350px] object-contain pointer-events-none select-none transition-transform duration-100"
            style={{
              marginTop: '-10px',
              transform: popcornBounce ? 'scale(0.96) translateY(4px)' : 'scale(1)',
              filter: 'brightness(0.86) contrast(1.06)',
            }}
          />
        </button>

        {/* Right Side "Go investigate" Arrow after Knocking Ends */}
        {phase === 'living_room' && tvStage === 'investigate_ready' && (
          <button
            type="button"
            onClick={() => setPhase('walk_to_door')}
            aria-label="Go investigate"
            className="group absolute right-8 top-1/2 -translate-y-1/2 z-40 flex items-center gap-4 bg-transparent border-0 p-2 cursor-pointer focus:outline-none"
          >
            <span className="opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 font-display text-3xl text-white tracking-wider whitespace-nowrap bg-transparent border-0">
              Go investigate
            </span>
            <svg
              viewBox="0 0 40 56"
              className="w-10 h-14 text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] transition-transform duration-150 group-hover:translate-x-1"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M10 8 L30 28 L10 48"
                stroke="currentColor"
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}

        {/* Living Room 2s Black Fade-in Curtain */}
        <div
          className={`absolute inset-0 z-40 bg-black pointer-events-none transition-opacity duration-[2000ms] ease-linear ${
            roomCurtainOpaque ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Walk-to-Door 1s Black Fade-out Curtain */}
        {phase === 'walk_to_door' && (
          <div
            className={`absolute inset-0 z-50 bg-black pointer-events-none transition-opacity duration-[1000ms] ease-linear ${
              walkCurtainOpaque ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}
      </div>
    );
  }

  if (phase === 'front_door') {
    const isDoorOpen = doorStage === 'outside_wait' || doorStage === 'stepping_in';
    const isSteppingIn = doorStage === 'stepping_in';

    return (
      <div className="absolute -inset-[2px] z-50 bg-black overflow-hidden select-none">
        {/* Static Non-Pannable Cozy Entryway Living Room View */}
        <svg
          viewBox="0 0 1280 720"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            {/* Matching Dark Teal-Slate Striped Wallpaper */}
            <pattern id="fd-wallpaper" width="44" height="720" patternUnits="userSpaceOnUse">
              <rect x="0" y="0" width="22" height="720" fill="#10292d" />
              <rect x="22" y="0" width="22" height="720" fill="#0b1d20" />
              <rect x="21" y="0" width="2" height="720" fill="#173a40" opacity="0.45" />
            </pattern>

            {/* Matching Wood Wainscoting */}
            <pattern id="fd-wainscot" width="28" height="280" patternUnits="userSpaceOnUse">
              <rect x="0" y="0" width="28" height="280" fill="#1a110a" />
              <rect x="2" y="0" width="9" height="280" fill="#291b10" opacity="0.7" />
              <rect x="25" y="0" width="3" height="280" fill="#090603" opacity="0.9" />
            </pattern>

            {/* Warm Hardwood Entryway Floor */}
            <linearGradient id="fd-floor" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1f140c" />
              <stop offset="45%" stopColor="#2a1b10" />
              <stop offset="100%" stopColor="#120b06" />
            </linearGradient>

            {/* Night Sky Outside Window & Doorway */}
            <linearGradient id="fd-night-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#03060f" />
              <stop offset="55%" stopColor="#091124" />
              <stop offset="100%" stopColor="#10182b" />
            </linearGradient>

            {/* Concrete Pavement Outside Window */}
            <linearGradient id="fd-pavement" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e2430" />
              <stop offset="100%" stopColor="#323a4a" />
            </linearGradient>

            {/* Dimly Lit Warm Orange Lampshade Pools */}
            <radialGradient id="fd-orange-glow-left" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fb923c" stopOpacity="0.48" />
              <stop offset="42%" stopColor="#ea580c" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="fd-orange-glow-right" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.52" />
              <stop offset="42%" stopColor="#d97706" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="fd-shade-lit" cx="50%" cy="50%" r="65%">
              <stop offset="0%" stopColor="#fdba74" />
              <stop offset="55%" stopColor="#c2410c" />
              <stop offset="100%" stopColor="#431407" />
            </radialGradient>

            <linearGradient id="fd-room-vignette" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#000000" stopOpacity="0.65" />
              <stop offset="25%" stopColor="#000000" stopOpacity="0.08" />
              <stop offset="85%" stopColor="#000000" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.72" />
            </linearGradient>
          </defs>

          {/* Main Striped Wall */}
          <rect x="0" y="0" width="1280" height="456" fill="url(#fd-wallpaper)" />
          {/* Wood Wainscoting */}
          <rect x="0" y="456" width="1280" height="196" fill="url(#fd-wainscot)" />
          <rect x="0" y="446" width="1280" height="14" fill="#2c1d11" />
          <line x1="0" y1="447" x2="1280" y2="447" stroke="#5e4026" strokeWidth="2" opacity="0.75" />

          {/* Hardwood Entry Floor + Cozy Woven Runner Rug */}
          <polygon points="0,652 1280,652 1280,720 0,720" fill="url(#fd-floor)" />
          <line x1="0" y1="652" x2="1280" y2="652" stroke="#0d0805" strokeWidth="4" />
          <polygon points="415,660 865,660 935,720 345,720" fill="#3b1d17" stroke="#613328" strokeWidth="3" />
          <polygon points="445,668 835,668 885,714 395,714" fill="#4a231c" opacity="0.7" />

          {/* Warm Orange Lampshade Light Pools on Left & Right Walls */}
          <ellipse cx="145" cy="390" rx="235" ry="260" fill="url(#fd-orange-glow-left)" />
          <ellipse cx="1115" cy="385" rx="265" ry="285" fill="url(#fd-orange-glow-right)" />

          {/* === LIVING ROOM WINDOW (LEFT) SHOWING NIGHTTIME & PAVEMENTS === */}
          <g>
            {/* Outer Night Sky & Street Scene clipped to Window Box (x: 135..365, y: 120..390) */}
            <clipPath id="fd-window-clip">
              <rect x="135" y="120" width="230" height="270" />
            </clipPath>
            <g clipPath="url(#fd-window-clip)">
              <rect x="135" y="120" width="230" height="195" fill="url(#fd-night-sky)" />
              {/* Night Stars & Faint Moonlit Cloud */}
              <circle cx="170" cy="152" r="1.2" fill="#cbd5e1" opacity="0.8" />
              <circle cx="215" cy="142" r="1" fill="#e2e8f0" opacity="0.65" />
              <circle cx="305" cy="160" r="1.4" fill="#cbd5e1" opacity="0.7" />
              <circle cx="338" cy="145" r="1" fill="#e2e8f0" opacity="0.6" />
              <circle cx="275" cy="182" r="1.1" fill="#94a3b8" opacity="0.5" />
              {/* Moonlit Haze */}
              <circle cx="310" cy="154" r="36" fill="#93c5fd" opacity="0.06" />

              {/* Distant Houses & Dark Trees Silhouette */}
              <polygon points="135,292 175,248 228,248 258,288 308,255 365,280 365,315 135,315" fill="#070c17" />
              {/* Distant Streetlamp Glow */}
              <circle cx="274" cy="252" r="24" fill="#fbbf24" opacity="0.16" />
              <circle cx="274" cy="252" r="3.5" fill="#fde68a" opacity="0.85" />
              <line x1="274" y1="255" x2="274" y2="314" stroke="#1e293b" strokeWidth="2.5" />

              {/* Front Yard Lawn & Nighttime Concrete Pavements / Sidewalk */}
              <rect x="135" y="305" width="230" height="85" fill="#0a120e" />
              {/* Sidewalk Horizontal Pavement */}
              <polygon points="135,332 365,332 365,368 135,368" fill="url(#fd-pavement)" />
              {/* Front Walkway Pavement Slab leading toward House */}
              <polygon points="225,368 278,368 292,390 210,390" fill="#2b3342" />
              {/* Sidewalk Expansion Joint Lines */}
              <line x1="175" y1="332" x2="165" y2="368" stroke="#141923" strokeWidth="2" />
              <line x1="230" y1="332" x2="225" y2="368" stroke="#141923" strokeWidth="2" />
              <line x1="285" y1="332" x2="290" y2="368" stroke="#141923" strokeWidth="2" />
              <line x1="340" y1="332" x2="350" y2="368" stroke="#141923" strokeWidth="2" />
              <line x1="135" y1="332" x2="365" y2="332" stroke="#475569" strokeWidth="1.5" opacity="0.45" />
              <line x1="135" y1="368" x2="365" y2="368" stroke="#111827" strokeWidth="2" />
              {/* Subtle Streetlamp Reflection on Wet Night Pavement */}
              <ellipse cx="274" cy="348" rx="34" ry="8" fill="#fbbf24" opacity="0.14" />
            </g>

            {/* Window Wood Frame & Mullions */}
            <rect x="130" y="114" width="240" height="282" fill="none" stroke="#2d1e12" strokeWidth="12" />
            <line x1="250" y1="120" x2="250" y2="390" stroke="#2d1e12" strokeWidth="8" />
            <line x1="135" y1="252" x2="365" y2="252" stroke="#2d1e12" strokeWidth="8" />
            <rect x="118" y="392" width="264" height="14" rx="2" fill="#3b2616" />

            {/* Cozy Tied-Back Window Curtains */}
            <path d="M112,102 L176,102 C164,195 144,240 162,402 L106,402 Z" fill="#1e2a28" stroke="#0d1413" strokeWidth="2" />
            <path d="M324,102 L388,102 L394,402 L338,402 C356,240 336,195 324,102 Z" fill="#1e2a28" stroke="#0d1413" strokeWidth="2" />
            <rect x="100" y="96" width="300" height="10" rx="4" fill="#3a2819" />
          </g>

          {/* Left Cozy Side Table + Dimly Lit Orange Table Lamp */}
          <g transform="translate(26, 365)">
            <rect x="12" y="170" width="136" height="14" rx="3" fill="#2c1d11" />
            <rect x="26" y="184" width="16" height="118" fill="#1a1009" />
            <rect x="118" y="184" width="16" height="118" fill="#1a1009" />
            {/* Lamp Base */}
            <path d="M56,170 L66,102 L94,102 L104,170 Z" fill="#4f2912" />
            <rect x="74" y="84" width="12" height="22" fill="#7c431d" />
            {/* Warm Dimly Lit Orange Lampshade */}
            <polygon points="36,16 124,16 142,92 18,92" fill="url(#fd-shade-lit)" stroke="#431407" strokeWidth="2.5" />
            <ellipse cx="80" cy="92" rx="58" ry="8" fill="#fb923c" opacity="0.45" />
          </g>

          {/* Right Cozy Side Console + Dimly Lit Orange Lampshade + Starburst Clock */}
          <g transform="translate(1070, 82)">
            {Array.from({ length: 14 }).map((_, idx) => {
              const a = (idx * (360 / 14) * Math.PI) / 180;
              const r = idx % 2 === 0 ? 78 : 56;
              return (
                <line
                  key={idx}
                  x1={Math.cos(a) * 20}
                  y1={Math.sin(a) * 20}
                  x2={Math.cos(a) * r}
                  y2={Math.sin(a) * r}
                  stroke="#9a7228"
                  strokeWidth="3.5"
                />
              );
            })}
            <circle cx="0" cy="0" r="24" fill="#3a2b12" stroke="#9a7228" strokeWidth="4" />
            <circle cx="0" cy="0" r="18" fill="#14181a" />
          </g>

          <g transform="translate(1015, 340)">
            {/* Console Table */}
            <rect x="12" y="188" width="196" height="16" rx="3" fill="#2e1e11" />
            <rect x="28" y="204" width="20" height="112" fill="#1a1009" />
            <rect x="172" y="204" width="20" height="112" fill="#1a1009" />
            <rect x="20" y="220" width="180" height="8" fill="#24170d" />
            {/* Lamp Ceramic Base */}
            <ellipse cx="110" cy="176" rx="36" ry="26" fill="#853710" />
            <rect x="103" y="114" width="14" height="44" fill="#7c431d" />
            {/* Dimly Lit Orange Lampshade */}
            <polygon points="56,30 164,30 188,120 32,120" fill="url(#fd-shade-lit)" stroke="#431407" strokeWidth="2.5" />
            <ellipse cx="110" cy="120" rx="72" ry="9" fill="#f59e0b" opacity="0.48" />
          </g>

          {/* Doorframe Outer Trim (surrounds opening at x: 458..822, y: 84..652) */}
          <rect x="442" y="68" width="396" height="588" fill="#2b1b0f" stroke="#160d07" strokeWidth="3" />
          <rect x="458" y="84" width="364" height="568" fill="#04070e" />

          {/* Nighttime Porch Backdrop Inside Doorway (revealed when door opens) */}
          <g>
            <clipPath id="fd-doorway-clip">
              <rect x="458" y="84" width="364" height="568" />
            </clipPath>
            <g clipPath="url(#fd-doorway-clip)">
              <rect x="458" y="84" width="364" height="475" fill="url(#fd-night-sky)" />
              <circle cx="515" cy="136" r="1.2" fill="#cbd5e1" opacity="0.7" />
              <circle cx="725" cy="152" r="1.3" fill="#cbd5e1" opacity="0.65" />
              <circle cx="620" cy="118" r="1" fill="#e2e8f0" opacity="0.55" />
              {/* Neighboring Trees & Night Sidewalk beyond Porch */}
              <polygon points="458,470 520,355 585,435 675,380 765,415 822,360 822,520 458,520" fill="#060b14" />
              {/* Porch Concrete Stoop & Nighttime Pavement Path */}
              <polygon points="458,545 822,545 822,652 458,652" fill="#232833" />
              <polygon points="520,520 760,520 822,568 458,568" fill="#2d3442" />
              <line x1="458" y1="568" x2="822" y2="568" stroke="#111622" strokeWidth="4" />
              {/* Warm Indoor Light Spill out onto Night Porch */}
              <polygon points="485,568 795,568 822,652 458,652" fill="#f59e0b" opacity="0.16" />
            </g>
          </g>

          {/* Subtle Overall Room Dimming Vignette */}
          <rect x="0" y="0" width="1280" height="720" fill="url(#fd-room-vignette)" />
        </svg>

        {/* Outside Sprite: 17bp001 standing on the doorstep for 5 seconds */}
        {doorStage === 'outside_wait' && (
          <img
            src={OUTSIDE_SPRITE_SRC}
            alt="Visitor at front door"
            draggable={false}
            className="absolute pointer-events-none select-none z-10"
            style={{
              left: '50%',
              bottom: '84px',
              height: '495px',
              width: 'auto',
              transform: 'translateX(-50%)',
              filter: 'brightness(0.74) contrast(1.06) drop-shadow(0 12px 24px rgba(0,0,0,0.92))',
            }}
          />
        )}

        {/* Interactive 3D Front Door Leaf (opens INWARD to the RIGHT on click) */}
        <div
          className="absolute z-20 pointer-events-none"
          style={{
            left: `${(458 / 1280) * 100}%`,
            top: `${(84 / 720) * 100}%`,
            width: `${(364 / 1280) * 100}%`,
            height: `${(568 / 720) * 100}%`,
            perspective: '1650px',
          }}
        >
          <button
            type="button"
            disabled={isDoorOpen}
            onClick={() => {
              if (!isDoorOpen) {
                setDoorStage('outside_wait');
              }
            }}
            aria-label="Open front door"
            className={`group relative w-full h-full bg-transparent border-0 p-0 focus:outline-none ${
              isDoorOpen ? 'pointer-events-none' : 'pointer-events-auto cursor-pointer'
            }`}
            style={{
              transformOrigin: 'right center',
              transformStyle: 'preserve-3d',
              transform: isDoorOpen ? 'rotateY(96deg)' : 'rotateY(0deg)',
              transition: 'transform 850ms cubic-bezier(0.22, 0.72, 0.25, 1)',
            }}
          >
            {/* Front (Interior) Face of Door */}
            <div
              className="absolute inset-0"
              style={{ backfaceVisibility: 'hidden' }}
            >
              <svg viewBox="0 0 364 568" className="w-full h-full">
                <defs>
                  <linearGradient id="fd-door-wood" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#4c2c18" />
                    <stop offset="55%" stopColor="#381f10" />
                    <stop offset="100%" stopColor="#261409" />
                  </linearGradient>
                </defs>
                <rect x="0" y="0" width="364" height="568" fill="url(#fd-door-wood)" stroke="#1b0e06" strokeWidth="4" />
                {/* Upper Decorative Frosted Night Glass Panes */}
                <rect x="52" y="42" width="114" height="148" rx="3" fill="#0d1626" stroke="#241309" strokeWidth="6" />
                <rect x="198" y="42" width="114" height="148" rx="3" fill="#0d1626" stroke="#241309" strokeWidth="6" />
                <line x1="109" y1="42" x2="109" y2="190" stroke="#241309" strokeWidth="4" />
                <line x1="255" y1="42" x2="255" y2="190" stroke="#241309" strokeWidth="4" />
                {/* Middle Recessed Wood Panels */}
                <rect x="52" y="232" width="114" height="122" rx="2" fill="#2e190d" stroke="#5a361f" strokeWidth="2.5" />
                <rect x="198" y="232" width="114" height="122" rx="2" fill="#2e190d" stroke="#5a361f" strokeWidth="2.5" />
                {/* Lower Recessed Wood Panels */}
                <rect x="52" y="384" width="114" height="144" rx="2" fill="#2e190d" stroke="#5a361f" strokeWidth="2.5" />
                <rect x="198" y="384" width="114" height="144" rx="2" fill="#2e190d" stroke="#5a361f" strokeWidth="2.5" />
                {/* Brass Deadbolt & Doorknob on Left Edge (hinges on right) */}
                <circle cx="32" cy="256" r="10" fill="#ca8a04" stroke="#422006" strokeWidth="2" />
                <ellipse cx="32" cy="304" rx="14" ry="22" fill="#a16207" stroke="#422006" strokeWidth="2" />
                <circle cx="32" cy="304" r="12" fill="#eab308" stroke="#713f12" strokeWidth="2" />
                <circle cx="28" cy="300" r="4" fill="#fef08a" opacity="0.65" />
              </svg>
              {!isDoorOpen && (
                <div className="absolute inset-0 bg-amber-400/0 group-hover:bg-amber-300/[0.06] transition-colors" />
              )}
            </div>

            {/* Reverse (Exterior-Facing) Face visible once swung past 90deg inward to the right */}
            <div
              className="absolute inset-0"
              style={{
                backfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
              }}
            >
              <svg viewBox="0 0 364 568" className="w-full h-full">
                <rect x="0" y="0" width="364" height="568" fill="#2c190d" stroke="#140b05" strokeWidth="5" />
                <rect x="52" y="42" width="114" height="148" rx="3" fill="#09101c" stroke="#1e1008" strokeWidth="6" />
                <rect x="198" y="42" width="114" height="148" rx="3" fill="#09101c" stroke="#1e1008" strokeWidth="6" />
                <rect x="52" y="232" width="114" height="122" rx="2" fill="#211209" stroke="#472a18" strokeWidth="2" />
                <rect x="198" y="232" width="114" height="122" rx="2" fill="#211209" stroke="#472a18" strokeWidth="2" />
                <rect x="52" y="384" width="114" height="144" rx="2" fill="#211209" stroke="#472a18" strokeWidth="2" />
                <rect x="198" y="384" width="114" height="144" rx="2" fill="#211209" stroke="#472a18" strokeWidth="2" />
                <circle cx="332" cy="304" r="12" fill="#a16207" stroke="#422006" strokeWidth="2" />
              </svg>
            </div>
          </button>
        </div>

        {/* Stepping-In Sprite: 17bp001_on_door pulled slightly forward inside house so his right hand fully touches the opened door */}
        {isSteppingIn && (
          <img
            src={ON_DOOR_SPRITE_SRC}
            alt="17bp001 entering doorway"
            draggable={false}
            className="absolute pointer-events-none select-none z-30"
            style={{
              left: 'calc(50% + 34px)',
              bottom: '-54px',
              height: '760px',
              width: 'auto',
              transform: 'translateX(-50%)',
              filter: 'brightness(0.84) contrast(1.08) drop-shadow(0 18px 28px rgba(0,0,0,0.95))',
            }}
          />
        )}

        {/* Front Door 1s Black Fade-in Curtain */}
        <div
          className={`absolute inset-0 z-40 bg-black pointer-events-none transition-opacity duration-[1000ms] ease-linear ${
            doorCurtainOpaque ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>
    );
  }

  if (phase === 'ending_black') {
    return <div className="absolute -inset-[2px] z-50 bg-black overflow-hidden select-none" />;
  }

  // phase === 'ending_reveal'
  return (
    <div className="absolute -inset-[2px] z-50 bg-black overflow-hidden select-none">
      {/* Neutral Ending Artwork fading in over 3 seconds */}
      <div
        className={`absolute inset-0 transition-opacity duration-[3000ms] ease-linear ${
          endingVisible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <img
          src={NEUTRAL_ENDING_IMG_SRC}
          alt="Neutral Ending"
          draggable={false}
          className="w-full h-full object-cover select-none pointer-events-none"
        />

        {/* "NEUTRAL ENDING" near the top of the screen + Return to Title Menu centered underneath after first song end */}
        <div className="absolute top-8 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-4 text-center">
          <h1
            className="font-normal text-[#4d4841] text-6xl tracking-[0.22em] pl-[0.22em] whitespace-nowrap [text-shadow:0_2px_12px_rgba(0,0,0,0.98)]"
            style={{ fontFamily: "'Benne', Georgia, serif" }}
          >
            NEUTRAL ENDING
          </h1>

          {showReturnButton && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playCameraSwitch();
                onCompleteRef.current();
              }}
              className="group relative py-2 px-4 bg-transparent border-0 text-[#5c564e] hover:text-[#91887b] font-display text-3xl font-bold tracking-wider flex items-center justify-center transition-colors active:scale-95 cursor-pointer whitespace-nowrap focus:outline-none [text-shadow:0_2px_10px_rgba(0,0,0,0.98)]"
            >
              <span
                aria-hidden="true"
                className="absolute -left-5 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity"
              >
                &gt;&gt;
              </span>
              <span>Return to Title Menu</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
