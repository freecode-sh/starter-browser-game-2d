# Browser Game 2D

A 2D canvas game skeleton that already feels like a finished arcade game. The engine draws sprites with code (no image files) and brings particles, screen shake, hit pause, tweens, floating score text, an animated backdrop, scene wipes and synthesized sound. The sample game (dodge the grumpy blocks, catch the stars) is small and meant to be replaced.

## Run locally

`npx wrangler dev`. Add `?touch` to the address to preview the touch buttons on a computer.

## Where to change things

- Name, tagline, canvas size, speeds, lives, juice amounts, sounds, key bindings: `public/game/config.js`
- Colours: the named `palettes` in `public/game/config.js`. `theme` picks one for light mode and one for dark (`day`, `night`, `sunset`, `arcade` are ready). Edit a value or add a palette and everything re-skins, including the page.
- How the player, blocks, stars and backdrop look: `public/game/art.js`
- The game rules (replace this to make a different game): `public/game/play.js`
- Title and game-over screens, adding a scene (level select, shop): `public/game/scenes.js`
- Page layout, on-screen buttons and keyboard hints: `public/index.html`, `public/styles.css`
- Wiring of engine and scenes: `public/main.js`

`public/engine/` knows nothing about the sample game; change it only to add a general helper.

## How a scene works

A scene is `{ enter(game, data), update(dt, game), draw(ctx, game), hud(ctx, game), hidden(game) }`. `dt` is a fixed 1/60 second. `draw` is the world (it shakes, particles go on top); `hud` is drawn last and never shakes. Draw in game units, `config.width` x `config.height`; the engine scales to any screen.

To add an action (say "dash"), add keys and gamepad buttons under `bindings` in config.js; for an on-screen button add `<button data-action="dash">` in index.html.

## Engine helpers

Import from `public/engine/`, or use the shared `game` object every scene receives.

| Helper | One-line use |
| --- | --- |
| Input | `game.input.action('left')` held, `game.input.pressed('jump')` this frame, `game.input.axis('left', 'right')` gives -1, 0 or 1, `game.input.pointer` is `{ x, y, down }` |
| Scenes | `game.scenes.go('gameOver', { score })` switches with a wipe |
| Sound | `game.audio.play('collect', { pitch: 1.2 })`; sounds are note lists in config.js |
| High score | `game.storage.submitScore(n)` returns true on a new best; `game.storage.highScore()`; `get(key, fallback)`, `set(key, value)` |
| Particles | `game.fx.burst(x, y, { count: 12, color: c.pickup, shape: 'star', speed: 200 })` (`'dot'`, `'square'`, `'star'`), `game.fx.ring(x, y, { color })` |
| Screen shake | `game.fx.shake(10, 0.35)` |
| Hit flash | `game.fx.flash(c.enemy, 0.2)` |
| Hit pause | `game.fx.freeze(0.08)` |
| Floating text | `game.fx.popup('+10', x, y, { color: '#fff', outline: c.outline })` |
| Tweens | `game.tweens.to(obj, { scale: 1 }, 0.3, { ease: ease.outBack, delay: 0.1, done() {} })` |
| `tween.js` | `ease.in`, `out`, `inOut`, `outBack`, `linear`; `clamp(v, lo, hi)`, `lerp(a, b, t)`, `rand(a, b)`, `pulse(time, perSecond)` |
| `sprite.js` body | `body(ctx, x, y, w, h, { color, face: 'happy', look: [1, 0], squash: 0.1 })`; faces: `'happy'`, `'angry'`, `'ouch'`; x, y is the top-left |
| `sprite.js` shapes | `orb(ctx, x, y, r, { color })`, `star(ctx, x, y, r, { color, spin })`, `poly(ctx, x, y, r, 3, { color, spin })`, `heart(ctx, x, y, r, { color, empty })`; x, y is the centre |
| `sprite.js` extras | `face(ctx, x, y, size, { mood })`, `shadow(ctx, x, groundY, width)`, `glow(ctx, x, y, r, color)` |
| `sprite.js` colour | `lighten(color, 0.3)`, `darken(color, 0.3)`, `mix(a, b, 0.5)`, `alpha(color, 0.5)`, `readable(background)` gives dark or light text |
| `ui.js` | `text(ctx, 'Score 10', x, y, { size: 24, align: 'left', outline: c.outline, maxWidth: 200 })`, `banner(ctx, title, x, y, { outline: c.outline, time })`, `panel(ctx, x, y, w, h, { color: c.panel })`, `pill(ctx, 'Start', x, y, { color: c.accent })` |
| `background.js` | `const bg = createBackground({ width, height, horizon, drift: [-60, 0] })`, then `bg.update(dt)` and `bg.draw(ctx, colors())` |
| `collide.js` | `rectsOverlap(a, b)`, `circlesOverlap(a, b)`, `circleRect(circle, rect)`, `pointInRect(p, rect)` |

Rectangles are `{ x, y, w, h }`, circles `{ x, y, r }`. `colors()` from config.js returns the active palette; always take colours from it.
