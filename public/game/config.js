// Everything you are likely to tweak, in one place.
export const config = {
  title: 'Dodge and Catch',
  width: 480, // game units; the engine scales this to the screen
  height: 640,
  step: 1 / 60,
  storageKey: 'dodge-and-catch', // change this for a new game so scores do not mix
  font: 'system-ui, sans-serif',

  player: { w: 64, h: 18, speed: 340, lives: 3, hitPause: 1.2 },
  blocks: { size: [26, 54], speed: 150, speedGain: 4, spawnEvery: 0.85, spawnMin: 0.28, spawnGain: 0.012 },
  stars: { radius: 13, speed: 130, spawnEvery: 1.6, points: 10 },

  // Sound effects: play with game.audio.play('name').
  sounds: {
    start: { freq: 440, to: 880, dur: 0.15, type: 'square' },
    star: { freq: 880, to: 1320, dur: 0.12, type: 'square' },
    hit: { freq: 220, to: 60, dur: 0.3, type: 'sawtooth', vol: 0.1 },
    over: { freq: 330, to: 80, dur: 0.6, type: 'triangle', vol: 0.12 },
    pause: { freq: 520, to: 400, dur: 0.08, type: 'sine' },
  },
};

// Action name -> keyboard codes (event.code) and gamepad button numbers (standard layout).
// Change these to remap; add a new action here to use it with input.action('name').
export const bindings = {
  keys: {
    left: ['ArrowLeft', 'KeyA'],
    right: ['ArrowRight', 'KeyD'],
    up: ['ArrowUp', 'KeyW'],
    down: ['ArrowDown', 'KeyS'],
    action: ['Space', 'Enter'],
    pause: ['KeyP', 'Escape'],
    restart: ['KeyR'],
    mute: ['KeyM'],
  },
  pad: {
    left: [14],
    right: [15],
    up: [12],
    down: [13],
    action: [0],
    pause: [9],
    restart: [3],
  },
};

const light = { bg: '#e9edf7', ink: '#1d2433', dim: '#6a7490', player: '#3b6cf6', block: '#e2566a', star: '#f2a900', panel: 'rgb(255 255 255 / 0.85)' };
const dark = { bg: '#141a2a', ink: '#e8ecf5', dim: '#8c97b5', player: '#7ea0ff', block: '#ff6b81', star: '#ffc83d', panel: 'rgb(12 15 23 / 0.8)' };

// Current colours; follows the system light/dark setting.
const query = window.matchMedia('(prefers-color-scheme: dark)');
export const colors = () => (query.matches ? dark : light);
