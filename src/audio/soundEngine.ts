import type { JumpscareId } from '../types/game';

const RANDOM_AMBIENT_SRCS = [
  '/assets/aistudio/New_Project_-_military_b34e58a8.wav',
  '/assets/aistudio/New_Project_-_breathing_23ae5a2d.wav',
  '/assets/aistudio/New_Project_-_school_ambience_c7c85f60.wav',
  '/assets/aistudio/New_Project_-_creaking_d46eee17.wav',
  '/assets/aistudio/New_Project_-_pen_write_ambiene_7e70c061.wav',
  '/assets/aistudio/New_Project_-_ambient_laughter_714d1023.wav',
] as const;

export interface FootstepCallbacks {
  onDurationKnown?: (remainingMs: number) => void;
  onEnded?: () => void;
}

const FOOTSTEP_FALLBACK_MS = 1454;
const MR_NG_FOOTSTEP_FALLBACK_MS = 1683;
const KEELE_FOOTSTEP_FALLBACK_MS = 2559;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private fanGain: GainNode | null = null;
  private fanNodes: AudioNode[] = [];
  private lightBuzzGain: GainNode | null = null;
  private lightBuzzOsc: OscillatorNode | null = null;
  private dripIntervalId: number | null = null;
  private isMuted = false;
  private fanActive = true;
  private cameraOpenAudio: HTMLAudioElement | null = null;
  private cameraBlipAudio: HTMLAudioElement | null = null;
  private doorSlamAudio: HTMLAudioElement | null = null;
  private windowScareAudio: HTMLAudioElement | null = null;
  private footstepAudio: HTMLAudioElement | null = null;
  private mrNgFootstepAudio: HTMLAudioElement | null = null;
  private activeFootstepAudios = new Map<
    HTMLAudioElement,
    { volume: number; cleanup: () => void }
  >();
  private footstepTimers = new Map<number, (() => void) | undefined>();
  private lastFootstepTime = 0;
  private keeleMoveAudio: HTMLAudioElement | null = null;
  private keeleMoveCleanup: (() => void) | null = null;
  private jumpscareAudio: HTMLAudioElement | null = null;
  private duoJumpscareAudio: HTMLAudioElement | null = null;
  private ngJumpscareAudio: HTMLAudioElement | null = null;
  private keeleJumpscareAudio: HTMLAudioElement | null = null;
  private whiteTaiJumpscareAudio: HTMLAudioElement | null = null;
  private funtimeNgJumpscareAudio: HTMLAudioElement | null = null;
  private witheredJumpscareAudio: HTMLAudioElement | null = null;
  private funtimeLeftAudio: HTMLAudioElement | null = null;
  private funtimeRightAudio: HTMLAudioElement | null = null;
  private funtimeThemeAudio: HTMLAudioElement | null = null;
  private glitchSfxAudio: HTMLAudioElement | null = null;
  private funtimeAttackCleanup: (() => void) | null = null;
  private activeJumpscareAudio: HTMLAudioElement | null = null;
  private sixAmAudio: HTMLAudioElement | null = null;
  private nightIntroAudio: HTMLAudioElement | null = null;
  private night1CallAudio: HTMLAudioElement | null = null;
  private night2CallAudio: HTMLAudioElement | null = null;
  private night3CallAudio: HTMLAudioElement | null = null;
  private night4CallAudio: HTMLAudioElement | null = null;
  private powerOutageAudio: HTMLAudioElement | null = null;
  private xorAudio: HTMLAudioElement | null = null;
  private demeritAudio: HTMLAudioElement | null = null;
  private posterAudio: HTMLAudioElement | null = null;
  private gameOverAudio: HTMLAudioElement | null = null;
  private cheongStaticAudio: HTMLAudioElement | null = null;
  private cheongStaticTimerId: number | null = null;
  private failedCheongAudio: HTMLAudioElement | null = null;
  private doorErrorAudio: HTMLAudioElement | null = null;
  private randomAmbientAudios: Array<HTMLAudioElement | null> = RANDOM_AMBIENT_SRCS.map(() => null);
  private activeRandomAmbientIndex: number | null = null;
  private lastRandomAmbientIndex: number | null = null;
  private nightAmbienceAudio: HTMLAudioElement | null = null;
  private itsMeAudio: HTMLAudioElement | null = null;
  private forFunBreathingAudio: HTMLAudioElement | null = null;
  private forFunSpringtrapAudio: HTMLAudioElement | null = null;
  private gameOverBreathingAudio: HTMLAudioElement | null = null;
  private gameOverBreathingBytes: Promise<ArrayBuffer | null> | null = null;
  private gameOverBreathingBuffer: AudioBuffer | null = null;
  private gameOverBreathingSource: AudioBufferSourceNode | null = null;
  private gameOverBreathingToken = 0;
  private intermissionPaused = false;
  private pausedForIntermission = new Set<HTMLAudioElement>();
  private wasCtxRunningBeforeIntermission = false;
  private cheongStaticEndsAt: number | null = null;
  private cheongStaticRemainingMs: number | null = null;
  private deferredFuntimeOnEnded: (() => void) | null = null;

  private ensureItsMeAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.itsMeAudio) {
      this.itsMeAudio = new Audio('/assets/aistudio/FNaF_Sound_Effect_-_It_s_Me_95814c2b.mp3');
      this.itsMeAudio.preload = 'auto';
      this.itsMeAudio.loop = false;
      this.itsMeAudio.volume = this.isMuted ? 0 : 0.95;
    }
    return this.itsMeAudio;
  }

  private ensureForFunBreathingAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.forFunBreathingAudio) {
      this.forFunBreathingAudio = new Audio(
        '/assets/aistudio/New_Project_-_heavy_breathing_3097314d.wav'
      );
      this.forFunBreathingAudio.preload = 'auto';
      this.forFunBreathingAudio.loop = false;
      this.forFunBreathingAudio.volume = this.isMuted ? 0 : 0.95;
    }
    return this.forFunBreathingAudio;
  }

  private ensureForFunSpringtrapAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.forFunSpringtrapAudio) {
      this.forFunSpringtrapAudio = new Audio(
        '/assets/aistudio/FNAF_3_Springtrap_rare_screen_sound_bf1442f9.mp3'
      );
      this.forFunSpringtrapAudio.preload = 'auto';
      this.forFunSpringtrapAudio.loop = false;
      this.forFunSpringtrapAudio.volume = this.isMuted ? 0 : 0.95;
    }
    return this.forFunSpringtrapAudio;
  }

  private ensureGameOverBreathingAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.gameOverBreathingAudio) {
      this.gameOverBreathingAudio = new Audio(
        '/assets/aistudio/New_Project_-_heavy_breathing_3097314d.wav'
      );
      this.gameOverBreathingAudio.preload = 'auto';
      this.gameOverBreathingAudio.loop = false;
      this.gameOverBreathingAudio.volume = this.isMuted ? 0 : 0.95;
      try {
        this.gameOverBreathingAudio.load();
      } catch {
        // ignore
      }
    }
    return this.gameOverBreathingAudio;
  }

  private ensureGameOverBreathingBytes(): Promise<ArrayBuffer | null> {
    if (typeof window === 'undefined' || typeof fetch === 'undefined') {
      return Promise.resolve(null);
    }
    if (!this.gameOverBreathingBytes) {
      this.gameOverBreathingBytes = fetch(
        '/assets/aistudio/New_Project_-_heavy_breathing_3097314d.wav'
      )
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .catch(() => null);
    }
    return this.gameOverBreathingBytes;
  }

  private ensureNightAmbienceAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.nightAmbienceAudio) {
      this.nightAmbienceAudio = new Audio('/assets/aistudio/ambienve_for_five_night_at_axcel_415c80ea.mp3');
      this.nightAmbienceAudio.preload = 'auto';
      this.nightAmbienceAudio.loop = false;
      this.nightAmbienceAudio.volume = this.isMuted ? 0 : 1;
    }
    return this.nightAmbienceAudio;
  }

  private ensureCameraOpenAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.cameraOpenAudio) {
      this.cameraOpenAudio = new Audio('/assets/aistudio/gaming-sound-effect-hd_b3dd4864.mp3');
      this.cameraOpenAudio.preload = 'auto';
      this.cameraOpenAudio.volume = this.isMuted ? 0 : 0.85;
    }
    return this.cameraOpenAudio;
  }

  private ensureCameraBlipAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.cameraBlipAudio) {
      this.cameraBlipAudio = new Audio('/assets/aistudio/Five_Nights_At_Freddy_s_-_blip3_67b7fc29.mp3');
      this.cameraBlipAudio.preload = 'auto';
      this.cameraBlipAudio.volume = this.isMuted ? 0 : 0.85;
    }
    return this.cameraBlipAudio;
  }

  private ensureDoorSlamAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.doorSlamAudio) {
      this.doorSlamAudio = new Audio('/assets/aistudio/FNAF_1_Door_Slamming__Sound_Effect_mp3_718c424b.m4a');
      this.doorSlamAudio.preload = 'auto';
      this.doorSlamAudio.volume = this.isMuted ? 0 : 0.85;
    }
    return this.doorSlamAudio;
  }

  private ensureWindowScareAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.windowScareAudio) {
      this.windowScareAudio = new Audio('/assets/aistudio/FNAF_1_animatronic_at_the_door_sound_effectmp3_4ef70a6a.m4a');
      this.windowScareAudio.preload = 'auto';
      this.windowScareAudio.volume = this.isMuted ? 0 : 0.9;
    }
    return this.windowScareAudio;
  }

  private ensureFootstepAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.footstepAudio) {
      this.footstepAudio = new Audio('/assets/aistudio/mr_ng_footsteps_-_new_rightright_5b4ee191.wav');
      this.footstepAudio.preload = 'auto';
      this.footstepAudio.volume = this.isMuted ? 0 : 0.75;
    }
    return this.footstepAudio;
  }

  private ensureMrNgFootstepAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.mrNgFootstepAudio) {
      this.mrNgFootstepAudio = new Audio('/assets/aistudio/mr_ng_footsteps_-_mr_ng_footsteps_cf8552d5.wav');
      this.mrNgFootstepAudio.preload = 'auto';
      this.mrNgFootstepAudio.volume = this.isMuted ? 0 : 0.85;
    }
    return this.mrNgFootstepAudio;
  }

  private ensureKeeleMoveAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.keeleMoveAudio) {
      this.keeleMoveAudio = new Audio('/assets/aistudio/New_Project_-_keele_updated_footsteps_d4a736e5.wav');
      this.keeleMoveAudio.preload = 'auto';
      this.keeleMoveAudio.volume = this.isMuted ? 0 : 0.85;
    }
    return this.keeleMoveAudio;
  }

  private ensureJumpscareAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.jumpscareAudio) {
      this.jumpscareAudio = new Audio('/assets/aistudio/jumpscare_sound_effect_59fcbf92.mp3');
      this.jumpscareAudio.preload = 'auto';
      this.jumpscareAudio.volume = this.isMuted ? 0 : 0.9;
    }
    return this.jumpscareAudio;
  }

  private ensureDuoJumpscareAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.duoJumpscareAudio) {
      this.duoJumpscareAudio = new Audio('/assets/aistudio/New_Project_-_duo_jumpscare_fx_cdc97b5c.wav');
      this.duoJumpscareAudio.preload = 'auto';
      this.duoJumpscareAudio.volume = this.isMuted ? 0 : 0.9;
    }
    return this.duoJumpscareAudio;
  }

  private ensureNgJumpscareAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.ngJumpscareAudio) {
      this.ngJumpscareAudio = new Audio('/assets/aistudio/New_Project_-_ng_jumpscare_NEW1_91b257f6.wav');
      this.ngJumpscareAudio.preload = 'auto';
      this.ngJumpscareAudio.volume = this.isMuted ? 0 : 0.9;
    }
    return this.ngJumpscareAudio;
  }

  private ensureKeeleJumpscareAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.keeleJumpscareAudio) {
      this.keeleJumpscareAudio = new Audio('/assets/aistudio/New_Project_-_keele_sound_correct_9674b6ce.wav');
      this.keeleJumpscareAudio.preload = 'auto';
      this.keeleJumpscareAudio.volume = this.isMuted ? 0 : 0.9;
    }
    return this.keeleJumpscareAudio;
  }

  private ensureWhiteTaiJumpscareAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.whiteTaiJumpscareAudio) {
      this.whiteTaiJumpscareAudio = new Audio(
        '/assets/aistudio/ambienve_for_five_night_at_axcel_-_white_tai_sound_9c1f987a.wav'
      );
      this.whiteTaiJumpscareAudio.preload = 'auto';
      this.whiteTaiJumpscareAudio.volume = this.isMuted ? 0 : 0.95;
    }
    return this.whiteTaiJumpscareAudio;
  }

  private ensureFuntimeNgJumpscareAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.funtimeNgJumpscareAudio) {
      this.funtimeNgJumpscareAudio = new Audio(
        '/assets/aistudio/New_Project_-_funtime_ng_jumpsacer_sound_a3848c14.wav'
      );
      this.funtimeNgJumpscareAudio.preload = 'auto';
      this.funtimeNgJumpscareAudio.volume = this.isMuted ? 0 : 0.9;
    }
    return this.funtimeNgJumpscareAudio;
  }

  private ensureWitheredJumpscareAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.witheredJumpscareAudio) {
      this.witheredJumpscareAudio = new Audio(
        '/assets/aistudio/New_Project_-_withered_jumpscare_9c3c992e.wav'
      );
      this.witheredJumpscareAudio.preload = 'auto';
      this.witheredJumpscareAudio.volume = this.isMuted ? 0 : 0.92;
    }
    return this.witheredJumpscareAudio;
  }

  private ensureFuntimeLeftAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.funtimeLeftAudio) {
      this.funtimeLeftAudio = new Audio('/assets/aistudio/funtime_left_fr_c1a2a3cc.wav');
      this.funtimeLeftAudio.preload = 'auto';
      this.funtimeLeftAudio.volume = this.isMuted ? 0 : 0.95;
    }
    return this.funtimeLeftAudio;
  }

  private ensureFuntimeRightAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.funtimeRightAudio) {
      this.funtimeRightAudio = new Audio('/assets/aistudio/funtime_right_fr_f1c24240.wav');
      this.funtimeRightAudio.preload = 'auto';
      this.funtimeRightAudio.volume = this.isMuted ? 0 : 0.95;
    }
    return this.funtimeRightAudio;
  }

  private ensureFuntimeThemeAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.funtimeThemeAudio) {
      this.funtimeThemeAudio = new Audio(
        '/assets/aistudio/funtime_right_fr_-_funtime_theme_f40a1348.wav'
      );
      this.funtimeThemeAudio.preload = 'auto';
      this.funtimeThemeAudio.loop = false;
      this.funtimeThemeAudio.volume = this.isMuted ? 0 : 0.95;
    }
    return this.funtimeThemeAudio;
  }

  private ensureGlitchSfxAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.glitchSfxAudio) {
      this.glitchSfxAudio = new Audio(
        '/assets/aistudio/dragon-studio-glitch-effect-1-397982_760b72bd.mp3'
      );
      this.glitchSfxAudio.preload = 'auto';
      this.glitchSfxAudio.loop = false;
      this.glitchSfxAudio.volume = this.isMuted ? 0 : 0.95;
    }
    return this.glitchSfxAudio;
  }

  private isWitheredNight6Attacker(attacker?: JumpscareId, isNight6?: boolean): boolean {
    return (
      Boolean(isNight6) &&
      (attacker === 'mr_wynce' ||
        attacker === 'mr_tai' ||
        attacker === 'mr_ng' ||
        attacker === 'keele')
    );
  }

  private getJumpscareAudioFor(
    attacker?: JumpscareId,
    isNight6?: boolean
  ): HTMLAudioElement | null {
    if (this.isWitheredNight6Attacker(attacker, isNight6)) {
      return this.ensureWitheredJumpscareAudio();
    }
    if (attacker === 'white_tai') {
      return this.ensureWhiteTaiJumpscareAudio();
    }
    if (attacker === 'funtime_ng') {
      return this.ensureFuntimeNgJumpscareAudio();
    }
    if (attacker === 'mr_wynce' || attacker === 'mr_tai' || attacker === 'golden_wynce') {
      return this.ensureDuoJumpscareAudio();
    }
    if (attacker === 'mr_ng') {
      return this.ensureNgJumpscareAudio();
    }
    if (attacker === 'keele') {
      return this.ensureKeeleJumpscareAudio();
    }
    return this.ensureJumpscareAudio();
  }

  private getJumpscareDefaultMs(attacker?: JumpscareId, isNight6?: boolean): number {
    if (this.isWitheredNight6Attacker(attacker, isNight6)) return 1863;
    if (attacker === 'white_tai') return 4137;
    if (attacker === 'funtime_ng') return 5281;
    if (attacker === 'mr_wynce' || attacker === 'mr_tai' || attacker === 'golden_wynce') return 1180;
    if (attacker === 'mr_ng' || attacker === 'keele') return 1080;
    return 3200;
  }

  private ensureSixAmAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.sixAmAudio) {
      this.sixAmAudio = new Audio('/assets/aistudio/FNAF_-_6_AM_sound_2884c153.mp3');
      this.sixAmAudio.preload = 'auto';
      this.sixAmAudio.volume = this.isMuted ? 0 : 0.85;
    }
    return this.sixAmAudio;
  }

  private ensureNightIntroAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.nightIntroAudio) {
      this.nightIntroAudio = new Audio('/assets/aistudio/New_Project__3__e3286df6.mp3');
      this.nightIntroAudio.preload = 'auto';
      this.nightIntroAudio.volume = this.isMuted ? 0 : 0.85;
    }
    return this.nightIntroAudio;
  }

  private ensureNight1CallAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.night1CallAudio) {
      this.night1CallAudio = new Audio('/assets/aistudio/night_1_fr_724e6c57.wav');
      this.night1CallAudio.preload = 'auto';
      this.night1CallAudio.loop = false;
      this.night1CallAudio.volume = this.isMuted ? 0 : 0.9;
    }
    return this.night1CallAudio;
  }

  private ensureNight2CallAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.night2CallAudio) {
      this.night2CallAudio = new Audio('/assets/aistudio/night_2_fr_70f4a431.wav');
      this.night2CallAudio.preload = 'auto';
      this.night2CallAudio.loop = false;
      this.night2CallAudio.volume = this.isMuted ? 0 : 0.9;
    }
    return this.night2CallAudio;
  }

  private ensureNight3CallAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.night3CallAudio) {
      this.night3CallAudio = new Audio('/assets/aistudio/night_3_fr_c78096be.wav');
      this.night3CallAudio.preload = 'auto';
      this.night3CallAudio.loop = false;
      this.night3CallAudio.volume = this.isMuted ? 0 : 0.9;
    }
    return this.night3CallAudio;
  }

  private ensureNight4CallAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.night4CallAudio) {
      this.night4CallAudio = new Audio('/assets/aistudio/night_4_fr_0854fbfa.wav');
      this.night4CallAudio.preload = 'auto';
      this.night4CallAudio.loop = false;
      this.night4CallAudio.volume = this.isMuted ? 0 : 0.9;
    }
    return this.night4CallAudio;
  }

  private ensurePowerOutageAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.powerOutageAudio) {
      this.powerOutageAudio = new Audio('/assets/aistudio/Lullaby_Waltz__________1570ffab.mp3');
      this.powerOutageAudio.preload = 'auto';
      this.powerOutageAudio.loop = true;
      this.powerOutageAudio.volume = this.isMuted ? 0 : 0.85;
    }
    return this.powerOutageAudio;
  }

  private ensureXorAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.xorAudio) {
      this.xorAudio = new Audio('/assets/aistudio/ultimate_custom_night_xor_sound_6a1fea1b.mp3');
      this.xorAudio.preload = 'auto';
      this.xorAudio.loop = true;
      this.xorAudio.volume = this.isMuted ? 0 : 0.9;
    }
    return this.xorAudio;
  }

  private ensureDemeritAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.demeritAudio) {
      this.demeritAudio = new Audio('/assets/aistudio/New_Project_-_Incorrect_Sound_Effect.mp3_4f12c73e.wav');
      this.demeritAudio.preload = 'auto';
      this.demeritAudio.loop = false;
      this.demeritAudio.volume = this.isMuted ? 0 : 0.9;
    }
    return this.demeritAudio;
  }

  private ensurePosterAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.posterAudio) {
      this.posterAudio = new Audio('/assets/aistudio/Sunflower__Potato_Mine_-_english-and-mandarin.mp3_2_d4a45905.wav');
      this.posterAudio.preload = 'auto';
      this.posterAudio.loop = false;
      this.posterAudio.volume = this.isMuted ? 0 : 0.9;
    }
    return this.posterAudio;
  }

  private ensureGameOverAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.gameOverAudio) {
      this.gameOverAudio = new Audio('/assets/aistudio/FNaF_3_Bad_Ending_Song__HQ_Version__3862d893.mp3');
      this.gameOverAudio.preload = 'auto';
      this.gameOverAudio.loop = true;
      this.gameOverAudio.volume = this.isMuted ? 0 : 0.85;
    }
    return this.gameOverAudio;
  }

  private ensureCheongStaticAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.cheongStaticAudio) {
      this.cheongStaticAudio = new Audio(
        '/assets/aistudio/New_Project_-_mangle_volume_e7f3cfb6.wav'
      );
      this.cheongStaticAudio.preload = 'auto';
      this.cheongStaticAudio.loop = true;
      this.cheongStaticAudio.volume = this.isMuted ? 0 : 0.85;
    }
    return this.cheongStaticAudio;
  }

  private ensureFailedCheongAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.failedCheongAudio) {
      this.failedCheongAudio = new Audio(
        '/assets/aistudio/New_Project_-_failed_cheong_9f40f975.wav'
      );
      this.failedCheongAudio.preload = 'auto';
      this.failedCheongAudio.volume = this.isMuted ? 0 : 0.9;
    }
    return this.failedCheongAudio;
  }

  private ensureDoorErrorAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.doorErrorAudio) {
      this.doorErrorAudio = new Audio(
        '/assets/aistudio/New_Project_-_door_error_072f3b31.wav'
      );
      this.doorErrorAudio.preload = 'auto';
      this.doorErrorAudio.volume = this.isMuted ? 0 : 0.9;
    }
    return this.doorErrorAudio;
  }

  private stopSampleAudio() {
    this.stopFuntimeAttack();
    for (const audio of [
      this.cameraOpenAudio,
      this.doorSlamAudio,
      this.windowScareAudio,
      this.footstepAudio,
      this.mrNgFootstepAudio,
      this.keeleMoveAudio,
      this.jumpscareAudio,
      this.duoJumpscareAudio,
      this.ngJumpscareAudio,
      this.keeleJumpscareAudio,
      this.whiteTaiJumpscareAudio,
      this.funtimeNgJumpscareAudio,
      this.witheredJumpscareAudio,
      this.funtimeLeftAudio,
      this.funtimeRightAudio,
      this.funtimeThemeAudio,
      this.glitchSfxAudio,
      this.sixAmAudio,
      this.nightIntroAudio,
      this.night1CallAudio,
      this.night2CallAudio,
      this.night3CallAudio,
      this.night4CallAudio,
      this.powerOutageAudio,
      this.xorAudio,
      this.demeritAudio,
      this.posterAudio,
      this.gameOverAudio,
      this.cheongStaticAudio,
      this.failedCheongAudio,
      this.doorErrorAudio,
      this.nightAmbienceAudio,
    ]) {
      if (!audio) continue;
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // ignore
      }
    }
    if (this.cheongStaticTimerId !== null) {
      window.clearTimeout(this.cheongStaticTimerId);
      this.cheongStaticTimerId = null;
    }
    for (const [timerId, onCancel] of this.footstepTimers.entries()) {
      window.clearTimeout(timerId);
      onCancel?.();
    }
    this.footstepTimers.clear();
    for (const [audio, entry] of Array.from(this.activeFootstepAudios.entries())) {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // ignore
      }
      entry.cleanup();
    }
    this.activeFootstepAudios.clear();
    this.keeleMoveCleanup?.();
    this.keeleMoveCleanup = null;
    this.lastFootstepTime = 0;
    this.activeJumpscareAudio = null;
    this.pausedForIntermission.clear();
    this.intermissionPaused = false;
    this.wasCtxRunningBeforeIntermission = false;
    this.cheongStaticEndsAt = null;
    this.cheongStaticRemainingMs = null;
    this.deferredFuntimeOnEnded = null;
    this.stopRandomAmbience();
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
      this.masterGain.gain.value = this.isMuted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.04);
    }
    if (this.cameraOpenAudio) {
      this.cameraOpenAudio.volume = muted ? 0 : 0.85;
    }
    if (this.cameraBlipAudio) {
      this.cameraBlipAudio.volume = muted ? 0 : 0.85;
    }
    if (this.doorSlamAudio) {
      this.doorSlamAudio.volume = muted ? 0 : 0.85;
    }
    if (this.windowScareAudio) {
      this.windowScareAudio.volume = muted ? 0 : 0.9;
    }
    if (this.footstepAudio) {
      this.footstepAudio.volume = muted ? 0 : 0.75;
    }
    if (this.mrNgFootstepAudio) {
      this.mrNgFootstepAudio.volume = muted ? 0 : 0.75;
    }
    for (const [audio, entry] of this.activeFootstepAudios.entries()) {
      audio.volume = muted ? 0 : entry.volume;
    }
    if (this.keeleMoveAudio) {
      this.keeleMoveAudio.volume = muted ? 0 : 0.85;
    }
    if (this.jumpscareAudio) {
      this.jumpscareAudio.volume = muted ? 0 : 0.9;
    }
    if (this.duoJumpscareAudio) {
      this.duoJumpscareAudio.volume = muted ? 0 : 0.9;
    }
    if (this.ngJumpscareAudio) {
      this.ngJumpscareAudio.volume = muted ? 0 : 0.9;
    }
    if (this.keeleJumpscareAudio) {
      this.keeleJumpscareAudio.volume = muted ? 0 : 0.9;
    }
    if (this.whiteTaiJumpscareAudio) {
      this.whiteTaiJumpscareAudio.volume = muted ? 0 : 0.95;
    }
    if (this.funtimeNgJumpscareAudio) {
      this.funtimeNgJumpscareAudio.volume = muted ? 0 : 0.9;
    }
    if (this.witheredJumpscareAudio) {
      this.witheredJumpscareAudio.volume = muted ? 0 : 0.92;
    }
    if (this.funtimeLeftAudio) {
      this.funtimeLeftAudio.volume = muted ? 0 : 0.95;
    }
    if (this.funtimeRightAudio) {
      this.funtimeRightAudio.volume = muted ? 0 : 0.95;
    }
    if (this.funtimeThemeAudio) {
      this.funtimeThemeAudio.volume = muted ? 0 : 0.95;
    }
    if (this.glitchSfxAudio) {
      this.glitchSfxAudio.volume = muted ? 0 : 0.95;
    }
    if (this.itsMeAudio) {
      this.itsMeAudio.volume = muted ? 0 : 0.95;
    }
    if (this.forFunBreathingAudio) {
      this.forFunBreathingAudio.volume = muted ? 0 : 0.95;
    }
    if (this.forFunSpringtrapAudio) {
      this.forFunSpringtrapAudio.volume = muted ? 0 : 0.95;
    }
    if (this.gameOverBreathingAudio) {
      this.gameOverBreathingAudio.volume = muted ? 0 : 0.95;
    }
    if (this.sixAmAudio) {
      this.sixAmAudio.volume = muted ? 0 : 0.85;
    }
    if (this.nightIntroAudio) {
      this.nightIntroAudio.volume = muted ? 0 : 0.85;
    }
    if (this.night1CallAudio) {
      this.night1CallAudio.volume = muted ? 0 : 0.9;
    }
    if (this.night2CallAudio) {
      this.night2CallAudio.volume = muted ? 0 : 0.9;
    }
    if (this.night3CallAudio) {
      this.night3CallAudio.volume = muted ? 0 : 0.9;
    }
    if (this.night4CallAudio) {
      this.night4CallAudio.volume = muted ? 0 : 0.9;
    }
    if (this.powerOutageAudio) {
      this.powerOutageAudio.volume = muted ? 0 : 0.85;
    }
    if (this.xorAudio) {
      this.xorAudio.volume = muted ? 0 : 0.9;
    }
    if (this.demeritAudio) {
      this.demeritAudio.volume = muted ? 0 : 0.9;
    }
    if (this.posterAudio) {
      this.posterAudio.volume = muted ? 0 : 0.9;
    }
    if (this.gameOverAudio) {
      this.gameOverAudio.volume = muted ? 0 : 0.85;
    }
    if (this.cheongStaticAudio) {
      this.cheongStaticAudio.volume = muted ? 0 : 0.85;
    }
    if (this.failedCheongAudio) {
      this.failedCheongAudio.volume = muted ? 0 : 0.9;
    }
    if (this.doorErrorAudio) {
      this.doorErrorAudio.volume = muted ? 0 : 0.9;
    }
    if (this.nightAmbienceAudio) {
      this.nightAmbienceAudio.volume = muted ? 0 : 1;
    }
    for (const audio of this.randomAmbientAudios) {
      if (audio) {
        audio.volume = muted ? 0 : 0.78;
      }
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public startAmbience(fanOn = true) {
    const ctx = this.ensureContext();
    this.stopAmbience();
    this.ensureCameraOpenAudio();
    this.ensureCameraBlipAudio();
    this.ensureDoorSlamAudio();
    this.ensureWindowScareAudio();
    this.ensureFootstepAudio();
    this.ensureMrNgFootstepAudio();
    this.ensureKeeleMoveAudio();
    this.ensureJumpscareAudio();
    this.ensureDuoJumpscareAudio();
    this.ensureNgJumpscareAudio();
    this.ensureKeeleJumpscareAudio();
    this.ensureWhiteTaiJumpscareAudio();
    this.ensureFuntimeNgJumpscareAudio();
    this.ensureFuntimeLeftAudio();
    this.ensureFuntimeRightAudio();
    this.ensureFuntimeThemeAudio();
    this.ensureGlitchSfxAudio();
    this.ensureSixAmAudio();
    this.ensureNightIntroAudio();
    this.ensureNight1CallAudio();
    this.ensureNight2CallAudio();
    this.ensureNight3CallAudio();
    this.ensureNight4CallAudio();
    this.ensurePowerOutageAudio();
    this.ensureXorAudio();
    this.ensureDemeritAudio();
    this.ensurePosterAudio();
    this.ensureGameOverAudio();
    this.ensureCheongStaticAudio();
    this.ensureFailedCheongAudio();
    this.ensureDoorErrorAudio();
    this.preloadRandomAmbience();
    this.fanActive = fanOn;

    const ambience = this.ensureNightAmbienceAudio();
    if (ambience) {
      try {
        ambience.pause();
        ambience.currentTime = 0;
        ambience.loop = false;
        ambience.volume = this.isMuted ? 0 : 1;
        void ambience.play().catch(() => {});
      } catch {
        // ignore autoplay restriction
      }
    }

    if (!ctx || !this.masterGain) return;

    // 1. Continuous Desk Fan Ambient Sound (Filtered Noise + 60Hz/120Hz motor hum + blade chop LFO)
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = output[i];
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 310;
    bandpass.Q.value = 0.9;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 820;

    // Subtle blade modulation LFO (~14 Hz whir)
    const bladeLfo = ctx.createOscillator();
    bladeLfo.type = 'sine';
    bladeLfo.frequency.value = 14.5;
    const bladeLfoGain = ctx.createGain();
    bladeLfoGain.gain.value = 55;
    bladeLfo.connect(bladeLfoGain);
    bladeLfoGain.connect(bandpass.frequency);

    // Low electric motor hum
    const motorOsc = ctx.createOscillator();
    motorOsc.type = 'triangle';
    motorOsc.frequency.value = 59.5;
    const motorGain = ctx.createGain();
    motorGain.gain.value = 0.045;

    // Subtle fluorescent office tube hum (120Hz)
    const tubeOsc = ctx.createOscillator();
    tubeOsc.type = 'sine';
    tubeOsc.frequency.value = 120;
    const tubeGain = ctx.createGain();
    tubeGain.gain.value = 0.014;

    this.fanGain = ctx.createGain();
    this.fanGain.gain.value = fanOn ? 0.38 : 0;

    noiseSource.connect(bandpass);
    bandpass.connect(lowpass);
    lowpass.connect(this.fanGain);
    motorOsc.connect(motorGain);
    motorGain.connect(this.fanGain);
    this.fanGain.connect(this.masterGain);

    tubeOsc.connect(tubeGain);
    tubeGain.connect(this.masterGain);

    noiseSource.start();
    bladeLfo.start();
    motorOsc.start();
    tubeOsc.start();

    this.fanNodes = [noiseSource, bladeLfo, motorOsc, tubeOsc, bandpass, lowpass, motorGain, tubeGain, bladeLfoGain];

    // 2. Damp Office Water Drip Plinks
    this.dripIntervalId = window.setInterval(() => {
      if (this.intermissionPaused) return;
      if (Math.random() < 0.7) {
        this.playWaterDrip();
      }
    }, 2400);
  }

  public setFanEnabled(enabled: boolean) {
    this.fanActive = enabled;
    if (this.fanGain && this.ctx) {
      this.fanGain.gain.setTargetAtTime(enabled ? 0.38 : 0, this.ctx.currentTime, 0.12);
    }
  }

  public isFanEnabled(): boolean {
    return this.fanActive;
  }

  public stopNightAmbience() {
    if (!this.nightAmbienceAudio) return;
    try {
      this.nightAmbienceAudio.pause();
      this.nightAmbienceAudio.currentTime = 0;
    } catch {
      // ignore
    }
  }

  public stopAmbience() {
    this.stopLightBuzz();
    this.stopNightAmbience();
    this.stopSampleAudio();
    if (this.dripIntervalId !== null) {
      window.clearInterval(this.dripIntervalId);
      this.dripIntervalId = null;
    }
    for (const node of this.fanNodes) {
      try {
        if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
          (node as AudioScheduledSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // ignore already stopped nodes
      }
    }
    this.fanNodes = [];
    if (this.fanGain) {
      try {
        this.fanGain.disconnect();
      } catch {
        // ignore
      }
      this.fanGain = null;
    }
  }

  public playWaterDrip() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const baseFreq = 900 + Math.random() * 480;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.65, now + 0.055);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.035, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playDoorToggle(_closed: boolean) {
    const audio = this.ensureDoorSlamAudio();
    if (!audio) return;
    try {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = this.isMuted ? 0 : 0.85;
      void audio.play().catch(() => {});
    } catch {
      // ignore autoplay restriction
    }
  }

  private getAudioDurationMs(
    audio: HTMLAudioElement | null,
    fallbackMs: number,
    playbackRate = 1
  ): number {
    const rawMs =
      audio && Number.isFinite(audio.duration) && audio.duration > 0
        ? audio.duration * 1000
        : fallbackMs;
    return Math.round(rawMs / Math.max(0.25, playbackRate));
  }

  private playManagedFootstep(
    src: string,
    volume: number,
    playbackRate = 1,
    fallbackMs = FOOTSTEP_FALLBACK_MS,
    callbacks?: FootstepCallbacks
  ) {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      callbacks?.onEnded?.();
      return;
    }
    const clampedVolume = Math.max(0, Math.min(1, volume));
    const audio = new Audio(src);
    audio.preload = 'auto';
    audio.playbackRate = playbackRate;
    audio.volume = this.isMuted ? 0 : clampedVolume;

    let cleaned = false;
    const reportDuration = () => {
      if (cleaned) return;
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        callbacks?.onDurationKnown?.(
          Math.round((audio.duration * 1000) / Math.max(0.25, playbackRate))
        );
      }
    };

    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      audio.removeEventListener('loadedmetadata', reportDuration);
      audio.removeEventListener('ended', cleanup);
      audio.removeEventListener('error', cleanup);
      this.activeFootstepAudios.delete(audio);
      callbacks?.onEnded?.();
    };

    this.activeFootstepAudios.set(audio, { volume: clampedVolume, cleanup });

    audio.addEventListener('loadedmetadata', reportDuration);
    audio.addEventListener('ended', cleanup);
    audio.addEventListener('error', cleanup);

    callbacks?.onDurationKnown?.(
      this.getAudioDurationMs(audio, fallbackMs, playbackRate)
    );

    try {
      void audio.play().catch(() => {
        cleanup();
      });
    } catch {
      cleanup();
    }
  }

  public playFootsteps(volume = 0.75, callbacks?: FootstepCallbacks): number {
    const preloaded = this.ensureFootstepAudio();
    const src = '/assets/aistudio/mr_ng_footsteps_-_new_rightright_5b4ee191.wav';
    const now = Date.now();

    if (this.lastFootstepTime > 0 && now - this.lastFootstepTime < 700) {
      const delayMs = Math.round(350 + Math.random() * 200);
      const playbackRate = 0.96 + Math.random() * 0.08;
      const estimatedTotalMs =
        delayMs +
        this.getAudioDurationMs(preloaded, FOOTSTEP_FALLBACK_MS, playbackRate);
      callbacks?.onDurationKnown?.(estimatedTotalMs);
      this.lastFootstepTime = now + delayMs;
      const timerId = window.setTimeout(() => {
        this.footstepTimers.delete(timerId);
        this.playManagedFootstep(
          src,
          volume,
          playbackRate,
          FOOTSTEP_FALLBACK_MS,
          callbacks
        );
      }, delayMs);
      this.footstepTimers.set(timerId, callbacks?.onEnded);
      return estimatedTotalMs;
    }

    this.lastFootstepTime = now;
    const estimatedMs = this.getAudioDurationMs(preloaded, FOOTSTEP_FALLBACK_MS, 1);
    this.playManagedFootstep(src, volume, 1, FOOTSTEP_FALLBACK_MS, callbacks);
    return estimatedMs;
  }

  public playMrNgFootsteps(volume = 0.75, callbacks?: FootstepCallbacks): number {
    const preloaded = this.ensureMrNgFootstepAudio();
    const estimatedMs = this.getAudioDurationMs(
      preloaded,
      MR_NG_FOOTSTEP_FALLBACK_MS,
      1
    );
    this.playManagedFootstep(
      '/assets/aistudio/mr_ng_footsteps_-_mr_ng_footsteps_cf8552d5.wav',
      volume,
      1,
      MR_NG_FOOTSTEP_FALLBACK_MS,
      callbacks
    );
    return estimatedMs;
  }

  public playKeeleMove(callbacks?: FootstepCallbacks): number {
    const audio = this.ensureKeeleMoveAudio();
    if (!audio) {
      callbacks?.onEnded?.();
      return KEELE_FOOTSTEP_FALLBACK_MS;
    }

    this.keeleMoveCleanup?.();
    this.keeleMoveCleanup = null;

    const estimatedMs = this.getAudioDurationMs(
      audio,
      KEELE_FOOTSTEP_FALLBACK_MS,
      1
    );
    callbacks?.onDurationKnown?.(estimatedMs);

    let cleaned = false;
    const reportDuration = () => {
      if (cleaned) return;
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        callbacks?.onDurationKnown?.(Math.round(audio.duration * 1000));
      }
    };
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      audio.removeEventListener('loadedmetadata', reportDuration);
      audio.removeEventListener('ended', cleanup);
      audio.removeEventListener('error', cleanup);
      if (this.keeleMoveCleanup === cleanup) {
        this.keeleMoveCleanup = null;
      }
      callbacks?.onEnded?.();
    };

    this.keeleMoveCleanup = cleanup;
    audio.addEventListener('loadedmetadata', reportDuration);
    audio.addEventListener('ended', cleanup);
    audio.addEventListener('error', cleanup);

    try {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = this.isMuted ? 0 : 0.85;
      void audio.play().catch(() => {
        cleanup();
      });
    } catch {
      cleanup();
    }

    return estimatedMs;
  }

  public stopCheongStatic() {
    if (this.cheongStaticTimerId !== null) {
      window.clearTimeout(this.cheongStaticTimerId);
      this.cheongStaticTimerId = null;
    }
    this.cheongStaticEndsAt = null;
    this.cheongStaticRemainingMs = null;
    if (this.cheongStaticAudio) {
      try {
        this.cheongStaticAudio.pause();
        this.cheongStaticAudio.currentTime = 0;
      } catch {
        // ignore
      }
    }
  }

  public playCheongStatic(durationMs = 7000) {
    this.stopCheongStatic();
    const audio = this.ensureCheongStaticAudio();
    if (!audio) return;
    try {
      audio.currentTime = 0;
      audio.volume = this.isMuted ? 0 : 0.85;
      void audio.play().catch(() => {});
    } catch {
      // ignore autoplay restriction
    }
    this.cheongStaticEndsAt = Date.now() + durationMs;
    this.cheongStaticTimerId = window.setTimeout(() => {
      this.cheongStaticTimerId = null;
      this.cheongStaticEndsAt = null;
      this.stopCheongStatic();
    }, durationMs);
  }

  private ensureRandomAmbientAudio(index: number): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (index < 0 || index >= RANDOM_AMBIENT_SRCS.length) return null;
    let audio = this.randomAmbientAudios[index];
    if (!audio) {
      audio = new Audio(RANDOM_AMBIENT_SRCS[index]);
      audio.preload = 'auto';
      audio.loop = false;
      audio.volume = this.isMuted ? 0 : 0.78;
      audio.addEventListener('ended', () => {
        if (this.activeRandomAmbientIndex === index) {
          this.activeRandomAmbientIndex = null;
        }
      });
      audio.addEventListener('error', () => {
        if (this.activeRandomAmbientIndex === index) {
          this.activeRandomAmbientIndex = null;
        }
      });
      this.randomAmbientAudios[index] = audio;
    }
    return audio;
  }

  public preloadRandomAmbience() {
    for (let i = 0; i < RANDOM_AMBIENT_SRCS.length; i++) {
      this.ensureRandomAmbientAudio(i);
    }
  }

  public isRandomAmbientPlaying(): boolean {
    if (this.activeRandomAmbientIndex !== null) {
      const current = this.randomAmbientAudios[this.activeRandomAmbientIndex];
      if (current && !current.paused && !current.ended) {
        return true;
      }
    }
    return this.randomAmbientAudios.some(
      (audio) => audio !== null && !audio.paused && !audio.ended
    );
  }

  public playRandomAmbientClip(): boolean {
    if (this.intermissionPaused) return false;
    if (this.isRandomAmbientPlaying()) return false;

    const candidates: number[] = [];
    for (let i = 0; i < RANDOM_AMBIENT_SRCS.length; i++) {
      if (i !== this.lastRandomAmbientIndex) {
        candidates.push(i);
      }
    }
    if (candidates.length === 0) return false;

    const chosenIndex = candidates[Math.floor(Math.random() * candidates.length)];
    const audio = this.ensureRandomAmbientAudio(chosenIndex);
    if (!audio) return false;

    this.activeRandomAmbientIndex = chosenIndex;
    this.lastRandomAmbientIndex = chosenIndex;

    try {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = this.isMuted ? 0 : 0.78;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        void playPromise.catch(() => {
          if (this.activeRandomAmbientIndex === chosenIndex) {
            this.activeRandomAmbientIndex = null;
          }
        });
      }
      return true;
    } catch {
      if (this.activeRandomAmbientIndex === chosenIndex) {
        this.activeRandomAmbientIndex = null;
      }
      return false;
    }
  }

  public stopRandomAmbience() {
    this.activeRandomAmbientIndex = null;
    for (const audio of this.randomAmbientAudios) {
      if (!audio) continue;
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // ignore
      }
    }
  }

  public playFailedCheong() {
    const audio = this.ensureFailedCheongAudio();
    if (!audio) return;
    try {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = this.isMuted ? 0 : 0.9;
      void audio.play().catch(() => {});
    } catch {
      // ignore autoplay restriction
    }
  }

  public playDoorError() {
    const audio = this.ensureDoorErrorAudio();
    if (!audio) return;
    try {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = this.isMuted ? 0 : 0.9;
      void audio.play().catch(() => {});
    } catch {
      // ignore autoplay restriction
    }
  }

  public stopFuntimeAttack() {
    if (this.funtimeAttackCleanup) {
      const cleanup = this.funtimeAttackCleanup;
      this.funtimeAttackCleanup = null;
      cleanup();
    }
    for (const audio of [this.funtimeLeftAudio, this.funtimeRightAudio]) {
      if (!audio) continue;
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // ignore
      }
    }
  }

  public playFuntimeAttack(side: 'left' | 'right', onEnded: () => void): () => void {
    this.stopFuntimeAttack();
    const audio =
      side === 'left' ? this.ensureFuntimeLeftAudio() : this.ensureFuntimeRightAudio();
    if (!audio) {
      const fallback = window.setTimeout(onEnded, 4810);
      const cancel = () => window.clearTimeout(fallback);
      this.funtimeAttackCleanup = cancel;
      return cancel;
    }

    let settled = false;
    let fallbackId = 0;

    const cleanupListeners = () => {
      window.clearTimeout(fallbackId);
      audio.removeEventListener('ended', finish);
      audio.removeEventListener('error', onAudioError);
      audio.removeEventListener('loadedmetadata', scheduleFallback);
    };

    const finish = () => {
      if (settled) return;
      settled = true;
      cleanupListeners();
      if (this.funtimeAttackCleanup === cancel) {
        this.funtimeAttackCleanup = null;
      }
      if (this.intermissionPaused) {
        this.deferredFuntimeOnEnded = onEnded;
        return;
      }
      onEnded();
    };

    const scheduleFallback = () => {
      if (settled) return;
      window.clearTimeout(fallbackId);
      const ms =
        Number.isFinite(audio.duration) && audio.duration > 0
          ? Math.ceil(audio.duration * 1000) + 250
          : 5100;
      fallbackId = window.setTimeout(() => {
        if (this.intermissionPaused) {
          // Wait for natural ended event after audio resumes instead of expiring mid-cutscene
          fallbackId = 0;
          return;
        }
        finish();
      }, ms);
    };

    const onAudioError = () => {
      if (settled) return;
      window.clearTimeout(fallbackId);
      fallbackId = window.setTimeout(finish, 4810);
    };

    const cancel = () => {
      if (settled) return;
      settled = true;
      cleanupListeners();
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // ignore
      }
      if (this.funtimeAttackCleanup === cancel) {
        this.funtimeAttackCleanup = null;
      }
    };

    this.funtimeAttackCleanup = cancel;
    audio.addEventListener('ended', finish);
    audio.addEventListener('error', onAudioError);
    audio.addEventListener('loadedmetadata', scheduleFallback);
    scheduleFallback();

    try {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = this.isMuted ? 0 : 0.95;
      void audio.play().catch(() => {
        onAudioError();
      });
    } catch {
      onAudioError();
    }

    return cancel;
  }

  public playFuntimeTheme() {
    const audio = this.ensureFuntimeThemeAudio();
    if (!audio) return;
    try {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = this.isMuted ? 0 : 0.95;
      void audio.play().catch(() => {});
    } catch {
      // ignore autoplay restriction
    }
  }

  public stopFuntimeTheme() {
    if (!this.funtimeThemeAudio) return;
    try {
      this.funtimeThemeAudio.pause();
      this.funtimeThemeAudio.currentTime = 0;
    } catch {
      // ignore
    }
  }

  public playGlitchSfx() {
    const audio = this.ensureGlitchSfxAudio();
    if (!audio) return;
    try {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = this.isMuted ? 0 : 0.95;
      void audio.play().catch(() => {});
    } catch {
      // ignore autoplay restriction
    }
  }

  public stopGlitchSfx() {
    if (!this.glitchSfxAudio) return;
    try {
      this.glitchSfxAudio.pause();
      this.glitchSfxAudio.currentTime = 0;
    } catch {
      // ignore
    }
  }

  public startLightBuzz() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (this.lightBuzzOsc) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(60, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 240;
    filter.Q.value = 2.0;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.04);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);

    this.lightBuzzOsc = osc;
    this.lightBuzzGain = gain;
  }

  public stopLightBuzz() {
    if (this.lightBuzzOsc && this.ctx) {
      try {
        this.lightBuzzOsc.stop();
        this.lightBuzzOsc.disconnect();
      } catch {
        // ignore
      }
      this.lightBuzzOsc = null;
    }
    if (this.lightBuzzGain) {
      try {
        this.lightBuzzGain.disconnect();
      } catch {
        // ignore
      }
      this.lightBuzzGain = null;
    }
  }

  public playCameraFlip(_opening: boolean) {
    const audio = this.ensureCameraOpenAudio();
    if (!audio) return;
    try {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = this.isMuted ? 0 : 0.85;
      void audio.play().catch(() => {});
    } catch {
      // ignore autoplay restriction
    }
  }

  public preloadCameraSwitch() {
    this.ensureCameraBlipAudio();
  }

  public playCameraSwitch() {
    const audio = this.ensureCameraBlipAudio();
    if (!audio) return;
    try {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = this.isMuted ? 0 : 0.85;
      void audio.play().catch(() => {});
    } catch {
      // ignore autoplay restriction
    }
  }

  public playWindowScare() {
    const audio = this.ensureWindowScareAudio();
    if (!audio) return;
    try {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = this.isMuted ? 0 : 0.9;
      void audio.play().catch(() => {});
    } catch {
      // ignore autoplay restriction
    }
  }

  public playDoorKnock() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    [0, 0.18].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(110, now + offset);
      osc.frequency.exponentialRampToValueAtTime(38, now + offset + 0.12);
      gain.gain.setValueAtTime(0.32, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.15);
    });
  }

  public playPowerOutage() {
    const audio = this.ensurePowerOutageAudio();
    if (!audio) return;
    try {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = this.isMuted ? 0 : 0.85;
      void audio.play().catch(() => {});
    } catch {
      // ignore autoplay restriction
    }
  }

  public playJumpscare(attacker?: JumpscareId, isNight6?: boolean) {
    if (this.powerOutageAudio) {
      try {
        this.powerOutageAudio.pause();
        this.powerOutageAudio.currentTime = 0;
      } catch {
        // ignore
      }
    }
    this.stopJumpscare();
    const audio = this.getJumpscareAudioFor(attacker, isNight6);
    if (!audio) return;
    this.activeJumpscareAudio = audio;
    try {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = this.isMuted
        ? 0
        : this.isWitheredNight6Attacker(attacker, isNight6)
          ? 0.92
          : 0.9;
      void audio.play().catch(() => {});
    } catch {
      // ignore autoplay restriction
    }
  }

  public stopJumpscare() {
    for (const audio of [
      this.jumpscareAudio,
      this.duoJumpscareAudio,
      this.ngJumpscareAudio,
      this.keeleJumpscareAudio,
      this.whiteTaiJumpscareAudio,
      this.funtimeNgJumpscareAudio,
      this.witheredJumpscareAudio,
    ]) {
      if (!audio) continue;
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // ignore
      }
    }
    this.activeJumpscareAudio = null;
  }

  public playStaticBurst(durationSec = 1.5) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 1800;
    bandpass.Q.value = 0.65;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.setValueAtTime(0.22, Math.max(now, now + durationSec - 0.08));
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    source.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(this.masterGain);
    source.start(now);
    source.stop(now + durationSec);
  }

  public subscribeJumpscareEnd(
    onEnded: () => void,
    attacker?: JumpscareId,
    isNight6?: boolean
  ): () => void {
    const defaultMs = this.getJumpscareDefaultMs(attacker, isNight6);
    const audio = attacker
      ? this.getJumpscareAudioFor(attacker, isNight6)
      : (this.activeJumpscareAudio ?? this.ensureJumpscareAudio());
    if (!audio) {
      const fallback = window.setTimeout(onEnded, defaultMs);
      return () => window.clearTimeout(fallback);
    }

    let settled = false;
    let fallbackId = 0;

    const cleanup = () => {
      window.clearTimeout(fallbackId);
      audio.removeEventListener('ended', finish);
      audio.removeEventListener('error', onAudioError);
      audio.removeEventListener('loadedmetadata', scheduleFallback);
    };

    const finish = () => {
      if (settled) return;
      settled = true;
      cleanup();
      onEnded();
    };

    const scheduleFallback = () => {
      if (settled) return;
      window.clearTimeout(fallbackId);
      const fallbackMs =
        Number.isFinite(audio.duration) && audio.duration > 0
          ? Math.ceil(audio.duration * 1000) + 200
          : defaultMs + 200;
      fallbackId = window.setTimeout(finish, fallbackMs);
    };

    const onAudioError = () => {
      if (settled) return;
      window.clearTimeout(fallbackId);
      fallbackId = window.setTimeout(finish, defaultMs);
    };

    if (audio.ended && audio.currentTime > 0) {
      finish();
      return () => {};
    }

    audio.addEventListener('ended', finish);
    audio.addEventListener('error', onAudioError);
    audio.addEventListener('loadedmetadata', scheduleFallback);
    scheduleFallback();

    return () => {
      settled = true;
      cleanup();
    };
  }

  public playSixAM() {
    const audio = this.ensureSixAmAudio();
    if (!audio) return;
    try {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = this.isMuted ? 0 : 0.85;
      void audio.play().catch(() => {});
    } catch {
      // ignore autoplay restriction
    }
  }

  public playNightIntro() {
    this.ensureNightAmbienceAudio();
    const audio = this.ensureNightIntroAudio();
    if (!audio) return;
    try {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = this.isMuted ? 0 : 0.85;
      void audio.play().catch(() => {});
    } catch {
      // ignore autoplay restriction
    }
  }

  private getNightCallAudio(night: number): HTMLAudioElement | null {
    if (night === 1) return this.ensureNight1CallAudio();
    if (night === 2) return this.ensureNight2CallAudio();
    if (night === 3) return this.ensureNight3CallAudio();
    if (night === 4) return this.ensureNight4CallAudio();
    return null;
  }

  public setCallMuted(muted: boolean) {
    for (const audio of [
      this.night1CallAudio,
      this.night2CallAudio,
      this.night3CallAudio,
      this.night4CallAudio,
    ]) {
      if (audio) {
        audio.muted = muted;
      }
    }
  }

  public playNightCall(night: number): boolean {
    const audio = this.getNightCallAudio(night);
    if (!audio) return false;
    this.setCallMuted(false);
    try {
      audio.pause();
      audio.currentTime = 0;
      audio.muted = false;
      audio.volume = this.isMuted ? 0 : 0.9;
      void audio.play().catch(() => {});
    } catch {
      // ignore autoplay restriction
    }
    return true;
  }

  public subscribeNightCallEnd(night: number, onEnded: () => void): () => void {
    const audio = this.getNightCallAudio(night);
    if (!audio) {
      return () => {};
    }

    let settled = false;

    const cleanup = () => {
      audio.removeEventListener('ended', finish);
      audio.removeEventListener('error', finish);
    };

    const finish = () => {
      if (settled) return;
      settled = true;
      cleanup();
      onEnded();
    };

    if (audio.ended && audio.currentTime > 0) {
      finish();
      return () => {};
    }

    audio.addEventListener('ended', finish);
    audio.addEventListener('error', finish);

    return () => {
      settled = true;
      cleanup();
    };
  }

  public playNight1Call() {
    this.playNightCall(1);
  }

  public playNight2Call() {
    this.playNightCall(2);
  }

  public playNight3Call() {
    this.playNightCall(3);
  }

  public playNight4Call() {
    this.playNightCall(4);
  }

  public playXorSound() {
    const audio = this.ensureXorAudio();
    if (!audio) return;
    try {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = this.isMuted ? 0 : 0.9;
      void audio.play().catch(() => {});
    } catch {
      // ignore autoplay restriction
    }
  }

  public stopXorSound() {
    if (!this.xorAudio) return;
    try {
      this.xorAudio.pause();
      this.xorAudio.currentTime = 0;
    } catch {
      // ignore
    }
  }

  public playSlipClick() {
    this.playCameraSwitch();
  }

  public playDemerit() {
    const audio = this.ensureDemeritAudio();
    if (!audio) return;
    try {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = this.isMuted ? 0 : 0.9;
      void audio.play().catch(() => {});
    } catch {
      // ignore autoplay restriction
    }
  }

  public subscribeNightIntroEnd(onEnded: () => void): () => void {
    const audio = this.ensureNightIntroAudio();
    if (!audio) {
      const fallback = window.setTimeout(onEnded, 3200);
      return () => window.clearTimeout(fallback);
    }

    let settled = false;
    let fallbackId = 0;

    const cleanup = () => {
      window.clearTimeout(fallbackId);
      audio.removeEventListener('ended', finish);
      audio.removeEventListener('error', onAudioError);
      audio.removeEventListener('loadedmetadata', scheduleFallback);
    };

    const finish = () => {
      if (settled) return;
      settled = true;
      cleanup();
      onEnded();
    };

    const scheduleFallback = () => {
      if (settled) return;
      window.clearTimeout(fallbackId);
      const fallbackMs =
        Number.isFinite(audio.duration) && audio.duration > 0
          ? Math.ceil(audio.duration * 1000) + 450
          : 5500;
      fallbackId = window.setTimeout(finish, fallbackMs);
    };

    const onAudioError = () => {
      if (settled) return;
      window.clearTimeout(fallbackId);
      fallbackId = window.setTimeout(finish, 3000);
    };

    if (audio.ended && audio.currentTime > 0) {
      finish();
      return () => {};
    }

    audio.addEventListener('ended', finish);
    audio.addEventListener('error', onAudioError);
    audio.addEventListener('loadedmetadata', scheduleFallback);
    scheduleFallback();

    return () => {
      settled = true;
      cleanup();
    };
  }

  public playHonk() {
    const audio = this.ensurePosterAudio();
    if (!audio) return;
    try {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = this.isMuted ? 0 : 0.9;
      void audio.play().catch(() => {});
    } catch {
      // ignore autoplay restriction
    }
  }

  public playGameOverMusic() {
    const audio = this.ensureGameOverAudio();
    if (!audio) return;
    try {
      audio.pause();
      audio.currentTime = 0;
      audio.loop = true;
      audio.volume = this.isMuted ? 0 : 0.85;
      void audio.play().catch(() => {});
    } catch {
      // ignore autoplay restriction
    }
  }

  public stopGameOverMusic() {
    if (!this.gameOverAudio) return;
    try {
      this.gameOverAudio.pause();
      this.gameOverAudio.currentTime = 0;
    } catch {
      // ignore
    }
  }

  public preloadItsMeSound() {
    this.ensureItsMeAudio();
  }

  public playItsMeSound() {
    const audio = this.ensureItsMeAudio();
    if (!audio) return;
    try {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = this.isMuted ? 0 : 0.95;
      void audio.play().catch(() => {});
    } catch {
      // ignore autoplay restriction
    }
  }

  public stopItsMeSound() {
    if (!this.itsMeAudio) return;
    try {
      this.itsMeAudio.pause();
      this.itsMeAudio.currentTime = 0;
    } catch {
      // ignore
    }
  }

  public preloadForFunCutsceneAudio() {
    this.ensureForFunBreathingAudio();
    this.ensureForFunSpringtrapAudio();
  }

  public playForFunCutsceneAudio() {
    const breathing = this.ensureForFunBreathingAudio();
    const springtrap = this.ensureForFunSpringtrapAudio();
    for (const audio of [breathing, springtrap]) {
      if (!audio) continue;
      try {
        audio.pause();
        audio.currentTime = 0;
        audio.volume = this.isMuted ? 0 : 0.95;
        void audio.play().catch(() => {});
      } catch {
        // ignore autoplay restriction
      }
    }
  }

  public stopForFunCutsceneAudio() {
    for (const audio of [this.forFunBreathingAudio, this.forFunSpringtrapAudio]) {
      if (!audio) continue;
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // ignore
      }
    }
  }

  public preloadGameOverBreathing() {
    this.ensureGameOverBreathingAudio();
    void this.ensureGameOverBreathingBytes();
  }

  public unlockAudioContext() {
    this.ensureContext();
    void this.ensureGameOverBreathingBytes();
  }

  public playGameOverBreathing() {
    this.stopGameOverBreathing();
    const token = ++this.gameOverBreathingToken;

    const playHtmlFallback = () => {
      if (token !== this.gameOverBreathingToken) return;
      const audio = this.ensureGameOverBreathingAudio();
      if (!audio) return;
      try {
        audio.pause();
        audio.currentTime = 0;
        audio.volume = this.isMuted ? 0 : 0.95;
        void audio.play().catch(() => {});
      } catch {
        // ignore autoplay restriction
      }
    };

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) {
      playHtmlFallback();
      return;
    }

    const startBuffer = (buffer: AudioBuffer) => {
      if (token !== this.gameOverBreathingToken || !this.ctx || !this.masterGain) {
        return;
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = false;
      const gain = this.ctx.createGain();
      gain.gain.value = 1.0;
      source.connect(gain);
      gain.connect(this.masterGain);
      source.onended = () => {
        if (this.gameOverBreathingSource === source) {
          this.gameOverBreathingSource = null;
        }
        try {
          source.disconnect();
          gain.disconnect();
        } catch {
          // ignore
        }
      };
      this.gameOverBreathingSource = source;
      source.start(0);
    };

    if (this.gameOverBreathingBuffer) {
      startBuffer(this.gameOverBreathingBuffer);
      return;
    }

    void this.ensureGameOverBreathingBytes()
      .then((raw) => {
        if (!raw || token !== this.gameOverBreathingToken) return null;
        // Slice a copy so decodeAudioData never detaches the cached buffer
        return ctx.decodeAudioData(raw.slice(0));
      })
      .then((decoded) => {
        if (!decoded) {
          playHtmlFallback();
          return;
        }
        this.gameOverBreathingBuffer = decoded;
        startBuffer(decoded);
      })
      .catch(() => {
        playHtmlFallback();
      });
  }

  public stopGameOverBreathing() {
    this.gameOverBreathingToken += 1;
    if (this.gameOverBreathingSource) {
      const src = this.gameOverBreathingSource;
      this.gameOverBreathingSource = null;
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {
        // ignore if already stopped
      }
    }
    if (!this.gameOverBreathingAudio) return;
    try {
      this.gameOverBreathingAudio.pause();
      this.gameOverBreathingAudio.currentTime = 0;
    } catch {
      // ignore
    }
  }

  public pauseForIntermission() {
    if (this.intermissionPaused) return;
    this.intermissionPaused = true;
    this.pausedForIntermission.clear();

    const candidates: Array<HTMLAudioElement | null> = [
      this.nightAmbienceAudio,
      this.night1CallAudio,
      this.night2CallAudio,
      this.night3CallAudio,
      this.night4CallAudio,
      this.cameraOpenAudio,
      this.cameraBlipAudio,
      this.doorSlamAudio,
      this.windowScareAudio,
      this.footstepAudio,
      this.mrNgFootstepAudio,
      this.keeleMoveAudio,
      this.funtimeLeftAudio,
      this.funtimeRightAudio,
      this.funtimeThemeAudio,
      this.glitchSfxAudio,
      this.xorAudio,
      this.demeritAudio,
      this.posterAudio,
      this.cheongStaticAudio,
      this.failedCheongAudio,
      this.doorErrorAudio,
      this.itsMeAudio,
      ...this.randomAmbientAudios,
      ...Array.from(this.activeFootstepAudios.keys()),
    ];

    for (const audio of candidates) {
      if (!audio || audio.paused || audio.ended) continue;
      this.pausedForIntermission.add(audio);
      try {
        audio.pause();
      } catch {
        // ignore
      }
    }

    if (this.cheongStaticTimerId !== null && this.cheongStaticEndsAt !== null) {
      window.clearTimeout(this.cheongStaticTimerId);
      this.cheongStaticTimerId = null;
      this.cheongStaticRemainingMs = Math.max(0, this.cheongStaticEndsAt - Date.now());
      this.cheongStaticEndsAt = null;
    }

    if (this.ctx && this.ctx.state === 'running') {
      this.wasCtxRunningBeforeIntermission = true;
      void this.ctx.suspend().catch(() => {});
    } else {
      this.wasCtxRunningBeforeIntermission = false;
    }
  }

  public resumeAfterIntermission() {
    if (!this.intermissionPaused) return;
    this.intermissionPaused = false;

    if (this.wasCtxRunningBeforeIntermission && this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    this.wasCtxRunningBeforeIntermission = false;

    if (this.cheongStaticRemainingMs !== null) {
      const remaining = this.cheongStaticRemainingMs;
      this.cheongStaticRemainingMs = null;
      if (remaining > 0) {
        this.cheongStaticEndsAt = Date.now() + remaining;
        this.cheongStaticTimerId = window.setTimeout(() => {
          this.cheongStaticTimerId = null;
          this.cheongStaticEndsAt = null;
          this.stopCheongStatic();
        }, remaining);
      } else {
        this.stopCheongStatic();
      }
    }

    const toResume = Array.from(this.pausedForIntermission);
    this.pausedForIntermission.clear();
    for (const audio of toResume) {
      if (audio.ended) continue;
      try {
        void audio.play().catch(() => {});
      } catch {
        // ignore
      }
    }

    if (this.deferredFuntimeOnEnded) {
      const cb = this.deferredFuntimeOnEnded;
      this.deferredFuntimeOnEnded = null;
      cb();
    }
  }
}

export const soundEngine = new SoundEngine();
