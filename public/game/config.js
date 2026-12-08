// Everything you are likely to tweak, in one place: name, palette, speeds, juice, sounds, controls.
export const config = {
  title: 'Dodge and Catch',
  tagline: 'Dodge the grumps. Catch the stars.',
  width: 480, // game units; the engine scales this to the screen
  height: 640,
  step: 1 / 60,
  storageKey: 'dodge-and-catch', // change this for a new game so scores do not mix
  // Rounded system fonts where available; no font files.
  font: 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif',

  // Which palette (see `palettes` below) to use when the system is in light or dark mode.
  // Use the same name twice to keep one look always.
  theme: { light: 'day', dark: 'night' },

  ground: 84, // height of the ground strip
  player: { w: 50, h: 44, speed: 340, jump: 560, gravity: 1700, lives: 3, safeTime: 1.2 },
  blocks: { size: [30, 56], speed: 150, speedGain: 4, spawnEvery: 0.85, spawnMin: 0.28, spawnGain: 0.012 },
  stars: { radius: 15, speed: 130, spawnEvery: 1.6, points: 10, comboMax: 5 },

  // Game feel. Turn these down for a calmer game, up for a punchier one.
  juice: { shake: 10, shakeTime: 0.35, hitPause: 0.09, deathPause: 0.25, flash: 0.35 },
  backdrop: { specks: 36, drift: [-6, 14], ridges: 2 },
  wipeTime: 0.5, // scene transition, seconds
  volume: 0.5,

  // Sound effects: play with game.audio.play('name'). One note or a list of notes; fields are explained in engine/audio.js.
  sounds: {
    select: { freq: 660, to: 990, dur: 0.09 },
    start: [{ freq: 392, dur: 0.09 }, { freq: 523, dur: 0.09, at: 0.08 }, { freq: 784, dur: 0.2, at: 0.16 }],
    jump: { wave: 'square', freq: 300, to: 620, dur: 0.14, vol: 0.22 },
    collect: [{ freq: 988, dur: 0.07 }, { freq: 1319, dur: 0.22, at: 0.06 }],
    hit: [{ wave: 'noise', freq: 1800, to: 120, dur: 0.28, vol: 0.8 }, { wave: 'sawtooth', freq: 180, to: 50, dur: 0.3, vol: 0.35 }],
    over: [{ freq: 523, dur: 0.16 }, { freq: 415, dur: 0.16, at: 0.15 }, { freq: 330, dur: 0.16, at: 0.3 }, { freq: 196, to: 98, dur: 0.6, at: 0.45 }],
    best: [{ freq: 523, dur: 0.1 }, { freq: 659, dur: 0.1, at: 0.09 }, { freq: 784, dur: 0.1, at: 0.18 }, { freq: 1047, dur: 0.35, at: 0.27 }],
    pause: { wave: 'sine', freq: 520, to: 390, dur: 0.1 },
  },
};

// Named palettes. Every colour in the game comes from the active one, so editing a value (or adding a
// palette and naming it in `theme` above) re-skins the whole game. Shading and outlines are derived automatically.
export const palettes = {
  day: {
    skyTop: '#79c4f2', // top of the sky
    skyBottom: '#fdeccf', // sky at the horizon
    glow: '#fffbe3', // sun or moon
    speck: '#ffffff', // drifting dots
    far: '#a5dcc1', // distant hills
    near: '#6dc49b', // closer hills
    ground: '#48a57b',
    ink: '#14304a', // text drawn straight on the sky
    outline: '#14304a', // outline of HUD text and the title; also the scene wipe
    panel: '#ffffff', // cards (pause, game over)
    panelInk: '#14304a', // text on cards
    player: '#3d7bff',
    enemy: '#f0506e', // also the hearts
    pickup: '#ffc233',
    accent: '#ffc233', // buttons and highlights
  },
  night: {
    skyTop: '#0c1830', skyBottom: '#1d4f63', glow: '#fff3c4', speck: '#ffffff', far: '#1f5568', near: '#17404f', ground: '#102f3c',
    ink: '#eef6fa', outline: '#071018', panel: '#132b3c', panelInk: '#eef6fa',
    player: '#5cc8ff', enemy: '#ff5d73', pickup: '#ffd23f', accent: '#ffd23f',
  },
  arcade: {
    skyTop: '#0a0a14', skyBottom: '#161a33', glow: '#2e3566', speck: '#7df9ff', far: '#1b2550', near: '#131a3c', ground: '#0c1128',
    ink: '#f4f6ff', outline: '#04040a', panel: '#151936', panelInk: '#f4f6ff',
    player: '#5cff8f', enemy: '#ff4d6d', pickup: '#fff275', accent: '#7df9ff',
  },
  sunset: {
    skyTop: '#1f2a52', skyBottom: '#ee7d5b', glow: '#ffe2a8', speck: '#ffe9c9', far: '#8c4a5e', near: '#5b3350', ground: '#3a2440',
    ink: '#fff6ea', outline: '#1a1430', panel: '#fff6ea', panelInk: '#2a1f3d',
    player: '#58d6c0', enemy: '#ff5a5f', pickup: '#ffd166', accent: '#ffd166',
  },
};

// The active palette; follows the system light/dark setting.
const dark = window.matchMedia('(prefers-color-scheme: dark)');
export const colors = () => palettes[dark.matches ? config.theme.dark : config.theme.light] || palettes.day;

// Action name -> keyboard codes (event.code) and gamepad button numbers (standard layout).
// Change these to remap; add a new action here to use it with input.action('name').
// A tap or click on the game counts as 'action'.
export const bindings = {
  keys: {
    left: ['ArrowLeft', 'KeyA'],
    right: ['ArrowRight', 'KeyD'],
    up: ['ArrowUp', 'KeyW'],
    down: ['ArrowDown', 'KeyS'],
    jump: ['Space', 'ArrowUp', 'KeyW'],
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
    jump: [0],
    action: [0, 9],
    pause: [9],
    restart: [3],
  },
};
