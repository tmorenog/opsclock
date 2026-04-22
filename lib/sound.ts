let audio: HTMLAudioElement | null = null;

function getAudio(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  if (!audio) {
    audio = new Audio("/bell.wav");
    audio.preload = "auto";
  }
  return audio;
}

export function primeSound(): void {
  const a = getAudio();
  if (!a) return;
  a.muted = true;
  a.play()
    .then(() => {
      a.pause();
      a.currentTime = 0;
      a.muted = false;
    })
    .catch(() => {
      a.muted = false;
    });
}

export function playBell(): void {
  const a = getAudio();
  if (!a) return;
  try {
    a.currentTime = 0;
  } catch {}
  a.play().catch(() => {});
}
