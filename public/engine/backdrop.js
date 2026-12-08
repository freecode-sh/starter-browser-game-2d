// The animated backdrop behind the game. kind: 'stars' | 'grid' | 'dots' | 'hills' | 'plain'.
// drift is [x, y] in units per second. Colours come from the look.
import { theme } from './theme.js';
import { alpha, mix } from './color.js';

export function createBackdrop({ width, height, kind = 'stars', drift = [0, 20] }) {
  const pad = 40; // drawn past the edges so screen shake never shows a gap
  let time = 0;
  let sx = 0;
  let sy = 0;
  const specks = Array.from({ length: 54 }, (_, i) => ({ x: Math.random() * width, y: Math.random() * height, depth: 1 + (i % 3), phase: Math.random() * 6.28 }));
  const wrap = (v, size) => ((v % size) + size) % size;

  return {
    update(dt) {
      time += dt;
      sx += drift[0] * dt;
      sy += drift[1] * dt;
      for (const s of specks) {
        s.x = wrap(s.x + (drift[0] * dt) / s.depth, width);
        s.y = wrap(s.y + (drift[1] * dt) / s.depth, height);
      }
    },
    draw(ctx) {
      const c = theme.colors;
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, c.bg);
      sky.addColorStop(1, c.bg2);
      ctx.fillStyle = sky;
      ctx.fillRect(-pad, -pad, width + pad * 2, height + pad * 2);

      if (kind === 'stars') {
        ctx.fillStyle = c.ink;
        for (const s of specks) {
          ctx.globalAlpha = (0.5 + 0.3 * Math.sin(time * 2 + s.phase)) / s.depth;
          const r = 3.2 / s.depth;
          ctx.beginPath();
          if (theme.radius < 0.2) ctx.rect(s.x - r, s.y - r, r * 2, r * 2);
          else ctx.arc(s.x, s.y, r, 0, 6.29);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else if (kind === 'grid' || kind === 'dots') {
        const gap = 40;
        ctx.strokeStyle = ctx.fillStyle = c.line;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let x = wrap(sx, gap) - gap; x <= width + gap; x += gap) {
          if (kind === 'grid') { ctx.moveTo(x, -pad); ctx.lineTo(x, height + pad); continue; }
          for (let y = wrap(sy, gap) - gap; y <= height + gap; y += gap) { ctx.moveTo(x + 3, y); ctx.arc(x, y, 3, 0, 6.29); }
        }
        if (kind === 'grid') {
          for (let y = wrap(sy, gap) - gap; y <= height + gap; y += gap) { ctx.moveTo(-pad, y); ctx.lineTo(width + pad, y); }
          ctx.stroke();
        } else ctx.fill();
      } else if (kind === 'hills') {
        const gx = width * 0.76;
        const gy = height * 0.2;
        const halo = ctx.createRadialGradient(gx, gy, 0, gx, gy, width * 0.5);
        halo.addColorStop(0, alpha(c.gem, 0.35));
        halo.addColorStop(1, alpha(c.gem, 0));
        ctx.fillStyle = halo;
        ctx.fillRect(-pad, -pad, width + pad * 2, height + pad * 2);
        ctx.fillStyle = mix(c.gem, '#fff', 0.5);
        ctx.beginPath();
        ctx.arc(gx, gy, width * 0.06, 0, 6.29);
        ctx.fill();
        for (let i = 0; i < 3; i++) {
          const base = height * (0.78 + i * 0.08);
          const offset = sx * (0.3 + i * 0.4) + i * 500;
          ctx.fillStyle = mix(c.line, c.bg2, 0.6 - i * 0.3);
          ctx.beginPath();
          ctx.moveTo(-pad, height + pad);
          for (let x = -pad; x <= width + pad; x += 12) {
            const k = (x - offset) / width;
            ctx.lineTo(x, base - height * 0.035 * (Math.sin(k * 5.1 + i * 2) + 0.6 * Math.sin(k * 11.3 + i)));
          }
          ctx.lineTo(width + pad, height + pad);
          ctx.fill();
        }
      }
    },
  };
}
