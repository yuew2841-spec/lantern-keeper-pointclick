# The Lantern Keeper

[![make.fun bounty](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/yuew2841-spec/lantern-keeper-pointclick/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/yuew2841-spec/lantern-keeper-pointclick/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)

An original point and click adventure, made for the [make.fun best point and click game bounty](https://make.fun/bounty/best-point-and-click-game-20261206-2000).

## The story

You are Wren, apprentice to Old Bram, keeper of the Grey Gull lighthouse.
Tonight a storm is coming, a ship is due, and the great lamp has gone
dark. Climb the tower, find what the lamp needs, and relight it before
the ship reaches the rocks.

## How to play

- **Click a glowing hotspot** to walk over and use it. Hotspots show a
  pulsing ring, an icon and a label; hovering one changes the cursor and
  shows a hint.
- **Talk to Old Bram** — he remembers what you have already done, and
  his advice changes as the night goes on.
- **Click an item in your satchel, then click a hotspot** to use the
  item there. The lamp needs oil, then a fresh wick, then a match —
  in that order.
- **Keys:** `1` / `2` / `3` choose a reply, `Esc` closes a panel,
  `M` toggles sound.

Three rooms to explore: the Keeper's Cottage, the Lighthouse Base and
the Lamp Room. The game is complete and winnable: light the lamp and
the Grey Gull comes safely home.

## Running it

Serve `game/` with any static server — no build step, no network
requests, all art and sound drawn and synthesized in code:

```sh
node serve.ts
# open http://localhost:8080
```

## Structure

- `game/index.html` — the page, one canvas, one module script.
- `game/src/config.js` — constants and the seeded painter's helpers.
- `game/src/state.js` — the session state: scene, flags, inventory.
- `game/src/scenes.js` — the three rooms and their hotspots.
- `game/src/dialogue.js` — Old Bram's dialogue, which remembers progress.
- `game/src/render.js` — every painted scene, character and panel.
- `game/src/items.js` — the satchel items and their hand-drawn icons.
- `game/src/audio.js` — WebAudio sound effects and the wind bed.
- `game/src/input.js` — pointer and keyboard input.
- `game/src/main.js` — the loop, walking, and the puzzle logic.
- `main.ts` — the make.fun hand-in program (Node 22, standard library).

All art is drawn with Canvas 2D and all sound is synthesized with
WebAudio. Nothing is copied from any existing game: the story, names,
art and music are original.
