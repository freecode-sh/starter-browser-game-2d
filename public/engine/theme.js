// Reads the active look from theme.css so the canvas and the page share one set of colours, fonts and shapes.
const root = document.documentElement;
const NAMES = ['bg', 'bg2', 'ink', 'line', 'panel', 'panelInk', 'accent', 'hero', 'foe', 'gem', 'extra'];
const probe = document.createElement('i');
probe.hidden = true;

export const theme = { colors: {}, font: 'system-ui, sans-serif', caps: false, radius: 0.2, outline: 0, glow: 0, shade: 0 };

function read() {
  if (!probe.isConnected) root.append(probe);
  const style = getComputedStyle(root);
  for (const name of NAMES) {
    // Going through a real `color` resolves light-dark() to the colour in use right now.
    probe.style.color = `var(--${name.replace('I', '-i')})`;
    theme.colors[name] = getComputedStyle(probe).color;
  }
  const number = (name, fallback) => {
    const v = parseFloat(style.getPropertyValue(name));
    return Number.isFinite(v) ? v : fallback;
  };
  theme.font = style.getPropertyValue('--font').trim() || 'system-ui, sans-serif';
  theme.caps = style.getPropertyValue('--caps').trim() === 'uppercase';
  theme.radius = number('--radius', 0.2);
  theme.outline = number('--outline', 0);
  theme.glow = number('--glow', 0);
  theme.shade = number('--shade', 0);
}

export function loadTheme(look) {
  if (look) root.dataset.look = look;
  read();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', read);
}

// A theme colour by name ('hero', 'foe', 'gem', 'extra', 'accent', 'ink', 'bg', 'line', 'panel'); any other CSS colour passes through.
export const color = (name) => theme.colors[name] || name || theme.colors.hero;
