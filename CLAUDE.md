# Portfolio world

Jerry Jiang's portfolio: a 3D island you walk, jump and dash around, seen from a high third-person camera. Each building opens a page (about, projects, internships, research, leadership, skills, school). Contact floats off the edge of the land. Each job can be equipped to change how you move.

## Rules

1. It must run smoothly. This matters more than any visual extra.
2. Movement must feel good. Jerry is happy with the base walk, jump and dash, so don't change the `FEEL` values in `src/player.js` unless he asks.
3. Pure black and white, minimal, like an architect's fine-pen sketch (The Collage Atlas is a reference): several thin, imperfect strokes per edge, overlapping at the corners, with faint construction lines running past buildings, a heavier line at the ground, and loose hatching that breaks off into blank paper. Foliage is only small pen marks, no outlines. Not thick marker lines (too cartoon-like), and not clean ruled lines (too perfect). Handwritten lettering (Shantell Sans) at light to medium weights, to match the pen, no greys, colours, textures or lighting.

## Setup

Plain ES modules, no build step. three.js is vendored in `vendor/`. GitHub Pages can serve the repo root as it is, so keep every path relative.

Run locally: `python3 serve.py`, then open http://localhost:8000 (opening the file directly won't work).

## Files

- `content.js`: all the words. Signs, easels, plinths and skill blocks are generated from it
- `serve.py`: the local server, which can also save pictures and videos to `photos/`
- `src/main.js`: setup, camera, main loop, automatic resolution
- `src/player.js`: movement, collisions, animation, dust and dash strokes
- `src/smoke.js`: the particle body and how it morphs
- `src/gear.js`: equippable gear, one entry each (look, dash or jump numbers, trail)
- `src/world.js`: buildings, colliders, places you can open, captions
- `src/blocks.js`: the skill blocks you can push
- `src/sky.js`: the coursework constellations
- `src/ride.js`: the eVTOL you can fly
- `src/ink.js`: the drawing style (hatched fill shader, line shader, lettering). `WEIGHT` sets the thickness of every line
- `src/map.js`: the small map (M), drawn from the collision shapes, so new buildings appear on it by themselves
- `src/input.js`: keyboard, touch, gamepad
- `src/ui.js`, `style.css`: pages, prompt, and the plain page shown without WebGL

## How it stays smooth

- All static scenery is merged into one fill mesh and two stroke meshes (long strokes, and tiny marks with simpler geometry), plus the same again for the floating towers. Add scenery through `Sketch` in `world.js`, not as separate meshes.
- No live shadows or post-processing. Shadows are hatched shapes baked into the ground.
- Physics runs at a fixed 120 steps per second in `Player.step`. Drawing blends between steps in `Player.render`. Keep game logic in `step` and visuals in `render`.
- Avoid creating objects every frame. Moving strokes come from the fixed `LiveStrokes` pool: `TRAIL` slots for gear, `BITS` for particles.
- Particle positions for every piece of gear are worked out once at load, so swapping never stutters.

## Buildings

One signature feature each, and not much else:

- About: a magical tree, after the Nanotale tree (a picture from Jerry): a dark trunk with a pale ridge spiralling up it, under wide white layers of leaves stacked like a pyramid (`layer`), each with a ragged black underside, plus a young tree on either side, lanterns and stars on threads, and sparks (`SPARKS`). The crown stays mostly bare paper so it doesn't look like the other trees. Already tried and turned down: plain leaf clusters, a willow (mushrooms), a bonsai and swirls. Don't make it taller: it would leave the top of the screen
- Projects: a half-built rocket beside its service tower: finished at the bottom, bare frame in the middle, only a dashed drawing at the nose. An easel per project
- Internships (`experience` in `content.js`): a tall, futuristic tower after a sketch from Jerry: one front outline with two openings, given depth, so a band sweeps across it. A plinth in front per job: `EXHIBIT` in `world.js` draws what stands on it, chosen by the job's `gear`
- School: BU's Center for Computing & Data Sciences, after Jerry's photos: a wide louvred base, with the tower stacked on its left in shifted boxes. Upright fins alternate with slanted ones. Beside it, off the land, is a patch of night sky with a constellation per course (`courses` in `content.js`, drawn by `src/sky.js`): twinkling stars, a shooting star now and then, and lines that ink themselves in when pointed at
- Research: a wind tunnel with a wing in the test section. Both labs open from it; the membranes lab isn't shown outside because it isn't aerospace
- Leadership: two curved towers around a public fountain, after Toronto City Hall. Two floors of each are left blank for a name, centred inside and out: the first two in `leadership.items`.
- Skills: a neat triangle of aerospace and CFD skills (`pile` in `content.js`) with a crane over it, and the software and hardware ones (`loose`) lying about around it. They can all be pushed: see Blocks
- Contact: a cluster of open, trumpet-shaped towers floating off the back of the land, just right of Internships. You land on the widest one, which is filled in, and its throat is the circle. The others grow around it in their own `Sketch` so they can hover (`uBob`). They are kept low because the camera looks down, so tall things leave the top of the screen. A small deck sits on the way. Every gap is about 7.6 units, where a jump alone clears about 6.9, so on foot it takes a jump and a dash in the air (a nozzle jump clears it alone). Keep that if they move

Besides the blocks and the eVTOL, only the wind tunnel fan, the fountain, the tree's sparks and the floating towers move, all from `update` in `world.js`.

Easels and plinths each have their own small circle (`project:0`, `job:0`) besides the building's. `place` takes the z of the front face and sets the gap itself (`GAP`), so every circle sits the same distance out.

Layout, as Jerry asked: Skills, Internships, Projects and School along the back from left to right; Leadership and Research down the left side; About at the bottom right, in view from the start; Contact off the back edge, between Internships and Projects, where it is easy to spot. Open, but not spread out. The land's outline is the list of distances given to `island`, so stretch it there when something moves.

## Notebook

One notebook for the whole island, after a game journal (a picture from Jerry) but in the pen style: centred over the world, with a tab per place down the side. The open place shows a smaller tab for each thing in it. An entry's own `pages`, such as the courses under Relevant coursework, get no tabs, so the column never gets long: its first page has a button for each, and they are the next pages when you turn. A closed one only lets the edges of its tabs peek out, with no names; clicking the current tab folds and unfolds its own (`fold`). There is no list on the pages: both are for the content, words on the left and pictures or videos on the right. Pages with only words (`bare`: skills, courses, contact) put the title on the left and the words on the right. Jerry wants each internship on a single page.

`ENTRIES` in `src/ui.js` lists each place's entries. An easel, plinth or star opens the notebook at its own page, by the entry's `id`. Back, Next, left and right (arrows or A and D) or a gamepad's bumpers turn the page, running on into the next place: a sheet with copies of both pages on it swings across (`turned`). While it is open the world behind stops drawing (`rest` in `main.js`) so this stays smooth. The book at the top left opens it at the first page; that and the moon or sun (invert) are the only buttons over the world. Equip closes it, to show the gear off. The eVTOL has no page of its own, as Jerry asked: clicking it opens Research. On a phone it is one long sheet with the tabs along the top.

Pictures and videos: a page shows its `photos` from `content.js`, then its ones from `photos/list.json`, two at a time (one on a phone), and can be swiped, dragged or stepped through. Without any it shows `SPOTS` empty frames, as Jerry asked, unless it is `bare`. `serve.py` runs the site locally and lets the "Add pictures or videos" and "Remove" buttons write to `photos/`. Those buttons only show on localhost, since the real site has no server to save to. They are filed under a page's `key`, made from its names, so renaming a page in `content.js` means renaming its key in `list.json`. Pictures are shrunk, and both lose their location data, before being saved.

## Clicking

Anything can be opened by clicking or tapping it (a press that barely moves; a drag still looks around or walks). `pick` in `world.js` finds what is under the pointer from the same simple shapes used for collisions. In `world.js`, `claim(id)` gives every solid added since the last claim to that page, so call it after each building; `picks` is for things you can click but not bump into. Clicking empty paper closes the page. The character doesn't move.

## Blocks

The skill blocks (`src/blocks.js`) slide when walked into, get knocked away by a dash, carry what rests on them and fall when nothing holds them up. They never tip or turn, so the words stay readable and the tops stay good to stand on. The pile puts itself back once the player is far away and no moved block is near. A block pushed off the land drops back onto the pile.

They share one `Sketch`: `build(bob, moves)` shifts each piece by its own vector in the shader, so 18 moving blocks cost three draw calls plus their lettering. The physics sleeps when nothing moves. The numbers to tune are at the top of the file.

## eVTOL

Off the edge by Research, for the NASA ULI work (`research.ride` in `content.js` has its label). Drawn after a sketch from Jerry: a glassy cabin with black windows, a high wing with flaps, two booms with a propeller at each end, and wingtip pods with winglets. The roof is open so you can see who's flying. It faces the island when parked. E gets in, it climbs to `LEVEL` (above every roof, so it needs no collisions) and stays there while you steer. E or Space jumps out, and it flies itself home, the only place you can get in. Clicking it opens Research.

`Ride.step` runs with the physics and, while you're in it, moves the player instead of `Player.step` (`player.seated`). The player's hatched blob then marks where you'd land. It is one `Sketch` drawn around its own centre: `build(bob, moves, pose)` places and tilts the whole thing with a matrix in the shader. The blades are `LiveStrokes`. The numbers to tune are at the top of the file.

## Character

A dense cloud of tiny ink particles (`src/smoke.js`). At rest it is roughly a person, with wisps peeling off. During a dash the same particles become the equipped gear, then drift back. Each particle stores a spot on the person and a spot on the gear, and the vertex shader blends them by `form` (0 to 1), so nothing is moved on the CPU. Loose particles lag behind using a short history of positions.

The person has hips, knees, shoulders, elbows and a twisting torso. `Player.render` sets the joint angles by fading between three poses (running, in the air, dashing on foot), and the shader bends the particles to match.

Gear in `gear.js` is never drawn as a solid: its geometry is only a surface for the particles to settle on. In the gear's own space, +y is forward in flight and -z is up. A new shape is swapped in only while the cloud is a person.

What each one does, as Jerry asked:

- Nozzle: only changes the jump; Shift is the normal dash on foot. Jumps are higher, upright as a nozzle with the exhaust underneath, and leave a short-lived black burn mark (`marks`)
- Open fan: runs for as long as Shift is held, level with the ground, and can still jump. The statue on its plinth is level too, with outlet guide vanes behind the rotor
- Hypersonic: a short, very fast dash that leaves the word BOOM behind

Holding Space keeps jumping, and every jump is the same height.

## Loadout

Q opens a card per piece of gear, plus On foot (`choose` in `src/ui.js`), built from the jobs in `content.js`. It sits low so you can keep walking, jumping and dashing above it, and choosing swaps at once, without the short preview the Equip button gives. 1 to 4, a click or a gamepad's bumpers choose. It stays open until Q, Esc, Close, a click on the world or opening the notebook.

## Testing

Open the site with `#test` on the end of the address. The loop doesn't start by itself, and `window.game` exposes `tick(seconds)`, `player`, `ride`, `input`, `ui`, `world` and `wear(gearId, show)`, so you can step frames from a script.

## Open items

- Specter Aerospace in `content.js` needs a role, dates and bullet points from Jerry. Don't invent them.
- Atomic Membranes Lab in `content.js` needs a role, dates and bullet points from Jerry. Don't invent them.
- The three Leadership entries say "More to come" until Jerry sends details.
- About's interests: photography, traveling and cooking say "More to come" until Jerry sends a few words. Photos too, and a page per country for traveling.
- The CFD solver needs a demo or code link.
- The repo is public: keep Jerry's phone number and home address out of it.

## Ideas for later

Attacks or spells based on other experiences, and a talent or skill tree. Not started.
