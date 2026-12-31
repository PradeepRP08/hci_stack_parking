let sharedAudioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) sharedAudioCtx = new Ctx();
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playChime(kind, enabled = true) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const playTone = (freq, startOffset, duration, type = 'sine', peak = 0.07) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + startOffset);
    gain.gain.setValueAtTime(0.0001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(peak, now + startOffset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.02);
  };

  if (kind === 'success') {
    playTone(587.33, 0, 0.14, 'triangle', 0.08);
    playTone(880, 0.11, 0.24, 'triangle', 0.07);
  } else if (kind === 'motion') {
    playTone(260, 0, 0.18, 'sine', 0.05);
    playTone(330, 0.12, 0.2, 'sine', 0.05);
  } else if (kind === 'warning') {
    playTone(320, 0, 0.16, 'sawtooth', 0.045);
    playTone(260, 0.18, 0.18, 'sawtooth', 0.045);
  } else if (kind === 'alarm') {
    playTone(520, 0, 0.18, 'square', 0.055);
    playTone(380, 0.2, 0.22, 'square', 0.055);
    playTone(520, 0.44, 0.24, 'square', 0.055);
  }
}

export function speakCue(text, enabled = true) {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.02;
    utterance.pitch = 1.0;
    utterance.volume = 0.85;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis restrictions silently
  }
}
