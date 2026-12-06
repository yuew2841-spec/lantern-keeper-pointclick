// The inventory items of The Lantern Keeper. Each item carries its name,
// a one-line description shown when it is picked, and a small icon drawn
// with plain canvas shapes (no image files anywhere in the game).
export const ITEMS = {
  matches: {
    name: 'Matches',
    desc: 'A box of long matches. Strike one and it burns bright and steady.',
    draw(ctx, x, y, s) {
      // Matchbox, slightly tilted, with two sticks leaning out of it.
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.12);
      ctx.fillStyle = '#8c2f26';
      ctx.fillRect(-s * 0.42, -s * 0.2, s * 0.84, s * 0.44);
      ctx.fillStyle = '#e8d9a8';
      ctx.fillRect(-s * 0.42, -s * 0.2, s * 0.84, s * 0.14);
      ctx.strokeStyle = '#5a1d16';
      ctx.lineWidth = s * 0.05;
      ctx.strokeRect(-s * 0.42, -s * 0.2, s * 0.84, s * 0.44);
      ctx.strokeStyle = '#e8d9a8';
      ctx.lineWidth = s * 0.07;
      ctx.beginPath();
      ctx.moveTo(-s * 0.1, -s * 0.18);
      ctx.lineTo(-s * 0.28, -s * 0.62);
      ctx.moveTo(s * 0.12, -s * 0.18);
      ctx.lineTo(s * 0.3, -s * 0.58);
      ctx.stroke();
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath();
      ctx.arc(-s * 0.28, -s * 0.62, s * 0.07, 0, Math.PI * 2);
      ctx.arc(s * 0.3, -s * 0.58, s * 0.07, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
  },
  note: {
    name: "Bram's Note",
    desc: '“Oil on the shelf. Key in the toolbox. Wick in the drawer. — B.”',
    draw(ctx, x, y, s) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(0.08);
      ctx.fillStyle = '#f4e8c8';
      ctx.fillRect(-s * 0.34, -s * 0.44, s * 0.68, s * 0.88);
      ctx.strokeStyle = '#8a6d3b';
      ctx.lineWidth = s * 0.04;
      ctx.strokeRect(-s * 0.34, -s * 0.44, s * 0.68, s * 0.88);
      ctx.strokeStyle = '#5a4a2a';
      ctx.lineWidth = s * 0.045;
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const ly = -s * 0.22 + i * s * 0.22;
        ctx.moveTo(-s * 0.24, ly);
        ctx.lineTo(s * 0.24, ly);
      }
      ctx.stroke();
      ctx.fillStyle = '#8c2f26';
      ctx.beginPath();
      ctx.arc(s * 0.2, s * 0.3, s * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
  },
  oil: {
    name: 'Oil Can',
    desc: 'A dented tin oil can, still half full of lamp oil.',
    draw(ctx, x, y, s) {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = '#7d7468';
      ctx.beginPath();
      ctx.moveTo(-s * 0.3, s * 0.34);
      ctx.lineTo(-s * 0.34, -s * 0.1);
      ctx.quadraticCurveTo(-s * 0.34, -s * 0.34, -s * 0.1, -s * 0.36);
      ctx.lineTo(s * 0.22, -s * 0.36);
      ctx.quadraticCurveTo(s * 0.36, -s * 0.34, s * 0.34, -s * 0.1);
      ctx.lineTo(s * 0.3, s * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#4a4238';
      ctx.lineWidth = s * 0.05;
      ctx.stroke();
      // Spout and handle.
      ctx.strokeStyle = '#5d564c';
      ctx.lineWidth = s * 0.1;
      ctx.beginPath();
      ctx.moveTo(s * 0.3, -s * 0.14);
      ctx.lineTo(s * 0.52, -s * 0.42);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-s * 0.1, -s * 0.44, s * 0.16, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#e8b64c';
      ctx.beginPath();
      ctx.arc(s * 0.52, -s * 0.42, s * 0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
  },
  key: {
    name: 'Brass Key',
    desc: 'A heavy brass key, warm from the toolbox. It fits the stair door.',
    draw(ctx, x, y, s) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.5);
      ctx.strokeStyle = '#c9973f';
      ctx.lineWidth = s * 0.09;
      ctx.beginPath();
      ctx.arc(-s * 0.28, 0, s * 0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.1, 0);
      ctx.lineTo(s * 0.42, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.28, 0);
      ctx.lineTo(s * 0.28, s * 0.2);
      ctx.moveTo(s * 0.42, 0);
      ctx.lineTo(s * 0.42, s * 0.16);
      ctx.stroke();
      ctx.restore();
    },
  },
  wick: {
    name: 'Spare Wick',
    desc: 'A coil of fresh cotton wick. The lamp cannot burn without one.',
    draw(ctx, x, y, s) {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = '#efe3c2';
      ctx.lineWidth = s * 0.11;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.3, 0);
      ctx.quadraticCurveTo(s * 0.52, -s * 0.2, s * 0.44, -s * 0.44);
      ctx.stroke();
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath();
      ctx.arc(s * 0.44, -s * 0.46, s * 0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
  },
};

export function drawItemIcon(ctx, itemId, x, y, size) {
  const item = ITEMS[itemId];
  if (item) item.draw(ctx, x, y, size);
}
