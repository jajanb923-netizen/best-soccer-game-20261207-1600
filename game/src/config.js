// config.js — pitch geometry, the two original clubs, and match tuning in one place.
// The whole match is drawn on a fixed 1280x800 stage and letterboxed to the window,
// so screenshots and play always show the full pitch, both goals and the scoreboard.

export const STAGE = { width: 1280, height: 800 };

// The playing surface inside the stadium bowl. Goals sit on the left and right lines.
export const PITCH = {
  left: 92, right: 1188, top: 118, bottom: 700,
  get width() { return this.right - this.left; },
  get height() { return this.bottom - this.top; },
  get cx() { return (this.left + this.right) / 2; },
  get cy() { return (this.top + this.bottom) / 2; },
  goalHalf: 62,        // half the goal mouth, in stage pixels
  goalDepth: 34,       // how far the net reaches behind the line
  boxWidth: 168, boxHalf: 176,
  sixWidth: 66, sixHalf: 92,
  spotDist: 118, centreRadius: 92,
};

// Two invented neighbourhood clubs under the floodlights: the Ember Foxes (you, attacking
// right) against the Tide Herons. Kits are chosen to read at a glance when shrunk.
export const TEAMS = [
  {
    id: 'fox', name: 'Ember Foxes', short: 'FOX', attackDir: 1,
    shirt: '#f2622e', shirtDark: '#c2431a', stripe: '#fff3e2', shorts: '#26221f',
    socks: '#f2622e', keeper: '#ffd23f', banner: '#8a2f10', glow: 'rgba(242,98,46,0.55)',
  },
  {
    id: 'her', name: 'Tide Herons', short: 'HER', attackDir: -1,
    shirt: '#0e7c86', shirtDark: '#095a63', stripe: '#e8fbff', shorts: '#f2f6f7',
    socks: '#0e7c86', keeper: '#7c3aed', banner: '#063f47', glow: 'rgba(14,124,134,0.55)',
  },
];

export const TUNING = {
  matchSeconds: 150,          // real seconds for a full 90-minute clock
  playerSpeed: 196,           // stage pixels per second, jogging
  sprintSpeed: 292,
  carrierSpeed: 176,          // dribbling is a touch slower than running free
  aiSpeed: 188,
  keeperSpeed: 238,
  passSpeed: 470,             // a pass travels; it is never teleported
  throughSpeed: 520,
  shotSpeedMin: 560,
  shotSpeedMax: 980,
  ballFriction: 0.62,         // per-second velocity kept by a rolling ball
  pickupRadius: 21,
  tackleRadius: 30,
  staminaDrain: 0.30,         // per second of sprinting / pressing
  staminaRegen: 0.16,
  celebrationSeconds: 3.2,
};

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const lerp = (a, b, t) => a + (b - a) * t;

// A tiny deterministic random generator, so the crowd and staged shots are stable.
export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
