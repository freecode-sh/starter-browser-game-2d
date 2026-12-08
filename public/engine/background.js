// Animated backdrop: a sky gradient, a soft sun or moon, specks drifting in three parallax depths
// and rolling ridges along the horizon. Colours are passed when drawing, so a palette swap re-skins it.
//   const bg = createBackground({ width, height, horizon: groundY, drift: [-6, 14] });
//   bg.update(dt);   bg.draw(ctx, { skyTop, skyBottom, glow, speck, far, near });
// drift moves the nearest layer (units per second): [-60, 0] scrolls left for a runner, [0, 80] streams down
// for a shooter. ridges: 0 removes the hills.
import { alpha } from './sprite.js';

export function createBackground({ width, height, horizon = height, specks = 36, drift = [0, 14], ridges = 2, glowAt = [0.76, 0.2] } = {}) {
  const pad = 40; // drawn past the edges so screen shake never shows a gap
  let time = 0;
  let scroll = 0;
  const dots = Array.from({ length: specks }, (_, i) => ({
    x: Math.random() * width,
    y: Math.random() * horizon,
    depth: 1 + (i % 3),
    phase: Math.random() * 6.28,
  }));
  const wrapAround = (v, size) => ((v % size) + size) % size;

  return {
    // speed scales the drift: bg.update(dt, 2) while boosting, bg.update(dt, 0) to hold still.
    update(dt, speed = 1) {
      time += dt;
      scroll += drift[0] * speed * dt;
      for (const d of dots) {
        d.x = wrapAround(d.x + (drift[0] * speed * dt) / d.depth, width);
        d.y = wrapAround(d.y + (drift[1] * speed * dt) / d.depth, horizon);
      }
    },
    draw(ctx, { skyTop = '#234', skyBottom = '#456', glow = '#fff', speck = '#fff', far = '#123', near = '#012' } = {}) {
      const sky = ctx.createLinearGradient(0, 0, 0, horizon);
      sky.addColorStop(0, skyTop);
      sky.addColorStop(1, skyBottom);
      ctx.fillStyle = sky;
      ctx.fillRect(-pad, -pad, width + pad * 2, height + pad * 2);

      const gx = width * glowAt[0];
      const gy = height * glowAt[1];
      const halo = ctx.createRadialGradient(gx, gy, 0, gx, gy, width * 0.55);
      halo.addColorStop(0, alpha(glow, 0.3));
      halo.addColorStop(1, alpha(glow, 0));
      ctx.fillStyle = halo;
      ctx.fillRect(-pad, -pad, width + pad * 2, height + pad * 2);
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(gx, gy, width * 0.065, 0, 6.29);
      ctx.fill();

      ctx.fillStyle = speck;
      for (const d of dots) {
        ctx.globalAlpha = (0.45 + 0.35 * Math.sin(time * 2 + d.phase)) / d.depth;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 3.4 / d.depth, 0, 6.29);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (let i = 0; i < ridges; i++) {
        const base = horizon - (ridges - i) * height * 0.055;
        const offset = scroll * (0.3 + i * 0.4) + i * 500;
        ctx.fillStyle = i < ridges - 1 ? far : near;
        ctx.beginPath();
        ctx.moveTo(-pad, height + pad);
        for (let x = -pad; x <= width + pad; x += 12) {
          const k = (x - offset) / width;
          ctx.lineTo(x, base - height * 0.035 * (Math.sin(k * 5.1 + i * 2) + 0.6 * Math.sin(k * 11.3 + i)));
        }
        ctx.lineTo(width + pad, height + pad);
        ctx.fill();
      }
    },
  };
}
