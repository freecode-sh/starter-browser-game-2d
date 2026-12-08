// The sample game: dodge the falling blocks, catch the stars. Replace this file with your own game;
// keep the { enter, update, draw, hud, hidden } shape and call game.scenes.go('gameOver', { score }) when it ends.
import { config, colors } from './config.js';
import { rectsOverlap, circleRect } from '../engine/collide.js';
import { clamp, rand, ease } from '../engine/tween.js';
import { star, heart, lighten, alpha } from '../engine/sprite.js';
import { text, panel } from '../engine/ui.js';
import { drawScenery, updateScenery, drawPlayer, drawBlock, drawStar, groundY } from './art.js';

const P = config.player;
const UP = -Math.PI / 2;

export const play = {
  enter(game) {
    this.player = { x: config.width / 2 - P.w / 2, y: groundY - P.h, w: P.w, h: P.h, vy: 0, grounded: true, squash: 0, dir: 0 };
    this.blocks = [];
    this.stars = [];
    this.score = 0;
    this.combo = 0; // stars caught in a row without being hit
    this.lives = P.lives;
    this.time = 0;
    this.blockTimer = 1;
    this.starTimer = 1.5;
    this.safe = 0; // seconds of invulnerability after a hit
    this.ending = 0; // counts down after the last life is lost
    this.paused = false;
    this.pop = { score: 1, hearts: 1, pause: 0 }; // HUD animation, driven by tweens
    game.fx.clear();
    game.audio.play('start');
  },

  setPaused(game, on) {
    this.paused = on;
    this.pop.pause = 0;
    if (on) game.tweens.to(this.pop, { pause: 1 }, 0.25, { ease: ease.outBack });
    game.audio.play('pause');
  },

  update(dt, game) {
    const { input, fx, audio } = game;
    const c = colors();
    if (this.ending) {
      updateScenery(dt);
      if ((this.ending -= dt) <= 0) game.scenes.go('gameOver', { score: this.score });
      return;
    }
    if (this.paused ? input.pressed('pause') || input.pressed('action') : input.pressed('pause')) this.setPaused(game, !this.paused);
    if (input.pressed('restart')) return game.scenes.go('play');
    if (this.paused) return;

    this.time += dt;
    this.safe = Math.max(0, this.safe - dt);
    updateScenery(dt);

    // Move: keys, gamepad or touch buttons; dragging on the game also works.
    const p = this.player;
    let move = input.axis('left', 'right');
    if (input.pointer.down) move = clamp((input.pointer.x - (p.x + p.w / 2)) / 12, -1.6, 1.6);
    p.x = clamp(p.x + move * P.speed * dt, 0, config.width - p.w);
    p.dir = Math.sign(move);

    // Jump and land, with a little squash and stretch.
    if (p.grounded && input.pressed('jump')) {
      p.vy = -P.jump;
      p.grounded = false;
      p.squash = -0.28;
      audio.play('jump');
      this.dust(game, p.x + p.w / 2, c.ground);
    }
    p.vy += P.gravity * dt;
    p.y += p.vy * dt;
    if (p.y >= groundY - p.h) {
      if (!p.grounded) {
        p.squash = 0.3;
        this.dust(game, p.x + p.w / 2, c.ground);
      }
      p.y = groundY - p.h;
      p.vy = 0;
      p.grounded = true;
    }
    p.squash *= 1 - Math.min(1, dt * 10);

    // Difficulty rises with time: faster blocks, spawned more often.
    const b = config.blocks;
    const fall = b.speed + this.time * b.speedGain;
    if ((this.blockTimer -= dt) <= 0) {
      this.blockTimer = Math.max(b.spawnMin, b.spawnEvery - this.time * b.spawnGain);
      const size = rand(...b.size);
      this.blocks.push({ x: rand(0, config.width - size), y: -size - 6, w: size, h: size, v: fall * rand(0.85, 1.2) });
    }
    if ((this.starTimer -= dt) <= 0) {
      this.starTimer = config.stars.spawnEvery * rand(0.7, 1.4);
      this.stars.push({ x: rand(24, config.width - 24), y: -24, r: config.stars.radius, spin: rand(0, 6) });
    }

    for (const blk of this.blocks) {
      blk.y += blk.v * dt;
      const cx = blk.x + blk.w / 2;
      if (!this.safe && rectsOverlap(blk, p)) {
        blk.gone = true;
        this.hurt(game, cx, blk.y + blk.h / 2);
      } else if (blk.y + blk.h >= groundY) {
        blk.gone = true;
        fx.burst(cx, groundY - 6, { count: 9, color: [c.enemy, lighten(c.enemy, 0.3)], shape: 'square', speed: 170, size: 6, angle: UP, spread: 2.4 });
      }
    }
    for (const s of this.stars) {
      s.y += config.stars.speed * dt;
      s.spin += dt * 3;
      if (Math.random() < dt * 9) fx.burst(s.x + rand(-8, 8), s.y - s.r, { count: 1, color: lighten(c.pickup, 0.5), shape: 'star', speed: 20, gravity: -40, size: 5, life: 0.5 });
      if (circleRect(s, p)) {
        s.gone = true;
        this.collect(game, s);
      } else if (s.y + s.r >= groundY) {
        s.gone = true;
        this.combo = 0;
        this.dust(game, s.x, c.pickup);
      }
    }
    this.blocks = this.blocks.filter((o) => !o.gone);
    this.stars = this.stars.filter((o) => !o.gone);
  },

  // A low puff along the ground.
  dust(game, x, color) {
    game.fx.burst(x, groundY - 2, { count: 7, color: lighten(color, 0.4), speed: 110, gravity: 0, life: 0.4, angle: UP, spread: 3 });
  },

  collect(game, s) {
    const c = colors();
    this.combo = Math.min(this.combo + 1, config.stars.comboMax);
    const points = config.stars.points * this.combo;
    this.score += points;
    game.audio.play('collect', { pitch: 1 + (this.combo - 1) * 0.09 });
    game.fx.burst(s.x, s.y, { count: 12, color: [c.pickup, '#fff'], shape: 'star', speed: 220, size: 7, gravity: 300 });
    game.fx.ring(s.x, s.y, { color: c.pickup, radius: 46 });
    game.fx.popup(`+${points}`, s.x, s.y - 18, { color: '#fff', outline: c.outline, size: 20 + this.combo * 2 });
    this.pop.score = 1.35;
    game.tweens.to(this.pop, { score: 1 }, 0.35, { ease: ease.outBack });
  },

  hurt(game, x, y) {
    const c = colors();
    const j = config.juice;
    const p = this.player;
    this.lives -= 1;
    this.combo = 0;
    this.safe = P.safeTime;
    game.audio.play('hit');
    game.fx.shake(j.shake, j.shakeTime);
    game.fx.flash(c.enemy, 0.25, j.flash);
    game.fx.freeze(j.hitPause);
    game.fx.burst(x, y, { count: 16, color: [c.enemy, lighten(c.enemy, 0.35), '#fff'], shape: 'square', speed: 280, size: 7 });
    this.pop.hearts = 1.6;
    game.tweens.to(this.pop, { hearts: 1 }, 0.4, { ease: ease.outBack });
    if (this.lives > 0) return;
    // Out of lives: one bigger burst, a longer pause, then the game-over screen.
    this.ending = 0.9;
    game.fx.freeze(j.deathPause);
    game.fx.shake(j.shake * 1.6, j.shakeTime * 1.5);
    game.fx.burst(p.x + p.w / 2, p.y + p.h / 2, { count: 26, color: [c.player, lighten(c.player, 0.4), '#fff'], speed: 340, size: 8, life: 0.9 });
    game.fx.ring(p.x + p.w / 2, p.y + p.h / 2, { color: '#fff', radius: 90, life: 0.5, width: 8 });
  },

  // The world. It shakes with the screen and particles are drawn on top.
  draw(ctx) {
    drawScenery(ctx);
    for (const b of this.blocks) drawBlock(ctx, b);
    for (const s of this.stars) drawStar(ctx, s);
    if (this.ending) return;
    // Blink while invulnerable.
    ctx.globalAlpha = this.safe && Math.floor(this.safe * 10) % 2 ? 0.35 : 1;
    drawPlayer(ctx, { ...this.player, mood: this.safe ? 'ouch' : 'happy' }, this.time);
    ctx.globalAlpha = 1;
  },

  // Drawn last and never shakes: score, lives, pause overlay.
  hud(ctx, game) {
    const c = colors();
    const { width: w, height: h } = config;
    const best = Math.max(game.storage.highScore(), this.score);
    star(ctx, 30, 32, 13, { color: c.pickup });
    text(ctx, this.score, 52, 33, { align: 'left', size: 30 * this.pop.score, weight: 900, outline: c.outline });
    text(ctx, `BEST ${best}`, 16, 64, { align: 'left', size: 13, weight: 800, outline: c.outline });
    if (this.combo > 1) text(ctx, `COMBO x${this.combo}`, 16, 84, { align: 'left', size: 13, weight: 800, color: c.accent, outline: c.outline });
    for (let i = 0; i < P.lives; i++) {
      const lost = i >= this.lives;
      heart(ctx, w - 26 - i * 32, 32, i === this.lives ? 12 * this.pop.hearts : 12, { color: c.enemy, empty: lost });
    }

    if (!this.paused) return;
    ctx.fillStyle = alpha(c.outline, 0.55);
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h * 0.45);
    ctx.scale(this.pop.pause, this.pop.pause);
    const rows = game.touch ? ['Tap to resume'] : ['P or Space to resume', 'R to restart'];
    rows.push(`Sound ${game.audio.muted ? 'off' : 'on'}${game.touch ? '' : '  (M)'}`);
    panel(ctx, -150, -100, 300, 116 + rows.length * 30, { color: c.panel });
    text(ctx, 'Paused', 0, -50, { size: 38, weight: 900, color: c.panelInk });
    rows.forEach((row, i) => text(ctx, row, 0, 4 + i * 30, { size: i ? 16 : 18, weight: i ? 600 : 700, color: i ? alpha(c.panelInk, 0.72) : c.panelInk }));
    ctx.restore();
  },

  // The tab was hidden: pause so the player is not caught off guard.
  hidden() {
    if (!this.ending) this.paused = true;
    this.pop.pause = 1;
  },
};
