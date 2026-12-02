// NOVA SALVAGE — audio.js
// One job: every sound the game makes, synthesized live with WebAudio.
// No audio files are shipped; each effect is a tiny oscillator/noise recipe.

export function createSoundBank() {
  let context = null;
  let muted = false;

  function ensureContext() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone(freqStart, freqEnd, duration, type, gainValue) {
    if (muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + duration);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function noiseBurst(duration, gainValue) {
    if (muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = gainValue;
    source.connect(gain).connect(ctx.destination);
    source.start();
  }

  return {
    unlock() {
      ensureContext();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    shoot() {
      tone(880, 320, 0.09, 'square', 0.05);
    },
    hit() {
      noiseBurst(0.12, 0.12);
      tone(220, 60, 0.14, 'sawtooth', 0.08);
    },
    graze() {
      tone(1320, 1760, 0.07, 'sine', 0.06);
    },
    pickup() {
      tone(660, 990, 0.1, 'sine', 0.09);
      tone(990, 1320, 0.12, 'sine', 0.07);
    },
    hurt() {
      noiseBurst(0.3, 0.2);
      tone(160, 40, 0.35, 'sawtooth', 0.14);
    },
    waveClear() {
      tone(523, 523, 0.12, 'triangle', 0.1);
      tone(659, 659, 0.12, 'triangle', 0.1);
      tone(784, 784, 0.2, 'triangle', 0.12);
    },
    gameOver() {
      tone(392, 392, 0.25, 'triangle', 0.1);
      tone(311, 311, 0.25, 'triangle', 0.1);
      tone(233, 180, 0.5, 'triangle', 0.1);
    },
  };
}
