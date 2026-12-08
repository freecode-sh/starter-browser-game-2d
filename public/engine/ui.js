// Text and interface drawing: labels, the big title, cards and button-like pills. Styled by the look.
import { theme } from './theme.js';
import { readable, darken } from './color.js';

const setFont = (ctx, size, weight) => { ctx.font = `${weight} ${size}px ${theme.font}`; };
const cased = (str) => (theme.caps ? String(str).toUpperCase() : String(str));

function wrap(ctx, str, maxWidth) {
  const lines = [];
  for (const word of str.split(' ')) {
    const last = lines.length - 1;
    if (last >= 0 && ctx.measureText(`${lines[last]} ${word}`).width <= maxWidth) lines[last] += ` ${word}`;
    else lines.push(word);
  }
  return lines;
}

// One label. x, y is the middle of the (first) line. maxWidth shrinks the text to fit, or wraps it with wrap: true.
export function text(ctx, str, x, y, { size = 20, color = theme.colors.ink, align = 'center', weight = 700, outline, maxWidth, wrap: wrapped = false, opacity = 1, raw = false } = {}) {
  str = raw ? String(str) : cased(str);
  setFont(ctx, size, weight);
  let lines = [str];
  if (maxWidth && wrapped) lines = wrap(ctx, str, maxWidth);
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  if (maxWidth && widest > maxWidth) setFont(ctx, (size *= maxWidth / widest), weight);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.globalAlpha = opacity;
  lines.forEach((l, i) => {
    const ly = y + i * size * 1.3;
    if (outline) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(3, size * 0.22);
      ctx.strokeStyle = outline;
      ctx.strokeText(l, x, ly);
    }
    ctx.fillStyle = color;
    ctx.fillText(l, x, ly);
  });
  ctx.globalAlpha = 1;
  return lines.length * size * 1.3;
}

// The game's name: big, wrapped then shrunk to fit, each letter bobbing. Returns the height used.
export function banner(ctx, str, x, y, { size = 56, maxWidth = 400, maxLines = 3, time = 0 } = {}) {
  const c = theme.colors;
  str = cased(str);
  let lines;
  for (;;) {
    setFont(ctx, size, 900);
    lines = wrap(ctx, str, maxWidth);
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width + l.length * size * 0.03));
    if ((lines.length <= maxLines && widest <= maxWidth) || size < 16) break;
    size *= 0.92;
  }
  const letters = [];
  lines.forEach((l, row) => {
    const chars = [...l];
    const widths = chars.map((ch) => ctx.measureText(ch).width + size * 0.03);
    let cx = x - widths.reduce((a, b) => a + b, 0) / 2;
    chars.forEach((ch, i) => {
      const bob = Math.sin(time * 3 + letters.length * 0.55) * 0.06 * size;
      letters.push({ ch, x: cx + widths[i] / 2, y: y + (row - (lines.length - 1) / 2) * size * 1.1 + bob });
      cx += widths[i];
    });
  });
  const depth = size * 0.09;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  if (theme.shade) {
    // Chunky: a thick dark outline with a 3D edge, light letters on top.
    ctx.lineWidth = size * 0.24;
    ctx.strokeStyle = ctx.fillStyle = darken(c.bg, 0.72);
    for (const l of letters) {
      ctx.strokeText(l.ch, l.x, l.y + depth);
      ctx.strokeText(l.ch, l.x, l.y);
    }
    ctx.fillStyle = '#fff';
  } else {
    // Flat: an offset copy in the accent colour behind the letters, glowing if the look glows.
    ctx.fillStyle = c.accent;
    for (const l of letters) ctx.fillText(l.ch, l.x + depth * 0.7, l.y + depth * 0.7);
    if (theme.glow) {
      ctx.shadowColor = c.accent;
      ctx.shadowBlur = size * 0.5 * ctx.getTransform().a;
    }
    ctx.fillStyle = c.ink;
  }
  for (const l of letters) ctx.fillText(l.ch, l.x, l.y);
  ctx.shadowBlur = 0;
  return lines.length * size * 1.1;
}

// A card. x, y is the top-left.
export function panel(ctx, x, y, w, h, { color = theme.colors.panel, radius = Math.min(22, Math.min(w, h) * theme.radius * 0.5), lift = 6 } = {}) {
  const c = theme.colors;
  ctx.fillStyle = theme.shade ? 'rgb(0 0 0 / 0.22)' : theme.glow ? 'rgb(0 0 0 / 0.4)' : c.ink;
  ctx.beginPath();
  if (theme.shade) ctx.roundRect(x, y + lift, w, h, radius);
  else ctx.roundRect(x + lift * 0.8, y + lift * 0.8, w, h, radius);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  if (theme.glow) {
    ctx.shadowColor = c.accent;
    ctx.shadowBlur = 16 * ctx.getTransform().a;
  }
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = theme.shade ? 1.5 : 2.5;
  ctx.strokeStyle = theme.shade ? 'rgb(255 255 255 / 0.2)' : theme.glow ? c.accent : c.ink;
  ctx.stroke();
}

// A button-like label centred on x, y, sized to its text.
export function pill(ctx, str, x, y, { size = 19, color = theme.colors.accent, scale = 1, maxWidth = Infinity } = {}) {
  str = cased(str);
  setFont(ctx, size, 800);
  const tw = Math.min(ctx.measureText(str).width, maxWidth - size * 2);
  const w = tw + size * 2;
  const h = size * 2.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  panel(ctx, -w / 2, -h / 2, w, h, { color, radius: h * Math.min(0.5, theme.radius * 1.4), lift: 4 });
  text(ctx, str, 0, 1, { size, color: readable(color), weight: 800, maxWidth: tw });
  ctx.restore();
}
