// Procedural sprites: good-looking shapes drawn with code, no image files. Usage examples are in the README.
// Give a sprite ONE colour; its outline, shading and highlight are derived from it.
const TAU = Math.PI * 2;

// --- Colour helpers (accept any CSS colour) ---
const probe = document.createElement('canvas').getContext('2d');
const parsed = new Map();
function rgb(color) {
  let c = parsed.get(color);
  if (c) return c;
  probe.fillStyle = '#000';
  probe.fillStyle = color;
  const s = probe.fillStyle;
  c = s[0] === '#' ? [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) : s.match(/[\d.]+/g).slice(0, 3).map(Number);
  if (parsed.size > 600) parsed.clear();
  parsed.set(color, c);
  return c;
}
export function mix(a, b, t = 0.5) {
  const x = rgb(a);
  const y = rgb(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(' ')})`;
}
export const lighten = (color, t = 0.3) => mix(color, '#fff', t);
export const darken = (color, t = 0.3) => mix(color, '#000', t);
export const alpha = (color, a) => `rgb(${rgb(color).join(' ')} / ${a})`;
// Dark or light text, whichever reads better on `background`.
export function readable(background, dark = '#141821', light = '#fff') {
  const [r, g, b] = rgb(background).map((v) => (v / 255) ** 2.2);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.24 ? dark : light;
}

// Outlines and fills the current path with a soft top-to-bottom shade.
function paint(ctx, color, top, bottom, outline) {
  if (outline) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = outline * 2;
    ctx.strokeStyle = darken(color, 0.62);
    ctx.stroke();
  }
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, lighten(color, 0.3));
  g.addColorStop(0.5, color);
  g.addColorStop(1, darken(color, 0.2));
  ctx.fillStyle = g;
  ctx.fill();
}
function shine(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgb(255 255 255 / 0.4)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(w, h) / 2);
  ctx.fill();
}
function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// A rounded body for characters, enemies, crates, bricks, paddles. x, y is the TOP-LEFT, like a collision rectangle.
// radius: 0 square .. 0.5 pill. squash: above 0 flattens, below 0 stretches. face: 'happy' | 'angry' | 'ouch'.
export function body(ctx, x, y, w, h, { color = '#888', radius = 0.32, outline = 3, squash = 0, face: mood, look, blink } = {}) {
  const sw = w * (1 + squash);
  const sh = h * (1 - squash);
  x -= (sw - w) / 2;
  y += h - sh;
  ctx.beginPath();
  ctx.roundRect(x, y, sw, sh, Math.min(sw, sh) * radius);
  paint(ctx, color, y, y + sh, outline);
  shine(ctx, x + sw * 0.16, y + sh * 0.1, sw * 0.32, Math.max(3, sh * 0.09));
  if (mood) face(ctx, x + sw / 2, y + sh * 0.46, Math.min(sw, sh), { mood, look, blink, color: darken(color, 0.72) });
}

// Eyes and a mouth centred on x, y, to put a face on any shape.
export function face(ctx, x, y, size, { mood = 'happy', look = [0, 0], blink = false, color = '#1c2030' } = {}) {
  const eye = size * 0.12;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(2, size * 0.065);
  ctx.strokeStyle = color;
  for (const side of [-1, 1]) {
    const ex = x + side * size * 0.2 + look[0] * eye * 0.5;
    const ey = y + look[1] * eye * 0.4;
    if (mood === 'ouch') {
      line(ctx, ex - eye * 0.7, ey - eye * 0.7, ex + eye * 0.7, ey + eye * 0.7);
      line(ctx, ex - eye * 0.7, ey + eye * 0.7, ex + eye * 0.7, ey - eye * 0.7);
    } else if (blink) {
      line(ctx, ex - eye, ey, ex + eye, ey);
    } else {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ex, ey, eye, 0, TAU);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(ex + look[0] * eye * 0.4, ey + look[1] * eye * 0.4, eye * 0.58, 0, TAU);
      ctx.fill();
      if (mood === 'angry') line(ctx, ex + side * eye * 1.3, ey - eye * 1.9, ex - side * eye * 0.9, ey - eye * 0.9);
    }
  }
  const my = y + size * 0.22;
  ctx.beginPath();
  if (mood === 'ouch') {
    ctx.fillStyle = color;
    ctx.arc(x, my, size * 0.07, 0, TAU);
    ctx.fill();
  } else if (mood === 'angry') {
    ctx.arc(x, my + size * 0.1, size * 0.12, 1.2 * Math.PI, 1.8 * Math.PI);
    ctx.stroke();
  } else {
    ctx.arc(x, my - size * 0.08, size * 0.14, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
}

// A glossy ball: coins, bullets, bubbles. x, y is the CENTRE (also for star, poly, heart).
export function orb(ctx, x, y, r, { color = '#888', outline = 3 } = {}) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  paint(ctx, color, y - r, y + r, outline);
  shine(ctx, x - r * 0.5, y - r * 0.62, r * 0.6, Math.max(2, r * 0.26));
}

export function star(ctx, x, y, r, { color = '#888', spin = 0, points = 5, inner = 0.5, outline = 3 } = {}) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const d = i % 2 ? r * inner : r;
    const a = spin + (i * Math.PI) / points - Math.PI / 2;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
  paint(ctx, color, y - r, y + r, outline);
}

// A regular shape: 3 = triangle (ships, spikes), 4 = diamond (gems), 6 = hexagon.
export const poly = (ctx, x, y, r, sides, options = {}) => star(ctx, x, y, r, { ...options, points: sides, inner: Math.cos(Math.PI / sides) });

// A heart for lives.
export function heart(ctx, x, y, r, { color = '#e44', empty = false, outline = 3 } = {}) {
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.95);
  ctx.bezierCurveTo(x - r * 1.7, y - r * 0.15, x - r * 0.75, y - r * 1.35, x, y - r * 0.45);
  ctx.bezierCurveTo(x + r * 0.75, y - r * 1.35, x + r * 1.7, y - r * 0.15, x, y + r * 0.95);
  paint(ctx, empty ? darken(color, 0.72) : color, y - r, y + r, outline);
  if (!empty) shine(ctx, x - r * 0.62, y - r * 0.55, r * 0.42, r * 0.26);
}

// A soft shadow on the ground under something.
export function shadow(ctx, x, y, width, strength = 0.22) {
  ctx.fillStyle = `rgb(0 0 0 / ${strength})`;
  ctx.beginPath();
  ctx.ellipse(x, y, width / 2, width / 9, 0, 0, TAU);
  ctx.fill();
}

// A soft halo of light behind something.
export function glow(ctx, x, y, r, color, strength = 0.45) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alpha(color, strength));
  g.addColorStop(1, alpha(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
