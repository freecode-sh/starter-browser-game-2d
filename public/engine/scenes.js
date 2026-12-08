// Scene manager with a circular wipe between scenes.
// A scene is an object with any of: enter(game, data), update(dt, game), draw(ctx, game), hud(ctx, game), hidden(game).
//   draw() is the world: it shakes with game.fx and particles are drawn on top of it.
//   hud() is drawn last and never shakes: score, lives, pause overlay.
//   Set this.paused = true in a scene to hold the particles still as well.
// Switch with game.scenes.go('gameOver', { score }); the data arrives in that scene's enter().
export function createScenes(game, list, { first = Object.keys(list)[0], wipeTime = 0.5, wipeColor = '#000' } = {}) {
  const { width, height } = game.view;
  let current = list[first];
  let next = null;
  let t = 0.5; // 0 → 0.5 the wipe closes, 0.5 → 1 it opens on the new scene
  current.enter?.(game);

  return {
    get paused() { return Boolean(current.paused); },
    go(name, data) {
      if (next || !list[name]) return;
      next = { scene: list[name], data };
      t = t >= 1 ? 0 : 1 - t;
    },
    update(dt) {
      if (t < 1) t = Math.min(1, t + dt / Math.max(wipeTime, 0.01));
      if (next && t >= 0.5) {
        current = next.scene;
        current.enter?.(game, next.data);
        next = null;
      }
      // While the wipe is closing, the old scene holds still.
      if (!next) current.update?.(dt, game);
    },
    draw(ctx) {
      game.fx?.begin(ctx);
      current.draw?.(ctx, game);
      game.fx?.draw(ctx);
      game.fx?.end(ctx);
      current.hud?.(ctx, game);
      if (t >= 1) return;
      const open = Math.abs(t - 0.5) * 2;
      ctx.fillStyle = typeof wipeColor === 'function' ? wipeColor() : wipeColor;
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      ctx.arc(width / 2, height / 2, open * open * Math.hypot(width, height) * 0.55, 0, Math.PI * 2, true);
      ctx.fill('evenodd');
    },
    hidden: () => current.hidden?.(game),
  };
}
