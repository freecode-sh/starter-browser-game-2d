// Fixed logical size (width x height) scaled to fit the element around the canvas, sharp on high-DPI displays.
// Draw in game units (0..width by 0..height); the engine handles every screen size.
export function createCanvas(canvas, width, height) {
  const ctx = canvas.getContext('2d');
  const box = canvas.parentElement;

  function resize() {
    const scale = Math.min(box.clientWidth / width, box.clientHeight / height) || 1;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.floor(width * scale);
    const h = Math.floor(height * scale);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    // The page uses this to line the controls up with the canvas.
    document.documentElement.style.setProperty('--canvas-w', `${w}px`);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    // From here on, draw in logical units.
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  }

  // Screen coordinates (e.g. from a pointer event) to game coordinates.
  function toGame(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * width, y: ((clientY - r.top) / r.height) * height };
  }

  new ResizeObserver(resize).observe(box);
  resize();
  return { ctx, width, height, toGame };
}
