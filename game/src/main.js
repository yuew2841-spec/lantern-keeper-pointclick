// The Lantern Keeper: game loop, click handling, walking, and the puzzle
// logic. A click on a hotspot walks Wren there first and then acts, so
// every use answers at once when she arrives; a click on empty floor
// just walks. Dialogue, inventory and the win screen are all driven here.
import { VIEW_W, VIEW_H, WALK_SPEED, clamp } from './config.js';
import { createState, hasItem, addItem, removeItem, say } from './state.js';
import { SCENES, visibleHotspots } from './scenes.js';
import { bramRootNode, getBramNode } from './dialogue.js';
import { draw, dialogueLayout, inventoryLayout, topBarLayout, winLayout, hotspotAt, pointInRect } from './render.js';
import { SoundEngine } from './audio.js';
import { attachInput } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sound = new SoundEngine();
let state = createState();

// Fit the fixed 1280x720 stage into the window, keeping its shape.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// ---------------------------------------------------------------- dialogue

function openDialogue(nodeId) {
  const node = getBramNode(nodeId);
  state.dialogue = { speaker: node.speaker, text: node.text, options: node.options };
  state.dialogueNode = nodeId;
  if (nodeId === 'intro' || nodeId === 'needs' || nodeId === 'ship') state.flags.talkedBram = true;
}

function advanceDialogue(nodeId) {
  if (nodeId === 'close') {
    state.dialogue = null;
    state.dialogueNode = null;
    sound.click();
    return;
  }
  openDialogue(nodeId);
  sound.click();
}

// ---------------------------------------------------------------- scenes

function changeScene(sceneId, playerX) {
  state.scene = sceneId;
  state.player.x = playerX;
  state.player.targetX = null;
  state.player.walking = false;
  state.pendingAction = null;
  state.selected = null;
  say(state, SCENES[sceneId].name, 3);
}

// ---------------------------------------------------------------- actions

function useItemOnHotspot(itemId, sceneId, hotspotId) {
  const f = state.flags;
  // The great lamp: oil, then wick, then a match, in that order.
  if (sceneId === 'lamp' && hotspotId === 'lamp') {
    if (itemId === 'oil') {
      if (f.lampOiled) return say(state, 'The lamp tank is already full of oil.');
      f.lampOiled = true;
      removeItem(state, 'oil');
      sound.pickup();
      return say(state, 'You pour the oil into the lamp tank. It smells of kerosene and rain.');
    }
    if (itemId === 'wick') {
      if (f.lampWicked) return say(state, 'There is already a fresh wick in the burner.');
      if (!f.lampOiled) return say(state, 'Best to oil the lamp first — then the wick.');
      f.lampWicked = true;
      removeItem(state, 'wick');
      sound.pickup();
      return say(state, 'You fit the fresh wick into the burner. Now it only needs a match.');
    }
    if (itemId === 'matches') {
      if (!f.lampOiled) return say(state, 'The lamp tank is dry. A match alone will not light it — it needs oil first.');
      if (!f.lampWicked) return say(state, 'There is no wick in the burner. A match alone will not catch — find the spare wick.');
      f.lampLit = true;
      state.won = true;
      state.winAt = Date.now();
      sound.strike();
      sound.success();
      return say(state, 'The lamp catches — and the light sweeps out across the black water!');
    }
    return say(state, `The ${itemId === 'note' ? 'note' : 'key'} will not light the lamp.`);
  }
  // The locked drawer opens with the brass key.
  if (sceneId === 'cottage' && hotspotId === 'drawer') {
    if (itemId === 'key') {
      f.drawerOpen = true;
      f.hasWick = true;
      addItem(state, 'wick');
      sound.creak();
      sound.pickup();
      return say(state, 'The key turns. Inside the drawer: a coil of fresh wick.');
    }
    return say(state, 'That does not fit the drawer lock.');
  }
  // The stair door opens with the brass key.
  if (sceneId === 'base' && hotspotId === 'stairs') {
    if (itemId === 'key') {
      sound.creak();
      changeScene('lamp', 640);
      return say(state, 'The stair door swings open. Up you go, to the lamp room.');
    }
    return say(state, 'That does not fit the stair door lock.');
  }
  return say(state, 'That does not work here.');
}

function runHotspotAction(sceneId, hotspotId) {
  const f = state.flags;
  const itemId = state.selected;
  if (itemId) {
    state.selected = null;
    useItemOnHotspot(itemId, sceneId, hotspotId);
    return;
  }
  switch (sceneId) {
    case 'cottage': {
      if (hotspotId === 'bram') {
        openDialogue(bramRootNode(f));
        sound.click();
      } else if (hotspotId === 'oil') {
        f.hasOil = true;
        addItem(state, 'oil');
        sound.pickup();
        say(state, 'You take the oil can from the shelf. It sloshes, half full.');
      } else if (hotspotId === 'drawer') {
        if (f.drawerOpen) {
          say(state, 'The drawer stands open, empty now.');
        } else {
          sound.error();
          say(state, 'Locked tight. The brass key would open it — Bram said so.');
        }
      } else if (hotspotId === 'door') {
        sound.creak();
        changeScene('base', 640);
        say(state, 'Cold rain on your face. The tower looms above the cottage.');
      } else if (hotspotId === 'window') {
        f.sawShip = true;
        say(state, 'Through the rain you see the sea — and far off, a small light. The Grey Gull is coming.');
      }
      break;
    }
    case 'base': {
      if (hotspotId === 'cottage') {
        sound.creak();
        changeScene('cottage', 640);
        say(state, 'Back in the warm cottage. The fire is still burning.');
      } else if (hotspotId === 'toolbox') {
        f.hasKey = true;
        addItem(state, 'key');
        sound.pickup();
        say(state, 'Inside the toolbox: the heavy brass key, right where Bram left it.');
      } else if (hotspotId === 'stairs') {
        if (f.hasKey) {
          sound.creak();
          changeScene('lamp', 640);
          say(state, 'The stair door swings open. Up you go, to the lamp room.');
        } else {
          sound.error();
          say(state, 'Locked. The stair door needs the brass key — check the toolbox.');
        }
      } else if (hotspotId === 'rope') {
        say(state, 'A coil of rope, stiff with salt. Useful for mooring boats, not for lamps.');
      } else if (hotspotId === 'coal') {
        say(state, 'Coal for the cottage stove. The lamp burns oil, not coal.');
      }
      break;
    }
    case 'lamp': {
      if (hotspotId === 'lamp') {
        if (f.lampLit) {
          say(state, 'The great lamp burns bright, turning its beam across the sea.');
        } else if (!f.lampOiled) {
          say(state, 'The great lamp stands dark and cold. Its tank is dry — it needs oil.');
        } else if (!f.lampWicked) {
          say(state, 'The tank is full of oil, but the burner has no wick. The spare wick is in the cottage drawer.');
        } else {
          say(state, 'Oil in the tank, wick in the burner. One match, and she will burn.');
        }
      } else if (hotspotId === 'window') {
        f.sawShip = true;
        say(state, 'There — the Grey Gull, beating toward the shore through the rain. She needs the light.');
      } else if (hotspotId === 'logbook') {
        f.readLogbook = true;
        say(state, 'The logbook reads: “Storm coming. Lamp dark. If Wren reads this, the oil is on the shelf. — B.”');
      } else if (hotspotId === 'down') {
        sound.creak();
        changeScene('base', 880);
        say(state, 'Down the winding stairs, back to the tower base.');
      }
      break;
    }
    default:
      break;
  }
}

// ---------------------------------------------------------------- clicking

function handleClick(x, y) {
  sound.ensure();
  state.clicks += 1;

  if (state.won) {
    const win = winLayout(state);
    if (win && pointInRect(x, y, win.again)) {
      state = createState();
      openDialogue('intro');
      sound.click();
    }
    return;
  }
  if (state.helpOpen) {
    state.helpOpen = false;
    sound.click();
    return;
  }

  const bar = topBarLayout();
  if (pointInRect(x, y, bar.mute)) {
    state.muted = !state.muted;
    sound.setMuted(state.muted);
    sound.click();
    return;
  }
  if (pointInRect(x, y, bar.help)) {
    state.helpOpen = true;
    sound.click();
    return;
  }

  if (state.dialogue) {
    const layout = dialogueLayout(ctx, state);
    for (const opt of layout.options) {
      if (pointInRect(x, y, opt.rect)) {
        advanceDialogue(opt.node);
        return;
      }
    }
    // Clicking outside the panel closes the conversation.
    if (!pointInRect(x, y, layout.panel)) {
      state.dialogue = null;
      state.dialogueNode = null;
      sound.click();
    }
    return;
  }

  for (const slot of inventoryLayout(state)) {
    if (pointInRect(x, y, slot.rect)) {
      state.selected = state.selected === slot.itemId ? null : slot.itemId;
      sound.click();
      return;
    }
  }

  const hotspot = hotspotAt(state, x, y);
  if (hotspot) {
    const floorY = SCENES[state.scene].floorY;
    state.player.targetX = clamp(hotspot.x, 60, VIEW_W - 60);
    state.player.y = floorY;
    state.pendingAction = { scene: state.scene, hotspot: hotspot.id };
    sound.click();
    return;
  }

  // Empty floor: just walk there.
  state.player.targetX = clamp(x, 60, VIEW_W - 60);
  state.player.y = SCENES[state.scene].floorY;
  state.pendingAction = null;
}

function handleMove(x, y) {
  state.mouse.x = x;
  state.mouse.y = y;
  state.mouse.inside = x >= 0 && y >= 0;
  state.hover = null;
  if (!state.mouse.inside) {
    canvas.style.cursor = 'default';
    return;
  }
  let cursor = 'default';
  if (state.dialogue) {
    const layout = dialogueLayout(ctx, state);
    for (const opt of layout.options) {
      if (pointInRect(x, y, opt.rect)) {
        state.hover = `option:${opt.node}`;
        cursor = 'pointer';
      }
    }
  } else if (!state.won && !state.helpOpen) {
    const bar = topBarLayout();
    if (pointInRect(x, y, bar.mute) || pointInRect(x, y, bar.help)) cursor = 'pointer';
    else {
      for (const slot of inventoryLayout(state)) {
        if (pointInRect(x, y, slot.rect)) {
          state.hover = `item:${slot.itemId}`;
          cursor = 'pointer';
        }
      }
      if (!state.hover) {
        const hotspot = hotspotAt(state, x, y);
        if (hotspot) {
          state.hover = `hotspot:${hotspot.id}`;
          cursor = 'pointer';
        }
      }
    }
  } else if (state.won) {
    const win = winLayout(state);
    if (win && pointInRect(x, y, win.again)) cursor = 'pointer';
  }
  canvas.style.cursor = cursor;
}

function handleKey(key) {
  sound.ensure();
  if (key === 'Escape') {
    if (state.helpOpen) state.helpOpen = false;
    else if (state.dialogue) {
      state.dialogue = null;
      state.dialogueNode = null;
    }
    return;
  }
  if (key === 'm' || key === 'M') {
    state.muted = !state.muted;
    sound.setMuted(state.muted);
    return;
  }
  if (state.dialogue) {
    const n = Number.parseInt(key, 10);
    if (n >= 1 && n <= state.dialogue.options.length) {
      advanceDialogue(state.dialogue.options[n - 1].node);
    }
  }
}

attachInput(canvas, { onMove: handleMove, onClick: handleClick, onKey: handleKey });

// ---------------------------------------------------------------- loop

let last = performance.now();
let shotReady = false;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;

  // Walking: move toward the target, then run the queued action.
  const p = state.player;
  if (p.targetX !== null) {
    const dx = p.targetX - p.x;
    const step = WALK_SPEED * dt;
    if (Math.abs(dx) <= step) {
      p.x = p.targetX;
      p.targetX = null;
      p.walking = false;
      if (state.pendingAction) {
        const action = state.pendingAction;
        state.pendingAction = null;
        runHotspotAction(action.scene, action.hotspot);
      }
    } else {
      p.x += Math.sign(dx) * step;
      p.facing = dx > 0 ? 1 : -1;
      p.walking = true;
    }
  }

  draw(ctx, state);
  if (!shotReady) {
    shotReady = true;
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- start

// Screenshot states, for the maker's own captures: each one sets the game
// up through its own flags and opens the matching view, then renders it.
function applyShotMode() {
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (!shot) return;
  const f = state.flags;
  if (shot === 'base') {
    state.dialogue = null;
    f.talkedBram = true;
    f.hasOil = true;
    addItem(state, 'oil');
    changeScene('base', 620);
    say(state, 'The toolbox sits by the stair door. The key must be inside.', 6);
  } else if (shot === 'lamp') {
    state.dialogue = null;
    f.talkedBram = true;
    f.hasOil = true;
    f.hasKey = true;
    f.hasWick = true;
    f.lampOiled = true;
    f.lampWicked = true;
    addItem(state, 'key');
    changeScene('lamp', 480);
    say(state, 'Oil in the tank, wick in the burner. One match, and she will burn.', 6);
  } else if (shot === 'victory') {
    state.dialogue = null;
    f.talkedBram = true;
    f.hasOil = true;
    f.hasKey = true;
    f.hasWick = true;
    f.lampOiled = true;
    f.lampWicked = true;
    f.lampLit = true;
    addItem(state, 'key');
    changeScene('lamp', 480);
    state.won = true;
    state.winAt = Date.now();
    state.clicks = 24;
    say(state, 'The lamp catches — and the light sweeps out across the black water!', 6);
  }
  // 'cover' (and anything else) uses the opening state as-is.
}

openDialogue('intro');
applyShotMode();
requestAnimationFrame(frame);

// Test hooks: the maker's own playtest script reads state and hotspots.
window.__game = {
  get state() {
    return state;
  },
  visibleHotspots,
  changeScene,
  openDialogue,
};
