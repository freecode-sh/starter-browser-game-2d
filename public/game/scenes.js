// A scene is { enter(game), update(dt), draw(ctx), hidden() }. Add new ones to `list` and switch with game.scenes.go('name').
import { colors } from './config.js';
import { play } from './play.js';

export function text(ctx, game, str, x, y, { size = 20, color = colors().ink, align = 'center', weight = 600 } = {}) {
  ctx.font = `${weight} ${size}px ${game.config.font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function backdrop(ctx, game) {
  ctx.fillStyle = colors().bg;
  ctx.fillRect(0, 0, game.config.width, game.config.height);
}

const title = {
  enter() {},
  update(_dt, game) {
    if (game.input.pressed('action') || game.input.pressed('restart')) game.scenes.go('play');
  },
  draw(ctx, game) {
    const { width: w, height: h } = game.config;
    const c = colors();
    backdrop(ctx, game);
    text(ctx, game, game.config.title, w / 2, h * 0.3, { size: 44, weight: 800 });
    text(ctx, game, 'Dodge the blocks. Catch the stars.', w / 2, h * 0.3 + 46, { size: 18, color: c.dim });
    ctx.fillStyle = c.star;
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.5, 20, 0, Math.PI * 2);
    ctx.fill();
    const blink = Math.floor(performance.now() / 600) % 2 === 0;
    if (blink) text(ctx, game, 'Press Space or tap to start', w / 2, h * 0.65, { size: 22 });
    text(ctx, game, 'Arrows / A D to move    P pause    M mute', w / 2, h * 0.73, { size: 15, color: c.dim });
    text(ctx, game, `Best ${game.storage.highScore()}`, w / 2, h * 0.82, { size: 20, color: c.star });
  },
  hidden() {},
};

const gameOver = {
  enter(game, result = {}) {
    this.score = result.score || 0;
    this.best = game.storage.highScore();
    this.isNewBest = game.storage.submitScore(this.score);
    if (this.isNewBest) this.best = this.score;
    this.wait = 0.6; // so a button still held from play does not skip this screen
    game.audio.play('over');
  },
  update(dt, game) {
    this.wait -= dt;
    if (this.wait <= 0 && (game.input.pressed('action') || game.input.pressed('restart'))) game.scenes.go('play');
  },
  draw(ctx, game) {
    const { width: w, height: h } = game.config;
    const c = colors();
    backdrop(ctx, game);
    text(ctx, game, 'Game over', w / 2, h * 0.3, { size: 44, weight: 800 });
    text(ctx, game, `Score ${this.score}`, w / 2, h * 0.43, { size: 30 });
    text(ctx, game, this.isNewBest ? 'New best!' : `Best ${this.best}`, w / 2, h * 0.51, { size: 22, color: c.star });
    if (this.wait <= 0) text(ctx, game, 'Press Space or tap to play again', w / 2, h * 0.65, { size: 20 });
  },
  hidden() {},
};

const list = { title, play, gameOver };

export function createScenes(game) {
  let current = list.title;
  current.enter(game);
  return {
    go(name, data) {
      current = list[name];
      current.enter(game, data);
    },
    update: (dt) => current.update(dt, game),
    draw: (ctx) => current.draw(ctx, game),
    hidden: () => current.hidden(game),
  };
}
