// Everything about the game except its rules (those are in play.js). Change the values; keep the key names.
export const config = {
  name: 'Star Catcher',
  tagline: 'Catch the stars. Dodge the grumps.',
  look: 'arcade', // arcade | candy | paper | lcd   (their colours and fonts are in public/theme.css)
  size: [480, 640], // game units, scaled to fit any screen. [640, 480] makes a wide game
  backdrop: 'stars', // stars | grid | dots | hills | plain
  drift: [0, 40], // backdrop movement per second, [x, y]

  lives: 3,
  // The top bar. score, best, level and lives are built in; any other word shows g.<word> (here g.combo).
  hud: ['score', 'best', 'combo', 'level', 'lives'],
  lifeIcon: 'heart', // a sprite name; 'heart' is built in

  // Arrow keys or WASD, swipes, gamepad, P pause, R restart and M mute always work.
  controls: {
    move: 'sides', // touch pad and key hint: 'sides' (left, right) | 'four' | 'none'
    moveLabel: 'Move',
    buttons: {}, // up to two, e.g. { fire: 'Fire', dash: 'Dash' }. First: Space or a tap. Second: X.
  },

  // Words on the title, pause and game-over screens.
  text: { start: 'Press Space to start', startTouch: 'Tap to start', over: 'Game over', win: 'You win!' },

  // Sprites, by name. size is the width in game units, or [width, height].
  // Either a shape: circle, ring, coin, square, pill, blob, triangle, diamond, ship, plus, hex, star, rock, heart
  //   (optional face: 'happy' | 'angry' | 'ouch'),
  // or pixels: rows of letters, '.' is empty, each letter coloured by `colors`.
  // Colours: 'hero', 'foe', 'gem', 'extra', 'accent', 'ink' follow the look; any CSS colour also works.
  sprites: {
    player: {
      size: 46,
      pixels: [
        '..a.....a..',
        '...a...a...',
        '..aaaaaaa..',
        '.aabaaabaa.',
        'aaaaaaaaaaa',
        'a.aaaaaaa.a',
        'a.a.....a.a',
        '...aa.aa...',
      ],
      colors: { a: 'hero', b: 'ink' },
    },
    star: { size: 30, shape: 'star', color: 'gem' },
    grump: { size: 38, shape: 'blob', color: 'foe', face: 'angry' },
  },
  cast: ['star', 'player', 'grump'], // sprites shown on the title screen; the first is the tab icon

  // Extra sounds, if the ready-made ones are not enough: name: { wave, freq, to, dur, vol } or a list of notes.
  sounds: {},

  // Numbers that play.js reads. Add your own.
  tune: { playerSpeed: 340, fallSpeed: 150, speedGain: 4, grumpEvery: 0.85, starEvery: 1.5 },
};
