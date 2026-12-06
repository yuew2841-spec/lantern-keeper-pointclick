// Old Bram's dialogue. He is the game's memory: what he says depends on
// what Wren has already done, so the same talk button tells a different
// story as the night goes on. Nodes are plain data; main.js walks them.
const NODES = {
  intro: {
    speaker: 'Old Bram',
    text: 'Wren! There you are. The great lamp has gone dark, and the Grey Gull is due before the storm. If she cannot see our light, she will find the rocks instead.',
    options: [
      { label: 'What do I need to relight it?', node: 'needs' },
      { label: 'I will fix it. Where do I start?', node: 'needs' },
      { label: 'Tell me about the Grey Gull.', node: 'ship' },
    ],
  },
  needs: {
    speaker: 'Old Bram',
    text: 'Three things, lass. Lamp oil — the can is on the shelf by the window. The brass key — I left it in the toolbox at the tower base. And a fresh wick — there is a spare in the old drawer, but it is locked, and the same key opens it.',
    options: [
      { label: 'Oil, key, wick. Got it.', node: 'close' },
      { label: 'Why is the drawer locked?', node: 'drawer' },
    ],
  },
  ship: {
    speaker: 'Old Bram',
    text: 'The Grey Gull carries wool and winter apples, and twenty souls aboard. Her captain knows these waters, but no captain can see rocks in the dark. That is what our light is for.',
    options: [
      { label: 'What do I need to relight it?', node: 'needs' },
      { label: 'I had better get moving.', node: 'close' },
    ],
  },
  drawer: {
    speaker: 'Old Bram',
    text: 'Because I keep the good wicks in there, and the gulls kept stealing them. Do not laugh — a gull stole my lunch twice last spring. The brass key opens it.',
    options: [
      { label: 'Oil, key, wick. Got it.', node: 'close' },
    ],
  },
  progressOil: {
    speaker: 'Old Bram',
    text: 'You have the oil — good, I can smell it from here. Now the brass key, in the toolbox at the tower base. Mind the stairs, they are slick with salt.',
    options: [
      { label: 'Off to the tower, then.', node: 'close' },
      { label: 'Remind me what the lamp needs.', node: 'needs' },
    ],
  },
  progressKey: {
    speaker: 'Old Bram',
    text: 'That is the key, sure enough. It opens the stair door — and the drawer, mind you. The spare wick is inside. The lamp needs oil, a wick, and then a match.',
    options: [
      { label: 'Oil, wick, match. On my way.', node: 'close' },
    ],
  },
  progressWick: {
    speaker: 'Old Bram',
    text: 'A fresh wick! Now the lamp needs oil in its tank and that wick in its burner, and then a match. Go on, lass — the sea will not wait for us.',
    options: [
      { label: 'I am going up now.', node: 'close' },
    ],
  },
  progressOiled: {
    speaker: 'Old Bram',
    text: 'You oiled the lamp? Then it only wants its wick and a match. If the wick is still in the drawer, the key will open it.',
    options: [
      { label: 'Almost there.', node: 'close' },
    ],
  },
  afterWin: {
    speaker: 'Old Bram',
    text: 'Look at her burn! The Grey Gull will see that light ten miles off. You did it, Wren — tonight, twenty souls are safe because of you. The next keeper of this light is standing right here.',
    options: [
      { label: 'We did it together, Bram.', node: 'close' },
    ],
  },
};

// Pick the node Bram opens with, from what Wren has already done.
export function bramRootNode(flags) {
  if (flags.lampLit) return 'afterWin';
  if (!flags.talkedBram) return 'intro';
  if (flags.lampOiled && !flags.hasWick) return 'progressOiled';
  if (flags.hasWick) return 'progressWick';
  if (flags.hasKey) return 'progressKey';
  if (flags.hasOil) return 'progressOil';
  return 'needs';
}

export function getBramNode(nodeId) {
  return NODES[nodeId] || NODES.intro;
}

// One-line asides Bram mutters when Wren talks to him between tasks.
export function bramAside(flags) {
  if (flags.lampLit) return 'The light is burning, lass. Go watch her come in.';
  if (!flags.hasOil) return 'Oil first, on the shelf by the window.';
  if (!flags.hasKey) return 'The key is in the toolbox, at the tower base.';
  if (!flags.hasWick) return 'The drawer holds the spare wick. The key opens it.';
  return 'Oil, wick, match — in that order, up in the lamp room.';
}
