// Colour helpers. They accept any CSS colour.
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
