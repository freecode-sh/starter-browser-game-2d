// Game feel ("juice"): particles, screen shake, hit flash, hit pause and floating score text.
// main.js creates one as game.fx and the scene manager draws it, so a scene only calls e.g.
//   game.fx.burst(x, y, { count: 14, color: c.pickup, shape: 'star' });  game.fx.shake(10, 0.35);
import { text } from './ui.js';
import { ease } from './tween.js';

const TAU = Math.PI * 2;

export function createFx({ width, height, max = 400 }) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let parts = [];
  let popups = [];
  let shake = { amount: 0, time: 0, length: 1 };
  let flash = { color: '#fff', strength: 0, time: 0, length: 1 };
  let frozen = 0;

  function drawPart(ctx, p) {
    const t = p.age / p.life;
    ctx.globalAlpha = 1 - t * t;
    ctx.fillStyle = ctx.strokeStyle = p.color;
    ctx.beginPath();
    if (p.shape === 'ring') {
      ctx.lineWidth = p.width * (1 - t);
      ctx.arc(p.x, p.y, p.size * ease.out(t), 0, TAU);
      ctx.stroke();
    } else if (p.shape === 'dot') {
      ctx.arc(p.x, p.y, p.size * (1 - t * 0.7), 0, TAU);
      ctx.fill();
    } else {
      // 'star' is a four-point sparkle, 'square' a tumbling chunk.
      const corners = p.shape === 'star' ? 8 : 4;
      for (let i = 0; i < corners; i++) {
        const d = p.size * (1 - t * 0.5) * (p.shape === 'star' && i % 2 ? 0.38 : 1);
        ctx.lineTo(p.x + Math.cos(p.spin + (i * TAU) / corners) * d, p.y + Math.sin(p.spin + (i * TAU) / corners) * d);
      }
      ctx.fill();
    }
  }

  return {
    // A spray of particles. color can be a list to mix colours. shape: 'dot' | 'square' | 'star'.
    // angle is the direction (0 = right, -Math.PI / 2 = up), spread how wide the fan is (default all around).
    burst(x, y, { count = 12, color = '#fff', speed = 180, life = 0.6, size = 5, gravity = 500, drag = 2, shape = 'dot', angle = 0, spread = TAU } = {}) {
      for (let i = 0; i < count; i++) {
        const a = angle + (Math.random() - 0.5) * spread;
        const v = speed * (0.35 + Math.random() * 0.65);
        parts.push({
          x, y, shape, gravity, drag, age: 0,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: life * (0.6 + Math.random() * 0.4),
          size: size * (0.6 + Math.random() * 0.6),
          color: Array.isArray(color) ? color[Math.floor(Math.random() * color.length)] : color,
          spin: Math.random() * TAU,
          turn: (Math.random() - 0.5) * 12,
        });
      }
      if (parts.length > max) parts.splice(0, parts.length - max);
    },
    // An expanding circle: pickups, landings, explosions.
    ring(x, y, { color = '#fff', radius = 40, life = 0.35, width = 5 } = {}) {
      parts.push({ x, y, shape: 'ring', color, size: radius, life, width, age: 0, vx: 0, vy: 0, gravity: 0, drag: 0, spin: 0, turn: 0 });
    },
    // Text that floats up and fades, e.g. points earned.
    popup(str, x, y, { color = '#fff', outline, size = 22, life = 0.9 } = {}) {
      popups.push({ str, x, y, color, outline, size, life, age: 0 });
    },
    // Shakes the screen by up to `amount` game units, fading out over `time` seconds.
    shake(amount = 8, time = 0.3) {
      if (!calm) shake = { amount, time, length: time };
    },
    // Tints the whole screen for a moment.
    flash(color = '#fff', time = 0.15, strength = 0.6) {
      flash = { color, time, length: time, strength: calm ? strength * 0.4 : strength };
    },
    // Hit pause: the whole game holds still for a few frames so an impact lands.
    freeze(seconds = 0.08) {
      frozen = Math.max(frozen, seconds);
    },
    clear() {
      parts = [];
      popups = [];
      shake.time = flash.time = frozen = 0;
    },
    // Called by main.js. Returns true while a hit pause is on; `hold` (game paused) stops the particles too.
    update(dt, hold = false) {
      if (frozen > 0) return (frozen -= dt) > -1;
      if (hold) return false;
      shake.time = Math.max(0, shake.time - dt);
      flash.time = Math.max(0, flash.time - dt);
      for (const p of parts) {
        p.age += dt;
        p.vx *= 1 - p.drag * dt;
        p.vy = p.vy * (1 - p.drag * dt) + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.spin += p.turn * dt;
      }
      for (const p of popups) {
        p.age += dt;
        p.y -= 46 * dt;
      }
      parts = parts.filter((p) => p.age < p.life);
      popups = popups.filter((p) => p.age < p.life);
      return false;
    },
    // begin/draw/end are called by the scene manager around scene.draw().
    begin(ctx) {
      ctx.save();
      if (shake.time <= 0) return;
      const k = shake.amount * (shake.time / shake.length);
      // Zoom in a touch so the shaking never shows past the edge of the scene.
      const zoom = 1 + (2 * k) / Math.min(width, height);
      ctx.translate(width / 2 + (Math.random() * 2 - 1) * k, height / 2 + (Math.random() * 2 - 1) * k);
      ctx.scale(zoom, zoom);
      ctx.translate(-width / 2, -height / 2);
    },
    draw(ctx) {
      for (const p of parts) drawPart(ctx, p);
      ctx.globalAlpha = 1;
      for (const p of popups) {
        const t = p.age / p.life;
        const size = p.size * (0.4 + 0.6 * ease.outBack(Math.min(1, t * 4)));
        text(ctx, p.str, p.x, p.y, { size, color: p.color, outline: p.outline, weight: 900, opacity: Math.min(1, (1 - t) * 3) });
      }
    },
    end(ctx) {
      ctx.restore();
      if (flash.time <= 0) return;
      ctx.globalAlpha = flash.strength * (flash.time / flash.length);
      ctx.fillStyle = flash.color;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    },
  };
}
