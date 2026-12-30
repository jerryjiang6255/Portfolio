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
- `serve.py`: the local server (it sends videos in parts, which Safari needs)
- `src/main.js`: setup, camera, main loop, automatic resolution
- `src/player.js`: movement, collisions, animation, dust and dash strokes
- `src/smoke.js`: the particle body and how it morphs
- `src/gear.js`: equippable gear, one entry each (look, dash or jump numbers, trail)
- `src/world.js`: buildings, colliders, places you can open, captions
- `src/blocks.js`: the skill blocks you can push
- `src/sky.js`: the coursework constellations
- `src/ride.js`: the eVTOL you can fly
- `src/ink.js`: the drawing style (hatched fill shader, line shader, lettering). `WEIGHT` sets the thickness of every line
- `src/atlas.js`: the world map and climbing wall on the About page
- `src/map.js`: the small map (M), drawn from the collision shapes, so new buildings appear on it by themselves
- `src/input.js`: keyboard, touch, gamepad
- `src/ui.js`, `style.css`: the file drawer, its pages, the loadout, the prompt, and the plain page shown without WebGL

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
- School: BU's Center for Computing & Data Sciences, after Jerry's photos: a wide louvred base, with the tower stacked on its left in shifted boxes. Upright fins alternate with slanted ones. Beside it, off the land, is a patch of night sky with a constellation for each of five courses, the ones given `stars` (Aircraft Design, Heat Transfer, Aerodynamics, Compressible Flow and Applied PDEs, named by `short`) (`courses` in `content.js`, drawn by `src/sky.js`): twinkling stars, a shooting star now and then, and lines that ink themselves in when pointed at
- Research: a wind tunnel with a wing in the test section. It opens the two NASA ULI projects (the Atomic Membranes Lab was taken out, as Jerry asked)
- Leadership: two curved towers around a public fountain, after Toronto City Hall. Two floors of each are left blank for a name, centred inside and out: the first two in `leadership.items`.
- Skills: a neat triangle of aerospace and CFD skills (`pile` in `content.js`) with a crane over it, and the software and hardware ones (`loose`) lying about around it. They can all be pushed: see Blocks. There is no Skills tab: both lists are on the About page, and the building opens it
- Contact: a cluster of open, trumpet-shaped towers floating off the back of the land, just right of Internships. You land on the widest one, which is filled in, and its throat is the circle. The others grow around it in their own `Sketch` so they can hover (`uBob`). They are kept low because the camera looks down, so tall things leave the top of the screen. A small deck sits on the way. Every gap is about 7.6 units, where a jump alone clears about 6.9, so on foot it takes a jump and a dash in the air (a nozzle jump clears it alone). Keep that if they move

Besides the blocks and the eVTOL, only the wind tunnel fan, the fountain, the tree's sparks and the floating towers move, all from `update` in `world.js`.

Easels and plinths each have their own small circle (`project:0`, `job:0`) besides the building's. `place` takes the z of the front face and sets the gap itself (`GAP`), so every circle sits the same distance out.

Layout, as Jerry asked: Skills, Internships, Projects and School along the back from left to right; Leadership and Research down the left side; About at the bottom right, in view from the start; Contact off the back edge, between Internships and Projects, where it is easy to spot. Open, but not spread out. The land's outline is the list of distances given to `island`, so stretch it there when something moves.

## File drawer

One file drawer for the whole island, after pictures from Jerry, centred over the world (`drawer`, `slide` and `file` in `src/ui.js`, the block after `/* The file drawer` in `style.css`). The notebook layouts before it are gone from `main`; the old ones are saved on local branches: `two-page-spreads` (two pages) and `wide-notebook` (a wide book sliding off the screen edge).

- A folder per place, its tab a flat top with curved shoulders (`TAB`), staggered in two overlapping columns near the middle, with the drawer's face and handle below. Phones get the same drawer, smaller.
- Opening a place brings its folder up where it is filed (About near the top, Contact at the bottom): its tab slides to the left (black), smaller tabs for each thing in it pop up beside it, and the top of the page shows as a preview. The folders filed after it drop to the front of the drawer (`.front`), so their tabs stay in reach. An entry's own `pages` get no tabs: its page has a button for each.
- Clicking the open tab again files the folder back: its tab slides home and no place is open. The resume then lies in front of the folders (`resume` in `ui.js`, `resume` in `content.js`): a page like the rest, lifted the same way, with a Download PDF button. It is a picture of `papers/jerry-jiang-resume.pdf`, a copy of Jerry's resume with the phone number taken out: keep it out of any new copy he sends.
- Scrolling the page, swiping it up or clicking its paper lifts it over the blurred rest (`raise`, `.up`, `#dim`, which covers exactly the screen so the blur stays cheap), and then it scrolls; its Close button, Esc, a click outside or scrolling up past its top let it down again. A sub tab keeps it lifted; a new place starts low.
- A page reads in one column: the words straight down, then the pictures. There are no Back or Next buttons; left and right (arrows or A and D) or a gamepad's bumpers go to the previous or next page (`go`), running on into the next place.

Each internship (`intern` in `ui.js`) is written in `sections` in `content.js` (objective, role and ownership, key challenges, engineering approach, outcome, what he'd do differently, side projects, skills). Headings are black strips of tape with gaps between sections, not ruled lines (Jerry found those too much like a resume), and a bullet that opens with a short phrase shows it in bold. A section given as an object (side projects) puts each name in bold on its own line, and a `{ math }` item is a formula on its own line. Paragraphs are indented. Its pictures are placed among the words by its `figures`, as on a project (below). Gear is chosen with Q, not from the page. One without `sections` yet is a page of only words.

A research project (`research.items`) is written the same way, in research question, why it matters, my contributions, methods, findings, publications and skills: the SUI trailing-edge study (its paper is the professor's, so it is cited, not hosted) and the rotor wake tracking, which adds key challenges and has no publication yet.

A project written in `sections` (motivation, key challenges, design and approach, validation and results, skills; the CFD solver adds try it out and future work) reads the same way. On both, pictures sit among the words rather than at the end: each of the `figures` names the section it belongs to (`at`) and sits beside the words (`left` or `right`, wrapped around), across the page before them (`top`) or in a row after them (`end`) (`plate` and `section` in `ui.js`). Pictures that belong together are one stack of prints, called stacked pics (turned with black < and > on the front picture; the scrapbook's shuffled pics are the other kind), `wide` ones (diagrams and plots) are landscape and shown whole (one alone takes its own shape), and a `film` is a video, an empty frame until it has a file (with `loop` it plays silently on repeat, like a GIF, but only while it is on screen, so a page can hold several). Every picture (on pages, in strips and in the scrapbooks, not videos or vlog covers) has a small black expand symbol at its bottom right (`grow` in `ui.js`) that grows it out of its spot, large over the blurred page (`view`, `#view`, the same blur as `#dim`); Esc, Close or a click lets it down, and while it is up no key reaches the world or the drawer. A paragraph can hold a link written `[words](address)`; papers live in `papers/` (the CFD paper is `papers/lbm-sandbox.pdf`). An `href` makes a figure a link: the CFD solver's last clip opens the live solver, rather than embedding it. On a phone they all stand in one column. A project without `sections` is still its summary and bullet points, then the picture strip.

Leadership is shown in pictures more than words, as Jerry asked. SASE, the Society of Asian Scientists and Engineers (he was Community Service Chair for two years, 2024 to 2026, its full name and the years under the title) is a scrapbook after pictures from Jerry (`scrapbook` in `ui.js`, `.scrapbook` in `style.css`), laid out by hand as he described it: each entry in its `events` (oldest first) is a main polaroid, its name and date written under it, with any other pictures around it, placed on a six-column grid by `row` (a span like "4/6" lets an entry cover two rows), `col` and `drop`. The pictures are big. The scrapbook is one fixed width (872 px, a little into the folder's side margins), scaled down whole on a narrower page, so the hand placement looks the same at every desktop width. Jerry wants it full and messy, not airy: each event's `note` (a sentence or two, shortened from its Instagram caption, in the same plain voice for all) is its own item on the same grid, placed by hand in a gap beside, between or under the pictures (`row`, `col`, `drop`, `side` start/center/end, `x` to nudge, `w` its width in em: a narrow column beside a picture, or two or three long lines in a wide, short gap such as under a convention's side pictures), slightly tilted, with a hand-drawn arrow from it to its own main polaroid: of a few starts right beside the note's words (not its box, which is wider than its lines) and ends around the polaroid (aimed at a pile's front print, but ending on clear paper past the rest of the pile), the shortest curve long enough to read as an arrow, crossing no picture or note, keeping clear of other notes (so it isn't read as theirs) and arriving pointed into its picture, is drawn. A note needs about 50 px of clear paper from its picture for a short, direct arrow; closer, the arrow loops round (nudge it with `x`). There are no arrows between events. Pins and a string joining events in date order were tried and turned down as too messy. A note may sit in another event's columns as long as it overlaps nothing. On a phone the scrapbook is one column, each event followed by its note. Events are oldest first, by date (Swabbing before Meal prep). An event with `shuffle` has shuffled pics (the conventions): the pictures behind the main one grow a little under the pointer, and clicking one swaps the whole polaroid with the main one (frame, picture, size, tilt; the name and date stay in front), both gliding to their new places (`shuffle` in `ui.js`, a FLIP animation, skipped for reduced motion). An event with `stack` has stacked pics instead (the Habitat restorations, Meal prep, Cat Connection, and with shuffled pics around it the raffle and the 2025 and 2026 conventions): whole polaroids in one pile (`pile` in `ui.js`), the first in front with the name and date; the > on its picture sends it to the back, the < brings the back one forward, and the writing moves to the new front. An event can have both (the 50/50 raffle): `behind` stacks pictures behind the main one, and its shuffled pics swap with the pile's front. Shuffling or turning never moves the arrows: the first shuffle or turn freezes them as drawn (`still`) and holds that row's height (`held`) until the page changes width. The two e-boards (2024-25 beside Charles River, 2025-26 under the raffle, both big) have no note. The three conventions (each with its city, `place`) and the 50/50 raffle (`size: "big"`) have a bigger main polaroid with pictures, and the 2025 convention its `vlogs`, which open on Instagram (`{ href, cover }`: too long to host), on both sides; `sides` keeps empty frames there until the pictures come. A polaroid's shape (portrait or landscape) follows its picture once it loads. The arrows are drawn in one SVG from where the polaroids really sit, again whenever something in the scrapbook changes size (a `ResizeObserver`), never per frame. For now each event has one picture, as Jerry asked. Theta Tau (Professional Development & JEDI Chair, a professional fraternity, 2025 to 2027) is a smaller scrapbook in the same way. Its professional development panel, the big event, spreads over two rows: the room's group photo with two pictures on each side, then "Meet the panelists!" (the panelists in a row) with two on its left and a stack of more on its right (`more`: stacked pics after the others). The panel's note sits between the rows; the second note, on the Celsius sponsorship, sits under that stack and points at it (`to: "more"`). Only the panel and the raffle have notes. Then the raffle on the left, its main picture with shuffled pics in two columns around it (`around`: a grid, so a shuffle keeps every other picture in its cell), the big little family picture on the right, and the winter formal (shuffled pics) on a row of its own under them.

About is a single page, as Jerry asked: laid out like a written project (`dense`: tape labels, indented paragraphs). His professional picture (`about.photo`) sits at the top left with the words centred beside it, as one paragraph (`.intro`). Then a hand-drawn world map (`atlas` in `src/atlas.js`) with a pin per country in `about.map.pins`, its name shown on hover. There is no zoom (Jerry found it cluttered): pins that would crowd each other are nudged apart, with a thin line back to their spot (`place`). A country's popup lists its `cities` along the top, and the chosen one's pictures show below. Under the map is a climbing wall (`wall` in `src/atlas.js`), after a sketch of a bouldering gym from Jerry: angled facets whose top and floor edges zigzag in perspective (no volume, as Jerry asked), the steep faces hatched and small holds everywhere. Each solid black hold (one per entry in `about.climbing.holds`, up to `HOLDS.length`) opens that climb's video the same way; Esc or Close shuts it. Both skill lists come last, under the wall (`after`). It is laid out to be read in order (Jerry found it cluttered before), and the skills are two plain lines rather than chips. The description is Jerry's own (senior, CFD, hypersonics and rockets), only smoothed.

`ENTRIES` in `src/ui.js` lists each place's entries. An easel or plinth opens the drawer at its own page (a star opens School with its course's card up), by the entry's `id`. While it is open the world behind stops drawing (`rest` in `main.js`) so this stays smooth. The book at the top left opens it at the first page; that and the moon or sun (invert) are the only buttons over the world. The eVTOL has no page of its own, as Jerry asked: clicking it opens Research.

Pictures and videos: a page shows its `photos` from `content.js`, two at a time (one on a phone), and can be swiped, dragged or stepped through. Without any it shows `SPOTS` empty frames, as Jerry asked, unless it is `bare`. There is no way to add pictures from the site: Jerry sends them, and they are shrunk, stripped of location data and put in `photos/` by hand.

School has two pages and no pictures, both laid out `dense` (tape labels): Undergraduate (Boston University as the title, only the graduation date under it, then a short centred table of degree, concentration, minor and GPA (`facts`, each label ending in a colon), then a Relevant coursework label and a button per course) and Graduate ("Details to come." for now). There are thirteen courses, from Jerry's syllabi (ME 305's description is thin: only its signature page came, so it needs the full syllabus). A course is not a page: its button opens a card (`course` in `ui.js`: its name, its `code` under it, a Course description written short from its syllabus (`about`), then a Course reflection in Jerry's words (`review`, "More to come." for any without one)) over the blurred page, the same way an expanded picture does (`view`).

Contact is one page: a form (`letter` in `ui.js`: name, email, subject, message) addressed to Jerry's BU email (`contact.email`). There is no server, so Send opens the visitor's own email app with it filled in. Typing in it never reaches the world or the drawer (`input.js`). Under it, LinkedIn and GitHub are ink icons (`icon`, `ICONS`).

## Clicking

Anything can be opened by clicking or tapping it (a press that barely moves; a drag still looks around or walks). `pick` in `world.js` finds what is under the pointer from the same simple shapes used for collisions. In `world.js`, `claim(id)` gives every solid added since the last claim to that page, so call it after each building; `picks` is for things you can click but not bump into. While the drawer is open, a click anywhere on the world only closes it, even on a building. The character doesn't move.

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

Q opens a card per piece of gear, plus On foot (`choose` in `src/ui.js`), built from the jobs in `content.js`. It sits low so you can keep walking, jumping and dashing above it, and choosing swaps at once. 1 to 4, a click or a gamepad's bumpers choose. It stays open until Q, Esc, Close, a click on the world or opening the drawer.

## Testing

Open the site with `#test` on the end of the address. The loop doesn't start by itself, and `window.game` exposes `tick(seconds)`, `player`, `ride`, `input`, `ui`, `world` and `wear(gearId, show)`, so you can step frames from a script.

## Open items

- Specter Aerospace in `content.js` needs a role, dates and bullet points from Jerry. Don't invent them.
- The rotor wake page needs its start date, and Jerry is to recompute the centre agreement (0.002 to 0.008 in) from the final averaged run and may add the vorticity decay rate.
- SASE's Swabbing still needs its pictures; every other event has them. Theta Tau's scrapbook needs the panel's, winter formal's and big little family's dates (only the panel and the raffle get notes).
- About needs pictures of Jerry, pictures for the Boston and China pins, a video per hold on the climbing wall (and real names for "Climb 1" to "Climb 5"). More pins as he sends places.
- GE's NASA Glenn side project needs one line from Jerry on what he did there.
- The repo is public: keep Jerry's phone number and home address out of it.

## Ideas for later

Attacks or spells based on other experiences, and a talent or skill tree. Not started.
