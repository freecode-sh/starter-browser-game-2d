// The title and game-over screens, and the list of scenes. Add a new scene (level select, shop, credits)
// to `scenes` at the bottom and switch to it with game.scenes.go('name').
import { config, colors } from './config.js';
import { play } from './play.js';
import { drawScenery, updateScenery, drawPlayer, drawStar, groundY } from './art.js';
import { text, banner, panel, pill } from '../engine/ui.js';
import { ease, pulse } from '../engine/tween.js';
import { star, readable, alpha } from '../engine/sprite.js';

const { width: w, height: h } = config;
const P = config.player;
// Any "go" button: Space, Enter, a tap, the jump button, R.
const confirmed = (input) => input.pressed('action') || input.pressed('jump') || input.pressed('restart');

const title = {
  enter(game) {
    this.time = 0;
    this.drop = { y: -260 }; // the title falls in from above
    game.tweens.to(this.drop, { y: 0 }, 0.7, { ease: ease.outBack, delay: 0.2 });
  },
  update(dt, game) {
    this.time += dt;
    updateScenery(dt);
    if (confirmed(game.input)) {
      game.audio.play('select');
      game.scenes.go('play');
    }
  },
  draw(ctx, game) {
    const c = colors();
    const t = this.time;
    drawScenery(ctx);
    // Attract mode: stars drift down and the player hops on the spot.
    for (let i = 0; i < 4; i++) {
      drawStar(ctx, { x: i % 2 ? w - 44 - i * 14 : 44 + i * 14, y: ((t * (46 + i * 12) + i * 170) % (groundY + 20)) - 30, r: config.stars.radius, spin: t * 2 + i });
    }
    const hop = Math.abs(Math.sin(t * 3.2));
    drawPlayer(ctx, { x: w / 2 - P.w / 2, y: groundY - P.h - hop * 44, w: P.w, h: P.h, squash: hop < 0.2 ? 0.22 * (1 - hop / 0.2) : -0.06, dir: Math.sin(t * 0.9) > 0 ? 1 : -1 }, t);

    const top = h * 0.25 + this.drop.y;
    const used = banner(ctx, config.title, w / 2, top, { size: 58, maxWidth: w - 70, color: '#fff', outline: c.outline, time: t });
    text(ctx, config.tagline, w / 2, top + used / 2 + 30, { size: 18, weight: 700, color: c.ink, maxWidth: w - 90, wrap: true });
    pill(ctx, game.touch ? 'Tap to start' : 'Press Space to start', w / 2, h * 0.6, { color: c.accent, ink: readable(c.accent), scale: 1 + 0.04 * pulse(t, 1.2), maxWidth: w - 60 });
    const best = game.storage.highScore();
    if (best > 0) {
      star(ctx, w / 2 - 44, h * 0.6 + 52, 9, { color: c.pickup, outline: 2 });
      text(ctx, `BEST ${best}`, w / 2 - 28, h * 0.6 + 53, { align: 'left', size: 15, weight: 800, outline: c.outline });
    }
  },
};

const gameOver = {
  enter(game, { score = 0 } = {}) {
    this.score = score;
    this.best = Math.max(score, game.storage.highScore());
    this.isNewBest = game.storage.submitScore(score);
    this.time = 0;
    this.shown = { score: 0, card: 0 }; // the card pops in, then the score counts up
    game.tweens.to(this.shown, { card: 1 }, 0.45, { ease: ease.outBack, delay: 0.2 });
    game.tweens.to(this.shown, { score }, 0.8, { delay: 0.55, done: () => this.isNewBest && this.celebrate(game) });
    game.audio.play('over');
  },
  celebrate(game) {
    const c = colors();
    game.audio.play('best');
    game.fx.burst(w / 2, h * 0.36, { count: 40, color: [c.pickup, c.player, c.enemy, '#fff'], shape: 'square', speed: 420, size: 7, life: 1.3, gravity: 600 });
    game.fx.ring(w / 2, h * 0.4, { color: c.accent, radius: 150, life: 0.6, width: 8 });
  },
  update(dt, game) {
    this.time += dt;
    updateScenery(dt);
    // A short wait so a button still held from play does not skip this screen.
    if (this.time > 0.9 && confirmed(game.input)) game.scenes.go('play');
  },
  draw(ctx, game) {
    const c = colors();
    drawScenery(ctx);
    drawPlayer(ctx, { x: w / 2 - P.w / 2, y: groundY - P.h, w: P.w, h: P.h, mood: this.isNewBest ? 'happy' : 'ouch', squash: 0.06 * pulse(this.time, 0.8) }, this.time);

    ctx.save();
    ctx.translate(w / 2, h * 0.4);
    ctx.scale(this.shown.card, this.shown.card);
    panel(ctx, -160, -140, 320, 280, { color: c.panel });
    text(ctx, 'Game over', 0, -92, { size: 36, weight: 900, color: c.panelInk, maxWidth: 280 });
    text(ctx, 'SCORE', 0, -44, { size: 13, weight: 800, color: alpha(c.panelInk, 0.72) });
    text(ctx, Math.round(this.shown.score), 0, 6, { size: 68, weight: 900, color: c.panelInk, maxWidth: 280 });
    if (this.isNewBest) {
      pill(ctx, 'New best!', 0, 84, { size: 16, color: c.accent, ink: readable(c.accent), scale: 1 + 0.05 * pulse(this.time, 1.5) });
    } else {
      star(ctx, -50, 83, 10, { color: c.pickup, outline: 2 });
      text(ctx, `Best ${this.best}`, -32, 84, { align: 'left', size: 19, weight: 800, color: c.panelInk, maxWidth: 170 });
    }
    ctx.restore();
    if (this.time > 0.9) {
      pill(ctx, game.touch ? 'Tap to play again' : 'Press Space to play again', w / 2, h * 0.73, { size: 17, color: c.accent, ink: readable(c.accent), scale: 1 + 0.04 * pulse(this.time, 1.2), maxWidth: w - 60 });
    }
  },
};

export const scenes = { title, play, gameOver };
