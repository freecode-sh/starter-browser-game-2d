// Synthesized sound effects, no audio files. Sounds are described in config.js as one note or a list of notes:
//   collect: [{ freq: 988, dur: 0.07 }, { freq: 1319, dur: 0.2, at: 0.06 }]
// Note fields: wave ('triangle' | 'sine' | 'square' | 'sawtooth' | 'noise'), freq, to (slide to this pitch),
// dur (seconds), vol (0..1), at (start delay in seconds). For noise, freq and to set how bright the hiss is.
// Call unlock() from a user gesture (main.js does this on the first input).
export function createAudio({ sounds = {}, storage, volume = 0.5 }) {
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
    // game.audio.play('collect')  or  game.audio.play('collect', { pitch: 1.2 }) to play it higher.
    play(name, { pitch = 1 } = {}) {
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
