// Synthesized sound effects, no audio files. The ready-made ones are in SOUNDS below; config.js can add or
// replace any of them. A sound is one note or a list of notes:
//   pickup: [{ freq: 988, dur: 0.07 }, { freq: 1319, dur: 0.2, at: 0.06 }]
// Note fields: wave ('triangle' | 'sine' | 'square' | 'sawtooth' | 'noise'), freq, to (slide to this pitch),
// dur (seconds), vol (0..1), at (start delay in seconds). For noise, freq and to set how bright the hiss is.
// Call unlock() from a user gesture (the engine does this on the first input).
const SOUNDS = {
  select: { freq: 660, to: 990, dur: 0.09 },
  start: [{ freq: 392, dur: 0.09 }, { freq: 523, dur: 0.09, at: 0.08 }, { freq: 784, dur: 0.2, at: 0.16 }],
  pause: { wave: 'sine', freq: 520, to: 390, dur: 0.1 },
  hurt: [{ wave: 'noise', freq: 1800, to: 120, dur: 0.28, vol: 0.8 }, { wave: 'sawtooth', freq: 180, to: 50, dur: 0.3, vol: 0.35 }],
  lose: [{ freq: 523, dur: 0.16 }, { freq: 415, dur: 0.16, at: 0.15 }, { freq: 330, dur: 0.16, at: 0.3 }, { freq: 196, to: 98, dur: 0.6, at: 0.45 }],
  win: [{ freq: 523, dur: 0.1 }, { freq: 659, dur: 0.1, at: 0.09 }, { freq: 784, dur: 0.1, at: 0.18 }, { freq: 1047, dur: 0.35, at: 0.27 }],
  best: [{ freq: 784, dur: 0.1 }, { freq: 988, dur: 0.1, at: 0.09 }, { freq: 1175, dur: 0.1, at: 0.18 }, { freq: 1568, dur: 0.35, at: 0.27 }],
  level: [{ freq: 523, dur: 0.08 }, { freq: 784, dur: 0.08, at: 0.07 }, { freq: 1047, dur: 0.2, at: 0.14 }],
  shoot: { wave: 'square', freq: 880, to: 220, dur: 0.12, vol: 0.16 },
  boom: [{ wave: 'noise', freq: 1400, to: 80, dur: 0.35, vol: 0.8 }, { wave: 'sine', freq: 120, to: 40, dur: 0.3, vol: 0.6 }],
  pickup: [{ freq: 988, dur: 0.07 }, { freq: 1319, dur: 0.22, at: 0.06 }],
  bounce: { wave: 'square', freq: 330, to: 440, dur: 0.06, vol: 0.2 },
  jump: { wave: 'square', freq: 300, to: 620, dur: 0.14, vol: 0.22 },
  blip: { wave: 'square', freq: 520, dur: 0.05, vol: 0.18 },
  power: [{ freq: 392, to: 784, dur: 0.25 }, { freq: 784, to: 1568, dur: 0.25, at: 0.12, vol: 0.3 }],
  tick: { wave: 'sine', freq: 1200, dur: 0.03, vol: 0.2 },
};

export function createAudio({ sounds: extra = {}, storage, volume = 0.5 }) {
  const sounds = { ...SOUNDS, ...extra };
  let ctx = null;
  let master = null;
  let hiss = null;
  let muted = storage?.get('muted', false) ?? false;

  function unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!ctx && AC) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = volume;
      master.connect(ctx.destination);
      hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    ctx?.resume?.();
  }

  function note({ wave = 'triangle', freq = 440, to = freq, dur = 0.1, vol = 0.5, at = 0 }, pitch = 1) {
    const t = ctx.currentTime + at + 0.005;
    const gain = ctx.createGain();
    // A very short fade in avoids clicks.
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let source;
    let pitched;
    if (wave === 'noise') {
      source = ctx.createBufferSource();
      source.buffer = hiss;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      pitched = filter.frequency;
      source.connect(filter).connect(gain);
    } else {
      source = ctx.createOscillator();
      source.type = wave;
      pitched = source.frequency;
      source.connect(gain);
    }
    pitched.setValueAtTime(freq * pitch, t);
    pitched.exponentialRampToValueAtTime(Math.max(to * pitch, 1), t + dur);
    gain.connect(master);
    source.start(t);
    source.stop(t + dur + 0.02);
  }

  return {
    unlock,
    // pitch above 1 plays it higher.
    play(name, pitch = 1) {
      if (!sounds[name] || !ctx || muted || ctx.state !== 'running') return;
      [].concat(sounds[name]).forEach((n) => note(n, pitch));
    },
    toggleMute() {
      muted = !muted;
      storage?.set('muted', muted);
      return muted;
    },
    get muted() { return muted; },
  };
}
