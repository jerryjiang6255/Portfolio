# Portfolio world

A personal portfolio you walk around in: a black and white, pen-drawn 3D island seen from above.

## Make it yours

Edit `content.js`. Every sign, easel, tower floor and skill block is built from it.

## Put it online with GitHub Pages

1. Copy these files to the root of your repo (for `yourname.github.io`, name the repo exactly that).
2. Commit and push to `main`.
3. In the repo, go to Settings, then Pages. Under "Build and deployment" choose "Deploy from a branch", `main`, `/ (root)`.

There is no build step and nothing to install.

## Run it on your computer

Browsers won't load the modules from a double-clicked file, so start a small server in this folder:

    npx serve        # or: python3 -m http.server

## Controls

| | Keyboard | Touch | Gamepad |
|---|---|---|---|
| Walk | WASD or arrows | Drag | Left stick |
| Jump | Space (hold to go higher) | Jump | A |
| Dash | Shift or K (also in the air) | Dash | B or right trigger |
| Open a place | E | Tap the label | X |
| Swap gear | Q (once something is equipped) | Tap the gear label | Y |
| Look around, zoom | Drag, scroll | | |
| Invert colours | N | Invert | |

## Adding gear

Copy an entry in `src/gear.js`, give it a new id, and put that id in a job's `gear` in `content.js`. The page, the Equip button and the swap key pick it up from there.

## Where things are

- `content.js`: your words
- `src/player.js`: movement. The `FEEL` block at the top has speed, jump, dash and gravity
- `src/gear.js`: the equippable gear, one entry each: its shape, how its dash moves, and its trail
- `src/world.js`: buildings, trees, paths and their positions
- `src/ink.js`: the pen-and-paper look
- `src/main.js`: camera and main loop
- `src/ui.js`, `style.css`: the pages that open

## Why it stays smooth

- The whole island is merged into two meshes, and there are no live shadows or post-processing.
- Movement is simulated 120 times a second and blended between steps, so it looks the same at 60, 120 or 144 Hz.
- If a device can't keep up, it lowers the resolution instead of dropping frames.

Uses [three.js](https://threejs.org) (MIT) and [Shantell Sans](https://shantellsans.com) (OFL), both included.
