// Wires the engine to the game. Rarely needs editing.
import { config, bindings } from './game/config.js';
import { createLoop } from './engine/loop.js';
import { createCanvas } from './engine/canvas.js';
import { createInput } from './engine/input.js';
import { createAudio } from './engine/audio.js';
import { createStorage } from './engine/storage.js';
import { createScenes } from './game/scenes.js';

const canvas = document.getElementById('game');
const view = createCanvas(canvas, config.width, config.height);
const storage = createStorage(config.storageKey);
const input = createInput({ bindings, canvas, toGame: view.toGame, touch: document.getElementById('touch') });
const audio = createAudio({ sounds: config.sounds, storage });
const game = { config, view, input, audio, storage };
game.scenes = createScenes(game);

document.title = config.title;
// Browsers only allow sound after a user gesture.
input.onFirstInput(audio.unlock);
canvas.focus({ preventScroll: true });

const loop = createLoop({
  step: config.step,
  update(dt) {
    input.poll();
    if (input.pressed('mute')) audio.toggleMute();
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
