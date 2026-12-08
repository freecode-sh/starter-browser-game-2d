// The screens the engine owns: title, HUD, pause and game over. All wording and choices come from config.
import { theme } from './theme.js';
import { text, banner, panel, pill } from './ui.js';
import { drawSprite, sizeOf } from './sprites.js';
import { alpha } from './color.js';
import { pulse } from './math.js';

const WORDS = {
  start: 'Press Space to start', startTouch: 'Tap to start', again: 'Press Space to play again', againTouch: 'Tap to play again',
  paused: 'Paused', resume: 'P or Space to resume', resumeTouch: 'Tap to resume', restart: 'R to restart',
  over: 'Game over', win: 'You win!', score: 'Score', best: 'Best', newBest: 'New best!', level: 'Level',
};

export function createScreens(g, spec) {
  const { w, h, config } = g;
  const words = { ...WORDS, ...config.text };
  const say = (key) => (g.isTouch && words[`${key}Touch`]) || words[key];
  const c = () => theme.colors;
  const cast = (config.cast || Object.keys(config.sprites || {}).slice(0, 4)).map(spec);

  return {
    title(ctx, t, drop) {
      const top = h * 0.27 + drop;
      const used = banner(ctx, config.name, w / 2, top, { size: Math.min(62, w * 0.13), maxWidth: w - 70, time: t });
      if (config.tagline) text(ctx, config.tagline, w / 2, top + used / 2 + 30, { size: 17, weight: 700, maxWidth: w - 80, wrap: true, raw: true });
      // The cast: the game's own sprites, bobbing in a row.
      const gap = Math.min(86, (w - 80) / Math.max(cast.length, 1));
      cast.forEach((s, i) => {
        const [sw, sh] = sizeOf(s);
        const x = w / 2 + (i - (cast.length - 1) / 2) * gap;
        drawSprite(ctx, s, x, h * 0.56 + Math.sin(t * 2.4 + i * 1.3) * 9, { scale: Math.min(1.6, 46 / Math.max(sw, sh)), angle: Math.sin(t * 1.7 + i) * 0.12 });
      });
      pill(ctx, say('start'), w / 2, h * 0.72, { scale: 1 + 0.04 * pulse(t, 1.2), maxWidth: w - 60 });
      if (g.best > 0) text(ctx, `${words.best} ${g.best}`, w / 2, h * 0.72 + 50, { size: 15, weight: 800, color: c().accent, outline: c().bg });
    },

    // Score, best, level and lives across the top. `pop` holds the little bounce of each part.
    hud(ctx, pop) {
      const fields = config.hud || ['score', 'best', 'lives'];
      const halo = c().bg;
      let row = 62;
      for (const f of fields) {
        if (f === 'score') text(ctx, g.score, 16, 30, { align: 'left', size: 30 * pop.score, weight: 900, outline: halo });
        else if (f === 'level') text(ctx, `${words.level} ${g.level}`, w / 2, 26, { size: 15 * pop.level, weight: 800, color: c().accent, outline: halo });
        else if (f === 'lives') {
          const s = spec(config.lifeIcon || 'heart');
          const max = Math.max(config.lives ?? 3, g.lives);
          const k = 22 / Math.max(...sizeOf(s));
          if (max > 5) {
            drawSprite(ctx, s, w - 24, 28, { scale: k });
            text(ctx, `x${g.lives}`, w - 42, 29, { align: 'right', size: 18, weight: 800, outline: halo });
          } else for (let i = 0; i < max; i++) drawSprite(ctx, s, w - 24 - i * 30, 28, { scale: k * (i === g.lives ? pop.lives : 1), alpha: i < g.lives ? 1 : 0.22 });
        } else {
          const value = f === 'best' ? Math.max(g.best, g.score) : g[f] ?? 0;
          text(ctx, `${f === 'best' ? words.best : f[0].toUpperCase() + f.slice(1)} ${value}`, 16, row, { align: 'left', size: 12.5, weight: 800, outline: halo, opacity: 0.85 });
          row += 18;
        }
      }
    },

    pause(ctx, grow, muted) {
      ctx.fillStyle = alpha(c().bg, 0.72);
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w / 2, h * 0.45);
      ctx.scale(grow, grow);
      const rows = g.isTouch ? [words.resumeTouch] : [words.resume, words.restart];
      rows.push(`Sound ${muted ? 'off' : 'on'}${g.isTouch ? '' : '  (M)'}`);
      panel(ctx, -150, -100, 300, 116 + rows.length * 30);
      text(ctx, words.paused, 0, -50, { size: 36, weight: 900, color: c().panelInk });
      rows.forEach((row, i) => text(ctx, row, 0, 4 + i * 30, { size: i ? 15 : 17, weight: i ? 600 : 700, color: alpha(c().panelInk, i ? 0.72 : 1), raw: true }));
      ctx.restore();
    },

    over(ctx, t, shown, result) {
      ctx.save();
      ctx.translate(w / 2, h * 0.42);
      ctx.scale(shown.card, shown.card);
      panel(ctx, -160, -140, 320, 280);
      text(ctx, result.won ? words.win : words.over, 0, -92, { size: 34, weight: 900, color: c().panelInk, maxWidth: 280 });
      text(ctx, words.score, 0, -44, { size: 13, weight: 800, color: alpha(c().panelInk, 0.7) });
      text(ctx, Math.round(shown.score), 0, 8, { size: 66, weight: 900, color: c().panelInk, maxWidth: 280 });
      if (result.isBest) pill(ctx, words.newBest, 0, 86, { size: 16, scale: 1 + 0.05 * pulse(t, 1.5) });
      else text(ctx, `${words.best} ${result.best}`, 0, 86, { size: 18, weight: 800, color: c().panelInk, maxWidth: 240 });
      ctx.restore();
      if (t > 0.9) pill(ctx, say('again'), w / 2, h * 0.76, { size: 17, scale: 1 + 0.04 * pulse(t, 1.2), maxWidth: w - 60 });
    },
  };
}
