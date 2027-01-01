let ctx: AudioContext | null = null;

function getContext(): AudioContext | null {
  try {
    if (!ctx) {
      const Ctor = window.AudioContext ?? (window as any).webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/**
 * Мягкий чистый колокольный звон через Web Audio API (без внешних файлов):
 * два синусоидальных обертона с плавным затуханием.
 */
export function playScanChime(): void {
  const audio = getContext();
  if (!audio) return;
  const now = audio.currentTime;
  const partials: Array<{ freq: number; gain: number; decay: number }> = [
    { freq: 880, gain: 0.16, decay: 1.2 },
    { freq: 1318.5, gain: 0.07, decay: 0.8 },
  ];
  for (const { freq, gain, decay } of partials) {
    const osc = audio.createOscillator();
    const env = audio.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(gain, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, now + decay);
    osc.connect(env);
    env.connect(audio.destination);
    osc.start(now);
    osc.stop(now + decay + 0.05);
  }
}
