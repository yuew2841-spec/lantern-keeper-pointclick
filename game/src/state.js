// The single source of truth for a play session: where Wren is, what she
// carries, what she has learned, and what is open on screen right now.
// Nothing here draws or plays sound; it only holds the facts.
import { FLOOR_Y } from './config.js';

export function createState() {
  return {
    scene: 'cottage',
    player: { x: 640, y: FLOOR_Y, targetX: null, facing: 1, walking: false },
    // Wren starts the night with two things in her pockets.
    inventory: ['matches', 'note'],
    selected: null,
    flags: {
      talkedBram: false,
      hasOil: false,
      hasKey: false,
      drawerOpen: false,
      hasWick: false,
      lampOiled: false,
      lampWicked: false,
      lampLit: false,
      sawShip: false,
      readLogbook: false,
    },
    // { speaker, text, options: [{ label, node }] } or null.
    dialogue: null,
    dialogueNode: null,
    // One line of narration shown above the inventory bar.
    message: 'Rain is coming. The great lamp is dark, and a ship is due tonight.',
    messageUntil: 0,
    won: false,
    winAt: 0,
    startedAt: Date.now(),
    clicks: 0,
    muted: false,
    helpOpen: false,
    hover: null,
    // A hotspot click walks Wren there first, then runs this action.
    pendingAction: null,
    // Hovered hotspot label, for the tooltip near the cursor.
    mouse: { x: 0, y: 0, inside: false },
    // Elapsed seconds since load, used by the painters for flicker.
    time: 0,
  };
}

export function hasItem(state, itemId) {
  return state.inventory.includes(itemId);
}

export function addItem(state, itemId) {
  if (!hasItem(state, itemId)) state.inventory.push(itemId);
}

export function removeItem(state, itemId) {
  const i = state.inventory.indexOf(itemId);
  if (i >= 0) state.inventory.splice(i, 1);
  if (state.selected === itemId) state.selected = null;
}

export function setFlag(state, flag, value = true) {
  state.flags[flag] = value;
}

export function say(state, text, seconds = 5) {
  state.message = text;
  state.messageUntil = state.time + seconds;
}

export function resetRun() {
  return createState();
}
