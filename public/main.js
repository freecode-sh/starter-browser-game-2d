// Wires the engine to the game. Rarely needs editing.
import { config, bindings, colors } from './game/config.js';
import { scenes } from './game/scenes.js';
import { createLoop } from './engine/loop.js';
import { createCanvas } from './engine/canvas.js';
import { createInput } from './engine/input.js';
import { createAudio } from './engine/audio.js';
import { createStorage } from './engine/storage.js';
import { createFx } from './engine/fx.js';
import { createTweens } from './engine/tween.js';
import { createScenes } from './engine/scenes.js';
import { ui } from './engine/ui.js';

const root = document.documentElement;
// Touch screens get on-screen buttons. Add ?touch to the address to preview them on a computer.
const touch = matchMedia('(pointer: coarse)').matches || location.search.includes('touch');
root.classList.toggle('touch', touch);

const canvas = document.getElementById('game');
const view = createCanvas(canvas, config.width, config.height);
const storage = createStorage(config.storageKey);
const input = createInput({ bindings, canvas, toGame: view.toGame, buttons: document.getElementById('controls') });
const audio = createAudio({ sounds: config.sounds, volume: config.volume, storage });
const fx = createFx({ width: config.width, height: config.height });
const tweens = createTweens();
ui.font = config.font;

// Everything a scene needs, passed to enter/update/draw/hud.
const game = { config, view, input, audio, storage, fx, tweens, touch };
game.scenes = createScenes(game, scenes, { wipeTime: config.wipeTime, wipeColor: () => colors().outline });

// The page around the game takes its colours from the active palette.
function themePage() {
  const c = colors();
  root.style.setProperty('--sky', c.skyBottom);
  root.style.setProperty('--accent', c.accent);
}
themePage();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', themePage);

const muteButton = document.querySelector('[data-action="mute"]');
const showMuted = () => muteButton?.setAttribute('aria-pressed', audio.muted);
showMuted();

document.title = config.title;
// Browsers only allow sound after a user gesture.
input.onFirstInput(audio.unlock);
canvas.focus({ preventScroll: true });

const loop = createLoop({
  step: config.step,
  update(dt) {
    // Hit pause: everything holds still for a few frames.
    if (fx.update(dt, game.scenes.paused)) return;
    input.poll();
    if (input.pressed('mute')) {
      audio.toggleMute();
      showMuted();
    }
    tweens.update(dt);
    game.scenes.update(dt);
  },
  render() {
    game.scenes.draw(view.ctx);
  },
  onHidden() {
    game.scenes.hidden();
  },
});
loop.start();
