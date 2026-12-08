// The rules of the game. To make a different game, replace this file and keep the three functions.
// Everything on `g` is listed in README.md. Names like 'player' are sprites declared in config.js.
import { config } from './config.js';

const T = config.tune;
let player;

// Runs once at the start of every game.
export function setup(g) {
  player = g.add('player', { x: g.w / 2, y: g.h - 70, edge: 'clamp' });
  g.combo = 0;
}

// Runs 60 times a second. dt is the time since the last run, in seconds.
export function update(g, dt) {
  g.steer(player, T.playerSpeed); // keys, touch pad or drag

  // Spawn things at the top: faster and more often as time goes on.
  const speed = T.fallSpeed + g.time * T.speedGain;
  if (g.every('grump', Math.max(0.3, T.grumpEvery - g.time * 0.01))) {
    g.add('grump', { x: g.rand(30, g.w - 30), y: -30, vy: speed * g.rand(0.85, 1.2), edge: 'die' });
  }
  if (g.every('star', T.starEvery)) {
    g.add('star', { x: g.rand(30, g.w - 30), y: -30, vy: speed * 0.8, spin: 2, edge: 'die' });
  }

  // Catch a star: each one in a row is worth more.
  g.collide('player', 'star', (p, star) => {
    g.remove(star);
    g.combo = Math.min(g.combo + 1, 5);
    g.points(10 * g.combo, star);
    g.sparkle(star);
    g.punch(player);
  });

  // Touch a grump: lose a life. The engine ends the game when none are left.
  g.collide('player', 'grump', (p, grump) => {
    g.remove(grump);
    g.combo = 0;
    g.hurt(player);
  });

  if (g.score >= g.level * 200) g.levelUp();
}

// Optional. Draws under the sprites; sprites added with g.add draw themselves.
export function draw(g) {
  g.rect(0, g.h - 34, g.w, 34, 'line');
}
