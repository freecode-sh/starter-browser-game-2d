// Sprites drawn with code, no image files. A sprite is declared in game/config.js as either
//   { size: 36, shape: 'ship', color: 'hero' }                               a shape preset, or
//   { size: 32, pixels: ['.aa.', 'abba', '.aa.'], colors: { a: 'hero', b: '#fff' } }   a pixel grid.
// The look (theme.css) decides outline, shading and glow, so one declaration fits every look.
import { theme, color } from './theme.js';
import { lighten, darken } from './color.js';

const TAU = Math.PI * 2;
const ROUND = new Set(['circle', 'ring', 'coin', 'rock', 'star', 'hex', 'heart']);
const GLOSSY = new Set(['circle', 'square', 'pill', 'blob', 'coin', 'heart']);

// [width, height] of a sprite in game units.
export function sizeOf(spec) {
  const s = spec.size ?? 32;
  if (Array.isArray(s)) return s;
  if (!spec.pixels) return [s, s];
  const cols = Math.max(...spec.pixels.map((row) => row.length));
  return [s, (s * spec.pixels.length) / cols];
}
export const isRound = (spec) => ROUND.has(spec.shape);

const points = (list) => (c, w, h) => {
  list.forEach(([x, y], i) => (i ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h)));
  c.closePath();
};
const spokes = (n, radius) => (c, w, h) => {
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n - Math.PI / 2;
    const r = radius(i) / 2;
    c.lineTo(Math.cos(a) * r * w, Math.sin(a) * r * h);
  }
  c.closePath();
};
const circle = (c, w, h) => c.ellipse(0, 0, w / 2, h / 2, 0, 0, TAU);

// Each preset draws a path centred on 0, 0 inside a w x h box, facing up.
const shapes = {
  circle,
  ring: circle,
  coin: circle,
  square: (c, w, h) => c.roundRect(-w / 2, -h / 2, w, h, Math.min(w, h) * theme.radius),
  pill: (c, w, h) => c.roundRect(-w / 2, -h / 2, w, h, Math.min(w, h) / 2),
  blob: (c, w, h) => c.roundRect(-w / 2, -h / 2, w, h, Math.min(w, h) * Math.max(theme.radius, 0.18)),
  triangle: points([[0, -0.5], [0.5, 0.5], [-0.5, 0.5]]),
  diamond: points([[0, -0.5], [0.5, 0], [0, 0.5], [-0.5, 0]]),
  ship: points([[0, -0.5], [0.5, 0.5], [0, 0.26], [-0.5, 0.5]]),
  plus: points([[-0.17, -0.5], [0.17, -0.5], [0.17, -0.17], [0.5, -0.17], [0.5, 0.17], [0.17, 0.17], [0.17, 0.5], [-0.17, 0.5], [-0.17, 0.17], [-0.5, 0.17], [-0.5, -0.17], [-0.17, -0.17]]),
  hex: spokes(6, () => 1),
  star: spokes(10, (i) => (i % 2 ? 0.5 : 1)),
  rock: spokes(11, (i) => 0.78 + 0.22 * Math.sin(i * 2.7 + 1)),
  heart: (c, w, h) => {
    const r = w / 2;
    const k = h / w;
    c.moveTo(0, r * 0.95 * k);
    c.bezierCurveTo(-r * 1.7, -r * 0.15 * k, -r * 0.75, -r * 1.35 * k, 0, -r * 0.45 * k);
    c.bezierCurveTo(r * 0.75, -r * 1.35 * k, r * 1.7, -r * 0.15 * k, 0, r * 0.95 * k);
  },
};

function glow(ctx, col) {
  if (!theme.glow) return;
  ctx.shadowColor = col;
  ctx.shadowBlur = 14 * Math.hypot(ctx.getTransform().a, ctx.getTransform().b);
}

function drawShape(ctx, spec, w, h, col) {
  const name = shapes[spec.shape] ? spec.shape : 'square';
  const edge = theme.shade ? darken(col, 0.62) : theme.colors.ink;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  shapes[name](ctx, w, h);
  if (name === 'ring') {
    glow(ctx, col);
    ctx.lineWidth = Math.min(w, h) * 0.16;
    ctx.strokeStyle = col;
    ctx.stroke();
    return;
  }
  if (theme.outline) {
    ctx.lineWidth = theme.outline * 2;
    ctx.strokeStyle = edge;
    ctx.stroke();
  }
  if (theme.shade) {
    const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    g.addColorStop(0, lighten(col, 0.3));
    g.addColorStop(0.5, col);
    g.addColorStop(1, darken(col, 0.2));
    ctx.fillStyle = g;
  } else ctx.fillStyle = col;
  glow(ctx, col);
  ctx.fill();
  ctx.shadowBlur = 0;
  if (name === 'coin') {
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.3, h * 0.3, 0, 0, TAU);
    ctx.lineWidth = Math.max(1.5, w * 0.07);
    ctx.strokeStyle = darken(col, 0.3);
    ctx.stroke();
  }
  if (theme.shade && GLOSSY.has(name)) {
    ctx.fillStyle = 'rgb(255 255 255 / 0.4)';
    ctx.beginPath();
    ctx.roundRect(-w * 0.34, -h * 0.4, w * 0.32, Math.max(2.5, h * 0.09), 99);
    ctx.fill();
  }
}

// Pixel grids become one path per colour, cached, so they stay crisp at any size.
const grids = new WeakMap();
function gridOf(spec) {
  let grid = grids.get(spec);
  if (grid) return grid;
  const cols = Math.max(...spec.pixels.map((row) => row.length));
  const paths = new Map();
  spec.pixels.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      let end = x;
      while (row[end + 1] === ch) end++;
      if (!paths.has(ch)) paths.set(ch, new Path2D());
      // A hair of overlap hides seams between neighbouring colours.
      paths.get(ch).rect(x - 0.02, y - 0.02, end - x + 1.04, 1.04);
      x = end;
    }
  });
  grid = { cols, rows: spec.pixels.length, paths };
  grids.set(spec, grid);
  return grid;
}
function drawPixels(ctx, spec, w, h, tint) {
  const { cols, rows, paths } = gridOf(spec);
  ctx.scale(w / cols, h / rows);
  ctx.translate(-cols / 2, -rows / 2);
  for (const [ch, path] of paths) {
    const col = color(spec.colors?.[ch] ?? tint ?? spec.color ?? 'hero');
    glow(ctx, col);
    ctx.fillStyle = col;
    ctx.fill(path);
  }
}

// Eyes and a mouth. mood: 'happy' | 'angry' | 'ouch'.
function drawFace(ctx, size, mood, ink) {
  const eye = size * 0.12;
  const line = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(2, size * 0.065);
  ctx.strokeStyle = ink;
  const ey = -size * 0.06;
  for (const side of [-1, 1]) {
    const ex = side * size * 0.2;
    if (mood === 'ouch') {
      line(ex - eye * 0.7, ey - eye * 0.7, ex + eye * 0.7, ey + eye * 0.7);
      line(ex - eye * 0.7, ey + eye * 0.7, ex + eye * 0.7, ey - eye * 0.7);
      continue;
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(ex, ey, eye, 0, TAU);
    ctx.fill();
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(ex, ey + (mood === 'angry' ? eye * 0.3 : 0), eye * 0.58, 0, TAU);
    ctx.fill();
    if (mood === 'angry') line(ex + side * eye * 1.3, ey - eye * 1.9, ex - side * eye * 0.9, ey - eye * 0.9);
  }
  const my = size * 0.18;
  ctx.beginPath();
  if (mood === 'ouch') {
    ctx.fillStyle = ink;
    ctx.arc(0, my, size * 0.07, 0, TAU);
    ctx.fill();
  } else if (mood === 'angry') {
    ctx.arc(0, my + size * 0.1, size * 0.12, 1.2 * Math.PI, 1.8 * Math.PI);
    ctx.stroke();
  } else {
    ctx.arc(0, my - size * 0.08, size * 0.14, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
}

// Draws a sprite centred on x, y. Options override the declaration: w, h, angle (radians, clockwise),
// scale, alpha, color, face, squash (above 0 flattens, below 0 stretches).
export function drawSprite(ctx, spec, x, y, { w, h, angle = 0, scale = 1, alpha = 1, color: tint, face = spec.face, squash = 0 } = {}) {
  const [sw, sh] = sizeOf(spec);
  w ??= sw;
  h ??= sh;
  ctx.save();
  ctx.translate(x, y);
  if (angle) ctx.rotate(angle);
  ctx.scale(scale * (1 + squash), scale * (1 - squash));
  ctx.globalAlpha *= alpha;
  const col = color(tint ?? spec.color ?? 'hero');
  if (spec.pixels) drawPixels(ctx, spec, w, h, tint);
  else drawShape(ctx, spec, w, h, col);
  if (face && !spec.pixels) drawFace(ctx, Math.min(w, h), face, darken(col, 0.75));
  ctx.restore();
}
