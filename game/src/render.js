// Everything the player sees, drawn with Canvas 2D: three painted rooms,
// Wren the apprentice, Old Bram, pulsing hotspots, the inventory strip,
// the dialogue panel and the victory card. No images are loaded anywhere;
// every shape, gradient and flicker is drawn by hand in this file.
import { VIEW_W, VIEW_H, FLOOR_Y, INVENTORY_H, PALETTE, clamp, lerp, mulberry32, glow, wobblyLine } from './config.js';
import { visibleHotspots } from './scenes.js';
import { ITEMS, drawItemIcon } from './items.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Trebuchet MS", Verdana, sans-serif';

// Precomputed decoration, so painted textures never shimmer between frames.
const rngStars = mulberry32(20261206);
const STARS = Array.from({ length: 60 }, () => ({ x: rngStars(), y: rngStars() * 0.5, r: 0.6 + rngStars() * 1.4 }));
const rngStone = mulberry32(77);
const STONE_ROWS = Array.from({ length: 9 }, (_, row) => ({
  y: 60 + row * 62,
  offset: (rngStone() - 0.5) * 30,
  shade: 0.85 + rngStone() * 0.3,
}));
const rngPlanks = mulberry32(31);
const PLANK_WOBBLE = Array.from({ length: 12 }, () => (rngPlanks() - 0.5) * 4);

// ---------------------------------------------------------------- layout

export function inventoryLayout(state) {
  const slots = [];
  const slotSize = 56;
  const gap = 10;
  const startX = 108;
  const y = VIEW_H - INVENTORY_H + 8;
  state.inventory.forEach((itemId, i) => {
    slots.push({ rect: { x: startX + i * (slotSize + gap), y, w: slotSize, h: slotSize }, itemId });
  });
  return slots;
}

export function topBarLayout() {
  return {
    mute: { x: VIEW_W - 124, y: 6, w: 68, h: 32 },
    help: { x: VIEW_W - 48, y: 6, w: 40, h: 32 },
  };
}

// The dialogue panel hangs from the top of the screen, so the room, its
// people and its hotspots stay visible while someone is talking. Its
// height follows the wrapped text; the options sit in one row at its foot.
export function dialogueLayout(ctx, state) {
  if (!state.dialogue) return null;
  ctx.font = `19px ${SERIF}`;
  const lines = wrapText(ctx, state.dialogue.text, VIEW_W - 120 - 48);
  const panel = { x: 60, y: 56, w: VIEW_W - 120, h: 34 + lines.length * 28 + 16 + 44 + 30 };
  const options = [];
  const n = state.dialogue.options.length;
  const optGap = 10;
  const optW = (panel.w - 48 - (n - 1) * optGap) / n;
  const optY = panel.y + panel.h - 44 - 12;
  state.dialogue.options.forEach((opt, i) => {
    options.push({
      rect: { x: panel.x + 24 + i * (optW + optGap), y: optY, w: optW, h: 44 },
      node: opt.node,
      label: opt.label,
    });
  });
  return { panel, options, lines };
}

export function winLayout(state) {
  if (!state.won) return null;
  return { again: { x: VIEW_W / 2 - 110, y: 512, w: 220, h: 52 } };
}

function pointInRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function hotspotAt(state, x, y) {
  for (const h of visibleHotspots(state.scene, state.flags)) {
    const dx = x - h.x;
    const dy = y - h.y;
    if (dx * dx + dy * dy <= h.r * h.r) return h;
  }
  return null;
}

// ---------------------------------------------------------------- helpers

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawFlame(ctx, x, y, size, t, seed) {
  const flick = Math.sin(t * 6 + seed) * 0.12 + Math.sin(t * 11 + seed * 2) * 0.07;
  const h = size * (1 + flick);
  ctx.fillStyle = PALETTE.fireOrange;
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.quadraticCurveTo(x + size * 0.55, y - h * 0.4, x + size * 0.28, y);
  ctx.quadraticCurveTo(x, y + size * 0.12, x - size * 0.28, y);
  ctx.quadraticCurveTo(x - size * 0.55, y - h * 0.4, x, y - h);
  ctx.fill();
  ctx.fillStyle = PALETTE.fireYellow;
  ctx.beginPath();
  ctx.moveTo(x, y - h * 0.62);
  ctx.quadraticCurveTo(x + size * 0.3, y - h * 0.25, x + size * 0.15, y);
  ctx.quadraticCurveTo(x, y + size * 0.08, x - size * 0.15, y);
  ctx.quadraticCurveTo(x - size * 0.3, y - h * 0.25, x, y - h * 0.62);
  ctx.fill();
}

function drawStars(ctx, x, y, w, h, t) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  for (const s of STARS) {
    const sx = x + s.x * w;
    const sy = y + s.y * h;
    const tw = 0.5 + 0.5 * Math.sin(t * 1.5 + s.x * 40);
    ctx.globalAlpha = 0.35 + 0.55 * tw;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawMoon(ctx, x, y, r) {
  ctx.fillStyle = '#f6ead0';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(190,175,140,0.7)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.2, r * 0.22, 0, Math.PI * 2);
  ctx.arc(x + r * 0.25, y + r * 0.3, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
}

function drawSea(ctx, x, y, w, h, t) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#1d3a5c');
  g.addColorStop(1, '#0a1626');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(180,210,240,0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) {
    const wy = y + 8 + i * ((h - 16) / 3);
    ctx.beginPath();
    for (let px = x; px <= x + w; px += 12) {
      const wave = Math.sin(px * 0.03 + t * 1.4 + i * 1.7) * 3;
      if (px === x) ctx.moveTo(px, wy + wave);
      else ctx.lineTo(px, wy + wave);
    }
    ctx.stroke();
  }
}

// ---------------------------------------------------------------- scenes

function paintCottage(ctx, state, t) {
  const rng = mulberry32(101);
  // Walls and floor.
  const wall = ctx.createLinearGradient(0, 0, 0, 560);
  wall.addColorStop(0, '#7a5136');
  wall.addColorStop(1, '#54371f');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, VIEW_W, 560);
  ctx.fillStyle = '#4a2f1d';
  for (let i = 0; i < 12; i++) {
    ctx.fillRect(0, 40 + i * 44, VIEW_W, 3);
  }
  const floor = ctx.createLinearGradient(0, 540, 0, VIEW_H);
  floor.addColorStop(0, '#6e4a2c');
  floor.addColorStop(1, '#3d2716');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 540, VIEW_W, VIEW_H - 540);
  ctx.strokeStyle = 'rgba(30,18,8,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const px = i * 110 + PLANK_WOBBLE[i];
    wobblyLine(ctx, px, 544, px + 30, VIEW_H, rng, 2);
  }
  // Rug under the fire.
  ctx.fillStyle = '#7a2e2a';
  ctx.beginPath();
  ctx.ellipse(330, 600, 190, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8b64c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(330, 600, 150, 18, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Window on the right: night sea, moon, rain.
  ctx.fillStyle = '#2a1c10';
  roundRect(ctx, 1108, 130, 140, 190, 10);
  ctx.fill();
  drawStars(ctx, 1116, 138, 124, 110, t);
  drawMoon(ctx, 1205, 175, 16);
  drawSea(ctx, 1116, 240, 124, 72, t);
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 5;
  roundRect(ctx, 1108, 130, 140, 190, 10);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(1178, 130);
  ctx.lineTo(1178, 320);
  ctx.moveTo(1108, 225);
  ctx.lineTo(1248, 225);
  ctx.stroke();

  // Door in the middle: the way out to the lighthouse.
  ctx.fillStyle = '#3a2412';
  roundRect(ctx, 588, 250, 110, 310, 8);
  ctx.fill();
  ctx.strokeStyle = '#241608';
  ctx.lineWidth = 3;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(588 + i * 27, 254);
    ctx.lineTo(588 + i * 27, 556);
    ctx.stroke();
  }
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(678, 420, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#c9973f';
  ctx.beginPath();
  ctx.arc(678, 420, 3, 0, Math.PI * 2);
  ctx.fill();

  // Shelf with jars and the oil can.
  ctx.fillStyle = '#4a2f1d';
  ctx.fillRect(830, 360, 170, 12);
  ctx.fillStyle = '#8a6d3b';
  ctx.fillRect(845, 300, 34, 60);
  ctx.fillRect(895, 310, 28, 50);
  ctx.fillStyle = '#5d7a4a';
  ctx.fillRect(935, 305, 30, 55);
  if (!state.flags.hasOil) {
    // The oil can, waiting on the shelf.
    ctx.save();
    ctx.translate(905, 330);
    ctx.fillStyle = '#9a8f7d';
    ctx.beginPath();
    ctx.moveTo(-16, 18);
    ctx.lineTo(-18, -6);
    ctx.quadraticCurveTo(-18, -18, -6, -19);
    ctx.lineTo(12, -19);
    ctx.quadraticCurveTo(19, -18, 18, -6);
    ctx.lineTo(16, 18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5d564c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(16, -8);
    ctx.lineTo(28, -24);
    ctx.stroke();
    ctx.restore();
  }

  // Old drawer (locked) on the right.
  ctx.fillStyle = '#5a3a22';
  roundRect(ctx, 1020, 430, 140, 130, 6);
  ctx.fill();
  ctx.strokeStyle = '#2e1c0e';
  ctx.lineWidth = 3;
  roundRect(ctx, 1020, 430, 140, 130, 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(1020, 495);
  ctx.lineTo(1160, 495);
  ctx.stroke();
  ctx.fillStyle = '#c9973f';
  ctx.beginPath();
  ctx.arc(1090, 462, 6, 0, Math.PI * 2);
  ctx.arc(1090, 527, 6, 0, Math.PI * 2);
  ctx.fill();
  if (!state.flags.hasWick) {
    ctx.fillStyle = '#e8b64c';
    ctx.beginPath();
    ctx.arc(1090, 462, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fireplace on the left, with a living fire.
  ctx.fillStyle = '#6d6a66';
  roundRect(ctx, 120, 300, 150, 260, 8);
  ctx.fill();
  ctx.fillStyle = '#3c3a38';
  roundRect(ctx, 150, 380, 90, 180, 6);
  ctx.fill();
  ctx.fillStyle = '#241a12';
  ctx.beginPath();
  ctx.ellipse(195, 540, 42, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  glow(ctx, 195, 500, 150 + Math.sin(t * 5) * 12, '#ff9a3c', 0.35);
  drawFlame(ctx, 195, 530, 34, t, 1.3);
  drawFlame(ctx, 172, 532, 22, t, 4.1);
  drawFlame(ctx, 218, 532, 22, t, 2.7);
  // Mantel with a candle and a framed chart.
  ctx.fillStyle = '#4a2f1d';
  ctx.fillRect(110, 286, 170, 16);
  ctx.fillStyle = '#f4e8c8';
  ctx.fillRect(150, 258, 8, 28);
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath();
  ctx.arc(154, 252, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a4a6b';
  ctx.fillRect(215, 240, 52, 44);
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 3;
  ctx.strokeRect(215, 240, 52, 44);
  ctx.strokeStyle = '#e8d9a8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(222, 276);
  ctx.quadraticCurveTo(240, 252, 260, 270);
  ctx.stroke();

  // Old Bram, seated by the fire, breathing slowly.
  const bob = Math.sin(t * 1.2) * 1.5;
  ctx.save();
  ctx.translate(300, 468 + bob);
  ctx.fillStyle = '#5a3a22';
  ctx.beginPath();
  ctx.moveTo(-46, 92);
  ctx.quadraticCurveTo(-52, 10, -28, -6);
  ctx.lineTo(28, -6);
  ctx.quadraticCurveTo(52, 10, 46, 92);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f4e8c8';
  ctx.beginPath();
  ctx.moveTo(-22, 6);
  ctx.quadraticCurveTo(0, 52, 22, 6);
  ctx.quadraticCurveTo(0, 22, -22, 6);
  ctx.fill();
  ctx.fillStyle = '#e8c9a0';
  ctx.beginPath();
  ctx.arc(0, -28, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a8f96';
  ctx.beginPath();
  ctx.arc(0, -48, 26, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#1c1410';
  ctx.beginPath();
  ctx.arc(-9, -30, 2.5, 0, Math.PI * 2);
  ctx.arc(9, -30, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(52, 20);
  ctx.lineTo(66, 92);
  ctx.stroke();
  ctx.restore();

  // Hanging lantern over the table.
  glow(ctx, 760, 180, 70, '#ffe9a8', 0.25);
  ctx.strokeStyle = '#2a1c10';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(760, 40);
  ctx.lineTo(760, 150);
  ctx.stroke();
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(742, 150, 36, 44);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(748, 158, 24, 28);
}

function paintBase(ctx, state, t) {
  const rng = mulberry32(202);
  // Stone walls.
  const wall = ctx.createLinearGradient(0, 0, 0, 560);
  wall.addColorStop(0, '#4c5563');
  wall.addColorStop(1, '#2e3440');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, VIEW_W, 560);
  ctx.strokeStyle = 'rgba(15,20,28,0.6)';
  ctx.lineWidth = 2;
  for (const row of STONE_ROWS) {
    const w = 130;
    const start = row.offset;
    for (let x = start - w; x < VIEW_W; x += w) {
      ctx.save();
      ctx.globalAlpha = row.shade;
      ctx.strokeRect(x, row.y, w, 62);
      ctx.restore();
    }
  }
  // Flagstone floor.
  ctx.fillStyle = '#3a3f47';
  ctx.fillRect(0, 540, VIEW_W, VIEW_H - 540);
  ctx.strokeStyle = 'rgba(15,20,28,0.5)';
  for (let i = 0; i < 10; i++) {
    wobblyLine(ctx, i * 130, 544, i * 130 + 40, VIEW_H, rng, 3);
  }
  // Arched window with a moonbeam.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(560, 190);
  ctx.lineTo(560, 130);
  ctx.arc(640, 130, 80, Math.PI, 0);
  ctx.lineTo(720, 190);
  ctx.closePath();
  ctx.fillStyle = '#141c2c';
  ctx.fill();
  ctx.clip();
  drawStars(ctx, 560, 50, 160, 140, t);
  drawMoon(ctx, 640, 120, 22);
  ctx.restore();
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(560, 190);
  ctx.lineTo(560, 130);
  ctx.arc(640, 130, 80, Math.PI, 0);
  ctx.lineTo(720, 190);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(640, 50);
  ctx.lineTo(640, 190);
  ctx.moveTo(560, 130);
  ctx.lineTo(720, 130);
  ctx.stroke();
  ctx.fillStyle = 'rgba(220,235,255,0.05)';
  ctx.beginPath();
  ctx.moveTo(590, 190);
  ctx.lineTo(690, 190);
  ctx.lineTo(760, 560);
  ctx.lineTo(520, 560);
  ctx.closePath();
  ctx.fill();

  // The cottage door, on the left wall: the way back down the hill.
  ctx.fillStyle = '#2e1c0e';
  roundRect(ctx, 62, 300, 96, 260, 8);
  ctx.fill();
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 3;
  roundRect(ctx, 62, 300, 96, 260, 8);
  ctx.stroke();
  ctx.strokeStyle = '#1c1006';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(94, 304);
  ctx.lineTo(94, 556);
  ctx.moveTo(126, 304);
  ctx.lineTo(126, 556);
  ctx.stroke();
  ctx.fillStyle = '#c9973f';
  ctx.beginPath();
  ctx.arc(142, 430, 6, 0, Math.PI * 2);
  ctx.fill();

  // The great stair door, centre-right.
  ctx.fillStyle = '#2e1c0e';
  roundRect(ctx, 800, 200, 170, 360, 10);
  ctx.fill();
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 4;
  roundRect(ctx, 800, 200, 170, 360, 10);
  ctx.stroke();
  ctx.strokeStyle = '#1c1006';
  ctx.lineWidth = 3;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(800 + i * 34, 204);
    ctx.lineTo(800 + i * 34, 556);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(800, 320);
  ctx.lineTo(970, 320);
  ctx.moveTo(800, 440);
  ctx.lineTo(970, 440);
  ctx.stroke();
  // Brass lock (or its empty plate once opened).
  ctx.fillStyle = '#c9973f';
  ctx.beginPath();
  ctx.arc(945, 380, 12, 0, Math.PI * 2);
  ctx.fill();
  if (!state.flags.hasKey) {
    ctx.fillStyle = '#8a6d3b';
    ctx.fillRect(930, 380, 30, 34);
  }
  // Stairs rising behind the door's top edge, hinted in shadow.
  ctx.fillStyle = 'rgba(10,14,20,0.5)';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(806 + i * 8, 206 + i * 10, 158 - i * 16, 8);
  }

  // Toolbox on the floor, left.
  ctx.fillStyle = '#8c2f26';
  roundRect(ctx, 170, 500, 140, 62, 8);
  ctx.fill();
  ctx.strokeStyle = '#5a1d16';
  ctx.lineWidth = 3;
  roundRect(ctx, 170, 500, 140, 62, 8);
  ctx.stroke();
  ctx.fillStyle = '#c9973f';
  ctx.fillRect(225, 492, 30, 10);
  if (!state.flags.hasKey) {
    ctx.fillStyle = '#e8b64c';
    ctx.beginPath();
    ctx.arc(240, 486, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rope coil and coal bin.
  ctx.strokeStyle = '#b09a6a';
  ctx.lineWidth = 6;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(480, 540 - i * 4, 44 - i * 8, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#17130f';
  ctx.beginPath();
  ctx.moveTo(1060, 560);
  ctx.quadraticCurveTo(1080, 470, 1120, 462);
  ctx.quadraticCurveTo(1160, 470, 1180, 560);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2e2a26';
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.arc(1085 + (i % 4) * 22, 480 + Math.floor(i / 4) * 14, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(160,155,145,0.55)';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(1082 + i * 20, 472 + (i % 2) * 10, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 4;
  ctx.strokeRect(1052, 520, 136, 40);

  // Hanging oil lamp, swaying gently.
  const sway = Math.sin(t * 0.8) * 6;
  glow(ctx, 430 + sway, 240, 80, '#ffe9a8', 0.22);
  ctx.strokeStyle = '#14100c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(430, 40);
  ctx.lineTo(430 + sway, 210);
  ctx.stroke();
  ctx.fillStyle = '#2a2118';
  ctx.beginPath();
  ctx.moveTo(430 + sway - 16, 210);
  ctx.lineTo(430 + sway + 16, 210);
  ctx.lineTo(430 + sway + 10, 244);
  ctx.lineTo(430 + sway - 10, 244);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(430 + sway, 228, 7, 0, Math.PI * 2);
  ctx.fill();
}

function paintLamp(ctx, state, t) {
  const lit = state.flags.lampLit;
  // Night sky through the great glass.
  const sky = ctx.createLinearGradient(0, 0, 0, 560);
  sky.addColorStop(0, lit ? '#2a3a5c' : '#0d1b2e');
  sky.addColorStop(1, lit ? '#4a3a4a' : '#16233d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, 560);
  drawStars(ctx, 0, 0, VIEW_W, 420, t);
  drawMoon(ctx, 1080, 110, 26);
  // Sea and the Grey Gull, far below.
  drawSea(ctx, 0, 420, VIEW_W, 140, t);
  const shipBob = Math.sin(t * 0.9) * 3;
  ctx.save();
  ctx.translate(180, 470 + shipBob);
  ctx.fillStyle = '#0a0f18';
  ctx.beginPath();
  ctx.moveTo(-70, 0);
  ctx.lineTo(70, 0);
  ctx.lineTo(48, 22);
  ctx.lineTo(-48, 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0a0f18';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -52);
  ctx.stroke();
  ctx.fillStyle = '#f4e8c8';
  ctx.beginPath();
  ctx.moveTo(0, -50);
  ctx.lineTo(34, -28);
  ctx.lineTo(0, -28);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(-40, -6, 4, 0, Math.PI * 2);
  ctx.arc(30, -6, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Glass mullions.
  ctx.strokeStyle = '#1c1410';
  ctx.lineWidth = 10;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo((VIEW_W / 6) * i, 0);
    ctx.lineTo((VIEW_W / 6) * i, 560);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 280);
  ctx.lineTo(VIEW_W, 280);
  ctx.stroke();

  // Floor and railing.
  ctx.fillStyle = '#3d3428';
  ctx.fillRect(0, 560, VIEW_W, VIEW_H - 560);
  ctx.strokeStyle = '#241c12';
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 110, 564);
    ctx.lineTo(i * 110 + 20, VIEW_H);
    ctx.stroke();
  }
  ctx.fillStyle = '#c9973f';
  ctx.fillRect(0, 548, VIEW_W, 8);

  // Logbook on its little table.
  ctx.fillStyle = '#4a2f1d';
  ctx.fillRect(1060, 500, 90, 10);
  ctx.fillRect(1098, 510, 10, 50);
  ctx.fillStyle = '#f4e8c8';
  ctx.fillRect(1064, 472, 82, 30);
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 2;
  ctx.strokeRect(1064, 472, 82, 30);
  ctx.strokeStyle = '#5a4a2a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(1072, 484);
  ctx.lineTo(1138, 484);
  ctx.moveTo(1072, 492);
  ctx.lineTo(1138, 492);
  ctx.stroke();

  // The great lamp: brass pedestal and a faceted glass lens.
  ctx.fillStyle = '#6b4a2f';
  ctx.beginPath();
  ctx.moveTo(580, 560);
  ctx.lineTo(700, 560);
  ctx.lineTo(680, 470);
  ctx.lineTo(600, 470);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a6d3b';
  ctx.fillRect(596, 440, 88, 34);
  // Lens.
  const lensX = 640;
  const lensY = 330;
  const lensR = 96;
  if (lit) {
    glow(ctx, lensX, lensY, 320, '#ffe9a8', 0.55);
    // Slowly turning beams.
    ctx.save();
    ctx.translate(lensX, lensY);
    ctx.rotate(t * 0.25);
    ctx.fillStyle = 'rgba(255,233,168,0.16)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(620, -70);
    ctx.lineTo(620, 70);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-620, -70);
    ctx.lineTo(-620, 70);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const lensGrad = ctx.createRadialGradient(lensX - 30, lensY - 30, 10, lensX, lensY, lensR);
  if (lit) {
    lensGrad.addColorStop(0, '#fff6d0');
    lensGrad.addColorStop(0.55, '#ffd76a');
    lensGrad.addColorStop(1, '#c9973f');
  } else {
    lensGrad.addColorStop(0, '#5d6a7a');
    lensGrad.addColorStop(0.6, '#3a4552');
    lensGrad.addColorStop(1, '#232b36');
  }
  ctx.fillStyle = lensGrad;
  ctx.beginPath();
  ctx.arc(lensX, lensY, lensR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(lensX, lensY, lensR, 0, Math.PI * 2);
  ctx.stroke();
  // Facets.
  ctx.strokeStyle = lit ? 'rgba(120,80,20,0.5)' : 'rgba(200,220,240,0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(lensX, lensY);
    ctx.lineTo(lensX + Math.cos(a) * lensR, lensY + Math.sin(a) * lensR);
    ctx.stroke();
  }
  // Burner and wick state.
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(628, 428, 24, 16);
  if (state.flags.lampWicked) {
    ctx.strokeStyle = '#efe3c2';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(640, 428);
    ctx.lineTo(640, 412);
    ctx.stroke();
  }
  if (lit) drawFlame(ctx, 640, 408, 20, t, 0.6);
  if (!state.flags.lampOiled) {
    // A dry, dusty tank gauge.
    ctx.fillStyle = '#8a6d3b';
    ctx.font = `13px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('OIL: EMPTY', 640, 500);
  } else if (!lit) {
    ctx.fillStyle = '#e8b64c';
    ctx.font = `13px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('OIL: FULL', 640, 500);
  }
}

// ---------------------------------------------------------------- figures

function drawPlayer(ctx, state, t) {
  const p = state.player;
  const bob = p.walking ? Math.abs(Math.sin(t * 10)) * 3 : Math.sin(t * 2) * 1;
  const x = p.x;
  const y = p.y - bob;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(p.facing, 1);
  // Cloak.
  ctx.fillStyle = '#2a5a5e';
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.quadraticCurveTo(-20, -44, -10, -58);
  ctx.lineTo(10, -58);
  ctx.quadraticCurveTo(20, -44, 16, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#e8b64c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, -8);
  ctx.lineTo(14, -8);
  ctx.stroke();
  // Hood and face.
  ctx.fillStyle = '#2a5a5e';
  ctx.beginPath();
  ctx.arc(0, -64, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c9a0';
  ctx.beginPath();
  ctx.arc(4, -63, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1410';
  ctx.beginPath();
  ctx.arc(7, -64, 1.6, 0, Math.PI * 2);
  ctx.fill();
  // Little lantern in her hand.
  glow(ctx, 24, -30, 26, '#ffe9a8', 0.5);
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(18, -38, 12, 16);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(21, -34, 6, 8);
  ctx.restore();
}

function drawHotspotGlyph(ctx, icon, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = PALETTE.ink;
  ctx.fillStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  if (icon === 'talk') {
    ctx.beginPath();
    ctx.roundRect(-s * 0.5, -s * 0.42, s, s * 0.72, s * 0.18);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.15, s * 0.28);
    ctx.lineTo(-s * 0.28, s * 0.5);
    ctx.lineTo(s * 0.05, s * 0.28);
    ctx.closePath();
    ctx.fill();
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(i * s * 0.26, -s * 0.06, s * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (icon === 'take') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.4, -s * 0.1);
    ctx.lineTo(-s * 0.4, s * 0.4);
    ctx.lineTo(s * 0.4, s * 0.4);
    ctx.lineTo(s * 0.4, -s * 0.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.5);
    ctx.lineTo(0, s * 0.1);
    ctx.moveTo(-s * 0.22, -s * 0.28);
    ctx.lineTo(0, -s * 0.06);
    ctx.lineTo(s * 0.22, -s * 0.28);
    ctx.stroke();
  } else if (icon === 'door') {
    ctx.strokeRect(-s * 0.34, -s * 0.5, s * 0.68, s);
    ctx.beginPath();
    ctx.moveTo(-s * 0.2, 0);
    ctx.lineTo(s * 0.24, 0);
    ctx.moveTo(s * 0.06, -s * 0.18);
    ctx.lineTo(s * 0.24, 0);
    ctx.lineTo(s * 0.06, s * 0.18);
    ctx.stroke();
  } else if (icon === 'lock') {
    ctx.beginPath();
    ctx.arc(0, -s * 0.05, s * 0.2, Math.PI, 0);
    ctx.stroke();
    ctx.strokeRect(-s * 0.34, -s * 0.05, s * 0.68, s * 0.5);
    ctx.beginPath();
    ctx.arc(0, s * 0.2, s * 0.06, 0, Math.PI * 2);
    ctx.fill();
  } else if (icon === 'look') {
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.48, s * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.13, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // 'use': a four-point sparkle.
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.5);
    ctx.quadraticCurveTo(s * 0.1, -s * 0.1, s * 0.5, 0);
    ctx.quadraticCurveTo(s * 0.1, s * 0.1, 0, s * 0.5);
    ctx.quadraticCurveTo(-s * 0.1, s * 0.1, -s * 0.5, 0);
    ctx.quadraticCurveTo(-s * 0.1, -s * 0.1, 0, -s * 0.5);
    ctx.fill();
  }
  ctx.restore();
}

function drawHotspots(ctx, state, t) {
  const hovered = state.hover;
  for (const h of visibleHotspots(state.scene, state.flags)) {
    const isHover = hovered === h.id;
    const pulse = 1 + Math.sin(t * 3 + h.x) * 0.08;
    const ringR = 26 * pulse;
    const alpha = isHover ? 0.95 : 0.6 + 0.25 * Math.sin(t * 3 + h.x);
    // Ring.
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = state.selected ? '#8fd07a' : PALETTE.gold;
    ctx.lineWidth = isHover ? 4 : 3;
    ctx.beginPath();
    ctx.arc(h.x, h.y, ringR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = alpha * 0.5;
    ctx.beginPath();
    ctx.arc(h.x, h.y, ringR + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    // Glyph badge.
    ctx.save();
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = PALETTE.parchment;
    ctx.beginPath();
    ctx.arc(h.x, h.y, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    drawHotspotGlyph(ctx, h.icon, h.x, h.y, 17);
    // Label pill: below the marker, unless that would run into the
    // inventory bar — then above it, so it is never hidden.
    ctx.font = `600 14px ${SANS}`;
    const labelW = ctx.measureText(h.label).width + 20;
    const lx = clamp(h.x - labelW / 2, 8, VIEW_W - labelW - 8);
    let ly = h.y + ringR + 10;
    if (ly + 24 > VIEW_H - INVENTORY_H - 4) ly = h.y - ringR - 34;
    ctx.fillStyle = isHover ? 'rgba(28,20,16,0.92)' : 'rgba(28,20,16,0.72)';
    roundRect(ctx, lx, ly, labelW, 24, 12);
    ctx.fill();
    ctx.fillStyle = isHover ? PALETTE.goldSoft : '#f4e8c8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(h.label, lx + labelW / 2, ly + 13);
    ctx.textBaseline = 'alphabetic';
  }
}

// ---------------------------------------------------------------- overlays

function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(16,12,8,0.72)';
  ctx.fillRect(0, 0, VIEW_W, 44);
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = `700 19px ${SERIF}`;
  ctx.textAlign = 'left';
  ctx.fillText('The Lantern Keeper', 16, 29);
  const sceneName = { cottage: "Keeper's Cottage", base: 'Lighthouse Base', lamp: 'Lamp Room' }[state.scene];
  ctx.font = `15px ${SANS}`;
  ctx.fillStyle = PALETTE.goldSoft;
  ctx.textAlign = 'center';
  ctx.fillText(`—  ${sceneName}  —`, VIEW_W / 2, 28);
  const buttons = topBarLayout();
  for (const [key, r] of Object.entries(buttons)) {
    ctx.fillStyle = 'rgba(244,232,200,0.14)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.5;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.stroke();
    ctx.fillStyle = PALETTE.parchment;
    ctx.font = `700 13px ${SANS}`;
    ctx.textAlign = 'center';
    if (key === 'mute') {
      ctx.fillText(state.muted ? 'MUTED' : 'SOUND', r.x + r.w / 2, r.y + 21);
    } else {
      ctx.font = `700 15px ${SANS}`;
      ctx.fillText('?', r.x + r.w / 2, r.y + 21);
    }
  }
  ctx.textAlign = 'left';
}

function drawInventory(ctx, state) {
  const barY = VIEW_H - INVENTORY_H;
  ctx.fillStyle = 'rgba(20,14,9,0.88)';
  ctx.fillRect(0, barY, VIEW_W, INVENTORY_H);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(0, barY, VIEW_W, 2);
  ctx.fillStyle = PALETTE.goldSoft;
  ctx.font = `700 14px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText('SATCHEL', 18, barY + 30);
  ctx.font = `12px ${SANS}`;
  ctx.fillStyle = 'rgba(244,232,200,0.75)';
  ctx.fillText('click an item, then a hotspot', 18, barY + 50);
  for (const slot of inventoryLayout(state)) {
    const isSelected = state.selected === slot.itemId;
    const isHover = state.hover === `item:${slot.itemId}`;
    ctx.fillStyle = isSelected ? 'rgba(232,182,76,0.35)' : 'rgba(244,232,200,0.10)';
    roundRect(ctx, slot.rect.x, slot.rect.y, slot.rect.w, slot.rect.h, 10);
    ctx.fill();
    ctx.strokeStyle = isSelected ? PALETTE.gold : isHover ? PALETTE.goldSoft : 'rgba(244,232,200,0.35)';
    ctx.lineWidth = isSelected ? 3 : 1.5;
    roundRect(ctx, slot.rect.x, slot.rect.y, slot.rect.w, slot.rect.h, 10);
    ctx.stroke();
    drawItemIcon(ctx, slot.itemId, slot.rect.x + slot.rect.w / 2, slot.rect.y + slot.rect.h / 2, 30);
  }
  // Selected item's name, at the right end of the bar.
  if (state.selected) {
    ctx.fillStyle = PALETTE.parchment;
    ctx.font = `600 15px ${SANS}`;
    ctx.textAlign = 'right';
    ctx.fillText(`Using: ${ITEMS[state.selected].name}  —  click a hotspot, or click the item again to put it away`, VIEW_W - 18, barY + 30);
    ctx.font = `13px ${SANS}`;
    ctx.fillStyle = 'rgba(244,232,200,0.8)';
    ctx.fillText(ITEMS[state.selected].desc, VIEW_W - 18, barY + 52);
    ctx.textAlign = 'left';
  } else if (state.hover && state.hover.startsWith('item:')) {
    const itemId = state.hover.slice(5);
    if (ITEMS[itemId]) {
      ctx.fillStyle = PALETTE.parchment;
      ctx.font = `600 15px ${SANS}`;
      ctx.textAlign = 'right';
      ctx.fillText(ITEMS[itemId].name, VIEW_W - 18, barY + 30);
      ctx.font = `13px ${SANS}`;
      ctx.fillStyle = 'rgba(244,232,200,0.8)';
      ctx.fillText(ITEMS[itemId].desc, VIEW_W - 18, barY + 52);
      ctx.textAlign = 'left';
    }
  }
}

function drawMessage(ctx, state) {
  if (!state.message || state.time > state.messageUntil || state.dialogue) return;
  ctx.font = `italic 17px ${SERIF}`;
  const w = ctx.measureText(state.message).width + 32;
  const x = (VIEW_W - w) / 2;
  const y = VIEW_H - INVENTORY_H - 44;
  ctx.fillStyle = 'rgba(16,12,8,0.78)';
  roundRect(ctx, x, y, w, 32, 16);
  ctx.fill();
  ctx.fillStyle = PALETTE.parchment;
  ctx.textAlign = 'center';
  ctx.fillText(state.message, VIEW_W / 2, y + 22);
  ctx.textAlign = 'left';
}

function drawDialogue(ctx, state) {
  if (!state.dialogue) return;
  const layout = dialogueLayout(ctx, state);
  const { panel, lines } = layout;
  ctx.fillStyle = '#f4e8c8';
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 3;
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 14);
  ctx.stroke();
  // Speaker name.
  ctx.fillStyle = '#8c2f26';
  ctx.font = `700 18px ${SERIF}`;
  ctx.textAlign = 'left';
  ctx.fillText(state.dialogue.speaker, panel.x + 24, panel.y + 32);
  // Body text.
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `19px ${SERIF}`;
  lines.forEach((line, i) => {
    ctx.fillText(line, panel.x + 24, panel.y + 62 + i * 28);
  });
  // Option buttons in one row along the panel's foot.
  for (const opt of layout.options) {
    const isHover = state.hover === `option:${opt.node}`;
    ctx.fillStyle = isHover ? '#e8b64c' : '#efe3c2';
    roundRect(ctx, opt.rect.x, opt.rect.y, opt.rect.w, opt.rect.h, 9);
    ctx.fill();
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 2;
    roundRect(ctx, opt.rect.x, opt.rect.y, opt.rect.w, opt.rect.h, 9);
    ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `600 15px ${SANS}`;
    ctx.textAlign = 'center';
    const label = opt.label.length > 34 ? `${opt.label.slice(0, 33)}…` : opt.label;
    ctx.fillText(label, opt.rect.x + opt.rect.w / 2, opt.rect.y + 28);
  }
  ctx.textAlign = 'left';
}

function drawWin(ctx, state) {
  if (!state.won) return;
  ctx.fillStyle = 'rgba(10,8,6,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const card = { x: 290, y: 110, w: 700, h: 420 };
  ctx.fillStyle = '#f4e8c8';
  roundRect(ctx, card.x, card.y, card.w, card.h, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 4;
  roundRect(ctx, card.x, card.y, card.w, card.h, 18);
  ctx.stroke();
  ctx.fillStyle = '#8c2f26';
  ctx.font = `700 34px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.fillText('The Lamp Burns Bright', VIEW_W / 2, card.y + 64);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `19px ${SERIF}`;
  const lines = wrapText(ctx, 'Out on the black water, the Grey Gull turns toward the light. Twenty souls aboard will see the dawn because one apprentice climbed the stairs tonight.', card.w - 90);
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW_W / 2, card.y + 116 + i * 28);
  });
  const minutes = Math.max(1, Math.round((state.winAt - state.startedAt) / 60000));
  ctx.font = `16px ${SANS}`;
  ctx.fillStyle = '#5a4a2a';
  ctx.fillText(`You relit the lamp in ${minutes} minute${minutes === 1 ? '' : 's'} and ${state.clicks} clicks.`, VIEW_W / 2, card.y + 268);
  ctx.font = `italic 17px ${SERIF}`;
  ctx.fillText('— The End —', VIEW_W / 2, card.y + 306);
  const again = winLayout(state).again;
  ctx.fillStyle = '#8c2f26';
  roundRect(ctx, again.x, again.y, again.w, again.h, 10);
  ctx.fill();
  ctx.fillStyle = '#f4e8c8';
  ctx.font = `700 18px ${SANS}`;
  ctx.fillText('Play Again', VIEW_W / 2, again.y + 33);
  ctx.textAlign = 'left';
}

function drawHelp(ctx, state) {
  if (!state.helpOpen) return;
  ctx.fillStyle = 'rgba(10,8,6,0.7)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const card = { x: 340, y: 150, w: 600, h: 380 };
  ctx.fillStyle = '#f4e8c8';
  roundRect(ctx, card.x, card.y, card.w, card.h, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  roundRect(ctx, card.x, card.y, card.w, card.h, 16);
  ctx.stroke();
  ctx.fillStyle = '#8c2f26';
  ctx.font = `700 26px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.fillText('How to Play', VIEW_W / 2, card.y + 52);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `18px ${SERIF}`;
  ctx.textAlign = 'left';
  const lines = [
    'Click a glowing hotspot to walk over and use it.',
    'Talk to Old Bram — he remembers what you have done.',
    'Click an item in your satchel, then click a hotspot',
    'to use the item there.',
    '',
    'Your task: relight the great lamp before the ship',
    'reaches the rocks. You need oil, a fresh wick,',
    'and a match — in that order.',
    '',
    'Keys: 1 / 2 / 3 choose a reply, Esc closes a panel,',
    'M toggles sound. Click anywhere to close this card.',
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, card.x + 40, card.y + 96 + i * 28);
  });
  ctx.textAlign = 'left';
}

function drawTooltip(ctx, state) {
  if (!state.mouse.inside || !state.hover || state.dialogue) return;
  if (!state.hover.startsWith('hotspot:')) return;
  const h = visibleHotspots(state.scene, state.flags).find((x) => x.id === state.hover.slice(8));
  if (!h) return;
  ctx.font = `14px ${SANS}`;
  const w = ctx.measureText(h.hint).width + 20;
  const x = clamp(state.mouse.x + 16, 8, VIEW_W - w - 8);
  const y = clamp(state.mouse.y - 14, 48, VIEW_H - 40);
  ctx.fillStyle = 'rgba(28,20,16,0.92)';
  roundRect(ctx, x, y, w, 26, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.goldSoft;
  ctx.textAlign = 'left';
  ctx.fillText(h.hint, x + 10, y + 18);
}

// ---------------------------------------------------------------- main draw

export function draw(ctx, state) {
  const t = state.time;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (state.scene === 'cottage') paintCottage(ctx, state, t);
  else if (state.scene === 'base') paintBase(ctx, state, t);
  else paintLamp(ctx, state, t);

  drawHotspots(ctx, state, t);
  drawPlayer(ctx, state, t);
  drawTopBar(ctx, state);
  drawInventory(ctx, state);
  drawMessage(ctx, state);
  drawDialogue(ctx, state);
  drawHelp(ctx, state);
  drawWin(ctx, state);
  drawTooltip(ctx, state);
}

export { pointInRect };
