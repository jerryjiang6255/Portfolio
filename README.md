# Portfolio world

A personal portfolio you walk around in: a black and white, pen-sketched 3D island seen from above.

## Make it yours

Edit `content.js`. Every sign, easel, plinth and skill block is built from it.

Each place is a folder in the file drawer, with a smaller tab for each of its pages. For pages inside a page (countries you've visited, say), use `pages`, explained at the top of `content.js`.

To add pictures or videos, run the site with `python3 serve.py`, open a page and press "Add pictures or videos". They are saved in `photos/`, so commit that folder to put them online. The button only appears on your own computer.

## Put it online with GitHub Pages

1. Copy these files to the root of your repo (for `yourname.github.io`, name the repo exactly that).
2. Commit and push to `main`.
3. In the repo, go to Settings, then Pages. Under "Build and deployment" choose "Deploy from a branch", `main`, `/ (root)`.

There is no build step and nothing to install.

## Run it on your computer

Browsers won't load the modules from a double-clicked file, so start a small server in this folder:

    python3 serve.py        # then open http://localhost:8000

## Controls

| | Keyboard | Touch | Gamepad |
|---|---|---|---|
| Walk | WASD or arrows | Drag | Left stick |
| Jump | Space (hold to keep jumping) | Jump | A |
| Dash | Shift or K (also in the air; hold it with the open fan) | Dash | B or right trigger |
| Open a place | E, or click it | Tap it | X |
| Fly the eVTOL (by Research) | E to get in, E or Space to jump out | Tap the label | X |
| Next or previous page | Left and right arrows, or A and D | Tap a tab | Bumpers |
| Loadout (choose your gear) | Q, then 1 to 4, or click | | Y, then the bumpers |
| Look around, zoom | Drag, scroll | | |
| Open the file drawer | Click the book, top left | Tap the book | |
| Show or hide the map | M | | |
| Invert colours | N | Tap the moon or sun | |

## Adding gear

Copy an entry in `src/gear.js`, give it a new id, and put that id in a job's `gear` in `content.js`. The plinth and the loadout pick it up from there.

## Where things are

- `content.js`: your words
- `src/player.js`: movement. The `FEEL` block at the top has speed, jump, dash and gravity
- `src/gear.js`: the equippable gear, one entry each: its shape, how it dashes or jumps, and its trail
- `src/world.js`: buildings, trees, paths and their positions
- `src/blocks.js`: the skill blocks you can push around
- `src/sky.js`: the coursework constellations
- `src/ride.js`: the eVTOL you can fly
- `src/smoke.js`: the character's particles
- `src/ink.js`: the pen-sketch look
- `src/atlas.js`: the world map and climbing wall on the About page
- `src/map.js`: the small map
- `src/main.js`: camera and main loop
- `src/input.js`: keyboard, touch and gamepad
- `src/ui.js`, `style.css`: the file drawer and the loadout
- `serve.py`: runs the site on your computer and saves pictures

## Why it stays smooth

- All the scenery is merged into a few meshes, and there are no live shadows or post-processing.
- Movement is simulated 120 times a second and blended between steps, so it looks the same at 60, 120 or 144 Hz.
- If a device can't keep up, it lowers the resolution instead of dropping frames.

Uses [three.js](https://threejs.org) (MIT) and [Shantell Sans](https://shantellsans.com) (OFL), both included.
