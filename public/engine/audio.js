// Tiny WebAudio beeps, no audio files. Sounds are described in config.js:
//   star: { freq: 880, to: 1320, dur: 0.12, type: 'square', vol: 0.08 }
// Call unlock() from a user gesture (main.js does this on the first input).
export function createAudio({ sounds = {}, storage }) {
  let ctx = null;
  let muted = storage?.get('muted', false) ?? false;

  function unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!ctx && AC) ctx = new AC();
    ctx?.resume?.();
  }

  function beep({ freq = 440, to = freq, dur = 0.1, type = 'square', vol = 0.08 }) {
    if (!ctx || muted || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  return {
    unlock,
    beep,
    play: (name) => sounds[name] && beep(sounds[name]),
    toggleMute() { muted = !muted; storage?.set('muted', muted); },
    get muted() { return muted; },
  };
}
