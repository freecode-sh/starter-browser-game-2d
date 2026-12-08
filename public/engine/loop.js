// Fixed-timestep loop: update() always gets the same dt, so physics behaves the same on any screen.
// Pauses itself when the tab is hidden and resumes without a time jump.
export function createLoop({ update, render, step = 1 / 60, onHidden = () => {} }) {
  let last = 0;
  let acc = 0;
  let raf = 0;

  function frame(now) {
    raf = requestAnimationFrame(frame);
    // Cap the gap so a slow frame cannot trigger a long burst of catch-up updates.
    acc += Math.min((now - last) / 1000, 0.25);
    last = now;
    while (acc >= step) {
      update(step);
      acc -= step;
    }
    render();
  }

  function start() {
    if (raf) return;
    last = performance.now();
    acc = 0;
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stop();
      onHidden();
    } else {
      start();
    }
  });

  return { start, stop };
}
