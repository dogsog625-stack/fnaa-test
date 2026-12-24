import {
  CASSETTE_DEX_VM_SOUND_SRC,
  KEELE_BANG_SOUND_SRCS,
  KEELE_FLEE_SOUND_SRC,
  KEELE_VENT_CRAWL_SOUND_SRC,
  PROP_CLICK_SOUND_SRC,
  SHADOW_WYNCE_SOUND_SRC,
  type Night6PropId,
} from './types';

class Night6AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneNodes: AudioNode[] = [];
  private droneGain: GainNode | null = null;
  private staticNodes: AudioNode[] = [];
  private staticActive = false;
  private muted = false;
  private flashlightAudio: HTMLAudioElement | null = null;
  private phoneRingAudio: HTMLAudioElement | null = null;
  private phoneBrokeAudio: HTMLAudioElement | null = null;
  private cheongGlitchAudio: HTMLAudioElement | null = null;
  private night6AmbienceAudio: HTMLAudioElement | null = null;
  private keeleBangSounds: [HTMLAudioElement, HTMLAudioElement][] = [];
  private keeleBangPoolToggle: number[] = [];
  private keeleFleeAudio: HTMLAudioElement | null = null;
  private keeleVentCrawlAudio: HTMLAudioElement | null = null;
  private propClickPool: HTMLAudioElement[] = [];
  private propClickToggle = 0;
  private dexVmAudio: HTMLAudioElement | null = null;
  private dexVmPlaying = false;
  private dexVmCancel: (() => void) | null = null;
  private shadowWynceAudio: HTMLAudioElement | null = null;
  private shadowWynceCancel: (() => void) | null = null;
  private ambienceWanted = false;
  private pendingUnlockHandler: (() => void) | null = null;
  private phoneRingCancel: (() => void) | null = null;
  private cheongGlitchCancel: (() => void) | null = null;
  private keeleFleeCancel: (() => void) | null = null;

  private ensurePropClickPool(): HTMLAudioElement[] {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return [];
    if (this.propClickPool.length === 0) {
      const makeVoice = () => {
        const audio = new Audio(PROP_CLICK_SOUND_SRC);
        audio.preload = 'auto';
        audio.loop = false;
        audio.volume = this.muted ? 0 : 0.9;
        return audio;
      };
      this.propClickPool = [makeVoice(), makeVoice()];
    }
    return this.propClickPool;
  }

  private ensureDexVmAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.dexVmAudio) {
      this.dexVmAudio = new Audio(CASSETTE_DEX_VM_SOUND_SRC);
      this.dexVmAudio.preload = 'auto';
      this.dexVmAudio.loop = false;
      this.dexVmAudio.volume = this.muted ? 0 : 0.95;
    }
    return this.dexVmAudio;
  }

  private ensureShadowWynceAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.shadowWynceAudio) {
      this.shadowWynceAudio = new Audio(SHADOW_WYNCE_SOUND_SRC);
      this.shadowWynceAudio.preload = 'auto';
      this.shadowWynceAudio.loop = false;
      this.shadowWynceAudio.volume = this.muted ? 0 : 0.95;
    }
    return this.shadowWynceAudio;
  }

  private ensureKeeleBangSounds(): [HTMLAudioElement, HTMLAudioElement][] {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return [];
    if (this.keeleBangSounds.length === 0) {
      this.keeleBangSounds = KEELE_BANG_SOUND_SRCS.map((src) => {
        const makeVoice = () => {
          const audio = new Audio(src);
          audio.preload = 'auto';
          audio.loop = false;
          audio.volume = this.muted ? 0 : 0.9;
          return audio;
        };
        return [makeVoice(), makeVoice()];
      });
      this.keeleBangPoolToggle = KEELE_BANG_SOUND_SRCS.map(() => 0);
    }
    return this.keeleBangSounds;
  }

  private ensureKeeleFleeAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.keeleFleeAudio) {
      this.keeleFleeAudio = new Audio(KEELE_FLEE_SOUND_SRC);
      this.keeleFleeAudio.preload = 'auto';
      this.keeleFleeAudio.loop = false;
      this.keeleFleeAudio.volume = this.muted ? 0 : 1.0;
    }
    return this.keeleFleeAudio;
  }

  private ensureKeeleVentCrawlAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.keeleVentCrawlAudio) {
      this.keeleVentCrawlAudio = new Audio(KEELE_VENT_CRAWL_SOUND_SRC);
      this.keeleVentCrawlAudio.preload = 'auto';
      this.keeleVentCrawlAudio.loop = false;
      this.keeleVentCrawlAudio.volume = this.muted ? 0 : 1.0;
    }
    return this.keeleVentCrawlAudio;
  }

  private ensureCheongGlitchAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.cheongGlitchAudio) {
      this.cheongGlitchAudio = new Audio(
        '/assets/aistudio/dragon-studio-glitch-sound-effect-450447_da485802.mp3'
      );
      this.cheongGlitchAudio.preload = 'auto';
      this.cheongGlitchAudio.loop = false;
      this.cheongGlitchAudio.volume = this.muted ? 0 : 0.92;
    }
    return this.cheongGlitchAudio;
  }

  private ensureNight6AmbienceAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.night6AmbienceAudio) {
      this.night6AmbienceAudio = new Audio('/assets/aistudio/night_6_ambience_68c09377.mp3');
      this.night6AmbienceAudio.preload = 'auto';
      this.night6AmbienceAudio.loop = true;
      this.night6AmbienceAudio.volume = this.muted ? 0 : 0.85;
    }
    return this.night6AmbienceAudio;
  }

  private clearAmbienceUnlockListeners() {
    if (!this.pendingUnlockHandler || typeof window === 'undefined') return;
    window.removeEventListener('pointerdown', this.pendingUnlockHandler);
    window.removeEventListener('keydown', this.pendingUnlockHandler);
    this.pendingUnlockHandler = null;
  }

  private ensureFlashlightAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.flashlightAudio) {
      this.flashlightAudio = new Audio('/assets/aistudio/night_6_-_flashlight_sound_6ab7a14c.wav');
      this.flashlightAudio.preload = 'auto';
      this.flashlightAudio.volume = this.muted ? 0 : 0.85;
    }
    return this.flashlightAudio;
  }

  private ensurePhoneRingAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.phoneRingAudio) {
      this.phoneRingAudio = new Audio('/assets/aistudio/night_6_-_phone_ring_no_break_522b1c8b.wav');
      this.phoneRingAudio.preload = 'auto';
      this.phoneRingAudio.volume = this.muted ? 0 : 0.88;
    }
    return this.phoneRingAudio;
  }

  private ensurePhoneBrokeAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.phoneBrokeAudio) {
      this.phoneBrokeAudio = new Audio('/assets/aistudio/night_6_-_phone_broke_sound_effect_a88060c0.wav');
      this.phoneBrokeAudio.preload = 'auto';
      this.phoneBrokeAudio.volume = this.muted ? 0 : 0.92;
    }
    return this.phoneBrokeAudio;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.04);
    }
    if (this.flashlightAudio) {
      this.flashlightAudio.volume = muted ? 0 : 0.85;
    }
    if (this.phoneRingAudio) {
      this.phoneRingAudio.volume = muted ? 0 : 0.88;
    }
    if (this.phoneBrokeAudio) {
      this.phoneBrokeAudio.volume = muted ? 0 : 0.92;
    }
    if (this.cheongGlitchAudio) {
      this.cheongGlitchAudio.volume = muted ? 0 : 0.92;
    }
    if (this.night6AmbienceAudio) {
      this.night6AmbienceAudio.volume = muted ? 0 : 0.85;
    }
    for (const pair of this.keeleBangSounds) {
      for (const audio of pair) {
        const targetVol = Number(audio.dataset.baseVolume ?? '0.9');
        audio.volume = muted ? 0 : targetVol;
      }
    }
    if (this.keeleFleeAudio) {
      this.keeleFleeAudio.volume = muted ? 0 : 1.0;
    }
    if (this.keeleVentCrawlAudio) {
      this.keeleVentCrawlAudio.volume = muted ? 0 : 1.0;
    }
    for (const audio of this.propClickPool) {
      audio.volume = muted ? 0 : 0.9;
    }
    if (this.dexVmAudio) {
      this.dexVmAudio.volume = muted ? 0 : 0.95;
    }
    if (this.shadowWynceAudio) {
      this.shadowWynceAudio.volume = muted ? 0 : 0.95;
    }
  }

  public startArchiveDrone() {
    this.stopArchiveDrone();
    this.ambienceWanted = true;
    this.ensureFlashlightAudio();
    this.ensurePhoneRingAudio();
    this.ensurePhoneBrokeAudio();
    this.ensureCheongGlitchAudio();
    this.ensureKeeleBangSounds();
    this.ensureKeeleFleeAudio();
    this.ensureKeeleVentCrawlAudio();
    this.ensurePropClickPool();
    this.ensureDexVmAudio();
    this.ensureShadowWynceAudio();
    this.ensureContext();

    const ambience = this.ensureNight6AmbienceAudio();
    if (!ambience) return;

    const tryPlayAmbience = () => {
      if (!this.ambienceWanted) return;
      try {
        ambience.volume = this.muted ? 0 : 0.85;
        ambience.loop = true;
        const p = ambience.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            if (!this.ambienceWanted || this.pendingUnlockHandler || typeof window === 'undefined') {
              return;
            }
            const resumeOnGesture = () => {
              this.clearAmbienceUnlockListeners();
              if (this.ambienceWanted) {
                tryPlayAmbience();
              }
            };
            this.pendingUnlockHandler = resumeOnGesture;
            window.addEventListener('pointerdown', resumeOnGesture, { once: true });
            window.addEventListener('keydown', resumeOnGesture, { once: true });
          });
        }
      } catch {
        // ignore playback restriction
      }
    };

    try {
      ambience.pause();
      ambience.currentTime = 0;
    } catch {
      // ignore
    }
    tryPlayAmbience();
  }

  public stopKeeleVentBang() {
    for (const pair of this.keeleBangSounds) {
      for (const audio of pair) {
        try {
          audio.pause();
          audio.currentTime = 0;
        } catch {
          // ignore
        }
      }
    }
  }

  public stopKeeleFlee() {
    this.keeleFleeCancel?.();
    this.keeleFleeCancel = null;
    if (this.keeleFleeAudio) {
      try {
        this.keeleFleeAudio.pause();
        this.keeleFleeAudio.currentTime = 0;
      } catch {
        // ignore
      }
    }
  }

  public stopKeeleVentCrawl() {
    if (this.keeleVentCrawlAudio) {
      try {
        this.keeleVentCrawlAudio.pause();
        this.keeleVentCrawlAudio.currentTime = 0;
      } catch {
        // ignore
      }
    }
  }

  public stopKeeleAudio() {
    this.stopKeeleVentBang();
    this.stopKeeleFlee();
    this.stopKeeleVentCrawl();
  }

  public playKeeleFleeCue(onFinished?: () => void): () => void {
    this.keeleFleeCancel?.();
    const audio = this.ensureKeeleFleeAudio();
    let settled = false;
    let fallbackTimer = 0;

    const cleanup = () => {
      window.clearTimeout(fallbackTimer);
      if (audio) {
        audio.removeEventListener('ended', handleEnded);
        audio.removeEventListener('error', handleError);
      }
    };

    const finish = () => {
      if (settled) return;
      settled = true;
      cleanup();
      if (this.keeleFleeCancel === cancel) {
        this.keeleFleeCancel = null;
      }
      onFinished?.();
    };

    const handleEnded = () => finish();
    const handleError = () => {
      window.clearTimeout(fallbackTimer);
      fallbackTimer = window.setTimeout(finish, 1000);
    };

    const cancel = () => {
      if (settled) return;
      settled = true;
      cleanup();
      if (audio) {
        try {
          audio.pause();
          audio.currentTime = 0;
        } catch {
          // ignore
        }
      }
      if (this.keeleFleeCancel === cancel) {
        this.keeleFleeCancel = null;
      }
    };

    this.keeleFleeCancel = cancel;

    if (!audio) {
      fallbackTimer = window.setTimeout(finish, 1000);
      return cancel;
    }

    const expectedMs =
      Number.isFinite(audio.duration) && audio.duration > 0
        ? Math.ceil(audio.duration * 1000) + 150
        : 1200;
    fallbackTimer = window.setTimeout(finish, expectedMs);

    try {
      audio.volume = this.muted ? 0 : 1.0;
      audio.pause();
      audio.currentTime = 0;
      audio.addEventListener('ended', handleEnded);
      audio.addEventListener('error', handleError);
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // Fallback timer ensures cue settles cleanly if playback is blocked
        });
      }
    } catch {
      // Fallback timer settles completion
    }

    return cancel;
  }

  public playKeeleVentBang(soundIndex: number, isObserved = false) {
    const sounds = this.ensureKeeleBangSounds();
    if (sounds.length === 0) return;

    const idx = soundIndex >= 0 && soundIndex < sounds.length ? soundIndex : 0;
    const pair = sounds[idx];
    const slot = this.keeleBangPoolToggle[idx] ?? 0;
    this.keeleBangPoolToggle[idx] = slot === 0 ? 1 : 0;
    const clip = pair[slot];
    const targetVolume = isObserved ? 0.95 : 0.68;

    try {
      clip.dataset.baseVolume = String(targetVolume);
      clip.volume = this.muted ? 0 : targetVolume;
      clip.pause();
      clip.currentTime = 0;
      clip.play().catch(() => {});
    } catch {
      // ignore playback restriction
    }
  }

  public playKeeleVentCrawl() {
    this.stopKeeleAudio();
    const audio = this.ensureKeeleVentCrawlAudio();
    if (!audio) return;

    try {
      audio.volume = this.muted ? 0 : 1.0;
      audio.pause();
      audio.currentTime = 0;
      audio.play().catch(() => {});
    } catch {
      // ignore playback restriction
    }
  }

  public stopArchiveDrone() {
    this.ambienceWanted = false;
    this.clearAmbienceUnlockListeners();
    if (this.night6AmbienceAudio) {
      try {
        this.night6AmbienceAudio.pause();
        this.night6AmbienceAudio.currentTime = 0;
      } catch {
        // ignore
      }
    }
    for (const n of this.droneNodes) {
      try {
        if ('stop' in n && typeof (n as AudioScheduledSourceNode).stop === 'function') {
          (n as AudioScheduledSourceNode).stop();
        }
        n.disconnect();
      } catch {
        // ignore
      }
    }
    this.droneNodes = [];
    if (this.droneGain) {
      try {
        this.droneGain.disconnect();
      } catch {
        // ignore
      }
      this.droneGain = null;
    }
    this.stopPhoneAudio();
    this.stopCheongGlitch();
    this.stopKeeleAudio();
    this.stopCassetteDexVm();
    this.stopShadowWynce();
    for (const audio of this.propClickPool) {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // ignore
      }
    }
    this.setMovementStaticActive(false);
  }

  public stopCheongGlitch() {
    this.cheongGlitchCancel?.();
    this.cheongGlitchCancel = null;
    if (this.cheongGlitchAudio) {
      try {
        this.cheongGlitchAudio.pause();
        this.cheongGlitchAudio.currentTime = 0;
      } catch {
        // ignore
      }
    }
  }

  public playCheongGlitchCue(onFinished: () => void): () => void {
    this.cheongGlitchCancel?.();
    const audio = this.ensureCheongGlitchAudio();
    let settled = false;
    let fallbackTimer = 0;

    const cleanup = () => {
      window.clearTimeout(fallbackTimer);
      if (audio) {
        audio.removeEventListener('ended', handleEnded);
        audio.removeEventListener('error', handleError);
      }
    };

    const finish = () => {
      if (settled) return;
      settled = true;
      cleanup();
      if (this.cheongGlitchCancel === cancel) {
        this.cheongGlitchCancel = null;
      }
      onFinished();
    };

    const handleEnded = () => finish();
    const handleError = () => {
      window.clearTimeout(fallbackTimer);
      fallbackTimer = window.setTimeout(finish, 2424);
    };

    const cancel = () => {
      if (settled) return;
      settled = true;
      cleanup();
      if (audio) {
        try {
          audio.pause();
          audio.currentTime = 0;
        } catch {
          // ignore
        }
      }
      if (this.cheongGlitchCancel === cancel) {
        this.cheongGlitchCancel = null;
      }
    };

    this.cheongGlitchCancel = cancel;

    if (!audio) {
      fallbackTimer = window.setTimeout(finish, 2424);
      return cancel;
    }

    const expectedMs =
      Number.isFinite(audio.duration) && audio.duration > 0
        ? Math.ceil(audio.duration * 1000) + 150
        : 2650;
    fallbackTimer = window.setTimeout(finish, expectedMs);

    try {
      audio.volume = this.muted ? 0 : 0.92;
      audio.pause();
      audio.currentTime = 0;
      audio.addEventListener('ended', handleEnded);
      audio.addEventListener('error', handleError);
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // Fallback timer ensures state completes even if playback is blocked
        });
      }
    } catch {
      // Fallback timer handles completion
    }

    return cancel;
  }

  public setMovementStaticActive(active: boolean) {
    if (active === this.staticActive) return;

    if (!active) {
      this.staticActive = false;
      for (const n of this.staticNodes) {
        try {
          if ('stop' in n && typeof (n as AudioScheduledSourceNode).stop === 'function') {
            (n as AudioScheduledSourceNode).stop();
          }
          n.disconnect();
        } catch {
          // ignore
        }
      }
      this.staticNodes = [];
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.staticActive = true;

    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 2.0);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      // Crisp analog CCTV white noise with occasional crackle spikes
      const base = Math.random() * 2 - 1;
      ch[i] = Math.random() < 0.025 ? base : base * 0.72;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 520;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2100;
    bp.Q.value = 0.68;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.02);

    src.connect(hp);
    hp.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);

    this.staticNodes = [src, hp, bp, gain];
  }

  public stopPhoneAudio() {
    this.phoneRingCancel?.();
    this.phoneRingCancel = null;
    for (const audio of [this.flashlightAudio, this.phoneRingAudio, this.phoneBrokeAudio]) {
      if (!audio) continue;
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // ignore
      }
    }
  }

  public playFlashlightClick(on: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(on ? 1450 : 980, now);
    osc.frequency.exponentialRampToValueAtTime(on ? 680 : 420, now + 0.035);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  public playCameraFlash() {
    const audio = this.ensureFlashlightAudio();
    if (!audio) return;
    try {
      audio.volume = this.muted ? 0 : 0.85;
      audio.currentTime = 0;
      audio.play().catch(() => {});
    } catch {
      // ignore
    }
  }

  public playPhoneRingCue(onFinished: () => void): () => void {
    this.phoneRingCancel?.();
    const audio = this.ensurePhoneRingAudio();
    let settled = false;
    let fallbackTimer = 0;

    const cleanup = () => {
      window.clearTimeout(fallbackTimer);
      if (audio) {
        audio.removeEventListener('ended', handleEnded);
        audio.removeEventListener('error', handleError);
      }
    };

    const finish = () => {
      if (settled) return;
      settled = true;
      cleanup();
      if (this.phoneRingCancel === cancel) {
        this.phoneRingCancel = null;
      }
      onFinished();
    };

    const handleEnded = () => finish();
    const handleError = () => {
      window.clearTimeout(fallbackTimer);
      fallbackTimer = window.setTimeout(finish, 3180);
    };

    const cancel = () => {
      if (settled) return;
      settled = true;
      cleanup();
      if (audio) {
        try {
          audio.pause();
          audio.currentTime = 0;
        } catch {
          // ignore
        }
      }
      if (this.phoneRingCancel === cancel) {
        this.phoneRingCancel = null;
      }
    };

    this.phoneRingCancel = cancel;

    if (!audio) {
      fallbackTimer = window.setTimeout(finish, 3180);
      return cancel;
    }

    const expectedMs =
      Number.isFinite(audio.duration) && audio.duration > 0
        ? Math.ceil(audio.duration * 1000) + 150
        : 3400;
    fallbackTimer = window.setTimeout(finish, expectedMs);

    try {
      audio.volume = this.muted ? 0 : 0.88;
      audio.pause();
      audio.currentTime = 0;
      audio.addEventListener('ended', handleEnded);
      audio.addEventListener('error', handleError);
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // Fallback timer ensures state completes even if playback is blocked
        });
      }
    } catch {
      // Fallback timer handles completion
    }

    return cancel;
  }

  public playPhoneBroke() {
    const audio = this.ensurePhoneBrokeAudio();
    if (!audio) return;
    try {
      audio.volume = this.muted ? 0 : 0.92;
      audio.pause();
      audio.currentTime = 0;
      audio.play().catch(() => {});
    } catch {
      // ignore
    }
  }

  public playPhoneRepairStart() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [0, 0.12, 0.24].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440 + i * 110, now + offset);
      gain.gain.setValueAtTime(0.12, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.08);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.09);
    });
  }

  public playPhoneRepairDone() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      gain.gain.setValueAtTime(0.16, now + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.15);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.16);
    });
  }

  public playPropClick() {
    const pool = this.ensurePropClickPool();
    if (pool.length === 0) return;
    const slot = this.propClickToggle % pool.length;
    this.propClickToggle = (slot + 1) % pool.length;
    const audio = pool[slot];
    try {
      audio.volume = this.muted ? 0 : 0.9;
      audio.pause();
      audio.currentTime = 0;
      audio.play().catch(() => {});
    } catch {
      // ignore playback restriction
    }
  }

  public stopCassetteDexVm() {
    this.dexVmCancel?.();
    this.dexVmCancel = null;
    this.dexVmPlaying = false;
    if (this.dexVmAudio) {
      try {
        this.dexVmAudio.pause();
        this.dexVmAudio.currentTime = 0;
      } catch {
        // ignore
      }
    }
  }

  public isCassetteTapeSpinning(): boolean {
    if (!this.dexVmPlaying || !this.dexVmAudio) return false;
    return !this.dexVmAudio.ended && this.dexVmAudio.currentTime >= 1.0;
  }

  public playCassetteDexVm(onEnded?: () => void) {
    if (this.dexVmPlaying) return;
    const audio = this.ensureDexVmAudio();
    if (!audio) {
      onEnded?.();
      return;
    }

    let settled = false;
    let fallbackTimer = 0;

    const cleanup = () => {
      window.clearTimeout(fallbackTimer);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
    };

    const finish = () => {
      if (settled) return;
      settled = true;
      cleanup();
      this.dexVmPlaying = false;
      if (this.dexVmCancel === cancel) {
        this.dexVmCancel = null;
      }
      onEnded?.();
    };

    const handleEnded = () => finish();
    const handleError = () => finish();

    const cancel = () => {
      if (settled) return;
      settled = true;
      cleanup();
      this.dexVmPlaying = false;
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // ignore
      }
      if (this.dexVmCancel === cancel) {
        this.dexVmCancel = null;
      }
    };

    this.dexVmCancel = cancel;
    this.dexVmPlaying = true;

    const expectedMs =
      Number.isFinite(audio.duration) && audio.duration > 0
        ? Math.ceil(audio.duration * 1000) + 400
        : 15000;
    fallbackTimer = window.setTimeout(finish, expectedMs);

    try {
      audio.volume = this.muted ? 0 : 0.95;
      audio.pause();
      audio.currentTime = 0;
      audio.addEventListener('ended', handleEnded);
      audio.addEventListener('error', handleError);
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          finish();
        });
      }
    } catch {
      finish();
    }
  }

  public playPropSound(prop: Night6PropId) {
    if (prop === 'cassette_recorder') {
      this.playCassetteDexVm();
      return;
    }
    this.playPropClick();
  }

  public stopShadowWynce() {
    this.shadowWynceCancel?.();
    this.shadowWynceCancel = null;
    if (this.shadowWynceAudio) {
      try {
        this.shadowWynceAudio.pause();
        this.shadowWynceAudio.currentTime = 0;
      } catch {
        // ignore
      }
    }
  }

  public playShadowWynceCue(onEnded?: () => void): () => void {
    this.shadowWynceCancel?.();
    const audio = this.ensureShadowWynceAudio();
    let settled = false;
    let fallbackTimer = 0;

    const cleanup = () => {
      window.clearTimeout(fallbackTimer);
      if (audio) {
        audio.removeEventListener('ended', handleEnded);
        audio.removeEventListener('error', handleError);
      }
    };

    const finish = () => {
      if (settled) return;
      settled = true;
      cleanup();
      if (this.shadowWynceCancel === cancel) {
        this.shadowWynceCancel = null;
      }
      onEnded?.();
    };

    const handleEnded = () => finish();
    const handleError = () => {
      // Keep the 6-second apparition duration if audio fails to decode or play
      window.clearTimeout(fallbackTimer);
      fallbackTimer = window.setTimeout(finish, 6000);
    };

    const cancel = () => {
      if (settled) return;
      settled = true;
      cleanup();
      if (audio) {
        try {
          audio.pause();
          audio.currentTime = 0;
        } catch {
          // ignore
        }
      }
      if (this.shadowWynceCancel === cancel) {
        this.shadowWynceCancel = null;
      }
    };

    this.shadowWynceCancel = cancel;

    const expectedMs =
      audio && Number.isFinite(audio.duration) && audio.duration > 0
        ? Math.ceil(audio.duration * 1000) + 150
        : 6000;
    fallbackTimer = window.setTimeout(finish, expectedMs);

    if (!audio) {
      return cancel;
    }

    try {
      audio.volume = this.muted ? 0 : 0.95;
      audio.pause();
      audio.currentTime = 0;
      audio.addEventListener('ended', handleEnded);
      audio.addEventListener('error', handleError);
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // Keep the 6-second visual duration even if autoplay is blocked
        });
      }
    } catch {
      // Fallback timer will finish at ~6 seconds
    }

    return cancel;
  }
}

export const night6Audio = new Night6AudioEngine();
