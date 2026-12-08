// One API for keyboard, touch, mouse and gamepad.
// Actions are always: left, right, up, down, the button names from config.controls.buttons,
// plus go (start), pause, restart and mute. A swipe on the game presses a direction; a tap presses go
// and the first button, and holding a finger down holds that button.
export function createInput({ canvas, toGame, controls = {}, bar }) {
  const [first, second] = Object.keys(controls.buttons || {});
  const keys = {
    left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
    go: ['Space', 'Enter'], pause: ['KeyP', 'Escape'], restart: ['KeyR'], mute: ['KeyM'],
  };
  const pad = { left: [14], right: [15], up: [12], down: [13], go: [0, 9], pause: [9], restart: [3] };
  if (first) {
    // With a left/right game, Up also presses the first button (jump, fire).
    keys[first] = ['Space', 'KeyZ', ...(controls.move === 'sides' ? ['ArrowUp', 'KeyW'] : [])];
    pad[first] = [0];
  }
  if (second) {
    keys[second] = ['KeyX', 'ShiftLeft', 'ShiftRight'];
    pad[second] = [1, 2];
  }

  const down = new Set(); // key codes held
  const touched = new Map(); // touch-button action -> number of fingers on it
  const queued = new Set(); // presses that happened between two frames
  let held = new Set();
  let pressedNow = new Set();
  let onFirst = null;
  const pointer = { x: 0, y: 0, down: false };

  function noteInput() {
    const cb = onFirst;
    onFirst = null;
    cb?.();
  }
  const actionsFor = (code) => Object.keys(keys).filter((a) => keys[a].includes(code));

  addEventListener('keydown', (e) => {
    const actions = actionsFor(e.code);
    // Space and Enter on a focused page button press that button, not the game.
    if (!actions.length || e.metaKey || e.ctrlKey || (e.target.tagName === 'BUTTON' && /Space|Enter/.test(e.code))) return;
    e.preventDefault(); // stops arrows and space from scrolling the page
    noteInput();
    if (!down.has(e.code)) actions.forEach((a) => queued.add(a));
    down.add(e.code);
  });
  addEventListener('keyup', (e) => down.delete(e.code));
  addEventListener('blur', () => { down.clear(); touched.clear(); pointer.down = false; });

  // On-screen buttons: <button data-action="left">. They work with touch, mouse and keyboard.
  function press(btn, on) {
    const a = btn.dataset.action;
    touched.set(a, Math.max(0, (touched.get(a) || 0) + (on ? 1 : -1)));
    btn.classList.toggle('active', touched.get(a) > 0);
    if (on) { queued.add(a); noteInput(); }
  }
  bar?.querySelectorAll('[data-action]').forEach((btn) => {
    let on = false;
    const release = () => { if (on) { on = false; press(btn, false); } };
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); btn.setPointerCapture(e.pointerId); if (!on) { on = true; press(btn, true); } });
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);
    btn.addEventListener('click', (e) => { if (e.detail === 0) { queued.add(btn.dataset.action); noteInput(); } });
  });

  // The game itself: pointer position, taps and swipes.
  let from = null;
  const place = (e) => Object.assign(pointer, toGame(e.clientX, e.clientY));
  canvas.addEventListener('pointerdown', (e) => {
    place(e);
    pointer.down = true;
    from = { x: e.clientX, y: e.clientY };
    queued.add('go');
    if (first) queued.add(first);
    noteInput();
    canvas.focus({ preventScroll: true });
  });
  canvas.addEventListener('pointermove', (e) => {
    place(e);
    if (!from) return;
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    if (Math.hypot(dx, dy) < 26) return;
    queued.add(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
    from = { x: e.clientX, y: e.clientY }; // keep swiping without lifting the finger
  });
  addEventListener('pointerup', () => { pointer.down = false; from = null; });
  addEventListener('pointercancel', () => { pointer.down = false; from = null; });

  function readGamepad(now) {
    const gp = [...(navigator.getGamepads?.() || [])].find(Boolean);
    if (!gp) return;
    for (const a of Object.keys(pad)) if (pad[a].some((i) => gp.buttons[i]?.pressed)) now.add(a);
    const [x = 0, y = 0] = gp.axes;
    if (x < -0.5) now.add('left');
    if (x > 0.5) now.add('right');
    if (y < -0.5) now.add('up');
    if (y > 0.5) now.add('down');
    if (now.size) noteInput();
  }

  return {
    pointer,
    first,
    // Call once at the start of each update step.
    poll() {
      const prev = held;
      held = new Set();
      for (const code of down) actionsFor(code).forEach((a) => held.add(a));
      for (const [a, n] of touched) if (n > 0) held.add(a);
      if (pointer.down && first) held.add(first);
      readGamepad(held);
      pressedNow = new Set(queued);
      for (const a of held) if (!prev.has(a)) pressedNow.add(a);
      queued.clear();
    },
    held: (name) => held.has(name),
    pressed: (name) => pressedNow.has(name),
    axis: (neg, pos) => (held.has(pos) ? 1 : 0) - (held.has(neg) ? 1 : 0),
    onFirstInput(cb) { onFirst = cb; },
  };
}
