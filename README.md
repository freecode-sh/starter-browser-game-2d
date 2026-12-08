# Browser Game 2D

A complete 2D arcade game that already runs: title, pause, game-over and high-score screens, HUD, keyboard, touch, gamepad, sound, particles, screen shake. You only write the rules.

## Make it yours

Edit two files, in this order. Everything you need to know about them is on this page.

1. `public/game/config.js` (2 KB): name, tagline, `look`, backdrop, lives, HUD fields, controls, sprites, tuning numbers. Edit the values in place.
2. `public/game/play.js` (2 KB): the rules. For a different game, replace the whole file: `setup(g)`, `update(g, dt)`, `draw(g)`, using only the `g` functions below. Keep it small; the engine does the rest.

Colours and fonts of a look: `public/theme.css` (3 KB, one block per look). Open it only to change a colour.

## Leave alone

Never open or edit: `public/engine/` (the cheat sheet below is its whole API), `public/index.html`, `public/styles.css`, `public/main.js`, `wrangler.jsonc`, `freecode.jsonc`, `LICENSE`, this README. The page title, tab icon, touch buttons, key hints and every screen are built from `config.js`.

## config.js options

- `look`: `'arcade'` (neon, mono type), `'candy'` (round, glossy), `'paper'` (ink on paper, serif), `'lcd'` (four-tone handheld). Each has light and dark.
- `backdrop`: `'stars' | 'grid' | 'dots' | 'hills' | 'plain'`; `drift: [x, y]` moves it.
- `size`: `[480, 640]` tall or `[640, 480]` wide. Game units; scaled crisply to any screen.
- `lives`, `hud`: any of `'score'`, `'best'`, `'level'`, `'lives'`, plus your own word `'combo'` to show `g.combo`.
- `controls.move`: `'sides'`, `'four'` or `'none'` (touch pad and key hint). `controls.buttons`: up to two, `{ fire: 'Fire' }`; the key is the action name for `g.pressed('fire')`. First button is Space or a tap, second is X.
- `text`: `start`, `startTouch`, `over`, `win`, `paused`, `again`, `againTouch`, `newBest`.
- `sprites`: `name: { size: 30, shape: 'star', color: 'gem' }` or `name: { size: 40, pixels: ['.aa.', 'abba'], colors: { a: 'hero', b: '#fff' } }`. `size` is the width, or `[width, height]`. Shapes: `circle ring coin square pill blob triangle diamond ship plus hex star rock heart`. Optional `face: 'happy' | 'angry' | 'ouch'`, `hitbox: 0.8` (smaller collision). Colours `'hero' 'foe' 'gem' 'extra' 'accent' 'ink' 'line'` follow the look; any CSS colour works too.
- `cast`: sprite names shown on the title screen. `sounds`: extra sounds. `tune`: your own numbers.

## play.js shape

```js
import { config } from './config.js';
let ship;
export function setup(g) { ship = g.add('ship', { x: g.w / 2, y: g.h - 60, edge: 'clamp' }); } // each new game
export function update(g, dt) { g.steer(ship, 300); }  // 60 times a second
export function draw(g) {}  // optional, drawn under the sprites
```

Keep your own state in `let` variables and reset them in `setup`. The engine resets score, lives, level, sprites and timers, handles pause and restart, and shows game over.

## Engine cheat sheet: everything on `g`

**State** `g.w`, `g.h` size · `g.top` (56, the HUD is above it) · `g.score` · `g.lives` · `g.level` · `g.time` seconds played · `g.best` · `g.safe` (above 0 just after a hit).

**Sprites** have `x, y` (centre), `vx, vy` (units per second), `w, h, angle, spin, scale, alpha, color, face, age, z`.
- `g.add(name, props)` adds a sprite declared in config and returns it. It moves by `vx, vy` and draws itself. Props: any field above, `sprite: 'other'` to draw another sprite, `gravity`, `life` (seconds until removed), `edge`.
- `edge`: `'wrap'` (comes back on the other side), `'clamp'` (stays on screen), `'bounce'` (bounces off all four sides), `'die'` (removed off screen), `'none'`. After clamp or bounce, `e.hitEdge` is `'left' | 'right' | 'top' | 'bottom'` for one frame.
- `g.all(name)` list · `g.count(name)` · `g.remove(e)` · `g.clear(name)` removes all of them (no name: everything).
- `g.move(e, angle, speed)` sets velocity; angle 0 is up, clockwise, radians · `g.angleTo(a, b)` · `g.dist(a, b)`.

**Collisions**
- `g.collide('bullet', 'rock', (bullet, rock) => { ... })` runs for every touching pair.
- `g.hit(e, 'rock')` first rock touching `e`, or null · `g.overlap(a, b)` true or false; also takes `{ x, y, w, h }` or `{ x, y, r }`.
- `g.bounce(ball, 'brick')` or `g.bounce(ball, paddle, 1)`: bounces the ball off it and returns what was hit, or null. The 1 aims the rebound by where it hit the paddle.

**Input** actions: `'left' 'right' 'up' 'down'` and your button names.
- `g.held('left')` while down · `g.pressed('fire')` once per press · `g.axisX`, `g.axisY` are -1, 0 or 1.
- `g.steer(e, speed)` moves `e` left and right with keys, touch pad or dragging; `g.steer(e, speed, true)` also up and down.
- `g.arrow()` direction pressed or swiped this frame: `{ x, y, col, row }` (for left: -1, 0), or null.
- `g.pointer` is `{ x, y, down }` in game units.

**Time** `if (g.every('rock', 1.2)) spawn()` is true once every 1.2 seconds (one name per timer; the number may change) · `g.after(2, () => { ... })`.

**Score and endings** `g.score += 10` · `g.points(10, e)` adds and floats "+10" · `g.hurt(e)` loses a life with shake, flash and blinking, ends the game at zero, ignored while `g.safe` · `g.end()` game over now · `g.win()` · `g.levelUp()` adds a level with a banner.

**Juice** `g.boom(e, 'foe', 1)` explosion (colour, size) · `g.sparkle(e, 'gem')` pickup · `g.burst(e, 'hero', 12)` particles · `g.trail(e)` · `g.punch(e)` squish · `g.shake(8)` · `g.flash('accent')` · `g.freeze(0.08)` hit pause · `g.popup('Nice!', e)`.
`g.sound(name, pitch)`: `shoot boom pickup bounce jump blip power tick hurt level win lose select`.

**Drawing in `draw(g)`** `g.sprite(name, x, y, { scale, angle, alpha, color, w, h })` · `g.rect(x, y, w, h, color, radius)` (top-left) · `g.circle(x, y, r, color)` · `g.line(x1, y1, x2, y2, color, width)` · `g.text('Hi', x, y, { size, color, align })` · `g.ctx` is the canvas context.

**Helpers** `g.rand(a, b)` · `g.pick(list)` · `g.clamp(v, lo, hi)` · `g.color('hero')`.

## Grid games (snake, puzzles, tetris)

```js
const grid = g.grid(18, 22);          // in setup: a centred board, drawn for you
if (g.every('step', 0.12)) { ... }    // in update: move one cell per tick
g.cell('apple', col, row);            // in draw: a sprite in a cell (options as g.sprite)
```

`grid.cols`, `grid.rows`, `grid.size` · `grid.inside(col, row)` · `grid.free(listOfCells)` random empty `{ col, row }` · `grid.at(col, row)` centre `{ x, y }` for effects. Read `g.arrow()` every frame and remember it; apply it on the tick.

## Recipes

- **Shooter**: `buttons: { fire: 'Fire' }`. `g.steer(ship, 320)`; `if (g.held('fire') && g.every('shot', 0.2)) g.add('shot', { x: ship.x, y: ship.y - 20, vy: -600, edge: 'die' })`; spawn rocks with `g.every`, `vy` and `edge: 'die'`; `g.collide('shot', 'rock', ...)` with `g.boom` and `g.points`; `g.collide('ship', 'rock', ...)` with `g.hurt(ship)`.
- **Asteroids style**: `ship.angle += g.axisX * 4 * dt`, thrust with `g.move`, `edge: 'wrap'`.
- **Breakout**: ball with `edge: 'bounce'`; `if (ball.hitEdge === 'bottom') g.hurt(ball)`; `g.bounce(ball, paddle, 1)`; `const brick = g.bounce(ball, 'brick')`. Lay bricks with two loops and `color`.
- **Platformer or runner**: `gravity: 1800`, set `vy = -600` on `g.pressed('jump')` when on the ground; land with `g.hit(player, 'ground')`.
- **Restyle only**: change `look`, `backdrop`, `name`, `tagline` and sprite shapes in `config.js`; `play.js` stays.

## Run

`npx wrangler dev`, or any static server on `public/`. Add `?touch` to the address to see the touch buttons on a computer, `?look=paper` to preview a look. No build step, no dependencies.
