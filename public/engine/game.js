// The engine. start(config, play) runs the whole game: page, screens, input, sound, sprites and juice.
// game/play.js only supplies setup(g), update(g, dt) and draw(g); everything it may call is on `g` below
// and is listed in the README.
import { createCanvas } from './canvas.js';
import { createLoop } from './loop.js';
import { createStorage } from './storage.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createFx } from './fx.js';
import { createBackdrop } from './backdrop.js';
import { createScreens } from './screens.js';
import { buildPage } from './page.js';
import { loadTheme, theme, color } from './theme.js';
import { drawSprite, sizeOf, isRound } from './sprites.js';
import { text } from './ui.js';
import { alpha, lighten, readable } from './color.js';
import { createTweens, ease, clamp, rand } from './math.js';

const DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

export function start(config, play) {
  const [W, H] = config.size || [480, 640];
  // ?look=paper and ?touch in the address preview another look or the touch buttons.
  const query = new URLSearchParams(location.search);
  loadTheme(query.get('look') || config.look);
  const isTouch = matchMedia('(pointer: coarse)').matches || query.has('touch');
  const page = buildPage(config, isTouch);
  const view = createCanvas(page.canvas, W, H);
  const { ctx } = view;
  const storage = createStorage(config.name || 'game');
  const input = createInput({ canvas: page.canvas, toGame: view.toGame, controls: config.controls, bar: page.bar });
  const audio = createAudio({ sounds: config.sounds, storage });
  const fx = createFx({ width: W, height: H });
  const tweens = createTweens();
  const backdrop = createBackdrop({ width: W, height: H, kind: config.backdrop, drift: config.drift });
  const sprites = { heart: { shape: 'heart', color: 'foe', size: 22 }, ...config.sprites };
  const spec = (name) => (typeof name === 'object' ? name : sprites[name] || { shape: 'square', color: 'hero' });
  const C = () => theme.colors;
  const at = (a, b) => (typeof a === 'object' ? a : { x: a, y: b });

  let list = []; // every sprite added with g.add
  let timers = {};
  let waits = [];
  let grid = null;
  let score = 0;
  let hurtOne = null; // the sprite that blinks after g.hurt
  let scene = 'title';
  let sceneTime = 0;
  let next = null;
  let wipe = 1; // 0 → 0.5 the wipe closes, 0.5 → 1 it opens on the new scene
  let paused = false;
  let ended = 0; // seconds left before the game-over screen
  const pop = { score: 1, lives: 1, level: 1, pause: 1, title: -260 };
  const shown = { score: 0, card: 0 };
  const result = { won: false, best: 0, isBest: false };
  const bump = (key, to = 1.4) => { pop[key] = to; tweens.to(pop, { [key]: 1 }, 0.35, { ease: ease.outBack }); };

  // Collision box of anything with x, y and a size: a sprite, { x, y, w, h } or { x, y, r }.
  function box(e) {
    const k = (e.hitbox ?? 1) * (e.scale ?? 1);
    if (e.r !== undefined && e.w === undefined) return { x: e.x, y: e.y, hw: e.r * k, hh: e.r * k, round: true };
    return { x: e.x, y: e.y, hw: ((e.w || 0) / 2) * k, hh: ((e.h || 0) / 2) * k, round: e.round ?? false };
  }
  function overlap(a, b) {
    a = box(a);
    b = box(b);
    if (a.round && b.round) return (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < (a.hw + b.hw) ** 2;
    if (a.round !== b.round) {
      const [c, r] = a.round ? [a, b] : [b, a];
      const nx = clamp(c.x, r.x - r.hw, r.x + r.hw);
      const ny = clamp(c.y, r.y - r.hh, r.y + r.hh);
      return (c.x - nx) ** 2 + (c.y - ny) ** 2 < c.hw ** 2;
    }
    return Math.abs(a.x - b.x) < a.hw + b.hw && Math.abs(a.y - b.y) < a.hh + b.hh;
  }
  const alive = (type) => list.filter((e) => !e.dead && e.type === type);

  const g = {
    w: W, h: H, top: 56, ctx, config, isTouch,
    lives: 0, level: 1, time: 0, safe: 0, best: storage.highScore(),
    get score() { return score; },
    set score(v) { if (v > score) bump('score', 1.3); score = v; },

    // --- Input ---
    pointer: input.pointer,
    held: input.held,
    pressed: input.pressed,
    get axisX() { return input.axis('left', 'right'); },
    get axisY() { return input.axis('up', 'down'); },
    arrow() {
      const name = Object.keys(DIRS).find(input.pressed);
      return name ? { x: DIRS[name][0], y: DIRS[name][1], col: DIRS[name][0], row: DIRS[name][1] } : null;
    },
    steer(e, speed, both = false) {
      let mx = g.axisX;
      let my = g.axisY;
      if (input.pointer.down) {
        mx = clamp((input.pointer.x - e.x) / 14, -1.5, 1.5);
        my = clamp((input.pointer.y - (isTouch ? 60 : 0) - e.y) / 14, -1.5, 1.5);
      }
      e.vx = mx * speed;
      if (both) e.vy = my * speed;
    },

    // --- Sprites that move and draw themselves ---
    add(type, props = {}) {
      const s = spec(props.sprite || type);
      const [w, h] = sizeOf(s);
      const e = { type, x: W / 2, y: H / 2, vx: 0, vy: 0, w, h, angle: 0, spin: 0, scale: 1, alpha: 1, age: 0, edge: 'none', z: 0, round: isRound(s), hitbox: s.hitbox ?? 1, grow: props.pop === false ? 1 : 0, punch: 0, ...props };
      list.push(e);
      return e;
    },
    all: alive,
    count: (type) => alive(type).length,
    remove(e) { e.dead = true; },
    clear(type) { for (const e of list) if (!type || e.type === type) e.dead = true; },
    overlap,
    hit: (a, type) => alive(type).find((b) => b !== a && overlap(a, b)) || null,
    collide(typeA, typeB, fn) {
      for (const a of alive(typeA)) for (const b of alive(typeB)) if (a !== b && !a.dead && !b.dead && overlap(a, b)) fn(a, b);
    },
    // Bounces `ball` off a sprite, a box or every sprite of a type. Returns what it hit, or null.
    // steer (try 1) aims the rebound by where it struck, for paddles.
    bounce(ball, target, steer = 0) {
      const t = typeof target === 'string' ? alive(target).find((b) => b !== ball && overlap(ball, b)) : target && overlap(ball, target) ? target : null;
      if (!t) return null;
      const a = box(ball);
      const b = box(t);
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const px = a.hw + b.hw - Math.abs(dx);
      const py = a.hh + b.hh - Math.abs(dy);
      if (px < py) {
        ball.x += Math.sign(dx) * px;
        ball.vx = Math.sign(dx) * Math.abs(ball.vx);
      } else {
        ball.y += Math.sign(dy) * py;
        ball.vy = Math.sign(dy) * Math.abs(ball.vy);
        if (steer) {
          const speed = Math.hypot(ball.vx, ball.vy);
          const angle = clamp(dx / b.hw, -1, 1) * steer;
          ball.vx = Math.sin(angle) * speed;
          ball.vy = Math.sign(dy) * Math.cos(angle) * speed;
        }
      }
      return t;
    },
    // Velocity from a direction: angle 0 is up, clockwise, in radians (the way sprites face).
    move(e, angle, speed) {
      e.vx = Math.sin(angle) * speed;
      e.vy = -Math.cos(angle) * speed;
    },
    angleTo: (a, b) => Math.atan2(b.x - a.x, a.y - b.y),
    dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    punch(e, amount = 0.35) { e.punch = amount; },

    // --- Time ---
    every(name, seconds) {
      timers[name] ??= g.time + seconds;
      if (g.time < timers[name]) return false;
      timers[name] = g.time + seconds;
      return true;
    },
    after(seconds, fn) { waits.push({ at: g.time + seconds, fn }); },

    // --- Grid games ---
    grid(cols, rows, { margin = 14, board = true } = {}) {
      const size = Math.floor(Math.min((W - margin * 2) / cols, (H - g.top - margin * 2) / rows));
      const w = size * cols;
      const h = size * rows;
      const x = (W - w) / 2;
      const y = g.top + (H - g.top - h) / 2;
      grid = {
        cols, rows, size, x, y, w, h, board,
        at: (col, row) => ({ x: x + (col + 0.5) * size, y: y + (row + 0.5) * size }),
        inside: (col, row) => col >= 0 && row >= 0 && col < cols && row < rows,
        // A random empty cell; `taken` is a list of { col, row }.
        free(taken = []) {
          const open = [];
          for (let col = 0; col < cols; col++) for (let row = 0; row < rows; row++) if (!taken.some((t) => t.col === col && t.row === row)) open.push({ col, row });
          return open[Math.floor(Math.random() * open.length)] || { col: 0, row: 0 };
        },
      };
      return grid;
    },
    cell(name, col, row, options = {}) {
      if (!grid) return;
      const s = spec(name);
      const p = grid.at(col, row);
      const fit = (grid.size * 0.9) / Math.max(...sizeOf(s));
      drawSprite(ctx, s, p.x, p.y, { ...options, scale: fit * (options.scale ?? 1) });
    },

    // --- Score, lives, levels, endings ---
    points(n, where) {
      g.score += n;
      if (where) fx.popup(`+${n}`, where.x, where.y - 16, { color: C().ink, outline: C().bg, size: 20 });
    },
    hurt(where) {
      if (g.safe > 0 || ended) return false;
      g.lives -= 1;
      g.safe = 1.3;
      hurtOne = where?.type ? where : null;
      audio.play('hurt');
      fx.shake(10, 0.35);
      fx.flash(C().foe, 0.25, 0.35);
      fx.freeze(0.09);
      if (where) fx.burst(where.x, where.y, { count: 16, color: [C().foe, '#fff'], speed: 280, size: 7 });
      bump('lives', 1.7);
      if (g.lives <= 0) g.end();
      return true;
    },
    end(won = false) {
      if (ended) return;
      ended = 1;
      result.won = won;
      audio.play(won ? 'win' : 'lose');
      if (won) return fx.flash(C().accent, 0.5, 0.4);
      fx.freeze(0.2);
      fx.shake(16, 0.5);
      if (!hurtOne) return;
      const col = color(hurtOne.color ?? spec(hurtOne.sprite || hurtOne.type).color);
      fx.burst(hurtOne.x, hurtOne.y, { count: 26, color: [col, lighten(col, 0.4), '#fff'], speed: 340, size: 8, life: 0.9 });
      fx.ring(hurtOne.x, hurtOne.y, { color: '#fff', radius: 90, life: 0.5, width: 8 });
      hurtOne.dead = true;
    },
    win() { g.end(true); },
    levelUp() {
      g.level += 1;
      audio.play('level');
      fx.flash(C().accent, 0.3, 0.25);
      fx.popup(`Level ${g.level}`, W / 2, H * 0.4, { color: C().accent, outline: C().bg, size: 40, life: 1.4 });
      bump('level', 1.6);
      return g.level;
    },

    // --- Juice ---
    sound: (name, pitch) => audio.play(name, pitch),
    burst(a, b, col, count) {
      const [p, c, n] = typeof a === 'object' ? [a, b, col] : [{ x: a, y: b }, col, count];
      fx.burst(p.x, p.y, { count: n ?? 12, color: [color(c ?? 'accent'), '#fff'], speed: 240, size: 6 });
    },
    boom(where, col = 'foe', size = 1) {
      const c = color(col);
      fx.burst(where.x, where.y, { count: Math.round(14 * size), color: [c, lighten(c, 0.4), '#fff'], speed: 260 * size, size: 7 });
      fx.ring(where.x, where.y, { color: c, radius: 46 * size });
      fx.shake(5 * size, 0.2);
      audio.play('boom', 1.3 - size * 0.3);
    },
    sparkle(where, col = 'gem') {
      const c = color(col);
      fx.burst(where.x, where.y, { count: 12, color: [c, '#fff'], shape: 'star', speed: 220, size: 7, gravity: 300 });
      fx.ring(where.x, where.y, { color: c, radius: 40 });
      audio.play('pickup');
    },
    trail(e, col) {
      fx.burst(e.x, e.y, { count: 1, color: color(col ?? e.color ?? spec(e.sprite || e.type).color), speed: 20, gravity: 0, size: Math.min(e.w, e.h) * 0.3, life: 0.3 });
    },
    shake: (amount = 8, seconds = 0.3) => fx.shake(amount, seconds),
    flash: (col = '#fff', seconds = 0.15) => fx.flash(color(col), seconds),
    freeze: (seconds = 0.08) => fx.freeze(seconds),
    popup(str, a, b, col) {
      const p = at(a, b);
      fx.popup(str, p.x, p.y, { color: color((typeof a === 'object' ? b : col) ?? 'ink'), outline: C().bg });
    },

    // --- Drawing by hand, inside draw(g) ---
    sprite: (name, x, y, options) => drawSprite(ctx, spec(name), x, y, options),
    rect(x, y, w, h, col = 'ink', radius = 0) {
      ctx.fillStyle = color(col);
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.fill();
    },
    circle(x, y, r, col = 'ink') {
      ctx.fillStyle = color(col);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 6.29);
      ctx.fill();
    },
    line(x1, y1, x2, y2, col = 'ink', width = 2) {
      ctx.strokeStyle = color(col);
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    },
    text: (str, x, y, { color: col, ...rest } = {}) => text(ctx, str, x, y, { outline: C().bg, ...rest, color: color(col ?? 'ink') }),
    color,
    rand,
    clamp,
    pick: (items) => items[Math.floor(Math.random() * items.length)],
  };

  const screens = createScreens(g, spec);
  page.setIcon(spec(config.cast?.[0] ?? Object.keys(config.sprites || {})[0]));
  page.showMuted(audio.muted);
  input.onFirstInput(audio.unlock);
  page.canvas.focus({ preventScroll: true });
  tweens.to(pop, { title: 0 }, 0.7, { ease: ease.outBack, delay: 0.2 });

  function go(name) {
    if (next) return;
    next = name;
    wipe = 0;
  }
  function enter(name) {
    scene = name;
    sceneTime = 0;
    fx.clear();
    if (name === 'play') {
      list = [];
      timers = {};
      waits = [];
      grid = null;
      hurtOne = null;
      score = 0;
      ended = 0;
      paused = false;
      Object.assign(g, { lives: config.lives ?? 3, level: 1, time: 0, safe: 0, best: storage.highScore() });
      play.setup?.(g);
      audio.play('start');
    } else {
      result.best = Math.max(score, storage.highScore());
      result.isBest = storage.submitScore(score);
      g.best = result.best;
      Object.assign(shown, { score: 0, card: 0 });
      tweens.to(shown, { card: 1 }, 0.45, { ease: ease.outBack, delay: 0.2 });
      tweens.to(shown, { score }, 0.8, {
        delay: 0.55,
        done() {
          if (!result.isBest) return;
          audio.play('best');
          fx.burst(W / 2, H * 0.36, { count: 40, color: [C().gem, C().hero, C().foe, '#fff'], speed: 420, size: 7, life: 1.3, gravity: 600 });
          fx.ring(W / 2, H * 0.42, { color: C().accent, radius: 150, life: 0.6, width: 8 });
        },
      });
    }
  }
  function setPaused(on) {
    if (scene !== 'play' || ended || paused === on) return;
    paused = on;
    pop.pause = 0;
    tweens.to(pop, { pause: 1 }, 0.25, { ease: ease.outBack });
    audio.play('pause');
  }

  function moveSprites(dt) {
    for (const e of list) {
      e.age += dt;
      e.grow = Math.min(1, e.grow + dt * 7);
      e.punch *= 1 - Math.min(1, dt * 9);
      e.hitEdge = null;
      if (e.gravity) e.vy += e.gravity * dt;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.angle += e.spin * dt;
      if (e.life !== undefined && (e.life -= dt) <= 0) e.dead = true;
      const hw = e.w / 2;
      const hh = e.h / 2;
      if (e.edge === 'wrap') {
        if (e.x < -hw) e.x += W + e.w; else if (e.x > W + hw) e.x -= W + e.w;
        if (e.y < -hh) e.y += H + e.h; else if (e.y > H + hh) e.y -= H + e.h;
      } else if (e.edge === 'clamp' || e.edge === 'bounce') {
        const side = e.x < hw ? 'left' : e.x > W - hw ? 'right' : e.y < hh ? 'top' : e.y > H - hh ? 'bottom' : null;
        if (!side) continue;
        e.hitEdge = side;
        e.x = clamp(e.x, hw, W - hw);
        e.y = clamp(e.y, hh, H - hh);
        if (e.edge === 'bounce') {
          if (side === 'left' || side === 'right') e.vx = (side === 'left' ? 1 : -1) * Math.abs(e.vx);
          else e.vy = (side === 'top' ? 1 : -1) * Math.abs(e.vy);
        }
      } else if (e.edge === 'die' && (e.x < -e.w - 60 || e.x > W + e.w + 60 || e.y < -e.h - 60 || e.y > H + e.h + 60)) e.dead = true;
    }
    list = list.filter((e) => !e.dead);
  }

  function update(dt) {
    // Hit pause: everything holds still for a few frames.
    if (fx.update(dt, paused)) return;
    input.poll();
    if (input.pressed('mute')) page.showMuted(audio.toggleMute());
    tweens.update(dt);
    sceneTime += dt;
    if (wipe < 1) wipe = Math.min(1, wipe + dt / 0.5);
    if (next && wipe >= 0.5) {
      enter(next);
      next = null;
    }
    if (next) return; // while the wipe closes, the old screen holds still
    if (!paused) backdrop.update(dt);
    const confirmed = input.pressed('go') || input.pressed('restart') || (input.first && input.pressed(input.first));
    if (scene === 'title') {
      if (confirmed) { audio.play('select'); go('play'); }
      return;
    }
    if (scene === 'over') {
      if (sceneTime > 0.9 && confirmed) go('play');
      return;
    }
    if (ended) {
      if ((ended -= dt) <= 0) { ended = 0.001; go('over'); }
      return;
    }
    if (input.pressed('pause') || (paused && input.pressed('go'))) setPaused(!paused);
    if (input.pressed('restart')) return go('play');
    if (paused) return;
    g.time += dt;
    g.safe = Math.max(0, g.safe - dt);
    const due = waits.filter((w) => g.time >= w.at);
    waits = waits.filter((w) => g.time < w.at);
    due.forEach((w) => w.fn());
    play.update?.(g, dt);
    moveSprites(dt);
  }

  function drawBoard() {
    const { x, y, w, h, size, cols, rows } = grid;
    ctx.fillStyle = alpha(C().line, 0.35);
    ctx.beginPath();
    ctx.roundRect(x - 4, y - 4, w + 8, h + 8, size * theme.radius + 4);
    ctx.fill();
    ctx.fillStyle = alpha(C().line, 0.4);
    for (let col = 0; col < cols; col++) for (let row = (col + 1) % 2; row < rows; row += 2) ctx.fillRect(x + col * size, y + row * size, size, size);
  }

  let scan = null;
  function screenGlass() {
    // Looks that glow get faint scanlines and darker corners, like an arcade screen.
    if (!scan) {
      const tile = Object.assign(document.createElement('canvas'), { width: 1, height: 3 });
      const t = tile.getContext('2d');
      t.fillStyle = '#000';
      t.fillRect(0, 0, 1, 1);
      scan = ctx.createPattern(tile, 'repeat');
    }
    const strength = readable(C().bg, 0.35, 1); // gentler on a light screen
    ctx.globalAlpha = 0.14 * strength;
    ctx.fillStyle = scan;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = strength;
    const shade = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.hypot(W, H) * 0.62);
    shade.addColorStop(0, 'rgb(0 0 0 / 0)');
    shade.addColorStop(1, 'rgb(0 0 0 / 0.3)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }

  function render() {
    fx.begin(ctx);
    backdrop.draw(ctx);
    if (scene === 'play') {
      if (grid?.board) drawBoard();
      play.draw?.(g);
      for (const e of [...list].sort((a, b) => a.z - b.z)) {
        const blink = e === hurtOne && g.safe > 0 && Math.floor(g.safe * 10) % 2;
        drawSprite(ctx, spec(e.sprite || e.type), e.x, e.y, { w: e.w, h: e.h, angle: e.angle, scale: e.scale * (0.3 + 0.7 * ease.outBack(e.grow)) * (1 + e.punch), alpha: e.alpha * (blink ? 0.3 : 1), color: e.color, face: e.face, squash: e.squash });
      }
    }
    fx.draw(ctx);
    fx.end(ctx);
    if (theme.glow) screenGlass();
    if (scene === 'title') screens.title(ctx, sceneTime, pop.title);
    else if (scene === 'over') screens.over(ctx, sceneTime, shown, result);
    else {
      screens.hud(ctx, pop);
      if (paused) screens.pause(ctx, pop.pause, audio.muted);
    }
    if (wipe >= 1) return;
    // The wipe between screens: an iris, round or square to match the look.
    const open = Math.abs(wipe - 0.5) * 2;
    const r = open * open * Math.hypot(W, H) * 0.55;
    ctx.fillStyle = C().ink === C().panelInk ? C().bg : C().ink;
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    if (theme.radius < 0.2) ctx.rect(W / 2 - r, H / 2 - r, r * 2, r * 2);
    else ctx.arc(W / 2, H / 2, r, 0, 6.29);
    ctx.fill('evenodd');
  }

  createLoop({ update, render, onHidden: () => setPaused(true) }).start();
  return g;
}
