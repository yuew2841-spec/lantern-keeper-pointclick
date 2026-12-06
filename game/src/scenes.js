// The three rooms of the game and the hotspots inside them. A hotspot is
// data only: where it sits, what it is called, which glyph it shows, and
// when it is visible. What happens on a click lives in main.js, so the
// scene file never has to know about puzzles or dialogue.
import { FLOOR_Y } from './config.js';

export const SCENES = {
  cottage: {
    name: "Keeper's Cottage",
    floorY: FLOOR_Y,
    hotspots: [
      {
        id: 'bram', x: 368, y: 430, r: 62, label: 'Old Bram', icon: 'talk',
        hint: 'Talk to the old keeper',
        visible: () => true,
      },
      {
        id: 'oil', x: 905, y: 330, r: 44, label: 'Oil Can', icon: 'take',
        hint: 'Take the oil can',
        visible: (flags) => !flags.hasOil,
      },
      {
        id: 'drawer', x: 1090, y: 470, r: 52, label: 'Old Drawer', icon: 'lock',
        hint: 'A locked drawer',
        visible: (flags) => !flags.hasWick,
      },
      {
        id: 'door', x: 640, y: 420, r: 58, label: 'Lighthouse Door', icon: 'door',
        hint: 'Step out to the lighthouse',
        visible: () => true,
      },
      {
        id: 'window', x: 1180, y: 250, r: 48, label: 'Window', icon: 'look',
        hint: 'Look out at the sea',
        visible: () => true,
      },
    ],
  },
  base: {
    name: 'Lighthouse Base',
    floorY: FLOOR_Y,
    hotspots: [
      {
        id: 'cottage', x: 120, y: 420, r: 56, label: 'Cottage Door', icon: 'door',
        hint: 'Step back to the cottage',
        visible: () => true,
      },
      {
        id: 'toolbox', x: 240, y: 500, r: 56, label: 'Toolbox', icon: 'take',
        hint: 'Open the toolbox',
        visible: (flags) => !flags.hasKey,
      },
      {
        id: 'stairs', x: 880, y: 400, r: 66, label: 'Stair Door', icon: 'door',
        hint: 'The stairs to the lamp room',
        visible: () => true,
      },
      {
        id: 'rope', x: 480, y: 510, r: 46, label: 'Rope Coil', icon: 'look',
        hint: 'A coil of salt-stiff rope',
        visible: () => true,
      },
      {
        id: 'coal', x: 1120, y: 500, r: 48, label: 'Coal Bin', icon: 'look',
        hint: 'Coal for the cottage stove',
        visible: () => true,
      },
    ],
  },
  lamp: {
    name: 'Lamp Room',
    floorY: 600,
    hotspots: [
      {
        id: 'lamp', x: 640, y: 330, r: 92, label: 'The Great Lamp', icon: 'use',
        hint: 'The great lamp, dark and cold',
        visible: () => true,
      },
      {
        id: 'window', x: 180, y: 260, r: 56, label: 'Sea Window', icon: 'look',
        hint: 'Watch the sea for the ship',
        visible: () => true,
      },
      {
        id: 'logbook', x: 1090, y: 500, r: 50, label: 'Logbook', icon: 'look',
        hint: 'Read the keeper’s logbook',
        visible: () => true,
      },
      {
        id: 'down', x: 240, y: 612, r: 40, label: 'Stairs Down', icon: 'door',
        hint: 'Climb back down',
        visible: () => true,
      },
    ],
  },
};

export function visibleHotspots(sceneId, flags) {
  const scene = SCENES[sceneId];
  if (!scene) return [];
  return scene.hotspots.filter((h) => h.visible(flags));
}

export function findHotspot(sceneId, hotspotId) {
  const scene = SCENES[sceneId];
  if (!scene) return null;
  return scene.hotspots.find((h) => h.id === hotspotId) || null;
}
