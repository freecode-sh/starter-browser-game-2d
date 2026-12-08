// Builds the page around the canvas from config: tab title, icon, touch buttons and keyboard hints.
import { drawSprite, sizeOf } from './sprites.js';

const ARROWS = { left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', up: 'M5 15l7-7 7 7', down: 'M5 9l7 7 7-7' };
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
const icon = (...paths) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = paths.map((p) => (p.includes('class') ? `<path ${p}/>` : `<path d="${p}"/>`)).join('');
  return svg;
};
const button = (action, label, ...kids) => {
  const b = el('button', { type: 'button', title: label }, ...kids);
  b.dataset.action = action;
  b.setAttribute('aria-label', label);
  return b;
};

export function buildPage(config, isTouch) {
  const { move = 'sides', moveLabel = 'Move', buttons = {} } = config.controls || {};
  document.title = config.name;
  document.documentElement.classList.toggle('touch', isTouch);
  const canvas = document.getElementById('game');
  const bar = document.getElementById('controls');
  const dirs = move === 'four' ? ['up', 'left', 'down', 'right'] : move === 'sides' ? ['left', 'right'] : [];
  const names = Object.keys(buttons);

  const pad = el('div', { className: `pad ${move}` }, ...dirs.map((d) => button(d, d, icon(ARROWS[d]))));
  const hints = el('p', { className: 'hints' });
  const hint = (keys, label) => hints.append(el('span', {}, ...keys.map((k) => el('kbd', {}, k)), label));
  if (dirs.length) hint(move === 'four' ? ['←', '↑', '↓', '→'] : ['←', '→'], moveLabel);
  names.forEach((name, i) => hint([i ? 'X' : 'Space'], buttons[name]));
  hint(['P'], 'Pause');
  const mute = button('mute', 'Sound (M)', icon('M4 9.5v5h3.5L12 18V6L7.5 9.5z', 'class="on" d="M16 9a4.5 4.5 0 0 1 0 6"', 'class="off" d="M16 9.5l5 5m0-5l-5 5"'));
  const tools = el('div', { className: 'tools' }, button('pause', 'Pause (P)', icon('M9 6v12M15 6v12')), mute);
  const acts = el('div', { className: 'acts' }, ...names.slice(0, 2).reverse().map((name) => button(name, buttons[name], el('span', {}, buttons[name]))));
  bar.replaceChildren(pad, hints, tools, acts);
  canvas.setAttribute('aria-label', `${config.name}. ${config.tagline || ''}`);

  return {
    canvas,
    bar,
    showMuted: (muted) => mute.setAttribute('aria-pressed', muted),
    // The tab icon is one of the game's own sprites.
    setIcon(spec) {
      const c = el('canvas', { width: 64, height: 64 });
      const [w, h] = sizeOf(spec);
      drawSprite(c.getContext('2d'), spec, 32, 32, { scale: 52 / Math.max(w, h) });
      const link = document.querySelector('link[rel="icon"]') || document.head.appendChild(el('link', { rel: 'icon' }));
      link.href = c.toDataURL();
    },
  };
}
