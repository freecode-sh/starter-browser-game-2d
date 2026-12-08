// Fixed logical size (width x height) scaled to fit any screen, sharp on high-DPI displays.
// Leftover space around the canvas is the page background (letterboxing).
export function createCanvas(canvas, width, height) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const scale = Math.min(innerWidth / width, innerHeight / height);
    const dpr = window.devicePixelRatio || 1;
    canvas.style.width = `${Math.floor(width * scale)}px`;
    canvas.style.height = `${Math.floor(height * scale)}px`;
    canvas.width = Math.round(width * scale * dpr);
    canvas.height = Math.round(height * scale * dpr);
    // From here on, draw in logical units: 0..width by 0..height.
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  }

  // Screen coordinates (e.g. from a pointer event) to game coordinates.
  function toGame(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * width, y: ((clientY - r.top) / r.height) * height };
  }

  addEventListener('resize', resize);
  resize();
  return { ctx, width, height, toGame };
}
