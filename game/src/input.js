// Pointer and keyboard input. The canvas is drawn at a fixed logical
// size (1280x720) and scaled by CSS, so every pointer event is mapped
// back into logical coordinates before the game sees it.
import { VIEW_W, VIEW_H } from './config.js';

export function attachInput(canvas, handlers) {
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    handlers.onMove(p.x, p.y);
  });

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const p = toLogical(event);
    handlers.onClick(p.x, p.y);
  });

  canvas.addEventListener('pointerleave', () => {
    handlers.onMove(-1, -1);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    handlers.onKey(event.key);
  });
}
