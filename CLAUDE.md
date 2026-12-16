# Portfolio world

Jerry Jiang's portfolio: a 3D island you walk, jump and dash around, seen from a high third-person camera. Each building opens a page (about, projects, work, skills, school, contact). Each job can be equipped to change the dash.

## Rules

1. It must run smoothly. This matters more than any visual extra.
2. Movement must feel good. Jerry is happy with the base walk, jump and dash, so don't change the `FEEL` values in `src/player.js` unless he asks.
3. Pure black and white, minimal, like a pen drawing. No greys, colours, textures or lighting.

## Setup

Plain ES modules, no build step. three.js is vendored in `vendor/`. GitHub Pages can serve the repo root as it is, so keep every path relative.

Run locally: `python3 -m http.server`, then open http://localhost:8000 (opening the file directly won't work).

## Files

- `content.js`: all the words. Signs, easels, tower floors and skill blocks are generated from it
- `src/main.js`: setup, camera, main loop, automatic resolution
- `src/player.js`: movement, collisions, the character, particles
- `src/gear.js`: equippable gear, one entry each (look, dash numbers, trail)
- `src/world.js`: buildings, colliders, places you can open, captions
- `src/ink.js`: the drawing style (hatched fill shader, pen stroke shader, lettering)
- `src/input.js`: keyboard, touch, gamepad
- `src/ui.js`, `style.css`: pages, prompt, gear badge, and the plain page shown without WebGL

## How it stays smooth

- All static scenery is merged into one fill mesh and one stroke mesh. Add scenery through `Sketch` in `world.js`, not as separate meshes.
- No live shadows or post-processing. Shadows are hatched shapes baked into the ground.
- Physics runs at a fixed 120 steps per second in `Player.step`. Drawing blends between steps in `Player.render`. Keep game logic in `step` and visuals in `render`.
- Avoid creating objects every frame. Moving strokes come from the fixed `LiveStrokes` pool: `TRAIL` slots for gear, `BITS` for particles.
- Gear is built once at load and shown or hidden, so swapping never stutters.

## Character

One capsule body, two legs and one mount on the back. The body doesn't change shape for gear. It leans into flight (`form`, 0 to 1) and the gear does the rest. In the gear's own space, +y is forward in flight and -z is up.

## Testing

Open the site with `#test` on the end of the address. The loop doesn't start by itself, and `window.game` exposes `tick(seconds)`, `player`, `input`, `ui`, `world` and `wear(gearId, show)`, so you can step frames from a script.

## Open items

- Specter Aerospace in `content.js` needs a role, dates and bullet points from Jerry. Don't invent them.
- The CFD solver needs a demo or code link.
- The repo is public: keep Jerry's phone number and home address out of it.

## Ideas for later

Attacks or spells based on other experiences, and a talent or skill tree. Not started.
