// The sample game: dodge falling blocks, catch stars. Replace this file with your own game;
// keep the { enter, update, draw, hidden } shape and call game.scenes.go('gameOver', { score }) when it ends.
import { config, colors } from './config.js';
import { rectsOverlap, circleRect } from '../engine/collide.js';
import { text } from './scenes.js';

const rand = (a, b) => a + Math.random() * (b - a);

export const play = {
  enter(game) {
    const { width, height } = config;
    this.player = { x: width / 2 - config.player.w / 2, y: height - 110, w: config.player.w, h: config.player.h };
    this.blocks = [];
    this.stars = [];
    this.score = 0;
    this.lives = config.player.lives;
    this.time = 0;
    this.blockTimer = 1;
    this.starTimer = 1.5;
    this.safe = 0; // seconds of invulnerability after a hit
    this.paused = false;
    game.audio.play('start');
  },

  update(dt, game) {
    const { input } = game;
    if (input.pressed('pause')) {
      this.paused = !this.paused;
      game.audio.play('pause');
    }
    if (input.pressed('restart')) return game.scenes.go('play');
    if (this.paused) return;

    this.time += dt;
    this.safe = Math.max(0, this.safe - dt);
    const p = this.player;
    p.x += input.axis('left', 'right') * config.player.speed * dt;
    // Dragging a finger or the mouse also moves the player.
    if (input.pointer.down) p.x = input.pointer.x - p.w / 2;
    p.x = Math.max(0, Math.min(config.width - p.w, p.x));

    // Difficulty rises with time: faster blocks, spawned more often.
    const b = config.blocks;
    const fall = b.speed + this.time * b.speedGain;
    if ((this.blockTimer -= dt) <= 0) {
      this.blockTimer = Math.max(b.spawnMin, b.spawnEvery - this.time * b.spawnGain);
      const size = rand(...b.size);
      this.blocks.push({ x: rand(0, config.width - size), y: -size, w: size, h: size, v: fall * rand(0.85, 1.2) });
    }
    if ((this.starTimer -= dt) <= 0) {
      this.starTimer = config.stars.spawnEvery * rand(0.7, 1.4);
      this.stars.push({ x: rand(20, config.width - 20), y: -20, r: config.stars.radius, spin: rand(0, 6) });
    }

    for (const blk of this.blocks) {
      blk.y += blk.v * dt;
      if (!this.safe && rectsOverlap(blk, p)) {
        blk.hit = true;
        this.lives -= 1;
        this.safe = config.player.hitPause;
        game.audio.play('hit');
      }
    }
    for (const s of this.stars) {
      s.y += config.stars.speed * dt;
      s.spin += dt * 3;
      if (circleRect(s, p)) {
        s.hit = true;
        this.score += config.stars.points;
        game.audio.play('star');
      }
    }
    this.blocks = this.blocks.filter((o) => !o.hit && o.y < config.height + 80);
    this.stars = this.stars.filter((o) => !o.hit && o.y < config.height + 40);

    if (this.lives <= 0) game.scenes.go('gameOver', { score: this.score });
  },

  draw(ctx, game) {
    const c = colors();
    const { width: w, height: h } = config;
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = c.block;
    for (const b of this.blocks) ctx.fillRect(b.x, b.y, b.w, b.h);

    ctx.fillStyle = c.star;
    for (const s of this.stars) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? s.r * 0.45 : s.r;
        const a = s.spin * 0.3 + (i * Math.PI) / 5 - Math.PI / 2;
        ctx.lineTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    }

    // Blink while invulnerable.
    if (!this.safe || Math.floor(this.safe * 10) % 2 === 0) {
      ctx.fillStyle = c.player;
      ctx.fillRect(this.player.x, this.player.y, this.player.w, this.player.h);
    }

    text(ctx, game, `Score ${this.score}`, 16, 28, { align: 'left', size: 22 });
    text(ctx, game, `Best ${Math.max(game.storage.highScore(), this.score)}`, 16, 54, { align: 'left', size: 15, color: c.dim });
    for (let i = 0; i < config.player.lives; i++) {
      ctx.fillStyle = i < this.lives ? c.block : c.dim;
      ctx.globalAlpha = i < this.lives ? 1 : 0.3;
      ctx.beginPath();
      ctx.arc(w - 22 - i * 28, 28, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (game.audio.muted) text(ctx, game, 'muted', w - 16, 56, { align: 'right', size: 13, color: c.dim });

    if (this.paused) {
      ctx.fillStyle = c.panel;
      ctx.fillRect(0, 0, w, h);
      text(ctx, game, 'Paused', w / 2, h * 0.42, { size: 40, weight: 800 });
      text(ctx, game, 'Press P or Escape to resume', w / 2, h * 0.5, { size: 18, color: c.dim });
      text(ctx, game, 'R to restart', w / 2, h * 0.55, { size: 18, color: c.dim });
    }
  },

  // The tab was hidden: pause so the player is not caught off guard.
  hidden() {
    this.paused = true;
  },
};
