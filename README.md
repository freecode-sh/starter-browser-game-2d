# Browser Game 2D

A 2D canvas game skeleton: game loop, keyboard/touch/gamepad input, scenes, collisions, sound and high score are done. The sample game (dodge falling blocks, catch stars) is small and meant to be replaced.

## Run locally

`npx wrangler dev`

## Where to change things

- Title, canvas size, colours (light and dark), speeds, lives, sounds, key bindings: `public/game/config.js`
- The game rules and drawing (replace this to make a different game): `public/game/play.js`, exported as `play`
- Title and game-over screens, adding a new scene (e.g. a level select): `public/game/scenes.js`
- Page layout, touch buttons, page colours: `public/index.html`, `public/styles.css`
- Wiring of engine and scenes: `public/main.js`

## How a scene works

A scene is `{ enter(game), update(dt), draw(ctx), hidden() }`. `dt` is a fixed 1/60 second. Inside, use the shared `game` object:

- `game.input.action('left')` held, `game.input.pressed('action')` just pressed this frame, `game.input.pointer` (`x`, `y`, `down`, in game units)
- `game.audio.play('star')` (sounds are defined in config), `game.storage.submitScore(n)` returns true on a new best
- `game.scenes.go('play')` switches scene
- Helpers in `engine/collide.js`: `rectsOverlap`, `circlesOverlap`, `circleRect`, `pointInRect`

To add an action (say "jump"), add keys and gamepad buttons under `bindings` in config.js; for a touch button add a `data-action="jump"` button in index.html.

Drawing uses a fixed `width` x `height` from config; the engine scales it to any screen.
