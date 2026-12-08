// One API for keyboard, touch and gamepad:
//   input.action('left')   true while held
//   input.pressed('jump')  true for the one frame it went down
//   input.pointer          { x, y, down } in game units
export function createInput({ bindings, canvas, toGame, buttons }) {
  const keys = new Set(); // key codes held
  const touched = new Map(); // touch-button action -> number of fingers on it
  const queued = new Set(); // presses that happened between two frames
  let held = new Set();
  let prev = new Set();
  let pressedNow = new Set();
  let firstInputCallback = null;
  const pointer = { x: 0, y: 0, down: false };

  function noteInput() {
    if (firstInputCallback) {
      const cb = firstInputCallback;
      firstInputCallback = null;
      cb();
    }
  }

  const actionsForKey = (code) => Object.keys(bindings.keys).filter((a) => bindings.keys[a].includes(code));

  addEventListener('keydown', (e) => {
    const actions = actionsForKey(e.code);
    // Space and Enter on a focused page button press that button, not the game.
    if (!actions.length || (e.target.tagName === 'BUTTON' && /Space|Enter/.test(e.code))) return;
    e.preventDefault(); // stops arrows and space from scrolling the page
    noteInput();
    if (!keys.has(e.code)) actions.forEach((a) => queued.add(a));
    keys.add(e.code);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => { keys.clear(); touched.clear(); pointer.down = false; });

  // Buttons in the page: <button data-action="left">. They work with touch, mouse and keyboard.
  function press(btn, on) {
    const a = btn.dataset.action;
    touched.set(a, Math.max(0, (touched.get(a) || 0) + (on ? 1 : -1)));
    btn.classList.toggle('active', touched.get(a) > 0);
    if (on) { queued.add(a); noteInput(); }
  }
  buttons?.querySelectorAll('[data-action]').forEach((btn) => {
    let down = false;
    const release = () => { if (down) { down = false; press(btn, false); } };
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); btn.setPointerCapture(e.pointerId); if (!down) { down = true; press(btn, true); } });
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);
    // Keyboard activation (Tab to the button, then Enter).
    btn.addEventListener('click', (e) => { if (e.detail === 0) { queued.add(btn.dataset.action); noteInput(); } });
  });

  // Tapping or clicking the canvas counts as the 'action' button (start, retry) and sets input.pointer.
  function movePointer(e) { Object.assign(pointer, toGame(e.clientX, e.clientY)); }
  canvas.addEventListener('pointerdown', (e) => { movePointer(e); pointer.down = true; queued.add('action'); noteInput(); canvas.focus({ preventScroll: true }); });
  canvas.addEventListener('pointermove', movePointer);
  addEventListener('pointerup', () => { pointer.down = false; });

  function readGamepad(now) {
    const pad = [...(navigator.getGamepads?.() || [])].find(Boolean);
    if (!pad) return;
    for (const a of Object.keys(bindings.pad)) {
      if (bindings.pad[a].some((i) => pad.buttons[i]?.pressed)) now.add(a);
    }
    const [x = 0, y = 0] = pad.axes;
    if (x < -0.5) now.add('left');
    if (x > 0.5) now.add('right');
    if (y < -0.5) now.add('up');
    if (y > 0.5) now.add('down');
    if (now.size) noteInput();
  }

  return {
    pointer,
    bindings,
    // Call once at the start of each update step.
    poll() {
      prev = held;
      held = new Set();
      for (const code of keys) actionsForKey(code).forEach((a) => held.add(a));
      for (const [a, n] of touched) if (n > 0) held.add(a);
      readGamepad(held);
      pressedNow = new Set(queued);
      for (const a of held) if (!prev.has(a)) pressedNow.add(a);
      queued.clear();
    },
    action: (name) => held.has(name),
    pressed: (name) => pressedNow.has(name),
    // -1, 0 or 1 from two actions: input.axis('left', 'right')
    axis: (neg, pos) => (held.has(pos) ? 1 : 0) - (held.has(neg) ? 1 : 0),
    onFirstInput(cb) { firstInputCallback = cb; },
  };
}
