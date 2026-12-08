// Small maths, easing and tween helpers for smooth motion.
export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
// rand(5) is 0..5, rand(2, 8) is 2..8.
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
// 0..1..0 wave for pulsing things: scale = 1 + 0.05 * pulse(time, 2)
export const pulse = (time, perSecond = 1) => 0.5 + 0.5 * Math.sin(time * perSecond * Math.PI * 2);

// Easing curves take t from 0 to 1 and return the eased 0 to 1.
export const ease = {
  linear: (t) => t,
  in: (t) => t * t,
  out: (t) => 1 - (1 - t) ** 3,
  inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  // Overshoots then settles: good for things popping in.
  outBack: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
};

// Animates number properties of any object over time:
//   game.tweens.to(card, { y: 200, scale: 1 }, 0.4, { ease: ease.outBack, delay: 0.1, done() {} })
export function createTweens() {
  let list = [];
  return {
    to(target, props, time, { ease: curve = ease.out, delay = 0, done } = {}) {
      list.push({ target, props, time, curve, delay, done, from: null, t: 0 });
    },
    update(dt) {
      for (const tw of list) {
        if ((tw.delay -= dt) > 0) continue;
        tw.from ??= Object.fromEntries(Object.keys(tw.props).map((k) => [k, tw.target[k]]));
        tw.t = Math.min(1, tw.t + dt / tw.time);
        for (const k in tw.props) tw.target[k] = lerp(tw.from[k], tw.props[k], tw.curve(tw.t));
        if (tw.t === 1) tw.done?.();
      }
      list = list.filter((tw) => tw.t < 1);
    },
  };
}
