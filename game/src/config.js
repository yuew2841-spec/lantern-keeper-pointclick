// Shared constants and tiny helpers for The Lantern Keeper.
// Everything here is plain arithmetic so the game stays deterministic
// and needs no library: the same inputs always draw the same picture.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FLOOR_Y = 568;
export const INVENTORY_H = 72;
export const WALK_SPEED = 380;

export const PALETTE = {
  gold: '#e8b64c',
  goldSoft: '#f2cd7e',
  ink: '#1c1410',
  parchment: '#f4e8c8',
  cream: '#efe3c2',
  nightBlue: '#16233d',
  seaDeep: '#0d1b2e',
  warmWall: '#6b4a2f',
  warmWallDark: '#4a2f1d',
  stone: '#5d6673',
  stoneDark: '#3c434e',
  brass: '#c9973f',
  fireOrange: '#ff9a3c',
  fireYellow: '#ffd76a',
  lampGlow: '#ffe9a8',
};

// Deterministic pseudo-random generator so painted textures look the
// same on every load (screenshots stay stable between runs).
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// A slightly wobbly line, for a hand-painted feel. The wobble comes from
// the seeded generator, so the same scene always wobbles the same way.
export function wobblyLine(ctx, x1, y1, x2, y2, rng, wobble = 2.5) {
  const steps = 7;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const mx = lerp(x1, x2, t) + (rng() - 0.5) * wobble * 2;
    const my = lerp(y1, y2, t) + (rng() - 0.5) * wobble * 2;
    ctx.lineTo(mx, my);
  }
  ctx.lineTo(x2, y2);
}

// Soft radial glow, used for firelight, lantern light and the lamp.
export function glow(ctx, x, y, radius, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}
