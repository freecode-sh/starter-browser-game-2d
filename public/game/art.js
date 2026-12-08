// How the sample game looks: the backdrop, the ground and its three sprites. Shared by every scene.
// To re-skin, change the palette in config.js; to change a character, edit its draw function here.
import { config, colors } from './config.js';
import { createBackground } from '../engine/background.js';
import { body, star, shadow, glow, lighten, darken } from '../engine/sprite.js';

const { width, height } = config;
export const groundY = height - config.ground;
const bg = createBackground({ width, height, horizon: groundY, ...config.backdrop });

export const updateScenery = (dt) => bg.update(dt);

export function drawScenery(ctx) {
  const c = colors();
  bg.draw(ctx, c);
  ctx.fillStyle = c.ground;
  ctx.fillRect(-40, groundY, width + 80, height - groundY + 40);
  ctx.fillStyle = lighten(c.ground, 0.2);
  ctx.fillRect(-40, groundY, width + 80, 6);
  // A few darker flecks so the ground is not a flat strip.
  ctx.fillStyle = darken(c.ground, 0.16);
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.roundRect((i * 137) % width, groundY + 22 + ((i * 53) % (config.ground - 34)), 28, 6, 3);
    ctx.fill();
  }
}

// p is { x, y, w, h } plus optional squash, dir (-1 or 1), vy and mood.
export function drawPlayer(ctx, p, time = 0) {
  const above = groundY - (p.y + p.h);
  shadow(ctx, p.x + p.w / 2, groundY + 3, p.w * Math.max(0.5, 1 - above / 200));
  body(ctx, p.x, p.y, p.w, p.h, {
    color: colors().player,
    squash: p.squash || 0,
    face: p.mood || 'happy',
    look: [(p.dir || 0) * 0.9, Math.sign(p.vy || 0) * 0.6],
    blink: time % 3.2 < 0.12,
  });
}

export function drawBlock(ctx, b) {
  body(ctx, b.x, b.y, b.w, b.h, { color: colors().enemy, radius: 0.24, face: 'angry', look: [0, 1] });
}

export function drawStar(ctx, s) {
  const c = colors();
  glow(ctx, s.x, s.y, s.r * 2.6, c.pickup, 0.4);
  star(ctx, s.x, s.y, s.r, { color: c.pickup, spin: Math.sin(s.spin) * 0.35 });
}
