const TITLE_THEME_SRC = '/assets/aistudio/FNAF_4_Main_Menu_Theme_a85c7a67.mp3';

let sharedTitleAudio: HTMLAudioElement | null = null;
let unlockedByGesture = false;

export function getTitleAudio(): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  if (!sharedTitleAudio) {
    const audio = new Audio(TITLE_THEME_SRC);
    audio.loop = true;
    audio.preload = 'auto';
    try {
      audio.load();
    } catch {
      // ignore
    }
    sharedTitleAudio = audio;
  }
  return sharedTitleAudio;
}

/**
 * Preload the title theme immediately at app boot and silently unlock the
 * HTMLAudioElement if the player interacts during the startup warning screen.
 */
export function preloadAndPrimeTitleAudio(): () => void {
  const audio = getTitleAudio();
  if (!audio || typeof window === 'undefined') return () => {};

  const unlockSilently = () => {
    if (unlockedByGesture) {
      cleanup();
      return;
    }
    const prevMuted = audio.muted;
    const prevVol = audio.volume;
    audio.muted = true;
    audio.volume = 0;
    audio
      .play()
      .then(() => {
        unlockedByGesture = true;
        audio.pause();
        audio.currentTime = 0;
        audio.muted = prevMuted;
        audio.volume = prevVol;
        cleanup();
      })
      .catch(() => {
        audio.muted = prevMuted;
        audio.volume = prevVol;
      });
  };

  const cleanup = () => {
    window.removeEventListener('pointerdown', unlockSilently, true);
    window.removeEventListener('keydown', unlockSilently, true);
    window.removeEventListener('touchstart', unlockSilently, true);
  };

  if (!unlockedByGesture) {
    window.addEventListener('pointerdown', unlockSilently, { capture: true, passive: true });
    window.addEventListener('keydown', unlockSilently, { capture: true, passive: true });
    window.addEventListener('touchstart', unlockSilently, { capture: true, passive: true });
  }

  return cleanup;
}
