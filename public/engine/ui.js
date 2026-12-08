// Text and interface drawing: labels, a chunky title, cards and button-like pills.
// main.js sets ui.font from config.js.
export const ui = { font: 'system-ui, sans-serif' };

const setFont = (ctx, size, weight) => { ctx.font = `${weight} ${size}px ${ui.font}`; };

// Breaks a string into lines no wider than maxWidth (uses the current ctx.font).
function wrap(ctx, str, maxWidth) {
  const lines = [];
  for (const word of String(str).split(' ')) {
    const last = lines.length - 1;
    if (last >= 0 && ctx.measureText(`${lines[last]} ${word}`).width <= maxWidth) lines[last] += ` ${word}`;
    else lines.push(word);
  }
  return lines;
}

// One label. x, y is the middle of the (first) line.
// maxWidth shrinks the text to fit; with wrap: true it wraps onto more lines instead. Returns the height used.
export function text(ctx, str, x, y, { size = 20, color = '#fff', align = 'center', weight = 700, outline, maxWidth, wrap: wrapped = false, opacity = 1 } = {}) {
  setFont(ctx, size, weight);
  let lines = [String(str)];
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

// A big chunky title with an outline, a 3D edge and a gentle wave. x, y is the centre of the whole block.
// Long titles wrap, then shrink, so any name fits. Returns the height used.
export function banner(ctx, str, x, y, { size = 56, maxWidth = 400, maxLines = 3, color = '#fff', outline = '#000', time = 0, wave = 0.07, weight = 900 } = {}) {
  let lines;
  for (;;) {
    setFont(ctx, size, weight);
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
      const bob = Math.sin(time * 3 + letters.length * 0.55) * wave * size;
      letters.push({ ch, x: cx + widths[i] / 2, y: y + (row - (lines.length - 1) / 2) * size * 1.1 + bob });
      cx += widths[i];
    });
  });
  const depth = size * 0.1;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.24;
  ctx.strokeStyle = ctx.fillStyle = outline;
  for (const l of letters) {
    ctx.strokeText(l.ch, l.x, l.y + depth);
    ctx.strokeText(l.ch, l.x, l.y);
    ctx.fillText(l.ch, l.x, l.y + depth);
  }
  ctx.fillStyle = color;
  for (const l of letters) ctx.fillText(l.ch, l.x, l.y);
  return lines.length * size * 1.1;
}

// A rounded card with a soft drop shadow. x, y is the top-left.
export function panel(ctx, x, y, w, h, { color = '#fff', radius = 18, border = 'rgb(255 255 255 / 0.18)', lift = 6 } = {}) {
  ctx.fillStyle = 'rgb(0 0 0 / 0.22)';
  ctx.beginPath();
  ctx.roundRect(x, y + lift, w, h, radius);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = border;
  ctx.stroke();
}

// A button-like label centred on x, y, sized to its text. Returns its width.
export function pill(ctx, str, x, y, { size = 19, color = '#fff', ink = '#111', weight = 800, scale = 1, maxWidth = Infinity } = {}) {
  setFont(ctx, size, weight);
  const tw = Math.min(ctx.measureText(str).width, maxWidth - size * 2);
  const w = tw + size * 2;
  const h = size * 2.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  panel(ctx, -w / 2, -h / 2, w, h, { color, radius: h / 2, lift: 4 });
  text(ctx, str, 0, 1, { size, color: ink, weight, maxWidth: tw });
  ctx.restore();
  return w;
}
